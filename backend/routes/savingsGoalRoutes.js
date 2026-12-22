const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { goalRules, contributionRules, mongoIdParam } = require('../utils/validators');
const {
  getGoals,
  createGoal,
  updateGoal,
  addContribution,
  deleteGoal,
} = require('../controllers/savingsGoalController');

const router = express.Router();

router.use(protect);

router.get('/', getGoals);
router.post('/', goalRules, validate, createGoal);
router.put('/:id', mongoIdParam('id'), goalRules, validate, updateGoal);
router.post('/:id/contribute', mongoIdParam('id'), contributionRules, validate, addContribution);
router.delete('/:id', mongoIdParam('id'), validate, deleteGoal);

module.exports = router;
