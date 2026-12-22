import { Calendar } from 'lucide-react';
import { DATE_RANGES } from '../../utils/constants';
import { cn } from '../../utils/cn';

export const DateFilterBar = ({
  range,
  onRangeChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-white/[0.08] overflow-x-auto max-w-full">
      {DATE_RANGES.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onRangeChange(opt.value)}
          className={cn(
            'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-200',
            range === opt.value
              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>

    {range === 'custom' && (
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1.5">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
          />
        </div>
        <span className="text-xs text-slate-400">to</span>
        <div className="flex items-center gap-1.5 bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1.5">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
          />
        </div>
      </div>
    )}
  </div>
);
