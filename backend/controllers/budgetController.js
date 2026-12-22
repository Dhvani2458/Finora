const Budget = require('../models/Budget');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { enrichBudgets, evaluateBudgetAlertsForDate } = require('../services/budgetService');
const { MONTH_NAMES } = require('../utils/dateRange');

const getBudgets = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = Math.min(12, Math.max(1, parseInt(req.query.month, 10) || now.getMonth() + 1));
  const year = parseInt(req.query.year, 10) || now.getFullYear();

  const rawBudgets = await Budget.find({ user: req.user._id, month, year })
    .populate('category', 'name icon color type')
    .sort({ category: 1, createdAt: -1 });

  const budgets = await enrichBudgets(req.user._id, rawBudgets);

  const overallBudget = budgets.find((b) => !b.category) || null;
  const categoryBudgets = budgets.filter((b) => Boolean(b.category));

  const totalCategoryLimit = Number(
    categoryBudgets.reduce((sum, b) => sum + b.limitAmount, 0).toFixed(2)
  );
  const totalCategorySpent = Number(
    categoryBudgets.reduce((sum, b) => sum + b.spentAmount, 0).toFixed(2)
  );

  return sendSuccess(res, {
    data: {
      month,
      year,
      overallBudget,
      categoryBudgets,
      budgets,
      summary: {
        totalBudgeted: overallBudget ? overallBudget.limitAmount : totalCategoryLimit,
        totalSpent: overallBudget ? overallBudget.spentAmount : totalCategorySpent,
        warningCount: budgets.filter((b) => b.status === 'warning').length,
        exceededCount: budgets.filter((b) => b.status === 'exceeded').length,
      },
    },
  });
});

const getBudgetHistory = asyncHandler(async (req, res) => {
  const rawBudgets = await Budget.find({ user: req.user._id })
    .populate('category', 'name icon color')
    .sort({ year: -1, month: -1, category: 1 })
    .limit(60);

  const enriched = await enrichBudgets(req.user._id, rawBudgets);

  const groupedMap = new Map();
  for (const b of enriched) {
    const key = `${b.year}-${String(b.month).padStart(2, '0')}`;
    if (!groupedMap.has(key)) {
      groupedMap.set(key, {
        key,
        month: b.month,
        year: b.year,
        label: `${MONTH_NAMES[b.month - 1]} ${b.year}`,
        totalLimit: 0,
        totalSpent: 0,
        items: [],
      });
    }
    const group = groupedMap.get(key);
    group.items.push(b);
  }

  const history = Array.from(groupedMap.values())
    .sort((a, b) => (a.key < b.key ? 1 : -1))
    .slice(0, 12)
    .map((group) => {
      const overall = group.items.find((i) => !i.category);
      const cats = group.items.filter((i) => Boolean(i.category));
      const totalLimit = overall ? overall.limitAmount : cats.reduce((s, c) => s + c.limitAmount, 0);
      const totalSpent = overall ? overall.spentAmount : cats.reduce((s, c) => s + c.spentAmount, 0);
      return {
        ...group,
        totalLimit: Number(totalLimit.toFixed(2)),
        totalSpent: Number(totalSpent.toFixed(2)),
        utilization: totalLimit > 0 ? Number(((totalSpent / totalLimit) * 100).toFixed(1)) : 0,
      };
    });

  return sendSuccess(res, { data: { history } });
});

const createBudget = asyncHandler(async (req, res, next) => {
  const { category, month, year, limitAmount, alertThreshold, notes } = req.body;
  let categoryId = null;

  if (category) {
    const cat = await Category.findOne({ _id: category, user: req.user._id, type: 'expense' });
    if (!cat) return next(new AppError('Please choose a valid expense category.', 400));
    categoryId = cat._id;
  }

  const existing = await Budget.findOne({
    user: req.user._id,
    category: categoryId,
    month: Number(month),
    year: Number(year),
  });
  if (existing) {
    return next(
      new AppError(
        categoryId
          ? 'A budget for this category and month already exists.'
          : 'An overall monthly budget already exists for this month.',
        409
      )
    );
  }

  const budget = await Budget.create({
    user: req.user._id,
    category: categoryId,
    month: Number(month),
    year: Number(year),
    limitAmount: Number(limitAmount),
    alertThreshold: Number(alertThreshold) || req.user.notificationPreferences?.warningThresholdPercent || 80,
    notes: notes || '',
  });

  await evaluateBudgetAlertsForDate(req.user._id, new Date(Number(year), Number(month) - 1, 15));

  const populated = await Budget.findById(budget._id).populate('category', 'name icon color type');
  const [enriched] = await enrichBudgets(req.user._id, [populated]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Budget created successfully.',
    data: { budget: enriched },
  });
});

const updateBudget = asyncHandler(async (req, res, next) => {
  const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
  if (!budget) return next(new AppError('Budget not found.', 404));

  const { limitAmount, alertThreshold, notes } = req.body;
  if (limitAmount !== undefined) budget.limitAmount = Number(limitAmount);
  if (alertThreshold !== undefined) budget.alertThreshold = Number(alertThreshold);
  if (notes !== undefined) budget.notes = notes || '';

  await budget.save();

  await evaluateBudgetAlertsForDate(req.user._id, new Date(budget.year, budget.month - 1, 15));

  const populated = await Budget.findById(budget._id).populate('category', 'name icon color type');
  const [enriched] = await enrichBudgets(req.user._id, [populated]);

  return sendSuccess(res, {
    message: 'Budget updated successfully.',
    data: { budget: enriched },
  });
});

const deleteBudget = asyncHandler(async (req, res, next) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!budget) return next(new AppError('Budget not found.', 404));

  return sendSuccess(res, { message: 'Budget deleted successfully.' });
});

module.exports = { getBudgets, getBudgetHistory, createBudget, updateBudget, deleteBudget };
