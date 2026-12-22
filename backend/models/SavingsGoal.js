const mongoose = require('mongoose');

const contributionSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    note: { type: String, default: '', trim: true, maxlength: 200 },
    date: { type: Date, default: Date.now },
  },
  { _id: true }
);

const savingsGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal name is required'],
      trim: true,
      maxlength: [80, 'Goal name cannot exceed 80 characters'],
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be greater than 0'],
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, 'Current amount cannot be negative'],
    },
    targetDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
    },
    color: {
      type: String,
      default: '#8B5CF6',
      match: [/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Invalid hex color'],
    },
    icon: {
      type: String,
      default: 'Target',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    contributions: {
      type: [contributionSchema],
      default: [],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ user: 1, status: 1 });

savingsGoalSchema.pre('save', function updateStatus(next) {
  if (this.currentAmount >= this.targetAmount) {
    if (this.status !== 'completed') {
      this.status = 'completed';
      this.completedAt = this.completedAt || new Date();
    }
  } else {
    this.status = 'active';
    this.completedAt = null;
  }
  next();
});

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema);
