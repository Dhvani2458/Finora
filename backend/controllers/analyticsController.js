const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { getDashboardData, getAnalyticsOverview } = require('../services/analyticsService');

const getDashboard = asyncHandler(async (req, res) => {
  const { range = 'month', startDate, endDate } = req.query;
  const data = await getDashboardData(req.user._id, { range, startDate, endDate });
  return sendSuccess(res, { data });
});

const getOverview = asyncHandler(async (req, res) => {
  const { range = 'year', startDate, endDate, months = 12 } = req.query;
  const data = await getAnalyticsOverview(req.user._id, { range, startDate, endDate, months });
  return sendSuccess(res, { data });
});

module.exports = { getDashboard, getOverview };
