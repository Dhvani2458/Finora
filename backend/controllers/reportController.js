const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const asyncHandler = require('../utils/asyncHandler');
const { getDateRange } = require('../utils/dateRange');
const { buildCsv } = require('../utils/csvBuilder');
const { getTotalsForRange, getCategoryBreakdown } = require('../services/analyticsService');
const { streamFinancialReportPdf } = require('../services/pdfService');

const buildExportFilter = (userId, query) => {
  const { range = 'year', startDate, endDate, type, category, paymentMethod } = query;
  const dateRange = getDateRange(range, startDate, endDate);
  const filter = {
    user: userId,
    date: { $gte: dateRange.start, $lte: dateRange.end },
  };
  if (type === 'income' || type === 'expense') filter.type = type;
  if (category && mongoose.Types.ObjectId.isValid(category)) filter.category = category;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  return { filter, dateRange };
};

const exportCsv = asyncHandler(async (req, res) => {
  const { filter } = buildExportFilter(req.user._id, req.query);
  const transactions = await Transaction.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .populate('category', 'name')
    .lean();

  const headers = [
    { label: 'Date', accessor: (r) => new Date(r.date).toISOString().slice(0, 10) },
    { label: 'Type', accessor: (r) => (r.type === 'income' ? 'Income' : 'Expense') },
    { label: 'Description', accessor: 'description' },
    { label: 'Category', accessor: (r) => r.category?.name || 'Uncategorized' },
    { label: 'Payment Method', accessor: 'paymentMethod' },
    { label: `Amount (${req.user.currency})`, accessor: (r) => Number(r.amount).toFixed(2) },
    { label: 'Notes', accessor: (r) => r.notes || '' },
  ];

  const csv = buildCsv(headers, transactions);
  const fileDate = new Date().toISOString().slice(0, 10);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="finora-transactions-${fileDate}.csv"`);
  return res.status(200).send(`\uFEFF${csv}`);
});

const exportPdf = asyncHandler(async (req, res) => {
  const { filter, dateRange } = buildExportFilter(req.user._id, req.query);
  const objectUserId = new mongoose.Types.ObjectId(req.user._id);

  const [summary, categoryBreakdown, transactions] = await Promise.all([
    getTotalsForRange(objectUserId, dateRange.start, dateRange.end),
    getCategoryBreakdown(objectUserId, dateRange.start, dateRange.end, 'expense'),
    Transaction.find(filter).sort({ date: -1, createdAt: -1 }).populate('category', 'name').lean(),
  ]);

  streamFinancialReportPdf(res, {
    user: req.user,
    dateRange,
    summary,
    categoryBreakdown,
    transactions,
  });
});

module.exports = { exportCsv, exportPdf };
