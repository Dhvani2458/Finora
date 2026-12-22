import { Calendar, CreditCard, FileText, Repeat, Tag } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Card';
import { Button } from '../ui/Button';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/format';

export const TransactionDetailModal = ({ transaction, currency, onClose, onEdit }) => {
  if (!transaction) return null;
  const isIncome = transaction.type === 'income';

  return (
    <Modal
      isOpen={Boolean(transaction)}
      onClose={onClose}
      title="Transaction Details"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={() => {
              onClose();
              onEdit?.(transaction);
            }}
          >
            Edit Transaction
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-col items-center text-center p-5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-100 dark:border-white/[0.06]">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
            style={{ backgroundColor: `${transaction.category?.color || '#7C3AED'}20` }}
          >
            <CategoryIcon
              name={transaction.category?.icon || 'Tag'}
              className="w-7 h-7"
              color={transaction.category?.color || '#7C3AED'}
            />
          </div>
          <p className={`text-3xl font-extrabold tabular-nums ${isIncome ? 'text-emerald-500' : 'text-rose-500'}`}>
            {isIncome ? '+' : '-'}
            {formatCurrency(transaction.amount, currency)}
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{transaction.description}</p>
          <div className="flex items-center gap-2 mt-2.5">
            <Badge variant={isIncome ? 'emerald' : 'rose'}>{isIncome ? 'Income' : 'Expense'}</Badge>
            {transaction.recurringId && (
              <Badge variant="violet">
                <Repeat className="w-3 h-3" /> Recurring
              </Badge>
            )}
          </div>
        </div>

        <div className="space-y-3 text-sm">
          {[
            { icon: Tag, label: 'Category', value: transaction.category?.name || 'Uncategorized' },
            { icon: Calendar, label: 'Date', value: formatDate(transaction.date) },
            { icon: CreditCard, label: 'Payment Method', value: transaction.paymentMethod },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-white/[0.05]">
              <span className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Icon className="w-4 h-4" />
                {label}
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">{value}</span>
            </div>
          ))}

          {transaction.notes && (
            <div className="pt-1">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                <FileText className="w-3.5 h-3.5" /> Notes
              </span>
              <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-navy-950/50 rounded-xl p-3 border border-slate-100 dark:border-white/[0.05]">
                {transaction.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
