const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { getMonthBounds } = require('../utils/dateRange');
const { createNotification } = require('./notificationService');

const formatCurrencySimple = (amount, currency = 'INR') => {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount)}`;
  }
};

const enrichBudgets = async (userId, budgets) => {
  if (!budgets.length) return [];

  const objectUserId = new mongoose.Types.ObjectId(userId);
  const enriched = [];

  for (const budget of budgets) {
    const { start, end } = getMonthBounds(budget.month, budget.year);
    const match = {
      user: objectUserId,
      type: 'expense',
      date: { $gte: start, $lte: end },
    };

    if (budget.category) {
      const catId = budget.category._id || budget.category;
      match.category = new mongoose.Types.ObjectId(catId);
    }

    const agg = await Transaction.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    const spentAmount = Number((agg[0]?.total || 0).toFixed(2));
    const transactionCount = agg[0]?.count || 0;
    const remainingAmount = Number((budget.limitAmount - spentAmount).toFixed(2));
    const percentage = budget.limitAmount > 0 ? Number(((spentAmount / budget.limitAmount) * 100).toFixed(1)) : 0;

    let status = 'safe';
    if (spentAmount > budget.limitAmount) {
      status = 'exceeded';
    } else if (percentage >= (budget.alertThreshold || 80)) {
      status = 'warning';
    }

    const raw = typeof budget.toObject === 'function' ? budget.toObject() : budget;
    enriched.push({
      ...raw,
      spentAmount,
      remainingAmount,
      percentage,
      transactionCount,
      status,
    });
  }

  return enriched;
};

const evaluateBudgetAlertsForDate = async (userId, date) => {
  const txDate = new Date(date);
  if (Number.isNaN(txDate.getTime())) return;

  const month = txDate.getMonth() + 1;
  const year = txDate.getFullYear();

  const [user, budgets] = await Promise.all([
    User.findById(userId).select('currency notificationPreferences').lean(),
    Budget.find({ user: userId, month, year }).populate('category', 'name color icon'),
  ]);

  if (!user || !budgets.length) return;

  const prefs = user.notificationPreferences || {};
  const enriched = await enrichBudgets(userId, budgets);

  for (const b of enriched) {
    const label = b.category ? `${b.category.name} budget` : 'Overall monthly budget';
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;
    const targetKey = b.category ? b.category._id.toString() : 'overall';

    if (b.status === 'exceeded' && prefs.budgetExceeded !== false) {
      const overBy = formatCurrencySimple(b.spentAmount - b.limitAmount, user.currency);
      await createNotification({
        userId,
        type: 'budget_exceeded',
        title: `${label} exceeded`,
        message: `You have spent ${formatCurrencySimple(b.spentAmount, user.currency)} against your ${formatCurrencySimple(b.limitAmount, user.currency)} limit (${b.percentage}%, over by ${overBy}).`,
        dedupeKey: `budget_exceeded:${targetKey}:${monthKey}`,
        metadata: { budgetId: b._id, categoryId: b.category?._id || null, month, year, percentage: b.percentage },
      });
    } else if (b.status === 'warning' && prefs.budgetWarning !== false) {
      const threshold = Math.min(b.alertThreshold || 80, prefs.warningThresholdPercent || 80);
      if (b.percentage >= threshold) {
        await createNotification({
          userId,
          type: 'budget_warning',
          title: `Approaching ${label}`,
          message: `You have used ${b.percentage}% of your ${label} (${formatCurrencySimple(b.spentAmount, user.currency)} of ${formatCurrencySimple(b.limitAmount, user.currency)}).`,
          dedupeKey: `budget_warning:${targetKey}:${monthKey}`,
          metadata: { budgetId: b._id, categoryId: b.category?._id || null, month, year, percentage: b.percentage },
        });
      }
    }
  }
};

module.exports = { enrichBudgets, evaluateBudgetAlertsForDate };
