const RecurringTransaction = require('../models/RecurringTransaction');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { advanceDateByFrequency, toDateKey } = require('../utils/dateRange');
const { createNotification } = require('./notificationService');
const { evaluateBudgetAlertsForDate } = require('./budgetService');

const MAX_CATCHUP_OCCURRENCES = 24;

const processRecurringForRule = async (rule, now = new Date()) => {
  let created = 0;
  let iterations = 0;

  while (
    rule.status === 'active' &&
    rule.nextRunDate <= now &&
    iterations < MAX_CATCHUP_OCCURRENCES
  ) {
    iterations += 1;

    if (rule.endDate && rule.nextRunDate > rule.endDate) {
      rule.status = 'completed';
      break;
    }

    const occurrenceDate = new Date(rule.nextRunDate);
    const occurrenceKey = toDateKey(occurrenceDate);

    try {
      await Transaction.create({
        user: rule.user,
        type: rule.type,
        amount: rule.amount,
        category: rule.category,
        description: rule.description,
        date: occurrenceDate,
        paymentMethod: rule.paymentMethod,
        notes: rule.notes ? `${rule.notes} (Auto-generated recurring)` : 'Auto-generated from recurring schedule',
        recurringId: rule._id,
        occurrenceKey,
      });

      created += 1;
      rule.generatedCount = (rule.generatedCount || 0) + 1;
      rule.lastRunDate = occurrenceDate;

      const user = await User.findById(rule.user).select('currency notificationPreferences').lean();
      if (user?.notificationPreferences?.recurringGenerated !== false) {
        await createNotification({
          userId: rule.user,
          type: 'recurring_generated',
          title: `Recurring ${rule.type} recorded`,
          message: `"${rule.description}" (${user?.currency || 'INR'} ${rule.amount}) was automatically added for ${occurrenceKey}.`,
          dedupeKey: `recurring:${rule._id}:${occurrenceKey}`,
          metadata: { recurringId: rule._id, occurrenceKey, amount: rule.amount, type: rule.type },
        });
      }

      if (rule.type === 'expense') {
        await evaluateBudgetAlertsForDate(rule.user, occurrenceDate);
      }
    } catch (err) {
      // Unique partial index protects against duplicate transaction generation
      if (err.code !== 11000) {
        console.error(`[Recurring] Failed rule ${rule._id} on ${occurrenceKey}:`, err.message);
        break;
      }
    }

    const nextDate = advanceDateByFrequency(occurrenceDate, rule.frequency);
    rule.nextRunDate = nextDate;
    if (rule.endDate && nextDate > rule.endDate) {
      rule.status = 'completed';
    }
  }

  await rule.save();
  return created;
};

const processDueRecurringTransactions = async (userId = null) => {
  const now = new Date();
  const query = {
    status: 'active',
    nextRunDate: { $lte: now },
  };
  if (userId) query.user = userId;

  const dueRules = await RecurringTransaction.find(query);
  let totalGenerated = 0;
  let rulesProcessed = 0;

  for (const rule of dueRules) {
    const count = await processRecurringForRule(rule, now);
    totalGenerated += count;
    rulesProcessed += 1;
  }

  return { rulesProcessed, totalGenerated };
};

module.exports = { processDueRecurringTransactions, processRecurringForRule };
