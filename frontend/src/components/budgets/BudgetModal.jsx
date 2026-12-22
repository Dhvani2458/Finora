import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select, Textarea } from '../ui/Select';
import { MONTH_OPTIONS } from '../../utils/constants';

export const BudgetModal = ({
  isOpen,
  onClose,
  onSubmit,
  expenseCategories = [],
  defaultMonth,
  defaultYear,
  initialData = null,
  loading = false,
}) => {
  const [form, setForm] = useState({
    category: '',
    month: defaultMonth,
    year: defaultYear,
    limitAmount: '',
    alertThreshold: 80,
    notes: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        category: initialData.category?._id || '',
        month: initialData.month,
        year: initialData.year,
        limitAmount: String(initialData.limitAmount || ''),
        alertThreshold: initialData.alertThreshold || 80,
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        category: '',
        month: defaultMonth,
        year: defaultYear,
        limitAmount: '',
        alertThreshold: 80,
        notes: '',
      });
    }
  }, [isOpen, initialData, defaultMonth, defaultYear]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.limitAmount || Number(form.limitAmount) <= 0) {
      setError('Enter a valid budget limit greater than 0.');
      return;
    }
    await onSubmit({
      category: form.category || null,
      month: Number(form.month),
      year: Number(form.year),
      limitAmount: Number(form.limitAmount),
      alertThreshold: Number(form.alertThreshold),
      notes: form.notes.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Budget' : 'Create Budget'}
      subtitle="Leave category as Overall Monthly for a total spending cap"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialData ? 'Save Changes' : 'Create Budget'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Budget Scope"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          disabled={Boolean(initialData)}
        >
          <option value="">Overall Monthly Budget (All Expenses)</option>
          {expenseCategories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </Select>

        <div className="grid sm:grid-cols-2 gap-4">
          <Select
            label="Month"
            value={form.month}
            onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
            disabled={Boolean(initialData)}
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>

          <Input
            label="Year"
            type="number"
            min="2020"
            max="2100"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            disabled={Boolean(initialData)}
          />
        </div>

        <Input
          label="Monthly Limit"
          type="number"
          step="0.01"
          min="1"
          placeholder="e.g., 15000"
          value={form.limitAmount}
          onChange={(e) => {
            setForm({ ...form, limitAmount: e.target.value });
            setError('');
          }}
          error={error}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Warning Alert Threshold
            </label>
            <span className="text-xs font-bold text-violet-500">{form.alertThreshold}%</span>
          </div>
          <input
            type="range"
            min="50"
            max="99"
            value={form.alertThreshold}
            onChange={(e) => setForm({ ...form, alertThreshold: Number(e.target.value) })}
            className="w-full accent-violet-600"
          />
        </div>

        <Textarea
          label="Notes (Optional)"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          maxLength={300}
        />
      </form>
    </Modal>
  );
};
