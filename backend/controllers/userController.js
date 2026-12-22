const User = require('../models/User');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const SavingsGoal = require('../models/SavingsGoal');
const RecurringTransaction = require('../models/RecurringTransaction');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { signToken } = require('../middleware/auth');

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: { user: req.user } });
});

const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, email, avatar, currency, theme, notificationPreferences } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) return next(new AppError('User not found.', 404));

  if (email && email.toLowerCase() !== user.email) {
    const taken = await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } });
    if (taken) return next(new AppError('That email is already in use by another account.', 409));
    user.email = email.toLowerCase();
  }

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar || '';
  if (currency !== undefined) user.currency = currency;
  if (theme !== undefined) user.theme = theme;
  if (notificationPreferences !== undefined) {
    user.notificationPreferences = {
      ...user.notificationPreferences.toObject(),
      ...notificationPreferences,
    };
  }

  await user.save();

  return sendSuccess(res, {
    message: 'Profile settings updated.',
    data: { user },
  });
});

const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (currentPassword === newPassword) {
    return next(new AppError('New password must be different from current password.', 400));
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.matchPassword(currentPassword))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  await user.save();

  const token = signToken(user._id);

  return sendSuccess(res, {
    message: 'Password updated successfully.',
    data: { token, user },
  });
});

const deleteAccount = asyncHandler(async (req, res, next) => {
  const { password } = req.body;
  if (!password) {
    return next(new AppError('Please confirm your password to delete your account.', 400));
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return next(new AppError('Incorrect password confirmation.', 401));
  }

  const userId = user._id;
  await Promise.all([
    Transaction.deleteMany({ user: userId }),
    Category.deleteMany({ user: userId }),
    Budget.deleteMany({ user: userId }),
    SavingsGoal.deleteMany({ user: userId }),
    RecurringTransaction.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    User.findByIdAndDelete(userId),
  ]);

  return sendSuccess(res, { message: 'Account and all associated data permanently deleted.' });
});

module.exports = { getProfile, updateProfile, changePassword, deleteAccount };
