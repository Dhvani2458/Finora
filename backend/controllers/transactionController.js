const Transaction = require('../models/Transaction');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { evaluateBudgetAlertsForDate } = require('../services/budgetService');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getTransactions = asyncHandler(async (req, res) => {
  const {
    search,
    type,
    category,
    paymentMethod,
    startDate,
    endDate,
    sortBy = 'date',
    sortOrder = 'desc',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { user: req.user._id };

  if (type === 'income' || type === 'expense') filter.type = type;
  if (category) filter.category = category;
  if (paymentMethod) filter.paymentMethod = paymentMethod;

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      filter.date.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  if (search && search.trim()) {
    const safePattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ description: safePattern }, { notes: safePattern }];
  }

  const allowedSort = { date: 'date', amount: 'amount', createdAt: 'createdAt' };
  const sortField = allowedSort[sortBy] || 'date';
  const dir = sortOrder === 'asc' ? 1 : -1;
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (safePage - 1) * safeLimit;

  const [transactions, total, summaryAgg] = await Promise.all([
    Transaction.find(filter)
      .sort({ [sortField]: dir, createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('category', 'name icon color type')
      .lean(),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
  ]);

  const filteredIncome = summaryAgg.find((s) => s._id === 'income')?.total || 0;
  const filteredExpense = summaryAgg.find((s) => s._id === 'expense')?.total || 0;

  return sendSuccess(res, {
    data: {
      transactions,
      summary: {
        income: Number(filteredIncome.toFixed(2)),
        expense: Number(filteredExpense.toFixed(2)),
        net: Number((filteredIncome - filteredExpense).toFixed(2)),
      },
    },
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  });
});

const getTransactionById = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'category',
    'name icon color type'
  );
  if (!transaction) return next(new AppError('Transaction not found.', 404));

  return sendSuccess(res, { data: { transaction } });
});

const createTransaction = asyncHandler(async (req, res, next) => {
  const { type, amount, category: categoryId, description, date, paymentMethod, notes } = req.body;

  const category = await Category.findOne({ _id: categoryId, user: req.user._id });
  if (!category) return next(new AppError('Selected category does not exist.', 404));
  if (category.type !== type) {
    return next(new AppError(`Selected category "${category.name}" is a ${category.type} category.`, 400));
  }

  const transaction = await Transaction.create({
    user: req.user._id,
    type,
    amount: Number(amount),
    category: category._id,
    description,
    date: new Date(date),
    paymentMethod,
    notes: notes || '',
  });

  if (type === 'expense') {
    evaluateBudgetAlertsForDate(req.user._id, transaction.date).catch((err) =>
      console.error('[BudgetAlert]', err.message)
    );
  }

  const populated = await Transaction.findById(transaction._id).populate('category', 'name icon color type');

  return sendSuccess(res, {
    statusCode: 201,
    message: `${type === 'income' ? 'Income' : 'Expense'} added successfully.`,
    data: { transaction: populated },
  });
});

const updateTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!transaction) return next(new AppError('Transaction not found.', 404));

  const { type, amount, category: categoryId, description, date, paymentMethod, notes } = req.body;

  const category = await Category.findOne({ _id: categoryId, user: req.user._id });
  if (!category) return next(new AppError('Selected category does not exist.', 404));
  if (category.type !== type) {
    return next(new AppError(`Selected category "${category.name}" is a ${category.type} category.`, 400));
  }

  transaction.type = type;
  transaction.amount = Number(amount);
  transaction.category = category._id;
  transaction.description = description;
  transaction.date = new Date(date);
  transaction.paymentMethod = paymentMethod;
  transaction.notes = notes || '';

  await transaction.save();

  if (type === 'expense') {
    evaluateBudgetAlertsForDate(req.user._id, transaction.date).catch((err) =>
      console.error('[BudgetAlert]', err.message)
    );
  }

  const populated = await Transaction.findById(transaction._id).populate('category', 'name icon color type');

  return sendSuccess(res, {
    message: 'Transaction updated successfully.',
    data: { transaction: populated },
  });
});

const deleteTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!transaction) return next(new AppError('Transaction not found.', 404));

  return sendSuccess(res, { message: 'Transaction deleted successfully.' });
});

module.exports = {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
