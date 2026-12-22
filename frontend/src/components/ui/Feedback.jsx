import { cn } from '../../utils/cn';

export const ProgressBar = ({ value = 0, color = null, status = null, height = 'h-2.5', className = '' }) => {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));

  let barClass = 'bg-gradient-to-r from-violet-500 to-indigo-500';
  if (status === 'exceeded') barClass = 'bg-gradient-to-r from-rose-500 to-pink-500';
  else if (status === 'warning') barClass = 'bg-gradient-to-r from-amber-500 to-orange-500';
  else if (status === 'safe') barClass = 'bg-gradient-to-r from-emerald-500 to-teal-500';

  return (
    <div className={cn('w-full rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden', height, className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500 ease-out', !color && barClass)}
        style={{ width: `${clamped}%`, ...(color ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
};

export const Skeleton = ({ className = '' }) => (
  <div className={cn('animate-pulse rounded-xl bg-slate-200/80 dark:bg-white/[0.06]', className)} />
);

export const EmptyState = ({ icon: Icon, title, description, action = null }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4">
    {Icon && (
      <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-500 dark:text-violet-400 mb-4">
        <Icon className="w-7 h-7" />
      </div>
    )}
    <h4 className="text-base font-bold text-slate-900 dark:text-white">{title}</h4>
    {description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
