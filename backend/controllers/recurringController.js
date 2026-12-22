const RecurringTransaction = require('../models/RecurringTransaction');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { processDueRecurringTransactions, processRecurringForRule } = require('../services/recurringService');

const getRecurring = asyncHandler(async (req, res) => {
  const rules = await RecurringTransaction.find({ user: req.user._id })
    .populate('category', 'name icon color type')
    .sort({ status: 1, nextRunDate: 1 })
    .lean();

  return sendSuccess(res, {
    data: {
      rules,
      summary: {
        total: rules.length,
        active: rules.filter((r) => r.status === 'active').length,
        paused: rules.filter((r) => r.status === 'paused').length,
        completed: rules.filter((r) => r.status === 'completed').length,
        monthlyIncome: Number(
          rules
            .filter((r) => r.status === 'active' && r.type === 'income')
            .reduce((s, r) => s + (r.frequency === 'weekly' ? r.amount * 4.33 : r.frequency === 'yearly' ? r.amount / 12 : r.amount), 0)
            .toFixed(2)
        ),
        monthlyExpense: Number(
          rules
            .filter((r) => r.status === 'active' && r.type === 'expense')
            .reduce((s, r) => s + (r.frequency === 'weekly' ? r.amount * 4.33 : r.frequency === 'yearly' ? r.amount / 12 : r.amount), 0)
            .toFixed(2)
        ),
      },
    },
  });
});

const createRecurring = asyncHandler(async (req, res, next) => {
  const { type, amount, category: categoryId, description, paymentMethod, frequency, startDate, endDate, notes } =
    req.body;

  const category = await Category.findOne({ _id: categoryId, user: req.user._id });
  if (!category) return next(new AppError('Selected category does not exist.', 404));
  if (category.type !== type) {
    return next(new AppError(`Category "${category.name}" is a ${category.type} category.`, 400));
  }

  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  if (end && end < start) {
    return next(new AppError('End date must be on or after the start date.', 400));
  }

  const rule = await RecurringTransaction.create({
    user: req.user._id,
    type,
    amount: Number(amount),
    category: category._id,
    description,
    paymentMethod,
    frequency,
    startDate: start,
    endDate: end,
    nextRunDate: start,
    status: 'active',
    notes: notes || '',
  });

  // Immediately generate due occurrences if startDate <= now
  let generatedNow = 0;
  if (start <= new Date()) {
    generatedNow = await processRecurringForRule(rule, new Date());
  }

  const populated = await RecurringTransaction.findById(rule._id).populate('category', 'name icon color type');

  return sendSuccess(res, {
    statusCode: 201,
    message:
      generatedNow > 0
        ? `Recurring rule created and ${generatedNow} due transaction(s) recorded.`
        : 'Recurring rule created successfully.',
    data: { rule: populated, generatedNow },
  });
});

const updateRecurring = asyncHandler(async (req, res, next) => {
  const rule = await RecurringTransaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!rule) return next(new AppError('Recurring rule not found.', 404));

  const { type, amount, category: categoryId, description, paymentMethod, frequency, startDate, endDate, notes } =
    req.body;

  const category = await Category.findOne({ _id: categoryId, user: req.user._id });
  if (!category) return next(new AppError('Selected category does not exist.', 404));
  if (category.type !== type) {
    return next(new AppError(`Category "${category.name}" is a ${category.type} category.`, 400));
  }

  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  if (end && end < start) {
    return next(new AppError('End date must be on or after the start date.', 400));
  }

  rule.type = type;
  rule.amount = Number(amount);
  rule.category = category._id;
  rule.description = description;
  rule.paymentMethod = paymentMethod;
  rule.frequency = frequency;
  rule.startDate = start;
  rule.endDate = end;
  rule.notes = notes || '';
  if (rule.nextRunDate < start) rule.nextRunDate = start;
  if (rule.status === 'completed' && (!end || rule.nextRunDate <= end)) {
    rule.status = 'active';
  }

  await rule.save();

  const populated = await RecurringTransaction.findById(rule._id).populate('category', 'name icon color type');

  return sendSuccess(res, {
    message: 'Recurring rule updated.',
    data: { rule: populated },
  });
});

const toggleRecurringStatus = asyncHandler(async (req, res, next) => {
  const rule = await RecurringTransaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!rule) return next(new AppError('Recurring rule not found.', 404));

  if (rule.status === 'completed') {
    return next(new AppError('Completed recurring rules cannot be toggled. Extend the end date to reactivate.', 400));
  }

  rule.status = rule.status === 'active' ? 'paused' : 'active';
  await rule.save();

  const populated = await RecurringTransaction.findById(rule._id).populate('category', 'name icon color type');

  return sendSuccess(res, {
    message: `Recurring rule ${rule.status === 'active' ? 'resumed' : 'paused'}.`,
    data: { rule: populated },
  });
});

const processDueNow = asyncHandler(async (req, res) => {
  const result = await processDueRecurringTransactions(req.user._id);
  return sendSuccess(res, {
    message:
      result.totalGenerated > 0
        ? `Generated ${result.totalGenerated} due transaction(s).`
        : 'All recurring transactions are already up to date.',
    data: result,
  });
});

const deleteRecurring = asyncHandler(async (req, res, next) => {
  const rule = await RecurringTransaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!rule) return next(new AppError('Recurring rule not found.', 404));

  return sendSuccess(res, { message: 'Recurring rule deleted. Previously generated transactions remain intact.' });
});

module.exports = {
  getRecurring,
  createRecurring,
  updateRecurring,
  toggleRecurringStatus,
  processDueNow,
  deleteRecurring,
};
