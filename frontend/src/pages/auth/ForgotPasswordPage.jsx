import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, ExternalLink } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export const ForgotPasswordPage = () => {
  useDocumentTitle('Forgot Password');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const res = await authService.forgotPassword(email.trim());
      setResult(res);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not process reset request.');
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

      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reset your password</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">
        Enter your account email and we will send a secure 15-minute reset link.
      </p>

      {result ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-700 dark:text-emerald-200">{result.message}</div>
          </div>

          {result.data?.devResetUrl && (
            <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/25 space-y-2">
              <p className="text-xs font-semibold text-violet-600 dark:text-violet-300">
                Development Helper (SMTP not configured)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{result.data.devNotice}</p>
              <Link
                to={new URL(result.data.devResetUrl).pathname}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Open Password Reset Page <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-500">
              {error}
            </div>
          )}
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" loading={loading} size="lg" className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}
    </Card>
  );
};
