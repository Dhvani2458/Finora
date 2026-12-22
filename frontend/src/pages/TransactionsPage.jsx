import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  ArrowUpDown,
  ArrowLeftRight,
  RotateCcw,
} from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Skeleton, EmptyState } from '../components/ui/Feedback';
import { Pagination } from '../components/ui/Pagination';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { TransactionDetailModal } from '../components/transactions/TransactionDetailModal';
import { transactionService } from '../services/transactionService';
import { categoryService } from '../services/categoryService';
import { reportService } from '../services/analyticsService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { useDebounce } from '../hooks/useDebounce';
import { PAYMENT_METHODS } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export const TransactionsPage = () => {
  useDocumentTitle('Transactions');
  const { currency } = useAuth();
  const { toast } = useToast();
  const { fetchNotifications } = useNotifications();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, net: 0 });
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await categoryService.list();
      setCategories(res.data.categories || []);
    } catch {
      // handled gracefully
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 12,
        sortBy,
        sortOrder,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(type ? { type } : {}),
        ...(category ? { category } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      };
      const res = await transactionService.list(params);
      setTransactions(res.data.transactions || []);
      setSummary(res.data.summary || { income: 0, expense: 0, net: 0 });
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, debouncedSearch, type, category, paymentMethod, startDate, endDate, toast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, type, category, paymentMethod, startDate, endDate, sortBy, sortOrder]);

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      if (editing) {
        await transactionService.update(editing._id, payload);
        toast.success('Transaction updated.');
      } else {
        await transactionService.create(payload);
        toast.success('Transaction added.');
      }
      setModalOpen(false);
      setEditing(null);
      await Promise.all([loadTransactions(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      setSaving(true);
      await transactionService.remove(deleting._id);
      toast.success('Transaction deleted.');
      setDeleting(null);
      await loadTransactions();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      await reportService.exportCsv({
        range: startDate && endDate ? 'custom' : 'year',
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        ...(type ? { type } : {}),
        ...(category ? { category } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
      });
      toast.success('CSV exported.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setType('');
    setCategory('');
    setPaymentMethod('');
    setStartDate('');
    setEndDate('');
    setSortBy('date');
    setSortOrder('desc');
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">All Transactions</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Search, filter, sort, and manage every record in your ledger.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={handleExportCsv} loading={exporting}>
            <Download className="w-4 h-4" /> Export CSV
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" /> Add Transaction
          </Button>
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Filtered Income', value: summary.income, cls: 'text-emerald-500' },
          { label: 'Filtered Expenses', value: summary.expense, cls: 'text-rose-500' },
          { label: 'Net Cash Flow', value: summary.net, cls: summary.net >= 0 ? 'text-violet-500' : 'text-rose-500' },
        ].map((item) => (
          <Card key={item.label} padding="p-4" className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <span className={`text-lg font-extrabold tabular-nums ${item.cls}`}>
              {formatCurrency(item.value, currency)}
            </span>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search description or notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
            />
          </div>

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 text-sm py-2 px-3"
          >
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 text-sm py-2 px-3"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>

          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 text-sm py-2 px-3"
          >
            <option value="">All Methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>

          <Button variant="secondary" size="sm" onClick={resetFilters} className="h-[38px]">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">Date Range:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs"
            />
            <span>to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Button variant={sortBy === 'date' ? 'outline' : 'ghost'} size="sm" onClick={() => toggleSort('date')}>
              <ArrowUpDown className="w-3.5 h-3.5" /> Date ({sortBy === 'date' ? sortOrder : 'desc'})
            </Button>
            <Button variant={sortBy === 'amount' ? 'outline' : 'ghost'} size="sm" onClick={() => toggleSort('amount')}>
              <ArrowUpDown className="w-3.5 h-3.5" /> Amount ({sortBy === 'amount' ? sortOrder : 'desc'})
            </Button>
          </div>
        </div>
      </Card>

      {/* Table / Cards */}
      <Card>
        {loading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No matching transactions"
            description="Adjust your filters or add a new transaction to get started."
            action={
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="w-4 h-4" /> Add Transaction
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/[0.07] text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Description</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                  {transactions.map((tx) => {
                    const isIncome = tx.type === 'income';
                    return (
                      <tr key={tx._id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.025] transition-colors">
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                              style={{ backgroundColor: `${tx.category?.color || '#7C3AED'}1F` }}
                            >
                              <CategoryIcon
                                name={tx.category?.icon || 'Tag'}
                                className="w-4 h-4"
                                color={tx.category?.color || '#7C3AED'}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[220px]">
                                {tx.description}
                              </p>
                              {tx.notes && (
                                <p className="text-xs text-slate-400 truncate max-w-[220px]">{tx.notes}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={isIncome ? 'emerald' : 'slate'}>{tx.category?.name || 'Uncategorized'}</Badge>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(tx.date)}
                        </td>
                        <td className={`py-3.5 px-4 text-right font-bold tabular-nums ${isIncome ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {isIncome ? '+' : '-'}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                        <td className="py-3.5 pl-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setViewing(tx)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-violet-500 hover:bg-violet-500/10"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(tx);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-500/10"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(tx)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
              {transactions.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <div key={tx._id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${tx.category?.color || '#7C3AED'}1F` }}
                        >
                          <CategoryIcon name={tx.category?.icon || 'Tag'} className="w-4 h-4" color={tx.category?.color || '#7C3AED'} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{tx.description}</p>
                          <p className="text-xs text-slate-500">{tx.category?.name} · {formatDate(tx.date)}</p>
                        </div>
                      </div>
                      <p className={`text-sm font-extrabold tabular-nums shrink-0 ${isIncome ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pl-13">
                      <Badge variant="slate">{tx.paymentMethod}</Badge>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setViewing(tx)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditing(tx);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleting(tx)}>
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        categories={categories}
        initialData={editing}
        loading={saving}
      />

      <TransactionDetailModal
        transaction={viewing}
        currency={currency}
        onClose={() => setViewing(null)}
        onEdit={(tx) => {
          setEditing(tx);
          setModalOpen(true);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Transaction"
        message={`Remove "${deleting?.description}" (${formatCurrency(deleting?.amount, currency)}) permanently?`}
        loading={saving}
      />
    </div>
  );
};
