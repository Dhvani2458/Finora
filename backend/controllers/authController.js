const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { signToken } = require('../middleware/auth');
const { seedDefaultCategories } = require('../services/categoryService');
const { sendEmail, isSmtpConfigured } = require('../utils/sendEmail');

const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, currency } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    currency: currency || 'INR',
  });

  await seedDefaultCategories(user._id);

  const token = signToken(user._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully.',
    data: { token, user },
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user._id);

  return sendSuccess(res, {
    message: 'Signed in successfully.',
    data: { token, user },
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  const genericMessage =
    'If an account exists for that email, a password reset link has been generated.';

  if (!user) {
    return sendSuccess(res, { message: genericMessage });
  }

  const rawToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
  const resetUrl = `${clientUrl}/reset-password/${rawToken}`;

  const emailResult = await sendEmail({
    to: user.email,
    subject: 'Finora — Reset Your Password',
    text: `You requested a password reset for your Finora account. Visit this link within 15 minutes to reset your password:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0B1026;color:#E2E8F0;border-radius:16px;">
        <h2 style="color:#FFFFFF;margin-top:0;">Finora Password Reset</h2>
        <p style="color:#CBD5E1;line-height:1.6;">Click the button below within <strong>15 minutes</strong> to choose a new password for your Finora account.</p>
        <a href="${resetUrl}" style="display:inline-block;margin:18px 0;padding:12px 24px;background:linear-gradient(135deg,#7C3AED,#4F46E5);color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Reset Password</a>
        <p style="color:#94A3B8;font-size:12px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  const payload = { message: genericMessage };
  // Never leak reset tokens in production. In local dev without SMTP, return dev helper for testing.
  if (!emailResult.delivered && process.env.NODE_ENV !== 'production' && !isSmtpConfigured()) {
    payload.data = {
      devNotice: 'SMTP is not configured locally. Use this link directly to test password reset.',
      devResetUrl: resetUrl,
    };
  }

  return sendSuccess(res, payload);
});

const resetPassword = asyncHandler(async (req, res, next) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: new Date() },
  }).select('+password +resetPasswordToken +resetPasswordExpire');

  if (!user) {
    return next(new AppError('Password reset link is invalid or has expired.', 400));
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  const token = signToken(user._id);

  return sendSuccess(res, {
    message: 'Password has been reset successfully.',
    data: { token, user },
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Profile loaded.',
    data: { user: req.user },
  });
});

const logout = asyncHandler(async (req, res) => {
  return sendSuccess(res, { message: 'Signed out successfully.' });
});

module.exports = { register, login, forgotPassword, resetPassword, getMe, logout };
