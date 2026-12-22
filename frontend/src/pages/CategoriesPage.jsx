import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Skeleton, EmptyState } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Select } from '../components/ui/Select';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { CategoryModal } from '../components/categories/CategoryModal';
import { categoryService } from '../services/categoryService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export const CategoriesPage = () => {
  useDocumentTitle('Categories');
  const { currency } = useAuth();
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab] = useState('expense');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await categoryService.list();
      setCategories(res.data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = categories.filter((c) => c.type === activeTab);
  const reassignOptions = deleting
    ? categories.filter((c) => c.type === deleting.type && c._id !== deleting._id)
    : [];

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      if (editing) {
        await categoryService.update(editing._id, payload);
        toast.success('Category updated.');
      } else {
        await categoryService.create(payload);
        toast.success('Category created.');
      }
      setModalOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    if (deleting.transactionCount > 0 && !reassignTo) {
      toast.warning('Please select a replacement category to move existing transactions.');
      return;
    }
    try {
      setSaving(true);
      await categoryService.remove(deleting._id, reassignTo || null);
      toast.success('Category deleted.');
      setDeleting(null);
      setReassignTo('');
      await load();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Categories</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Customize income and expense categories with icons, colors, and live totals.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" /> New Category
        </Button>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/[0.08]">
        {[
          { key: 'expense', label: `Expense (${categories.filter((c) => c.type === 'expense').length})` },
          { key: 'income', label: `Income (${categories.filter((c) => c.type === 'income').length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === tab.key
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Tags}
            title={`No ${activeTab} categories`}
            description="Create a custom category to organize your finances."
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((cat) => (
            <Card key={cat._id} padding="p-5" className="group hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}20` }}
                >
                  <CategoryIcon name={cat.icon} className="w-6 h-6" color={cat.color} />
                </div>
                <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(cat);
                      setModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-500/10"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleting(cat);
                      setReassignTo('');
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-white truncate">{cat.name}</h4>
                  {cat.isDefault && <Badge variant="slate">Default</Badge>}
                </div>
                {cat.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{cat.description}</p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {cat.transactionCount} transaction{cat.transactionCount === 1 ? '' : 's'}
                </span>
                <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(cat.totalAmount, currency)}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CategoryModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        defaultType={activeTab}
        initialData={editing}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => {
          setDeleting(null);
          setReassignTo('');
        }}
        onConfirm={handleDelete}
        title="Delete Category"
        message={
          deleting?.transactionCount > 0
            ? `"${deleting.name}" has ${deleting.transactionCount} existing transaction(s). Choose a replacement category to safely move them.`
            : `Are you sure you want to delete "${deleting?.name}"?`
        }
        loading={saving}
      >
        {deleting?.transactionCount > 0 && (
          <Select
            label="Reassign Transactions To"
            value={reassignTo}
            onChange={(e) => setReassignTo(e.target.value)}
          >
            <option value="">Choose category…</option>
            {reassignOptions.map((opt) => (
              <option key={opt._id} value={opt._id}>
                {opt.name}
              </option>
            ))}
          </Select>
        )}
      </ConfirmDialog>
    </div>
  );
};
