import { useCallback, useEffect, useState } from 'react';
import { Plus, Target, CheckCircle2, Calendar, Pencil, Trash2, PlusCircle } from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar, Skeleton, EmptyState } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { GoalModal, ContributionModal } from '../components/goals/GoalModals';
import { goalService } from '../services/goalService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { formatCurrency, formatDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export const SavingsGoalsPage = () => {
  useDocumentTitle('Savings Goals');
  const { currency } = useAuth();
  const { toast } = useToast();
  const { fetchNotifications } = useNotifications();

  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ totalGoals: 0, completedGoals: 0, totalSaved: 0, totalTarget: 0, overallProgress: 0 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [contributing, setContributing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await goalService.list();
      setGoals(res.data.goals || []);
      setSummary(res.data.summary || {});
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load goals.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      if (editing) {
        await goalService.update(editing._id, payload);
        toast.success('Goal updated.');
      } else {
        await goalService.create(payload);
        toast.success('Savings goal created!');
      }
      setModalOpen(false);
      setEditing(null);
      await Promise.all([load(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleContribute = async (goalId, payload) => {
    try {
      setSaving(true);
      const res = await goalService.contribute(goalId, payload);
      toast.success(res.message || 'Contribution added!');
      setContributing(null);
      await Promise.all([load(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Contribution failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      setSaving(true);
      await goalService.remove(deleting._id);
      toast.success('Goal deleted.');
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete goal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Savings Goals</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Turn ambitions into funded milestones with visual progress tracking.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" /> New Goal
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Saved', value: formatCurrency(summary.totalSaved, currency), cls: 'text-emerald-500' },
          { label: 'Total Target', value: formatCurrency(summary.totalTarget, currency), cls: 'text-slate-900 dark:text-white' },
          { label: 'Overall Progress', value: `${summary.overallProgress || 0}%`, cls: 'text-violet-500' },
          { label: 'Completed Goals', value: `${summary.completedGoals || 0} / ${summary.totalGoals || 0}`, cls: 'text-blue-500' },
        ].map((item) => (
          <Card key={item.label} padding="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {item.label}
            </p>
            <p className={`text-xl font-extrabold tabular-nums mt-1 ${item.cls}`}>{item.value}</p>
          </Card>
        ))}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      ) : goals.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title="No savings goals yet"
            description="Set a target for an emergency fund, vacation, or dream purchase."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="w-4 h-4" /> Create First Goal
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {goals.map((goal) => {
            const done = goal.status === 'completed';
            return (
              <Card key={goal._id} className="flex flex-col space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${goal.color}22` }}
                    >
                      {done ? (
                        <CheckCircle2 className="w-6 h-6" style={{ color: goal.color }} />
                      ) : (
                        <Target className="w-6 h-6" style={{ color: goal.color }} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 dark:text-white truncate">{goal.name}</h4>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <Badge variant={done ? 'emerald' : 'violet'}>
                          {done ? 'Completed' : 'In Progress'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(goal);
                        setModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-500/10"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(goal)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(goal.currentAmount, currency)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      of {formatCurrency(goal.targetAmount, currency)}
                    </span>
                  </div>
                  <ProgressBar value={goal.percentage} color={goal.color} height="h-3" />
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold" style={{ color: goal.color }}>
                      {goal.percentage}% funded
                    </span>
                    <span>
                      {done ? 'Target reached!' : `${formatCurrency(goal.remainingAmount, currency)} remaining`}
                    </span>
                  </div>
                </div>

                {goal.targetDate && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Target: {formatDate(goal.targetDate)}</span>
                    {!done && goal.daysLeft !== null && (
                      <span className={`ml-auto font-semibold ${goal.daysLeft < 0 ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300'}`}>
                        {goal.daysLeft < 0 ? `${Math.abs(goal.daysLeft)}d overdue` : `${goal.daysLeft}d left`}
                      </span>
                    )}
                  </div>
                )}

                {goal.contributions?.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Latest Contributions
                    </p>
                    <div className="space-y-1">
                      {goal.contributions.slice(-2).reverse().map((c, idx) => (
                        <div key={c._id || idx} className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400 truncate max-w-[160px]">{c.note || 'Deposit'}</span>
                          <span className="font-bold text-emerald-500 tabular-nums">+{formatCurrency(c.amount, currency)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-2">
                  <Button
                    variant={done ? 'secondary' : 'primary'}
                    className="w-full"
                    size="sm"
                    onClick={() => setContributing(goal)}
                  >
                    <PlusCircle className="w-4 h-4" />
                    {done ? 'Add Bonus Savings' : 'Add Contribution'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <GoalModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialData={editing}
        loading={saving}
      />

      <ContributionModal
        goal={contributing}
        currency={currency}
        onClose={() => setContributing(null)}
        onSubmit={handleContribute}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Savings Goal"
        message={`Delete "${deleting?.name}" and its contribution history?`}
        loading={saving}
      />
    </div>
  );
};
