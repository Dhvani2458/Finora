const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const SavingsGoal = require('../models/SavingsGoal');
const { getDateRange, MONTH_NAMES } = require('../utils/dateRange');
const { enrichBudgets } = require('./budgetService');

const percentChange = (current, previous) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
};

const getTotalsForRange = async (objectUserId, start, end) => {
  const agg = await Transaction.aggregate([
    { $match: { user: objectUserId, date: { $gte: start, $lte: end } } },
    { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);

  const income = agg.find((r) => r._id === 'income')?.total || 0;
  const expense = agg.find((r) => r._id === 'expense')?.total || 0;
  const incomeCount = agg.find((r) => r._id === 'income')?.count || 0;
  const expenseCount = agg.find((r) => r._id === 'expense')?.count || 0;

  return {
    income: Number(income.toFixed(2)),
    expense: Number(expense.toFixed(2)),
    savings: Number((income - expense).toFixed(2)),
    incomeCount,
    expenseCount,
    transactionCount: incomeCount + expenseCount,
  };
};

const getCategoryBreakdown = async (objectUserId, start, end, type = 'expense') => {
  const agg = await Transaction.aggregate([
    { $match: { user: objectUserId, type, date: { $gte: start, $lte: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'categoryInfo',
      },
    },
    { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        name: { $ifNull: ['$categoryInfo.name', 'Uncategorized'] },
        color: { $ifNull: ['$categoryInfo.color', '#64748B'] },
        icon: { $ifNull: ['$categoryInfo.icon', 'Tag'] },
        total: { $round: ['$total', 2] },
        count: 1,
      },
    },
  ]);

  const grandTotal = agg.reduce((sum, item) => sum + item.total, 0);
  return agg.map((item) => ({
    ...item,
    percentage: grandTotal > 0 ? Number(((item.total / grandTotal) * 100).toFixed(1)) : 0,
  }));
};

const getMonthlySeries = async (objectUserId, monthsBack = 6) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const agg = await Transaction.aggregate([
    { $match: { user: objectUserId, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
        total: { $sum: '$amount' },
      },
    },
  ]);

  const series = [];
  for (let i = monthsBack - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const income = agg.find((r) => r._id.year === y && r._id.month === m && r._id.type === 'income')?.total || 0;
    const expense = agg.find((r) => r._id.year === y && r._id.month === m && r._id.type === 'expense')?.total || 0;
    series.push({
      label: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
      month: m,
      year: y,
      income: Number(income.toFixed(2)),
      expense: Number(expense.toFixed(2)),
      savings: Number((income - expense).toFixed(2)),
    });
  }
  return series;
};

const getDailyOrWeeklySeries = async (objectUserId, start, end, granularity = 'daily') => {
  const format = granularity === 'weekly' ? '%G-W%V' : '%Y-%m-%d';
  const agg = await Transaction.aggregate([
    { $match: { user: objectUserId, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { period: { $dateToString: { format, date: '$date' } }, type: '$type' },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.period': 1 } },
  ]);

  const map = new Map();
  for (const row of agg) {
    const key = row._id.period;
    if (!map.has(key)) {
      map.set(key, { period: key, income: 0, expense: 0, savings: 0 });
    }
    const entry = map.get(key);
    if (row._id.type === 'income') entry.income = Number(row.total.toFixed(2));
    if (row._id.type === 'expense') entry.expense = Number(row.total.toFixed(2));
    entry.savings = Number((entry.income - entry.expense).toFixed(2));
  }

  return Array.from(map.values());
};

const buildInsights = ({ current, previous, topCategories, budgets, goals }) => {
  const insights = [];

  if (current.income > 0) {
    const savingsRate = Number(((current.savings / current.income) * 100).toFixed(1));
    if (savingsRate >= 20) {
      insights.push({
        type: 'positive',
        title: 'Strong Savings Rate',
        message: `You saved ${savingsRate}% of your income this period — right on track with healthy financial benchmarks.`,
      });
    } else if (savingsRate > 0) {
      insights.push({
        type: 'info',
        title: 'Savings Opportunity',
        message: `Your savings rate is ${savingsRate}%. Trimming discretionary spending can push you past the 20% target.`,
      });
    } else {
      insights.push({
        type: 'warning',
        title: 'Expenses Exceed Income',
        message: `Your spending exceeded income by ${Math.abs(current.savings).toLocaleString()} in this period. Review top expense categories below.`,
      });
    }
  }

  if (topCategories.length > 0) {
    const top = topCategories[0];
    insights.push({
      type: 'info',
      title: `Top Spend: ${top.name}`,
      message: `${top.name} accounts for ${top.percentage}% of your expenses across ${top.count} transaction${top.count === 1 ? '' : 's'}.`,
    });
  }

  if (previous.expense > 0 && current.expense > 0) {
    const diff = percentChange(current.expense, previous.expense);
    if (diff > 15) {
      insights.push({
        type: 'warning',
        title: 'Spending Increased',
        message: `Expenses are up ${diff}% compared to the previous matching period.`,
      });
    } else if (diff < -10) {
      insights.push({
        type: 'positive',
        title: 'Spending Decreased',
        message: `Great discipline — expenses dropped ${Math.abs(diff)}% compared to the previous period.`,
      });
    }
  }

  const exceededCount = budgets.filter((b) => b.status === 'exceeded').length;
  const warningCount = budgets.filter((b) => b.status === 'warning').length;
  if (exceededCount > 0) {
    insights.push({
      type: 'danger',
      title: `${exceededCount} Budget${exceededCount === 1 ? '' : 's'} Exceeded`,
      message: 'One or more monthly budgets have crossed their limit. Consider adjusting allocations or pausing non-essential expenses.',
    });
  } else if (warningCount > 0) {
    insights.push({
      type: 'warning',
      title: `${warningCount} Budget${warningCount === 1 ? '' : 's'} Near Limit`,
      message: 'You are approaching your configured alert threshold on active monthly budgets.',
    });
  }

  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  if (completedGoals > 0) {
    insights.push({
      type: 'positive',
      title: `${completedGoals} Goal${completedGoals === 1 ? '' : 's'} Achieved`,
      message: 'Congratulations on hitting your savings target! Set a new milestone to keep building momentum.',
    });
  }

  if (!insights.length) {
    insights.push({
      type: 'info',
      title: 'Start Tracking',
      message: 'Add income, expenses, and budgets to unlock personalized AI-style spending insights.',
    });
  }

  return insights.slice(0, 5);
};

const getDashboardData = async (userId, { range = 'month', startDate, endDate }) => {
  const objectUserId = new mongoose.Types.ObjectId(userId);
  const { start, end, prevStart, prevEnd, range: resolvedRange } = getDateRange(range, startDate, endDate);
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [
    allTimeAgg,
    currentTotals,
    prevTotals,
    expenseByCategory,
    monthlyTrends,
    recentTransactions,
    rawBudgets,
    goals,
  ] = await Promise.all([
    Transaction.aggregate([
      { $match: { user: objectUserId } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    getTotalsForRange(objectUserId, start, end),
    getTotalsForRange(objectUserId, prevStart, prevEnd),
    getCategoryBreakdown(objectUserId, start, end, 'expense'),
    getMonthlySeries(objectUserId, 6),
    Transaction.find({ user: objectUserId, date: { $gte: start, $lte: end } })
      .sort({ date: -1, createdAt: -1 })
      .limit(8)
      .populate('category', 'name icon color type')
      .lean(),
    Budget.find({ user: objectUserId, month: currentMonth, year: currentYear }).populate(
      'category',
      'name icon color'
    ),
    SavingsGoal.find({ user: objectUserId }).sort({ createdAt: -1 }).lean(),
  ]);

  const allIncome = allTimeAgg.find((r) => r._id === 'income')?.total || 0;
  const allExpense = allTimeAgg.find((r) => r._id === 'expense')?.total || 0;
  const totalBalance = Number((allIncome - allExpense).toFixed(2));

  const budgets = await enrichBudgets(userId, rawBudgets);

  const enrichedGoals = goals.map((g) => ({
    ...g,
    percentage: g.targetAmount > 0 ? Math.min(100, Number(((g.currentAmount / g.targetAmount) * 100).toFixed(1))) : 0,
    remainingAmount: Math.max(0, Number((g.targetAmount - g.currentAmount).toFixed(2))),
  }));

  const insights = buildInsights({
    current: currentTotals,
    previous: prevTotals,
    topCategories: expenseByCategory,
    budgets,
    goals: enrichedGoals,
  });

  return {
    dateRange: { range: resolvedRange, start, end },
    summary: {
      totalBalance,
      totalIncome: currentTotals.income,
      totalExpenses: currentTotals.expense,
      monthlySavings: currentTotals.savings,
      savingsRate:
        currentTotals.income > 0 ? Number(((currentTotals.savings / currentTotals.income) * 100).toFixed(1)) : 0,
      incomeChange: percentChange(currentTotals.income, prevTotals.income),
      expenseChange: percentChange(currentTotals.expense, prevTotals.expense),
      savingsChange: percentChange(currentTotals.savings, prevTotals.savings),
      transactionCount: currentTotals.transactionCount,
    },
    incomeVsExpense: monthlyTrends,
    monthlyTrends,
    expenseByCategory,
    recentTransactions,
    budgets,
    savingsGoals: enrichedGoals.slice(0, 5),
    insights,
  };
};

const getAnalyticsOverview = async (userId, { range = 'year', startDate, endDate, months = 12 }) => {
  const objectUserId = new mongoose.Types.ObjectId(userId);
  const { start, end, prevStart, prevEnd, range: resolvedRange } = getDateRange(range, startDate, endDate);
  const safeMonths = Math.min(Math.max(Number(months) || 12, 3), 24);

  const [
    currentTotals,
    prevTotals,
    monthlySeries,
    expenseByCategory,
    incomeByCategory,
    dailyTrends,
    weeklyTrends,
    paymentMethodAgg,
  ] = await Promise.all([
    getTotalsForRange(objectUserId, start, end),
    getTotalsForRange(objectUserId, prevStart, prevEnd),
    getMonthlySeries(objectUserId, safeMonths),
    getCategoryBreakdown(objectUserId, start, end, 'expense'),
    getCategoryBreakdown(objectUserId, start, end, 'income'),
    getDailyOrWeeklySeries(objectUserId, start, end, 'daily'),
    getDailyOrWeeklySeries(objectUserId, start, end, 'weekly'),
    Transaction.aggregate([
      { $match: { user: objectUserId, type: 'expense', date: { $gte: start, $lte: end } } },
      { $group: { _id: '$paymentMethod', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
  ]);

  const daysSpan = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const averageDailySpend = Number((currentTotals.expense / daysSpan).toFixed(2));
  const savingsRate =
    currentTotals.income > 0 ? Number(((currentTotals.savings / currentTotals.income) * 100).toFixed(1)) : 0;

  return {
    dateRange: { range: resolvedRange, start, end },
    summary: {
      ...currentTotals,
      savingsRate,
      averageDailySpend,
      incomeChange: percentChange(currentTotals.income, prevTotals.income),
      expenseChange: percentChange(currentTotals.expense, prevTotals.expense),
      savingsChange: percentChange(currentTotals.savings, prevTotals.savings),
    },
    monthlySeries,
    expenseByCategory,
    incomeByCategory,
    highestSpendingCategories: expenseByCategory.slice(0, 6),
    dailyTrends,
    weeklyTrends,
    paymentMethods: paymentMethodAgg.map((p) => ({
      method: p._id,
      total: Number(p.total.toFixed(2)),
      count: p.count,
    })),
  };
};

module.exports = { getDashboardData, getAnalyticsOverview, getTotalsForRange, getCategoryBreakdown };
