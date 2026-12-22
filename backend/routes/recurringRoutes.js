const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { recurringRules, mongoIdParam } = require('../utils/validators');
const {
  getRecurring,
  createRecurring,
  updateRecurring,
  toggleRecurringStatus,
  processDueNow,
  deleteRecurring,
} = require('../controllers/recurringController');

const router = express.Router();

router.use(protect);

router.get('/', getRecurring);
router.post('/', recurringRules, validate, createRecurring);
router.post('/process', processDueNow);
router.put('/:id', mongoIdParam('id'), recurringRules, validate, updateRecurring);
router.patch('/:id/toggle', mongoIdParam('id'), validate, toggleRecurringStatus);
router.delete('/:id', mongoIdParam('id'), validate, deleteRecurring);

module.exports = router;
