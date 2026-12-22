const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { transactionRules, mongoIdParam, dateQueryRules } = require('../utils/validators');
const {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');

const router = express.Router();

router.use(protect);

router.get('/', dateQueryRules, validate, getTransactions);
router.get('/:id', mongoIdParam('id'), validate, getTransactionById);
router.post('/', transactionRules, validate, createTransaction);
router.put('/:id', mongoIdParam('id'), transactionRules, validate, updateTransaction);
router.delete('/:id', mongoIdParam('id'), validate, deleteTransaction);

module.exports = router;
