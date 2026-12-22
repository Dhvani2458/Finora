const SavingsGoal = require('../models/SavingsGoal');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { createNotification } = require('../services/notificationService');

const decorateGoal = (goalDoc) => {
  const g = typeof goalDoc.toObject === 'function' ? goalDoc.toObject() : goalDoc;
  const percentage =
    g.targetAmount > 0 ? Math.min(100, Number(((g.currentAmount / g.targetAmount) * 100).toFixed(1))) : 0;
  const remainingAmount = Math.max(0, Number((g.targetAmount - g.currentAmount).toFixed(2)));
  let daysLeft = null;
  if (g.targetDate) {
    const diff = new Date(g.targetDate).getTime() - Date.now();
    daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
  }
  return { ...g, percentage, remainingAmount, daysLeft };
};

const getGoals = asyncHandler(async (req, res) => {
  const goals = await SavingsGoal.find({ user: req.user._id }).sort({ status: 1, createdAt: -1 });
  const decorated = goals.map(decorateGoal);

  const totalTarget = Number(decorated.reduce((s, g) => s + g.targetAmount, 0).toFixed(2));
  const totalSaved = Number(decorated.reduce((s, g) => s + g.currentAmount, 0).toFixed(2));

  return sendSuccess(res, {
    data: {
      goals: decorated,
      summary: {
        totalGoals: decorated.length,
        activeGoals: decorated.filter((g) => g.status === 'active').length,
        completedGoals: decorated.filter((g) => g.status === 'completed').length,
        totalTarget,
        totalSaved,
        overallProgress: totalTarget > 0 ? Math.min(100, Number(((totalSaved / totalTarget) * 100).toFixed(1))) : 0,
      },
    },
  });
});

const createGoal = asyncHandler(async (req, res) => {
  const { name, targetAmount, currentAmount = 0, targetDate, color, icon, notes } = req.body;
  const initialAmount = Number(currentAmount) || 0;

  const goal = await SavingsGoal.create({
    user: req.user._id,
    name,
    targetAmount: Number(targetAmount),
    currentAmount: initialAmount,
    targetDate: targetDate ? new Date(targetDate) : null,
    color: color || '#8B5CF6',
    icon: icon || 'Target',
    notes: notes || '',
    contributions: initialAmount > 0 ? [{ amount: initialAmount, note: 'Initial savings deposit', date: new Date() }] : [],
  });

  if (goal.status === 'completed' && req.user.notificationPreferences?.goalAchieved !== false) {
    await createNotification({
      userId: req.user._id,
      type: 'goal_achieved',
      title: `Goal achieved: ${goal.name}`,
      message: `Congratulations! You reached your target of ${req.user.currency} ${goal.targetAmount}.`,
      dedupeKey: `goal_achieved:${goal._id}`,
      metadata: { goalId: goal._id },
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Savings goal created.',
    data: { goal: decorateGoal(goal) },
  });
});

const updateGoal = asyncHandler(async (req, res, next) => {
  const goal = await SavingsGoal.findOne({ _id: req.params.id, user: req.user._id });
  if (!goal) return next(new AppError('Savings goal not found.', 404));

  const wasCompleted = goal.status === 'completed';
  const { name, targetAmount, currentAmount, targetDate, color, icon, notes } = req.body;

  if (name !== undefined) goal.name = name;
  if (targetAmount !== undefined) goal.targetAmount = Number(targetAmount);
  if (currentAmount !== undefined) goal.currentAmount = Number(currentAmount);
  if (targetDate !== undefined) goal.targetDate = targetDate ? new Date(targetDate) : null;
  if (color !== undefined) goal.color = color;
  if (icon !== undefined) goal.icon = icon;
  if (notes !== undefined) goal.notes = notes || '';

  await goal.save();

  if (!wasCompleted && goal.status === 'completed' && req.user.notificationPreferences?.goalAchieved !== false) {
    await createNotification({
      userId: req.user._id,
      type: 'goal_achieved',
      title: `Goal achieved: ${goal.name}`,
      message: `Congratulations! You completed your "${goal.name}" savings goal!`,
      dedupeKey: `goal_achieved:${goal._id}`,
      metadata: { goalId: goal._id },
    });
  }

  return sendSuccess(res, {
    message: 'Savings goal updated.',
    data: { goal: decorateGoal(goal) },
  });
});

const addContribution = asyncHandler(async (req, res, next) => {
  const goal = await SavingsGoal.findOne({ _id: req.params.id, user: req.user._id });
  if (!goal) return next(new AppError('Savings goal not found.', 404));

  const { amount, note, date, recordTransaction = false, paymentMethod = 'Bank Transfer' } = req.body;
  const contribAmount = Number(amount);
  const contribDate = date ? new Date(date) : new Date();
  const wasCompleted = goal.status === 'completed';

  goal.currentAmount = Number((goal.currentAmount + contribAmount).toFixed(2));
  goal.contributions.push({
    amount: contribAmount,
    note: note || 'Savings contribution',
    date: contribDate,
  });

  await goal.save();

  if (recordTransaction) {
    let savingsCategory = await Category.findOne({
      user: req.user._id,
      type: 'expense',
      name: /savings/i,
    });
    if (!savingsCategory) {
      savingsCategory = await Category.create({
        user: req.user._id,
        name: 'Savings Transfer',
        type: 'expense',
        icon: 'PiggyBank',
        color: '#22C55E',
        isDefault: true,
      });
    }
    await Transaction.create({
      user: req.user._id,
      type: 'expense',
      amount: contribAmount,
      category: savingsCategory._id,
      description: `Savings Goal: ${goal.name}`,
      date: contribDate,
      paymentMethod,
      notes: note || 'Contribution to savings goal',
    });
  }

  if (!wasCompleted && goal.status === 'completed' && req.user.notificationPreferences?.goalAchieved !== false) {
    await createNotification({
      userId: req.user._id,
      type: 'goal_achieved',
      title: `Goal achieved: ${goal.name}`,
      message: `Congratulations! You reached 100% of your "${goal.name}" target (${req.user.currency} ${goal.targetAmount}).`,
      dedupeKey: `goal_achieved:${goal._id}`,
      metadata: { goalId: goal._id },
    });
  }

  return sendSuccess(res, {
    message:
      goal.status === 'completed' && !wasCompleted
        ? 'Contribution added and goal achieved!'
        : 'Contribution added successfully.',
    data: { goal: decorateGoal(goal) },
  });
});

const deleteGoal = asyncHandler(async (req, res, next) => {
  const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!goal) return next(new AppError('Savings goal not found.', 404));

  return sendSuccess(res, { message: 'Savings goal deleted.' });
});

module.exports = { getGoals, createGoal, updateGoal, addContribution, deleteGoal };
