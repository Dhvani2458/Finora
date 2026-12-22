const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { categoryRules, mongoIdParam, dateQueryRules } = require('../utils/validators');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const router = express.Router();

router.use(protect);

router.get('/', dateQueryRules, validate, getCategories);
router.post('/', categoryRules, validate, createCategory);
router.put('/:id', mongoIdParam('id'), categoryRules, validate, updateCategory);
router.delete('/:id', mongoIdParam('id'), validate, deleteCategory);

module.exports = router;
