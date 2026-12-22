const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { dateQueryRules } = require('../utils/validators');
const { getDashboard, getOverview } = require('../controllers/analyticsController');

const router = express.Router();

router.use(protect);

router.get('/dashboard', dateQueryRules, validate, getDashboard);
router.get('/overview', dateQueryRules, validate, getOverview);

module.exports = router;
