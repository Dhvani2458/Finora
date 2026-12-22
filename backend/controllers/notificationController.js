const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly, limit = 50 } = req.query;
  const filter = { user: req.user._id };
  if (unreadOnly === 'true') filter.isRead = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Math.max(1, parseInt(limit, 10) || 50)))
      .lean(),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, {
    data: { notifications, unreadCount },
  });
});

const markAsRead = asyncHandler(async (req, res, next) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) return next(new AppError('Notification not found.', 404));

  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });

  return sendSuccess(res, {
    message: 'Notification marked as read.',
    data: { notification, unreadCount },
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });
  return sendSuccess(res, {
    message: 'All notifications marked as read.',
    data: { unreadCount: 0 },
  });
});

const deleteNotification = asyncHandler(async (req, res, next) => {
  const deleted = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) return next(new AppError('Notification not found.', 404));

  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });

  return sendSuccess(res, {
    message: 'Notification deleted.',
    data: { unreadCount },
  });
});

const clearReadNotifications = asyncHandler(async (req, res) => {
  const result = await Notification.deleteMany({ user: req.user._id, isRead: true });
  return sendSuccess(res, {
    message: `Cleared ${result.deletedCount} read notification(s).`,
    data: { deletedCount: result.deletedCount },
  });
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
};
