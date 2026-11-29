const mongoose = require('mongoose');

const serviceClaimSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      default: Date.now,
    },
    issue: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      maxlength: [500, 'Issue cannot exceed 500 characters'],
    },
    ticketNumber: {
      type: String,
      trim: true,
      default: '',
    },
    serviceCenter: {
      type: String,
      trim: true,
      default: '',
    },
    cost: {
      type: Number,
      default: 0,
      min: [0, 'Cost cannot be negative'],
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'resolved', 'replaced'],
      default: 'pending',
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true, timestamps: true }
);

const productAssetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product / Asset name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    category: {
      type: String,
      enum: {
        values: [
          'electronics',
          'appliances',
          'kitchen',
          'furniture',
          'wearables',
          'fitness',
          'tools',
          'other',
        ],
        message: 'Invalid product category',
      },
      default: 'electronics',
      index: true,
    },
    brand: {
      type: String,
      required: [true, 'Brand / Manufacturer is required'],
      trim: true,
      maxlength: [100, 'Brand cannot exceed 100 characters'],
    },
    modelNumber: {
      type: String,
      trim: true,
      default: '',
    },
    serialNumber: {
      type: String,
      trim: true,
      default: '',
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
      default: Date.now,
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    storeName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Store name cannot exceed 120 characters'],
    },
    roomLocation: {
      type: String,
      trim: true,
      default: 'Living Room',
      maxlength: [80, 'Room location cannot exceed 80 characters'],
    },
    status: {
      type: String,
      enum: ['active', 'in_service', 'sold', 'discarded'],
      default: 'active',
      index: true,
    },
    // Warranty details
    warranty: {
      hasWarranty: {
        type: Boolean,
        default: true,
      },
      type: {
        type: String,
        enum: ['standard', 'extended', 'store_plan', 'lifetime', 'none'],
        default: 'standard',
      },
      periodMonths: {
        type: Number,
        default: 12,
        min: [0, 'Warranty period cannot be negative'],
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
      expiryDate: {
        type: Date,
        index: true,
      },
      extendedProvider: {
        type: String,
        trim: true,
        default: '',
      },
      policyNumber: {
        type: String,
        trim: true,
        default: '',
      },
      additionalCost: {
        type: Number,
        default: 0,
        min: [0, 'Additional cost cannot be negative'],
      },
    },
    // Bill & Document Attachment references
    billDetails: {
      invoiceNumber: {
        type: String,
        trim: true,
        default: '',
      },
      invoiceUrl: {
        type: String,
        default: null,
      },
      warrantyCardUrl: {
        type: String,
        default: null,
      },
      notes: {
        type: String,
        trim: true,
        default: '',
        maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      },
    },
    // Brand support contacts for 1-tap claim
    customerSupport: {
      helplinePhone: {
        type: String,
        trim: true,
        default: '',
      },
      supportEmail: {
        type: String,
        trim: true,
        default: '',
      },
      claimWebsite: {
        type: String,
        trim: true,
        default: '',
      },
      serviceCenterAddress: {
        type: String,
        trim: true,
        default: '',
      },
    },
    // Claims and repair logs
    claims: [serviceClaimSchema],
    // Optional integration with Expense Tracker
    linkedExpenseId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    expenseSource: {
      type: String,
      enum: ['account', 'cash', null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

productAssetSchema.index({ user: 1, 'warranty.expiryDate': 1 });
productAssetSchema.index({ user: 1, category: 1 });
productAssetSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('ProductAsset', productAssetSchema);
