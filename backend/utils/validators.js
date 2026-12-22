const { body, param, query } = require('express-validator');

const PAYMENT_METHODS = ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Bank Transfer'];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'SGD', 'AED'];
const THEMES = ['dark', 'light', 'system'];
const FREQUENCIES = ['weekly', 'monthly', 'yearly'];

const mongoIdParam = (name = 'id') => param(name).isMongoId().withMessage(`Invalid ${name} identifier`);

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
  body('email').trim().isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
  body('currency').optional().isIn(CURRENCIES).withMessage('Unsupported currency'),
];

const loginRules = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
];

const forgotPasswordRules = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
];

const resetPasswordRules = [
  param('token').isLength({ min: 20, max: 200 }).withMessage('Invalid reset token'),
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
];

const updateProfileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
  body('email').optional().trim().isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
  body('currency').optional().isIn(CURRENCIES).withMessage('Unsupported currency'),
  body('theme').optional().isIn(THEMES).withMessage('Invalid theme selection'),
  body('avatar')
    .optional({ nullable: true })
    .custom((value) => {
      if (!value) return true;
      if (typeof value !== 'string') throw new Error('Avatar must be a string');
      const isHttpsUrl = /^https:\/\/[^\s]+$/i.test(value) && value.length <= 500;
      const isSafeDataUri = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(value);
      if (isSafeDataUri && value.length > 2_200_000) {
        throw new Error('Avatar image must be smaller than 1.5 MB');
      }
      if (!isHttpsUrl && !isSafeDataUri) {
        throw new Error('Avatar must be a valid HTTPS URL or PNG/JPEG/WEBP image');
      }
      return true;
    }),
  body('notificationPreferences').optional().isObject(),
  body('notificationPreferences.budgetWarning').optional().isBoolean(),
  body('notificationPreferences.budgetExceeded').optional().isBoolean(),
  body('notificationPreferences.recurringGenerated').optional().isBoolean(),
  body('notificationPreferences.goalAchieved').optional().isBoolean(),
  body('notificationPreferences.warningThresholdPercent').optional().isInt({ min: 50, max: 99 }),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('New password must contain at least one letter')
    .matches(/\d/)
    .withMessage('New password must contain at least one number'),
];

const categoryRules = [
  body('name').trim().isLength({ min: 1, max: 40 }).withMessage('Category name must be between 1 and 40 characters'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('icon').optional().trim().isLength({ min: 1, max: 40 }),
  body('color')
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color must be a valid hex code'),
  body('description').optional().trim().isLength({ max: 160 }),
];

const transactionRules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0, max: 1_000_000_000 }).withMessage('Amount must be greater than 0'),
  body('category').isMongoId().withMessage('Please select a valid category'),
  body('description').trim().isLength({ min: 1, max: 120 }).withMessage('Description is required (max 120 chars)'),
  body('date').isISO8601().withMessage('Please provide a valid date'),
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 500 }).withMessage('Notes max 500 characters'),
];

const budgetRules = [
  body('category').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid category'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  body('year').isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000 and 2100'),
  body('limitAmount').isFloat({ gt: 0, max: 1_000_000_000 }).withMessage('Budget limit must be greater than 0'),
  body('alertThreshold').optional().isInt({ min: 50, max: 99 }).withMessage('Alert threshold must be between 50% and 99%'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 300 }),
];

const goalRules = [
  body('name').trim().isLength({ min: 1, max: 80 }).withMessage('Goal name is required (max 80 chars)'),
  body('targetAmount').isFloat({ gt: 0, max: 1_000_000_000 }).withMessage('Target amount must be greater than 0'),
  body('currentAmount').optional().isFloat({ min: 0, max: 1_000_000_000 }).withMessage('Current amount must be 0 or higher'),
  body('targetDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid target date'),
  body('color').optional().matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/),
  body('icon').optional().trim().isLength({ min: 1, max: 40 }),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 300 }),
];

const contributionRules = [
  body('amount').isFloat({ gt: 0, max: 1_000_000_000 }).withMessage('Contribution amount must be greater than 0'),
  body('note').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('date').optional().isISO8601(),
  body('recordTransaction').optional().isBoolean(),
  body('paymentMethod').optional().isIn(PAYMENT_METHODS),
];

const recurringRules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0, max: 1_000_000_000 }).withMessage('Amount must be greater than 0'),
  body('category').isMongoId().withMessage('Please select a valid category'),
  body('description').trim().isLength({ min: 1, max: 120 }).withMessage('Description is required'),
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
  body('frequency').isIn(FREQUENCIES).withMessage('Frequency must be weekly, monthly, or yearly'),
  body('startDate').isISO8601().withMessage('Start date is required'),
  body('endDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid end date'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 500 }),
];

const dateQueryRules = [
  query('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid startDate'),
  query('endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid endDate'),
];

module.exports = {
  PAYMENT_METHODS,
  CURRENCIES,
  THEMES,
  FREQUENCIES,
  mongoIdParam,
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  updateProfileRules,
  changePasswordRules,
  categoryRules,
  transactionRules,
  budgetRules,
  goalRules,
  contributionRules,
  recurringRules,
  dateQueryRules,
};
