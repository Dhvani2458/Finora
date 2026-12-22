import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Select';
import { CATEGORY_COLORS } from '../../utils/constants';
import { toInputDate } from '../../utils/format';

export const GoalModal = ({ isOpen, onClose, onSubmit, initialData = null, loading = false }) => {
  const [form, setForm] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: '',
    color: '#8B5CF6',
    notes: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        name: initialData.name || '',
        targetAmount: String(initialData.targetAmount || ''),
        currentAmount: String(initialData.currentAmount || 0),
        targetDate: initialData.targetDate ? toInputDate(initialData.targetDate) : '',
        color: initialData.color || '#8B5CF6',
        notes: initialData.notes || '',
      });
    } else {
      setForm({ name: '', targetAmount: '', currentAmount: '0', targetDate: '', color: '#8B5CF6', notes: '' });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Goal name is required.');
    if (!form.targetAmount || Number(form.targetAmount) <= 0) return setError('Target amount must be greater than 0.');
    await onSubmit({
      name: form.name.trim(),
      targetAmount: Number(form.targetAmount),
      currentAmount: Number(form.currentAmount) || 0,
      targetDate: form.targetDate || null,
      color: form.color,
      notes: form.notes.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Savings Goal' : 'Create Savings Goal'}
      subtitle="Define your target and watch your progress grow"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialData ? 'Save Changes' : 'Create Goal'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Goal Name"
          placeholder="e.g., Emergency Fund, MacBook Pro, Bali Trip"
          value={form.name}
          onChange={(e) => {
            setForm({ ...form, name: e.target.value });
            setError('');
          }}
          error={error}
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Target Amount"
            type="number"
            step="0.01"
            min="1"
            value={form.targetAmount}
            onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
          />
          <Input
            label="Current Saved"
            type="number"
            step="0.01"
            min="0"
            value={form.currentAmount}
            onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
          />
        </div>

        <Input
          label="Target Date (Optional)"
          type="date"
          value={form.targetDate}
          onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
        />

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Accent Color
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.slice(0, 12).map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setForm({ ...form, color: hex })}
                className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
                  form.color === hex ? 'ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-navy-900 scale-110' : ''
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <Textarea
          label="Notes (Optional)"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </form>
    </Modal>
  );
};

export const ContributionModal = ({ goal, currency, onClose, onSubmit, loading = false }) => {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [recordTransaction, setRecordTransaction] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [error, setError] = useState('');

  useEffect(() => {
    if (goal) {
      setAmount('');
      setNote('');
      setRecordTransaction(false);
      setError('');
    }
  }, [goal]);

  if (!goal) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      setError('Enter a contribution amount greater than 0.');
      return;
    }
    await onSubmit(goal._id, {
      amount: Number(amount),
      note: note.trim(),
      recordTransaction,
      paymentMethod,
    });
  };

  return (
    <Modal
      isOpen={Boolean(goal)}
      onClose={onClose}
      title="Add Contribution"
      subtitle={`Saving toward "${goal.name}" (${currency} ${goal.remainingAmount.toLocaleString()} left)`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            Add Funds
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={`Amount (${currency})`}
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError('');
          }}
          error={error}
          autoFocus
        />
        <Input
          label="Note (Optional)"
          placeholder="e.g., Monthly transfer"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200 dark:border-white/[0.06] cursor-pointer">
          <input
            type="checkbox"
            checked={recordTransaction}
            onChange={(e) => setRecordTransaction(e.target.checked)}
            className="mt-0.5 accent-violet-600"
          />
          <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Also record this contribution as a <strong>Savings Transfer</strong> expense transaction in my ledger
          </span>
        </label>
        {recordTransaction && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 text-sm py-2.5 px-3.5"
            >
              {['Bank Transfer', 'UPI', 'Cash', 'Debit Card', 'Credit Card'].map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        )}
      </form>
    </Modal>
  );
};
