import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CURRENCIES } from '../../utils/constants';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export const RegisterPage = () => {
  useDocumentTitle('Create Account');
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', currency: 'INR' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Please enter your full name.');
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      return setError('Password must be at least 8 characters and include letters and numbers.');
    }
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    try {
      setLoading(true);
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        currency: form.currency,
      });
      toast.success('Account created! Default categories are ready.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="p-7 sm:p-8" className="animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Create your account</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Start tracking smarter with Finora in under a minute.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          icon={User}
          placeholder="Alex Rivera"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <Select
          label="Preferred Currency"
          value={form.currency}
          onChange={(e) => setForm({ ...form, currency: e.target.value })}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </Select>
        <Input
          label="Password"
          type={showPw ? 'text' : 'password'}
          icon={Lock}
          placeholder="Min 8 chars, letters + numbers"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          required
        />
        <Input
          label="Confirm Password"
          type={showPw ? 'text' : 'password'}
          icon={Lock}
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          required
        />

        <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
          Create Free Account
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      <p className="text-sm text-center text-slate-500 dark:text-slate-400 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-violet-600 dark:text-violet-400 hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
};
