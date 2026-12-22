import { useRef, useState } from 'react';
import {
  User,
  Palette,
  Bell,
  Lock,
  Trash2,
  Camera,
  Check,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/userService';
import { CURRENCIES } from '../utils/constants';
import { getInitials } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'preferences', label: 'Preferences', icon: Palette },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'security', label: 'Security', icon: Lock },
];

export const ProfileSettingsPage = () => {
  useDocumentTitle('Profile & Settings');
  const { user, updateUserState, clearSession } = useAuth();
  const { setTheme } = useTheme();
  const { toast } = useToast();
  const fileRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');

  // Preferences
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [selectedTheme, setSelectedTheme] = useState(user?.theme || 'dark');

  // Notifications
  const [prefs, setPrefs] = useState({
    budgetWarning: user?.notificationPreferences?.budgetWarning ?? true,
    budgetExceeded: user?.notificationPreferences?.budgetExceeded ?? true,
    recurringGenerated: user?.notificationPreferences?.recurringGenerated ?? true,
    goalAchieved: user?.notificationPreferences?.goalAchieved ?? true,
    warningThresholdPercent: user?.notificationPreferences?.warningThresholdPercent ?? 80,
  });

  // Security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Danger zone delete
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Please upload a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 1.2 * 1024 * 1024) {
      toast.error('Image must be smaller than 1.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatar(String(reader.result));
    reader.readAsDataURL(file);
  };

  const saveProfile = async (payload, successMsg) => {
    try {
      setSaving(true);
      const res = await userService.updateProfile(payload);
      updateUserState(res.data.user);
      if (payload.theme) setTheme(payload.theme);
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      toast.error('New password must be 8+ characters with letters and numbers.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    try {
      setSaving(true);
      const res = await userService.changePassword({ currentPassword, newPassword });
      updateUserState(res.data.user, res.data.token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toast.success('Password updated successfully!');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not change password.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.warning('Enter your password to confirm account deletion.');
      return;
    }
    try {
      setSaving(true);
      await userService.deleteAccount(deletePassword);
      toast.success('Your account has been permanently deleted.');
      setDeleteOpen(false);
      clearSession();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up max-w-4xl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Profile & Settings</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your personal details, theme, currency, notification preferences, and security.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/[0.08] w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === id
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <Card className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative group w-fit">
              {avatar ? (
                <img src={avatar} alt={name} className="w-20 h-20 rounded-2xl object-cover ring-4 ring-violet-500/20" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-2xl font-extrabold flex items-center justify-center shadow-glow">
                  {getInitials(name || user?.name)}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-violet-600 text-white shadow-lg hover:bg-violet-500 transition-colors"
                title="Upload profile picture"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarUpload} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
              <div className="flex items-center gap-2 mt-2.5">
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  Change Photo
                </Button>
                {avatar && (
                  <Button variant="ghost" size="sm" onClick={() => setAvatar('')}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div className="flex justify-end">
            <Button
              loading={saving}
              onClick={() => saveProfile({ name: name.trim(), email: email.trim(), avatar }, 'Profile updated!')}
            >
              <Check className="w-4 h-4" /> Save Profile
            </Button>
          </div>
        </Card>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <Card className="space-y-6">
          <Select
            label="Preferred Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            wrapperClassName="max-w-sm"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </Select>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Appearance Theme
            </label>
            <div className="grid sm:grid-cols-3 gap-3 max-w-lg">
              {[
                { id: 'dark', label: 'Dark Navy', icon: Moon },
                { id: 'light', label: 'Clean Light', icon: Sun },
                { id: 'system', label: 'Match System', icon: Monitor },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedTheme(id)}
                  className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm font-semibold transition-all ${
                    selectedTheme === id
                      ? 'border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-300'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              loading={saving}
              onClick={() => saveProfile({ currency, theme: selectedTheme }, 'Preferences saved!')}
            >
              <Check className="w-4 h-4" /> Save Preferences
            </Button>
          </div>
        </Card>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <Card className="space-y-5">
          <div className="space-y-3">
            {[
              { key: 'budgetWarning', title: 'Budget Warning Alerts', desc: 'Notify when spending reaches your warning threshold.' },
              { key: 'budgetExceeded', title: 'Budget Exceeded Alerts', desc: 'Notify immediately when a monthly budget is exceeded.' },
              { key: 'recurringGenerated', title: 'Recurring Transaction Logs', desc: 'Notify whenever the scheduler creates a due transaction.' },
              { key: 'goalAchieved', title: 'Savings Goal Celebrations', desc: 'Notify when a savings goal hits 100%.' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-100 dark:border-white/[0.06] cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="w-5 h-5 accent-violet-600 rounded"
                />
              </label>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-100 dark:border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Default Budget Warning Threshold</span>
              <span className="text-sm font-extrabold text-violet-500">{prefs.warningThresholdPercent}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="99"
              value={prefs.warningThresholdPercent}
              onChange={(e) => setPrefs({ ...prefs, warningThresholdPercent: Number(e.target.value) })}
              className="w-full accent-violet-600"
            />
          </div>

          <div className="flex justify-end">
            <Button
              loading={saving}
              onClick={() => saveProfile({ notificationPreferences: prefs }, 'Notification preferences updated!')}
            >
              <Check className="w-4 h-4" /> Save Alert Settings
            </Button>
          </div>
        </Card>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-5">
          <Card>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Change Password</h3>
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
              <Input
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label="New Password"
                type="password"
                placeholder="Min 8 chars, letters + numbers"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />
              <Button type="submit" loading={saving}>
                <Lock className="w-4 h-4" /> Update Password
              </Button>
            </form>
          </Card>

          <Card className="border-rose-500/30 bg-rose-500/[0.03]">
            <h3 className="text-base font-bold text-rose-600 dark:text-rose-400">Danger Zone</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Permanently delete your account and all transactions, budgets, goals, categories, and notifications.
            </p>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-4 h-4" /> Delete Account
            </Button>
          </Card>
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeletePassword('');
        }}
        onConfirm={handleDeleteAccount}
        title="Permanently Delete Account"
        message="This removes every single record associated with your Finora account. Enter your password to confirm."
        confirmLabel="Delete Forever"
        loading={saving}
      >
        <Input
          label="Confirm Password"
          type="password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
          placeholder="Your current password"
        />
      </ConfirmDialog>
    </div>
  );
};
