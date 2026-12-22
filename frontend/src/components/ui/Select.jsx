import { cn } from '../../utils/cn';

export const Select = ({ label, error, children, className = '', wrapperClassName = '', ...props }) => (
  <div className={cn('space-y-1.5', wrapperClassName)}>
    {label && (
      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </label>
    )}
    <select
      className={cn(
        'w-full rounded-xl bg-slate-50 dark:bg-navy-950/70 border text-sm text-slate-900 dark:text-slate-100 py-2.5 px-3.5 transition-all duration-200 focus:outline-none focus:ring-2',
        error
          ? 'border-rose-500/70 focus:ring-rose-500/30'
          : 'border-slate-200 dark:border-white/10 focus:border-violet-500 focus:ring-violet-500/25',
        className
      )}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
  </div>
);

export const Textarea = ({ label, error, className = '', wrapperClassName = '', ...props }) => (
  <div className={cn('space-y-1.5', wrapperClassName)}>
    {label && (
      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </label>
    )}
    <textarea
      className={cn(
        'w-full rounded-xl bg-slate-50 dark:bg-navy-950/70 border text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 py-2.5 px-3.5 transition-all duration-200 focus:outline-none focus:ring-2 resize-none',
        error
          ? 'border-rose-500/70 focus:ring-rose-500/30'
          : 'border-slate-200 dark:border-white/10 focus:border-violet-500 focus:ring-violet-500/25',
        className
      )}
      {...props}
    />
    {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
  </div>
);
