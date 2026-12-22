import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Select';
import { CategoryIcon } from '../ui/CategoryIcon';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../../utils/constants';

export const CategoryModal = ({ isOpen, onClose, onSubmit, defaultType = 'expense', initialData = null, loading = false }) => {
  const [form, setForm] = useState({
    name: '',
    type: defaultType,
    icon: 'Tag',
    color: '#7C3AED',
    description: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        name: initialData.name || '',
        type: initialData.type || defaultType,
        icon: initialData.icon || 'Tag',
        color: initialData.color || '#7C3AED',
        description: initialData.description || '',
      });
    } else {
      setForm({
        name: '',
        type: defaultType,
        icon: defaultType === 'income' ? 'Wallet' : 'Tag',
        color: defaultType === 'income' ? '#10B981' : '#7C3AED',
        description: '',
      });
    }
  }, [isOpen, initialData, defaultType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Category name is required.');
      return;
    }
    await onSubmit({ ...form, name: form.name.trim(), description: form.description.trim() });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Category' : 'Create Category'}
      subtitle="Personalize with your preferred icon and color"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialData ? 'Save Changes' : 'Create Category'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialData && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950/70 border border-slate-200 dark:border-white/[0.06]">
            {['expense', 'income'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm({ ...form, type: t })}
                className={`py-2 text-sm font-bold rounded-lg capitalize transition-all ${
                  form.type === t
                    ? t === 'income'
                      ? 'bg-emerald-500 text-white shadow'
                      : 'bg-violet-600 text-white shadow'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Preview */}
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-100 dark:border-white/[0.06]">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors"
            style={{ backgroundColor: `${form.color}22` }}
          >
            <CategoryIcon name={form.icon} className="w-6 h-6" color={form.color} />
          </div>
          <div>
            <p className="font-bold text-slate-900 dark:text-white">{form.name || 'Category Preview'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{form.type} category</p>
          </div>
        </div>

        <Input
          label="Category Name"
          placeholder="e.g., Fitness, Side Hustle, Pets"
          value={form.name}
          onChange={(e) => {
            setForm({ ...form, name: e.target.value });
            setError('');
          }}
          error={error}
          maxLength={40}
        />

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Color
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setForm({ ...form, color: hex })}
                className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
                  form.color === hex ? 'ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-navy-900 scale-110' : ''
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Select color ${hex}`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Icon
          </label>
          <div className="grid grid-cols-8 gap-2 max-h-36 overflow-y-auto p-1">
            {CATEGORY_ICONS.map((iconName) => (
              <button
                key={iconName}
                type="button"
                onClick={() => setForm({ ...form, icon: iconName })}
                className={`p-2 rounded-xl border flex items-center justify-center transition-all ${
                  form.icon === iconName
                    ? 'border-violet-500 bg-violet-500/15 text-violet-500'
                    : 'border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
                title={iconName}
              >
                <CategoryIcon name={iconName} className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>

        <Textarea
          label="Description (Optional)"
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          maxLength={160}
        />
      </form>
    </Modal>
  );
};
