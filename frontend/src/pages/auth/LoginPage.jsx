import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export const LoginPage = () => {
  useDocumentTitle('Sign In');
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    try {
      setLoading(true);
      await login({ email: email.trim(), password });
      toast.success('Welcome back to Finora!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="p-7 sm:p-8" className="animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Welcome back</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Sign in to access your personal finance workspace.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <div className="space-y-1">
          <Input
            label="Password"
            type={showPw ? 'text' : 'password'}
            icon={Lock}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            required
          />
          <div className="flex justify-end pt-1">
            <Link to="/forgot-password" className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
          Sign In
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      <p className="text-sm text-center text-slate-500 dark:text-slate-400 mt-6">
        New to Finora?{' '}
        <Link to="/register" className="font-bold text-violet-600 dark:text-violet-400 hover:underline">
          Create an account
        </Link>
      </p>
    </Card>
  );
};
