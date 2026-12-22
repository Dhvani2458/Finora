const Notification = require('../models/Notification');

const createNotification = async ({ userId, type, title, message, dedupeKey = undefined, metadata = {} }) => {
  try {
    const doc = {
      user: userId,
      type,
      title,
      message,
      metadata,
    };
    if (dedupeKey) {
      doc.dedupeKey = dedupeKey;
      const existing = await Notification.findOne({ user: userId, dedupeKey }).lean();
      if (existing) return existing;
    }
    return await Notification.create(doc);
  } catch (err) {
    // Ignore duplicate notification race conditions
    if (err.code === 11000) return null;
    throw err;
  }
};

module.exports = { createNotification };
