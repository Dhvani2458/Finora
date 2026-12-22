import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export const ResetPasswordPage = () => {
  useDocumentTitle('Set New Password');
  const { token } = useParams();
  const navigate = useNavigate();
  const { updateUserState } = useAuth();
  const { toast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setError('Password must be at least 8 characters with letters and numbers.');
    }
    if (password !== confirmPassword) return setError('Passwords do not match.');

    try {
      setLoading(true);
      const res = await authService.resetPassword(token, password);
      updateUserState(res.data.user, res.data.token);
      setDone(true);
      toast.success('Password updated! You are now signed in.');
      setTimeout(() => navigate('/', { replace: true }), 1400);
    } catch (err) {
      setError(err.friendlyMessage || 'Invalid or expired reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="p-7 sm:p-8" className="animate-fade-in-up">
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-violet-500 mb-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
      </Link>

      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Choose a new password</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">
        Your new password must be strong and unique.
      </p>

      {done ? (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <p className="text-sm text-emerald-700 dark:text-emerald-200">
            Password reset complete! Redirecting to your dashboard…
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-500">
              {error}
            </div>
          )}
          <Input
            label="New Password"
            type="password"
            icon={Lock}
            placeholder="Min 8 chars, letters + numbers"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            icon={Lock}
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          <Button type="submit" loading={loading} size="lg" className="w-full">
            Update Password
          </Button>
        </form>
      )}
    </Card>
  );
};
