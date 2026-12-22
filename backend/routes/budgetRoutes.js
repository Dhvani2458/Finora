const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { budgetRules, mongoIdParam } = require('../utils/validators');
const {
  getBudgets,
  getBudgetHistory,
  createBudget,
  updateBudget,
  deleteBudget,
} = require('../controllers/budgetController');

const router = express.Router();

router.use(protect);

const updateBudgetRules = [
  mongoIdParam('id'),
  body('limitAmount').optional().isFloat({ gt: 0, max: 1_000_000_000 }),
  body('alertThreshold').optional().isInt({ min: 50, max: 99 }),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 300 }),
];

router.get('/', getBudgets);
router.get('/history', getBudgetHistory);
router.post('/', budgetRules, validate, createBudget);
router.put('/:id', updateBudgetRules, validate, updateBudget);
router.delete('/:id', mongoIdParam('id'), validate, deleteBudget);

module.exports = router;
