import { useState } from 'react';
import {
  Bell,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Repeat,
  CheckCheck,
  Trash2,
} from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const TYPE_META = {
  budget_warning: { icon: AlertTriangle, label: 'Budget Warning', cls: 'text-amber-500 bg-amber-500/10', badge: 'amber' },
  budget_exceeded: { icon: AlertCircle, label: 'Budget Exceeded', cls: 'text-rose-500 bg-rose-500/10', badge: 'rose' },
  recurring_generated: { icon: Repeat, label: 'Recurring', cls: 'text-violet-500 bg-violet-500/10', badge: 'violet' },
  goal_achieved: { icon: CheckCircle2, label: 'Goal Achieved', cls: 'text-emerald-500 bg-emerald-500/10', badge: 'emerald' },
  system: { icon: Bell, label: 'System', cls: 'text-blue-500 bg-blue-500/10', badge: 'blue' },
};

export const NotificationsPage = () => {
  useDocumentTitle('Notifications');
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification, clearRead } = useNotifications();
  const { toast } = useToast();
  const [filter, setFilter] = useState('all');

  const items = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const handleMarkAll = async () => {
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to update notifications.');
    }
  };

  const handleClearRead = async () => {
    try {
      await clearRead();
      toast.success('Cleared read notifications.');
    } catch {
      toast.error('Failed to clear read notifications.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Notifications</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {unreadCount > 0 ? `${unreadCount} unread alert(s)` : 'You are all caught up!'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" onClick={handleMarkAll}>
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={handleClearRead}>
            <Trash2 className="w-4 h-4" /> Clear Read
          </Button>
        </div>
      </div>

      <div className="inline-flex p-1 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/[0.08]">
        {[
          { key: 'all', label: `All (${notifications.length})` },
          { key: 'unread', label: `Unread (${unreadCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filter === tab.key ? 'bg-violet-600 text-white' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card padding="p-2 sm:p-3">
        {items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'Your inbox is empty'}
            description="Alerts for budget thresholds, exceeded limits, savings goals, and recurring rules appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {items.map((n) => {
              const meta = TYPE_META[n.type] || TYPE_META.system;
              const Icon = meta.icon;
              return (
                <div
                  key={n._id}
                  className={`flex items-start gap-3.5 p-4 rounded-xl transition-colors ${
                    !n.isRead ? 'bg-violet-500/[0.04]' : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.cls}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</h4>
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-violet-500" />}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1.5">{timeAgo(n.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!n.isRead && (
                      <Button variant="ghost" size="sm" onClick={() => markAsRead(n._id)}>
                        Mark Read
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeNotification(n._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                      title="Delete notification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
