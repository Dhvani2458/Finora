import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Plus,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Info,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar, Skeleton, EmptyState } from '../components/ui/Feedback';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { StatCard } from '../components/dashboard/StatCard';
import { DateFilterBar } from '../components/dashboard/DateFilterBar';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { analyticsService } from '../services/analyticsService';
import { categoryService } from '../services/categoryService';
import { transactionService } from '../services/transactionService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, formatDate, toInputDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const ChartTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-white dark:bg-navy-850 border border-slate-200 dark:border-white/10 shadow-xl px-3.5 py-2.5 text-xs">
      {label && <p className="font-bold text-slate-900 dark:text-white mb-1.5">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
          <span className="font-bold tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(entry.value, currency)}
          </span>
        </div>
      ))}
    </div>
  );
};

const INSIGHT_ICON = {
  positive: { icon: CheckCircle2, cls: 'text-emerald-500 bg-emerald-500/10' },
  warning: { icon: AlertTriangle, cls: 'text-amber-500 bg-amber-500/10' },
  danger: { icon: AlertCircle, cls: 'text-rose-500 bg-rose-500/10' },
  info: { icon: Info, cls: 'text-violet-500 bg-violet-500/10' },
};

export const DashboardPage = () => {
  useDocumentTitle('Dashboard');
  const { user, currency } = useAuth();
  const { isDark } = useTheme();
  const { toast } = useToast();
  const { fetchNotifications } = useNotifications();

  const [range, setRange] = useState('month');
  const [startDate, setStartDate] = useState(toInputDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [endDate, setEndDate] = useState(toInputDate());
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [savingTx, setSavingTx] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const params = { range };
      if (range === 'custom') {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const [dashRes, catRes] = await Promise.all([
        analyticsService.dashboard(params),
        categoryService.list(),
      ]);
      setData(dashRes.data);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAddTransaction = async (payload) => {
    try {
      setSavingTx(true);
      await transactionService.create(payload);
      toast.success('Transaction added!');
      setTxModalOpen(false);
      await Promise.all([loadDashboard(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to add transaction.');
    } finally {
      setSavingTx(false);
    }
  };

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';

  const summary = data?.summary;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Hello, {user?.name?.split(' ')[0]} 👋
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time overview of your balances, cash flow, budgets & savings.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <DateFilterBar
            range={range}
            onRangeChange={setRange}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
          <Button onClick={() => setTxModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Balance"
            value={formatCurrency(summary?.totalBalance, currency)}
            icon={Wallet}
            highlight
            trend={summary?.savingsRate ?? 0}
            trendLabel="savings rate"
          />
          <StatCard
            title="Total Income"
            value={formatCurrency(summary?.totalIncome, currency)}
            icon={TrendingUp}
            accent="emerald"
            trend={summary?.incomeChange ?? 0}
          />
          <StatCard
            title="Total Expenses"
            value={formatCurrency(summary?.totalExpenses, currency)}
            icon={TrendingDown}
            accent="rose"
            trend={summary?.expenseChange ?? 0}
          />
          <StatCard
            title="Period Savings"
            value={formatCurrency(summary?.monthlySavings, currency)}
            icon={PiggyBank}
            accent="blue"
            trend={summary?.savingsChange ?? 0}
          />
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Income vs Expenses</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Last 6 months comparison</p>
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-1">
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {loading && !data ? (
            <Skeleton className="h-72" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.incomeVsExpense || []} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Bar dataKey="income" name="Income" fill="#10B981" radius={[8, 8, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="expense" name="Expense" fill="#7C3AED" radius={[8, 8, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Expense Distribution</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Breakdown by category</p>
          </div>
          {loading && !data ? (
            <Skeleton className="h-72" />
          ) : !data?.expenseByCategory?.length ? (
            <EmptyState
              icon={TrendingDown}
              title="No expenses yet"
              description="Expenses in the selected date range will appear here."
            />
          ) : (
            <div className="space-y-4">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expenseByCategory}
                      dataKey="total"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {data.expenseByCategory.map((entry) => (
                        <Cell key={entry._id || entry.name} fill={entry.color || '#7C3AED'} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {data.expenseByCategory.slice(0, 6).map((cat) => (
                  <div key={cat._id || cat.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white ml-2">
                      {cat.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Charts Row 2: Monthly Spending Trend + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Monthly Spending & Savings Trend</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Visualize expense trajectory and net savings</p>
          </div>
          {loading && !data ? (
            <Skeleton className="h-64" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthlyTrends || []}>
                  <defs>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Area type="monotone" dataKey="expense" name="Expenses" stroke="#F43F5E" strokeWidth={2.5} fill="url(#expenseGrad)" />
                  <Area type="monotone" dataKey="savings" name="Net Savings" stroke="#8B5CF6" strokeWidth={2.5} fill="url(#savingsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-violet-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Financial Insights</h3>
          </div>
          <div className="space-y-3">
            {(data?.insights || []).map((ins, i) => {
              const cfg = INSIGHT_ICON[ins.type] || INSIGHT_ICON.info;
              const Icon = cfg.icon;
              return (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-100 dark:border-white/[0.05]">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.cls}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{ins.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{ins.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Budgets & Savings Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Budget Utilization</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current month progress</p>
            </div>
            <Link to="/budgets" className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
              Manage
            </Link>
          </div>
          {!data?.budgets?.length ? (
            <EmptyState
              icon={Wallet}
              title="No budgets configured"
              description="Set monthly spending limits to receive smart alerts."
              action={
                <Link to="/budgets">
                  <Button size="sm">Create Budget</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {data.budgets.slice(0, 4).map((b) => (
                <div key={b._id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {b.category?.name || 'Overall Monthly Budget'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {formatCurrency(b.spentAmount, currency)} / {formatCurrency(b.limitAmount, currency)}
                      </span>
                      <Badge variant={b.status === 'exceeded' ? 'rose' : b.status === 'warning' ? 'amber' : 'emerald'}>
                        {b.percentage}%
                      </Badge>
                    </div>
                  </div>
                  <ProgressBar value={b.percentage} status={b.status} height="h-2" />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Savings Progress</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Your active financial goals</p>
            </div>
            <Link to="/goals" className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
              Manage
            </Link>
          </div>
          {!data?.savingsGoals?.length ? (
            <EmptyState
              icon={PiggyBank}
              title="No savings goals yet"
              description="Create a target to visualize your savings momentum."
              action={
                <Link to="/goals">
                  <Button size="sm">Add Goal</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {data.savingsGoals.slice(0, 4).map((g) => (
                <div key={g._id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                      {g.name}
                    </span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(g.currentAmount, currency)} / {formatCurrency(g.targetAmount, currency)}{' '}
                      <strong className="text-slate-900 dark:text-white">({g.percentage}%)</strong>
                    </span>
                  </div>
                  <ProgressBar value={g.percentage} color={g.color} height="h-2" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Transactions</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest activity in selected range</p>
          </div>
          <Link to="/transactions" className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-1">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!data?.recentTransactions?.length ? (
          <EmptyState
            icon={Wallet}
            title="No transactions found"
            description="Add your first income or expense to bring your dashboard to life."
            action={
              <Button size="sm" onClick={() => setTxModalOpen(true)}>
                <Plus className="w-4 h-4" /> Add Transaction
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {data.recentTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div key={tx._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${tx.category?.color || '#7C3AED'}1F` }}
                    >
                      <CategoryIcon
                        name={tx.category?.icon || 'Tag'}
                        className="w-4 h-4"
                        color={tx.category?.color || '#7C3AED'}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tx.description}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tx.category?.name || 'Uncategorized'} · {tx.paymentMethod} · {formatDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <p className={`text-sm font-bold tabular-nums shrink-0 ${isIncome ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSubmit={handleAddTransaction}
        categories={categories}
        loading={savingTx}
      />
    </div>
  );
};
