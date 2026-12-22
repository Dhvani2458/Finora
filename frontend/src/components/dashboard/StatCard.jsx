import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from '../ui/Card';
import { cn } from '../../utils/cn';

export const StatCard = ({
  title,
  value,
  icon: Icon,
  trend = null,
  trendLabel = 'vs previous period',
  accent = 'violet',
  highlight = false,
}) => {
  const accentStyles = {
    violet: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/20',
    emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20',
    blue: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20',
  };

  const isPositive = trend !== null && trend >= 0;

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5',
        highlight &&
          'bg-gradient-to-br from-violet-700 via-indigo-700 to-navy-900 text-white border-violet-400/20 shadow-glow'
      )}
    >
      {highlight && (
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              'text-xs font-semibold uppercase tracking-wider',
              highlight ? 'text-violet-100/80' : 'text-slate-500 dark:text-slate-400'
            )}
          >
            {title}
          </p>
          <p
            className={cn(
              'text-2xl sm:text-[26px] font-extrabold mt-2 tabular-nums tracking-tight truncate',
              highlight ? 'text-white' : 'text-slate-900 dark:text-white'
            )}
          >
            {value}
          </p>
        </div>
        <div
          className={cn(
            'w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0',
            highlight ? 'bg-white/15 border-white/20 text-white' : accentStyles[accent] || accentStyles.violet
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {trend !== null && (
        <div className="relative mt-4 flex items-center gap-1.5 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full',
              highlight
                ? 'bg-white/15 text-white'
                : isPositive
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            )}
          >
            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {isPositive ? '+' : ''}
            {trend}%
          </span>
          <span className={highlight ? 'text-violet-100/75' : 'text-slate-500 dark:text-slate-400'}>
            {trendLabel}
          </span>
        </div>
      )}
    </Card>
  );
};
