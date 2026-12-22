import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select, Textarea } from '../ui/Select';
import { PAYMENT_METHODS } from '../../utils/constants';
import { toInputDate } from '../../utils/format';

export const TransactionModal = ({
  isOpen,
  onClose,
  onSubmit,
  categories = [],
  initialData = null,
  loading = false,
}) => {
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category: '',
    description: '',
    date: toInputDate(),
    paymentMethod: 'UPI',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  const filteredCategories = categories.filter((c) => c.type === form.type);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (initialData) {
      setForm({
        type: initialData.type || 'expense',
        amount: String(initialData.amount ?? ''),
        category: initialData.category?._id || initialData.category || '',
        description: initialData.description || '',
        date: toInputDate(initialData.date),
        paymentMethod: initialData.paymentMethod || 'UPI',
        notes: initialData.notes || '',
      });
    } else {
      const defaultCat = categories.find((c) => c.type === 'expense')?._id || '';
      setForm({
        type: 'expense',
        amount: '',
        category: defaultCat,
        description: '',
        date: toInputDate(),
        paymentMethod: 'UPI',
        notes: '',
      });
    }
  }, [isOpen, initialData, categories]);

  const handleTypeSwitch = (nextType) => {
    const firstMatch = categories.find((c) => c.type === nextType)?._id || '';
    setForm((prev) => ({ ...prev, type: nextType, category: firstMatch }));
    setErrors((e) => ({ ...e, category: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.amount || Number(form.amount) <= 0) nextErrors.amount = 'Enter an amount greater than 0';
    if (!form.description.trim()) nextErrors.description = 'Description is required';
    if (!form.category) nextErrors.category = 'Select a category';
    if (!form.date) nextErrors.date = 'Choose a date';

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    await onSubmit({
      ...form,
      amount: Number(form.amount),
      description: form.description.trim(),
      notes: form.notes.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Transaction' : 'Add Transaction'}
      subtitle="Record an income or expense accurately"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialData ? 'Save Changes' : 'Add Transaction'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950/70 border border-slate-200 dark:border-white/[0.06]">
          {[
            { value: 'expense', label: 'Expense', active: 'bg-rose-500 text-white shadow' },
            { value: 'income', label: 'Income', active: 'bg-emerald-500 text-white shadow' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleTypeSwitch(opt.value)}
              className={`py-2 text-sm font-bold rounded-lg transition-all ${
                form.type === opt.value ? opt.active : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            error={errors.amount}
            required
          />
          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            error={errors.date}
            required
          />
        </div>

        <Input
          label="Description"
          placeholder="e.g., Monthly groceries, Freelance invoice"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={errors.description}
          maxLength={120}
          required
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            error={errors.category}
          >
            <option value="">Select category…</option>
            {filteredCategories.map((c) => (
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

        <Textarea
          label="Notes (Optional)"
          rows={3}
          placeholder="Add receipt references or extra details…"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          maxLength={500}
        />
      </form>
    </Modal>
  );
};
