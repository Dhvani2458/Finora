const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateProfileRules, changePasswordRules } = require('../utils/validators');
const { getProfile, updateProfile, changePassword, deleteAccount } = require('../controllers/userController');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfileRules, validate, updateProfile);
router.put('/change-password', changePasswordRules, validate, changePassword);
router.delete('/account', deleteAccount);

module.exports = router;
