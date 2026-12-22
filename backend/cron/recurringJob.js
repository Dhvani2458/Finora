const cron = require('node-cron');
const { processDueRecurringTransactions } = require('../services/recurringService');

let scheduledTask = null;

const startRecurringScheduler = () => {
  const schedule = process.env.RECURRING_CRON_SCHEDULE || '0 * * * *';

  if (!cron.validate(schedule)) {
    console.warn(`[Cron] Invalid RECURRING_CRON_SCHEDULE "${schedule}". Falling back to hourly.`);
  }

  const activeSchedule = cron.validate(schedule) ? schedule : '0 * * * *';

  scheduledTask = cron.schedule(activeSchedule, async () => {
    try {
      const result = await processDueRecurringTransactions();
      if (result.totalGenerated > 0) {
        console.log(
          `[Cron] Processed ${result.rulesProcessed} recurring rule(s), generated ${result.totalGenerated} transaction(s).`
        );
      }
    } catch (err) {
      console.error('[Cron] Recurring transaction job failed:', err.message);
    }
  });

  // Safe startup catch-up run
  processDueRecurringTransactions()
    .then((result) => {
      if (result.totalGenerated > 0) {
        console.log(`[Cron] Startup catch-up generated ${result.totalGenerated} recurring transaction(s).`);
      }
    })
    .catch((err) => console.error('[Cron] Startup catch-up failed:', err.message));

  console.log(`[Cron] Recurring transaction scheduler active (${activeSchedule})`);
  return scheduledTask;
};

const stopRecurringScheduler = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
};

module.exports = { startRecurringScheduler, stopRecurringScheduler };
