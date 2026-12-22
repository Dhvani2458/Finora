import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('finora_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('finora_token'));
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const persistSession = useCallback(
    (nextToken, nextUser) => {
      if (nextToken) {
        localStorage.setItem('finora_token', nextToken);
        setToken(nextToken);
      }
      if (nextUser) {
        localStorage.setItem('finora_user', JSON.stringify(nextUser));
        setUser(nextUser);
        if (nextUser.theme) setTheme(nextUser.theme);
      }
    },
    [setTheme]
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem('finora_token');
    localStorage.removeItem('finora_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('finora_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await authService.me();
      persistSession(activeToken, res.data.user);
      return res.data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistSession, clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('finora:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('finora:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    persistSession(res.data.token, res.data.user);
    return res;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    persistSession(res.data.token, res.data.user);
    return res;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Proceed cleanly even if server is unreachable
    } finally {
      clearSession();
    }
  };

  const updateUserState = useCallback(
    (nextUser, nextToken = null) => {
      persistSession(nextToken || localStorage.getItem('finora_token'), nextUser);
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        currency: user?.currency || 'INR',
        login,
        register,
        logout,
        refreshUser,
        updateUserState,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
