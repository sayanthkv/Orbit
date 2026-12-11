const mongoose = require('mongoose');

const billSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    provider: {
      type: String,
      enum: {
        values: ['KSEB', 'KWA', 'IOAGPL', 'OTHER'],
        message: 'Provider must be KSEB, KWA, IOAGPL, or OTHER',
      },
      required: [true, 'Provider is required'],
    },
    customProviderName: {
      type: String,
      trim: true,
      maxlength: [80, 'Custom provider name cannot exceed 80 characters'],
      default: '',
    },
    consumerNumberEncrypted: {
      type: String,
      required: [true, 'Encrypted consumer number is required'],
      select: false,
    },
    consumerNumberMasked: {
      type: String,
      required: [true, 'Masked consumer number is required'],
      trim: true,
    },
    nickname: {
      type: String,
      required: [true, 'Nickname is required'],
      trim: true,
      maxlength: [80, 'Nickname cannot exceed 80 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'due_soon', 'overdue', 'paid'],
        message: 'Invalid bill status',
      },
      default: 'upcoming',
      index: true,
    },
    billingPeriod: {
      type: String,
      trim: true,
      maxlength: [60, 'Billing period cannot exceed 60 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    recurring: {
      type: Boolean,
      default: false,
    },
    recurrenceInterval: {
      type: String,
      enum: {
        values: ['monthly', 'bi-monthly', 'quarterly'],
        message: 'Recurrence interval must be monthly, bi-monthly, or quarterly',
      },
      default: 'monthly',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    linkedExpenseId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

billSchema.index({ userId: 1, status: 1, dueDate: 1 });
billSchema.index({ userId: 1, provider: 1, dueDate: 1 });

module.exports = mongoose.model('Bill', billSchema);
