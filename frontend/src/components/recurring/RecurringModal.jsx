import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select, Textarea } from '../ui/Select';
import { PAYMENT_METHODS } from '../../utils/constants';
import { toInputDate } from '../../utils/format';

export const RecurringModal = ({ isOpen, onClose, onSubmit, categories = [], initialData = null, loading = false }) => {
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category: '',
    description: '',
    paymentMethod: 'Bank Transfer',
    frequency: 'monthly',
    startDate: toInputDate(),
    endDate: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const filteredCats = categories.filter((c) => c.type === form.type);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        type: initialData.type,
        amount: String(initialData.amount || ''),
        category: initialData.category?._id || initialData.category || '',
        description: initialData.description || '',
        paymentMethod: initialData.paymentMethod || 'Bank Transfer',
        frequency: initialData.frequency || 'monthly',
        startDate: toInputDate(initialData.startDate),
        endDate: initialData.endDate ? toInputDate(initialData.endDate) : '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        type: 'expense',
        amount: '',
        category: categories.find((c) => c.type === 'expense')?._id || '',
        description: '',
        paymentMethod: 'Bank Transfer',
        frequency: 'monthly',
        startDate: toInputDate(),
        endDate: '',
        notes: '',
      });
    }
  }, [isOpen, initialData, categories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) return setError('Enter an amount greater than 0.');
    if (!form.description.trim()) return setError('Description is required.');
    if (!form.category) return setError('Please select a category.');
    if (form.endDate && form.endDate < form.startDate) return setError('End date cannot precede start date.');

    await onSubmit({
      ...form,
      amount: Number(form.amount),
      description: form.description.trim(),
      endDate: form.endDate || null,
      notes: form.notes.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Recurring Rule' : 'New Recurring Transaction'}
      subtitle="Automatically records transactions on schedule without duplicates"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialData ? 'Save Rule' : 'Create Rule'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950/70 border border-slate-200 dark:border-white/[0.06]">
          {['expense', 'income'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  type: t,
                  category: categories.find((c) => c.type === t)?._id || '',
                })
              }
              className={`py-2 text-sm font-bold rounded-lg capitalize transition-all ${
                form.type === t
                  ? t === 'income'
                    ? 'bg-emerald-500 text-white shadow'
                    : 'bg-rose-500 text-white shadow'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <Input
          label="Description"
          placeholder="e.g., Monthly Rent, Salary, Netflix Plan"
          value={form.description}
          onChange={(e) => {
            setForm({ ...form, description: e.target.value });
            setError('');
          }}
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Amount"
            type="number"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
          <Select
            label="Frequency"
            value={form.frequency}
            onChange={(e) => setForm({ ...form, frequency: e.target.value })}
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </Select>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            <option value="">Select category…</option>
            {filteredCats.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            label="Payment Method"
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
          >
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Start Date"
            type="date"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
          <Input
            label="End Date (Optional)"
            type="date"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
          />
        </div>

        <Textarea
          label="Notes (Optional)"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />

        {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
      </form>
    </Modal>
  );
};
