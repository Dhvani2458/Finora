const mongoose = require('mongoose');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const RecurringTransaction = require('../models/RecurringTransaction');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getCategories = asyncHandler(async (req, res) => {
  const { type, startDate, endDate } = req.query;
  const filter = { user: req.user._id };
  if (type === 'income' || type === 'expense') filter.type = type;

  const categories = await Category.find(filter).sort({ type: 1, isDefault: -1, name: 1 }).lean();

  const txMatch = { user: new mongoose.Types.ObjectId(req.user._id) };
  if (startDate || endDate) {
    txMatch.date = {};
    if (startDate) txMatch.date.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      txMatch.date.$lte = end;
    }
  }

  const stats = await Transaction.aggregate([
    { $match: txMatch },
    { $group: { _id: '$category', totalAmount: { $sum: '$amount' }, transactionCount: { $sum: 1 } } },
  ]);

  const statsMap = new Map(stats.map((s) => [s._id.toString(), s]));

  const data = categories.map((cat) => {
    const stat = statsMap.get(cat._id.toString());
    return {
      ...cat,
      totalAmount: Number((stat?.totalAmount || 0).toFixed(2)),
      transactionCount: stat?.transactionCount || 0,
    };
  });

  return sendSuccess(res, { data: { categories: data } });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, type, icon, color, description } = req.body;
  const category = await Category.create({
    user: req.user._id,
    name,
    type,
    icon: icon || 'Tag',
    color: color || (type === 'income' ? '#10B981' : '#7C3AED'),
    description: description || '',
    isDefault: false,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created.',
    data: { category: { ...category.toObject(), totalAmount: 0, transactionCount: 0 } },
  });
});

const updateCategory = asyncHandler(async (req, res, next) => {
  const { name, icon, color, description } = req.body;
  const category = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!category) return next(new AppError('Category not found.', 404));

  if (name !== undefined) category.name = name;
  if (icon !== undefined) category.icon = icon;
  if (color !== undefined) category.color = color;
  if (description !== undefined) category.description = description;

  await category.save();

  return sendSuccess(res, {
    message: 'Category updated.',
    data: { category },
  });
});

const deleteCategory = asyncHandler(async (req, res, next) => {
  const { reassignTo } = req.query;
  const category = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!category) return next(new AppError('Category not found.', 404));

  const [txCount, recCount] = await Promise.all([
    Transaction.countDocuments({ user: req.user._id, category: category._id }),
    RecurringTransaction.countDocuments({ user: req.user._id, category: category._id }),
  ]);

  if ((txCount > 0 || recCount > 0) && !reassignTo) {
    return next(
      new AppError(
        `This category is used by ${txCount} transaction(s) and ${recCount} recurring rule(s). Please choose a replacement category before deleting.`,
        409
      )
    );
  }

  if (reassignTo) {
    if (!mongoose.Types.ObjectId.isValid(reassignTo) || reassignTo === category._id.toString()) {
      return next(new AppError('Invalid reassignment category.', 400));
    }
    const target = await Category.findOne({ _id: reassignTo, user: req.user._id, type: category.type });
    if (!target) {
      return next(new AppError('Replacement category not found or type mismatch.', 400));
    }
    await Promise.all([
      Transaction.updateMany({ user: req.user._id, category: category._id }, { $set: { category: target._id } }),
      RecurringTransaction.updateMany({ user: req.user._id, category: category._id }, { $set: { category: target._id } }),
    ]);
  }

  await Budget.deleteMany({ user: req.user._id, category: category._id });
  await Category.findByIdAndDelete(category._id);

  return sendSuccess(res, { message: 'Category deleted successfully.' });
});

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
