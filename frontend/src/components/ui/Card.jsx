import { cn } from '../../utils/cn';

export const Card = ({ children, className = '', padding = 'p-5 sm:p-6', ...props }) => (
  <div className={cn('glass-card', padding, className)} {...props}>
    {children}
  </div>
);

const BADGE_VARIANTS = {
  violet: 'bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/20',
  emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20',
  rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20',
  slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/20',
};

export const Badge = ({ children, variant = 'violet', className = '' }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-full border whitespace-nowrap',
      BADGE_VARIANTS[variant] || BADGE_VARIANTS.violet,
      className
    )}
  >
    {children}
  </span>
);
