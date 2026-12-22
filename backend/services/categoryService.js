const Category = require('../models/Category');
const DEFAULT_CATEGORIES = require('../config/defaultCategories');

const seedDefaultCategories = async (userId) => {
  const docs = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    user: userId,
    isDefault: true,
  }));

  try {
    await Category.insertMany(docs, { ordered: false });
  } catch (err) {
    // Ignore duplicate key errors if seeding is retried
    if (err.code !== 11000 && !err.writeErrors) {
      throw err;
    }
  }
};

module.exports = { seedDefaultCategories };
