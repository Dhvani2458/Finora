const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { dateQueryRules } = require('../utils/validators');
const { exportCsv, exportPdf } = require('../controllers/reportController');

const router = express.Router();

router.use(protect);

router.get('/export/csv', dateQueryRules, validate, exportCsv);
router.get('/export/pdf', dateQueryRules, validate, exportPdf);

module.exports = router;
