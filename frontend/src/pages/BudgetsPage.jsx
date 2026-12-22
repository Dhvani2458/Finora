import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Wallet, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar, Skeleton, EmptyState } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { BudgetModal } from '../components/budgets/BudgetModal';
import { budgetService } from '../services/budgetService';
import { categoryService } from '../services/categoryService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { MONTH_OPTIONS } from '../utils/constants';
import { formatCurrency } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export const BudgetsPage = () => {
  useDocumentTitle('Budgets');
  const { currency } = useAuth();
  const { isDark } = useTheme();
  const { toast } = useToast();
  const { fetchNotifications } = useNotifications();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [budgetRes, histRes, catRes] = await Promise.all([
        budgetService.list({ month, year }),
        budgetService.history(),
        categoryService.list({ type: 'expense' }),
      ]);
      setData(budgetRes.data);
      setHistory(histRes.data.history || []);
      setExpenseCategories(catRes.data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load budgets.');
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      if (editing) {
        await budgetService.update(editing._id, payload);
        toast.success('Budget updated.');
      } else {
        await budgetService.create(payload);
        toast.success('Budget created.');
      }
      setModalOpen(false);
      setEditing(null);
      await Promise.all([loadAll(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save budget.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      setSaving(true);
      await budgetService.remove(deleting._id);
      toast.success('Budget deleted.');
      setDeleting(null);
      await loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete budget.');
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'exceeded') return <Badge variant="rose"><AlertCircle className="w-3 h-3" /> Exceeded</Badge>;
    if (status === 'warning') return <Badge variant="amber"><AlertTriangle className="w-3 h-3" /> Near Limit</Badge>;
    return <Badge variant="emerald"><CheckCircle2 className="w-3 h-3" /> On Track</Badge>;
  };

  const overall = data?.overallBudget;
  const catBudgets = data?.categoryBudgets || [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Budget Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track spending against limits with automatic warning notifications.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 text-xs font-semibold py-2 px-3"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 text-xs font-semibold py-2 px-3"
          >
            {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" /> Set Budget
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-44" />)}
          </div>
        </div>
      ) : (
        <>
          {/* Overall Budget Banner */}
          {overall && (
            <Card className="bg-gradient-to-br from-navy-900 via-navy-850 to-violet-950/90 text-white border-violet-500/20">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-extrabold">Overall Monthly Budget</h3>
                    {statusBadge(overall.status)}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {formatCurrency(overall.spentAmount, currency)} spent of {formatCurrency(overall.limitAmount, currency)} limit · Alert at {overall.alertThreshold}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right mr-2">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      {overall.remainingAmount >= 0 ? 'Remaining' : 'Over Budget'}
                    </p>
                    <p className={`text-xl font-extrabold tabular-nums ${overall.remainingAmount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatCurrency(Math.abs(overall.remainingAmount), currency)}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="bg-white/10 border-white/10 text-white hover:bg-white/20"
                    onClick={() => {
                      setEditing(overall);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="bg-rose-500/20 border-rose-400/20 text-rose-300 hover:bg-rose-500/30"
                    onClick={() => setDeleting(overall)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-5 space-y-1.5">
                <ProgressBar value={overall.percentage} status={overall.status} height="h-3" className="bg-white/10" />
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{overall.percentage}% utilized</span>
                  <span>{overall.transactionCount} expense transaction(s)</span>
                </div>
              </div>
            </Card>
          )}

          {/* Category Budgets */}
          {catBudgets.length === 0 && !overall ? (
            <Card>
              <EmptyState
                icon={Wallet}
                title="No budgets for this month"
                description="Set an overall monthly limit or category-specific budgets to stay in control."
                action={
                  <Button onClick={() => setModalOpen(true)}>
                    <Plus className="w-4 h-4" /> Create First Budget
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {catBudgets.map((b) => (
                <Card key={b._id} className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${b.category?.color || '#7C3AED'}20` }}
                      >
                        <CategoryIcon
                          name={b.category?.icon || 'Tag'}
                          className="w-5 h-5"
                          color={b.category?.color || '#7C3AED'}
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900 dark:text-white truncate">{b.category?.name}</h4>
                        <div className="mt-0.5">{statusBadge(b.status)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(b);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-500/10"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(b)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(b.spentAmount, currency)}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        of {formatCurrency(b.limitAmount, currency)}
                      </span>
                    </div>
                    <ProgressBar value={b.percentage} status={b.status} />
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{b.percentage}% used</span>
                      <span className={b.remainingAmount >= 0 ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                        {b.remainingAmount >= 0
                          ? `${formatCurrency(b.remainingAmount, currency)} left`
                          : `${formatCurrency(Math.abs(b.remainingAmount), currency)} over`}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Budget History Chart */}
          {history.length > 0 && (
            <Card>
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Budget History</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Allocated budget vs actual spending across months</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                    <Tooltip
                      formatter={(val) => formatCurrency(val, currency)}
                      contentStyle={{
                        backgroundColor: isDark ? '#101633' : '#fff',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="totalLimit" name="Budget Limit" fill="#6366F1" radius={[8, 8, 0, 0]} maxBarSize={34} />
                    <Bar dataKey="totalSpent" name="Actual Spent" fill="#F43F5E" radius={[8, 8, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </>
      )}

      <BudgetModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        expenseCategories={expenseCategories}
        defaultMonth={month}
        defaultYear={year}
        initialData={editing}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Budget"
        message={`Delete the budget for ${deleting?.category?.name || 'Overall Monthly Budget'}?`}
        loading={saving}
      />
    </div>
  );
};
