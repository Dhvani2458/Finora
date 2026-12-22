import { useCallback, useEffect, useState } from 'react';
import { Plus, Repeat, Play, Pause, RefreshCw, Pencil, Trash2, Calendar } from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Skeleton, EmptyState } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { RecurringModal } from '../components/recurring/RecurringModal';
import { recurringService } from '../services/recurringService';
import { categoryService } from '../services/categoryService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { formatCurrency, formatDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export const RecurringPage = () => {
  useDocumentTitle('Recurring Transactions');
  const { currency } = useAuth();
  const { toast } = useToast();
  const { fetchNotifications } = useNotifications();

  const [rules, setRules] = useState([]);
  const [summary, setSummary] = useState({});
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [recRes, catRes] = await Promise.all([recurringService.list(), categoryService.list()]);
      setRules(recRes.data.rules || []);
      setSummary(recRes.data.summary || {});
      setCategories(catRes.data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load recurring rules.');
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
        await recurringService.update(editing._id, payload);
        toast.success('Recurring rule updated.');
      } else {
        const res = await recurringService.create(payload);
        toast.success(res.message || 'Recurring rule created.');
      }
      setModalOpen(false);
      setEditing(null);
      await Promise.all([load(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save rule.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rule) => {
    try {
      const res = await recurringService.toggle(rule._id);
      toast.info(res.message);
      await load();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update status.');
    }
  };

  const handleProcessNow = async () => {
    try {
      setProcessing(true);
      const res = await recurringService.processNow();
      toast.success(res.message);
      await Promise.all([load(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to process due schedules.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      setSaving(true);
      await recurringService.remove(deleting._id);
      toast.success('Recurring rule deleted.');
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete rule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Recurring Transactions</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Automated hourly scheduler with unique occurrence keys to prevent duplicates.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={handleProcessNow} loading={processing}>
            <RefreshCw className="w-4 h-4" /> Process Due Now
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" /> New Schedule
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Rules', value: summary.active ?? 0, cls: 'text-emerald-500' },
          { label: 'Paused Rules', value: summary.paused ?? 0, cls: 'text-amber-500' },
          { label: 'Est. Monthly Income', value: formatCurrency(summary.monthlyIncome, currency), cls: 'text-emerald-500' },
          { label: 'Est. Monthly Expense', value: formatCurrency(summary.monthlyExpense, currency), cls: 'text-rose-500' },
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
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : rules.length === 0 ? (
        <Card>
          <EmptyState
            icon={Repeat}
            title="No recurring schedules yet"
            description="Automate rent, salaries, SIPs, or subscriptions on a weekly, monthly, or yearly cycle."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="w-4 h-4" /> Create Recurring Rule
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {rules.map((rule) => {
            const isIncome = rule.type === 'income';
            return (
              <Card key={rule._id} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${rule.category?.color || '#7C3AED'}20` }}
                    >
                      <CategoryIcon
                        name={rule.category?.icon || 'Repeat'}
                        className="w-5 h-5"
                        color={rule.category?.color || '#7C3AED'}
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 dark:text-white truncate">{rule.description}</h4>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <Badge variant={rule.status === 'active' ? 'emerald' : rule.status === 'paused' ? 'amber' : 'slate'}>
                          {rule.status}
                        </Badge>
                        <Badge variant="violet" className="capitalize">
                          {rule.frequency}
                        </Badge>
                        <Badge variant="slate">{rule.paymentMethod}</Badge>
                      </div>
                    </div>
                  </div>
                  <p className={`text-lg font-extrabold tabular-nums shrink-0 ${isIncome ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {isIncome ? '+' : '-'}
                    {formatCurrency(rule.amount, currency)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-navy-950/60 p-3 rounded-xl border border-slate-100 dark:border-white/[0.05]">
                  <div>
                    <p className="text-slate-400 font-medium">Next Run</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-violet-500" />
                      {rule.status === 'completed' ? 'Finished' : formatDate(rule.nextRunDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-medium">Generated</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {rule.generatedCount || 0} transaction(s)
                      {rule.endDate ? ` · Ends ${formatDate(rule.endDate, { year: undefined })}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  {rule.status !== 'completed' && (
                    <Button variant="secondary" size="sm" onClick={() => handleToggle(rule)}>
                      {rule.status === 'active' ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Resume
                        </>
                      )}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditing(rule);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleting(rule)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <RecurringModal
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

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Recurring Rule"
        message={`Delete "${deleting?.description}"? Previously recorded transactions will remain in your history.`}
        loading={saving}
      />
    </div>
  );
};
