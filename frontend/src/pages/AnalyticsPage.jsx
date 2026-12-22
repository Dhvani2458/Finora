import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar, Skeleton, EmptyState } from '../components/ui/Feedback';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { DateFilterBar } from '../components/dashboard/DateFilterBar';
import { analyticsService, reportService } from '../services/analyticsService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, toInputDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const AnalyticsTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-white dark:bg-navy-850 border border-slate-200 dark:border-white/10 shadow-xl px-3.5 py-2.5 text-xs">
      {label && <p className="font-bold text-slate-900 dark:text-white mb-1">{label}</p>}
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

export const AnalyticsPage = () => {
  useDocumentTitle('Analytics & Reports');
  const { currency } = useAuth();
  const { isDark } = useTheme();
  const { toast } = useToast();

  const [range, setRange] = useState('year');
  const [startDate, setStartDate] = useState(toInputDate(new Date(new Date().getFullYear(), 0, 1)));
  const [endDate, setEndDate] = useState(toInputDate());
  const [trendMode, setTrendMode] = useState('daily');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const buildParams = useCallback(() => {
    const params = { range };
    if (range === 'custom') {
      params.startDate = startDate;
      params.endDate = endDate;
    }
    return params;
  }, [range, startDate, endDate]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await analyticsService.overview({ ...buildParams(), months: 12 });
      setData(res.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [buildParams, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async (format) => {
    try {
      if (format === 'csv') setExportingCsv(true);
      else setExportingPdf(true);

      if (format === 'csv') await reportService.exportCsv(buildParams());
      else await reportService.exportPdf(buildParams());

      toast.success(`${format.toUpperCase()} report downloaded!`);
    } catch (err) {
      toast.error(err.friendlyMessage || `Could not export ${format.toUpperCase()}.`);
    } finally {
      setExportingCsv(false);
      setExportingPdf(false);
    }
  };

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
  const summary = data?.summary;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Analytics & Reports</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comprehensive cash flow intelligence with real CSV & PDF exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DateFilterBar
            range={range}
            onRangeChange={setRange}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv')} loading={exportingCsv}>
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => handleExport('pdf')} loading={exportingPdf}>
            <FileText className="w-4 h-4" /> Export PDF
          </Button>
        </div>
      </div>

      {/* Financial Summary Strip */}
      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Income', value: formatCurrency(summary?.income, currency), cls: 'text-emerald-500' },
            { label: 'Total Expenses', value: formatCurrency(summary?.expense, currency), cls: 'text-rose-500' },
            { label: 'Net Savings', value: formatCurrency(summary?.savings, currency), cls: 'text-violet-500' },
            { label: 'Avg. Daily Spend', value: formatCurrency(summary?.averageDailySpend, currency), cls: 'text-blue-500' },
          ].map((s) => (
            <Card key={s.label} padding="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{s.label}</p>
              <p className={`text-xl font-extrabold tabular-nums mt-1 ${s.cls}`}>{s.value}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Monthly Income vs Expense Comparison */}
      <Card>
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Income vs Expense Comparison</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">12-month side-by-side cash flow view</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.monthlySeries || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
              <Tooltip content={<AnalyticsTooltip currency={currency} />} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" name="Expenses" fill="#F43F5E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Separate Monthly Income & Monthly Expense Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Monthly Income Chart</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Earnings progression across the year</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlySeries || []}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                <Tooltip content={<AnalyticsTooltip currency={currency} />} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#10B981" strokeWidth={2.5} fill="url(#incGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Monthly Expense Chart</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Outflow fluctuation month by month</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlySeries || []}>
                <defs>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                <Tooltip content={<AnalyticsTooltip currency={currency} />} />
                <Area type="monotone" dataKey="expense" name="Expenses" stroke="#F43F5E" strokeWidth={2.5} fill="url(#expGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Savings Trend & Category Pie */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Monthly Savings Trend</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Net surplus saved each month</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.monthlySeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                <Tooltip content={<AnalyticsTooltip currency={currency} />} />
                <Line type="monotone" dataKey="savings" name="Net Savings" stroke="#8B5CF6" strokeWidth={3} dot={{ r: 4, fill: '#8B5CF6' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Category Expense Share</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Selected range breakdown</p>
          {!data?.expenseByCategory?.length ? (
            <EmptyState icon={BarChart3} title="No expense data" description="Record expenses to see distribution." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.expenseByCategory} dataKey="total" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={84} paddingAngle={2}>
                    {data.expenseByCategory.map((e) => (
                      <Cell key={e._id || e.name} fill={e.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<AnalyticsTooltip currency={currency} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Daily / Weekly Trends + Top Categories */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Spending Velocity</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Daily and weekly spending fluctuations</p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-navy-950/70 border border-slate-200 dark:border-white/[0.06]">
              {['daily', 'weekly'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTrendMode(mode)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                    trendMode === mode ? 'bg-violet-600 text-white' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          {(trendMode === 'daily' ? data?.dailyTrends : data?.weeklyTrends)?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendMode === 'daily' ? data.dailyTrends : data.weeklyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(v, currency, true)} />
                  <Tooltip content={<AnalyticsTooltip currency={currency} />} />
                  <Line type="monotone" dataKey="expense" name="Expenses" stroke="#F43F5E" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="income" name="Income" stroke="#10B981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={Download} title="No trend points" description="Add transactions within the selected date range." />
          )}
        </Card>

        <Card>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Highest Spending Categories</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Top expense drivers</p>
          {!data?.highestSpendingCategories?.length ? (
            <EmptyState icon={BarChart3} title="Nothing yet" description="Expense rankings appear once you log transactions." />
          ) : (
            <div className="space-y-4">
              {data.highestSpendingCategories.map((cat) => (
                <div key={cat._id || cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 truncate">
                      <CategoryIcon name={cat.icon} className="w-3.5 h-3.5 shrink-0" color={cat.color} />
                      {cat.name}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(cat.total, currency)}
                    </span>
                  </div>
                  <ProgressBar value={cat.percentage} color={cat.color} height="h-2" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
