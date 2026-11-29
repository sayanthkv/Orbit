const mongoose = require('mongoose');
const ProductAsset = require('../models/ProductAsset');
const Transaction = require('../models/Transaction');
const CashTransaction = require('../models/CashTransaction');
const {
  calculateWarrantyExpiry,
  getWarrantyStatus,
  computePortfolioMetrics,
} = require('../utils/warrantyCalc');

// Helper to record product purchase in Expense Tracker
async function linkAssetExpense(userId, { amount, name, brand, source, accountId }) {
  if (!amount || amount <= 0 || !source) return null;
  try {
    const note = `Asset: ${brand ? `${brand} ` : ''}${name}`;
    if (source === 'cash') {
      const cashTx = await CashTransaction.create({
        user: userId,
        type: 'expense',
        amount: Number(amount),
        category: 'Shopping',
        date: new Date(),
        note,
        tags: ['#asset', '#warranty'],
      });
      return { id: cashTx._id, source: 'cash' };
    } else if (accountId && mongoose.Types.ObjectId.isValid(accountId)) {
      const bankTx = await Transaction.create({
        user: userId,
        account: accountId,
        type: 'expense',
        amount: Number(amount),
        category: 'Shopping',
        date: new Date(),
        note,
        tags: ['#asset', '#warranty'],
      });
      return { id: bankTx._id, source: 'account' };
    }
  } catch (err) {
    console.error('Failed to link asset expense:', err.message);
  }
  return null;
}

// GET /api/warranties - List all products with warranty status
exports.getProducts = async (req, res, next) => {
  try {
    const {
      category,
      room,
      status,
      warrantyStatus,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = { user: req.user._id };

    if (category && category !== 'all') {
      query.category = category;
    }
    if (room && room !== 'all') {
      query.roomLocation = room;
    }
    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { brand: regex },
        { modelNumber: regex },
        { serialNumber: regex },
        { storeName: regex },
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const products = await ProductAsset.find(query).sort(sortOptions);
    const now = new Date();

    // Enrich with computed warranty status
    const enriched = products.map((p) => {
      const obj = p.toObject();
      obj.warrantyStatus = getWarrantyStatus(p.warranty, now);
      return obj;
    });

    // Filter by warranty status if requested
    const filtered = warrantyStatus && warrantyStatus !== 'all'
      ? enriched.filter((p) => p.warrantyStatus.status === warrantyStatus)
      : enriched;

    res.status(200).json({
      success: true,
      data: filtered,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/warranties/metrics - Overall portfolio valuation & coverage
exports.getMetrics = async (req, res, next) => {
  try {
    const products = await ProductAsset.find({ user: req.user._id });
    const metrics = computePortfolioMetrics(products, new Date());

    res.status(200).json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/warranties/alerts - Warranties expiring in next 30 days
exports.getExpiringAlerts = async (req, res, next) => {
  try {
    const products = await ProductAsset.find({
      user: req.user._id,
      status: 'active',
      'warranty.hasWarranty': true,
      'warranty.type': { $ne: 'lifetime' },
    });

    const now = new Date();
    const alerts = [];

    products.forEach((p) => {
      const status = getWarrantyStatus(p.warranty, now);
      if (status.status === 'expiring_soon' || (status.status === 'expired' && status.daysRemaining > -14)) {
        alerts.push({
          productId: p._id,
          productName: p.name,
          brand: p.brand,
          category: p.category,
          expiryDate: p.warranty.expiryDate,
          daysRemaining: status.daysRemaining,
          status: status.status,
          label: status.label,
          color: status.color,
          helplinePhone: p.customerSupport?.helplinePhone || '',
          claimWebsite: p.customerSupport?.claimWebsite || '',
        });
      }
    });

    alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);

    res.status(200).json({
      success: true,
      data: alerts,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/warranties/:id - Single product asset details
exports.getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const product = await ProductAsset.findOne({ _id: id, user: req.user._id });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const obj = product.toObject();
    obj.warrantyStatus = getWarrantyStatus(product.warranty, new Date());

    res.status(200).json({
      success: true,
      data: obj,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/warranties - Create product asset
exports.createProduct = async (req, res, next) => {
  try {
    const {
      name,
      category = 'electronics',
      brand,
      modelNumber,
      serialNumber,
      purchaseDate = new Date(),
      purchasePrice,
      storeName,
      roomLocation = 'Living Room',
      warranty = {},
      billDetails = {},
      customerSupport = {},
      alsoRecordExpense,
      expenseSource,
      expenseAccountId,
    } = req.body;

    if (!name || !brand || purchasePrice === undefined || purchasePrice === '') {
      return res.status(400).json({
        success: false,
        message: 'Product name, brand, and purchase price are required.',
      });
    }

    // Auto-compute warranty expiry date if not manually provided
    const warrantyObj = {
      hasWarranty: warranty.hasWarranty !== false,
      type: warranty.type || 'standard',
      periodMonths: Number(warranty.periodMonths) || 12,
      startDate: warranty.startDate ? new Date(warranty.startDate) : new Date(purchaseDate),
      extendedProvider: warranty.extendedProvider || '',
      policyNumber: warranty.policyNumber || '',
      additionalCost: Number(warranty.additionalCost) || 0,
    };

    if (warrantyObj.hasWarranty && warrantyObj.type !== 'lifetime') {
      warrantyObj.expiryDate = warranty.expiryDate
        ? new Date(warranty.expiryDate)
        : calculateWarrantyExpiry(warrantyObj.startDate, warrantyObj.periodMonths);
    }

    // Optional link with Expense Tracker
    let linkedExpense = null;
    if (alsoRecordExpense && Number(purchasePrice) > 0) {
      linkedExpense = await linkAssetExpense(req.user._id, {
        amount: Number(purchasePrice),
        name,
        brand,
        source: expenseSource,
        accountId: expenseAccountId,
      });
    }

    const product = await ProductAsset.create({
      user: req.user._id,
      name: name.trim(),
      category,
      brand: brand.trim(),
      modelNumber: modelNumber ? modelNumber.trim() : '',
      serialNumber: serialNumber ? serialNumber.trim() : '',
      purchaseDate: new Date(purchaseDate),
      purchasePrice: Number(purchasePrice),
      storeName: storeName ? storeName.trim() : '',
      roomLocation: roomLocation ? roomLocation.trim() : 'Living Room',
      warranty: warrantyObj,
      billDetails: {
        invoiceNumber: billDetails.invoiceNumber || '',
        invoiceUrl: billDetails.invoiceUrl || null,
        warrantyCardUrl: billDetails.warrantyCardUrl || null,
        notes: billDetails.notes || '',
      },
      customerSupport: {
        helplinePhone: customerSupport.helplinePhone || '',
        supportEmail: customerSupport.supportEmail || '',
        claimWebsite: customerSupport.claimWebsite || '',
        serviceCenterAddress: customerSupport.serviceCenterAddress || '',
      },
      linkedExpenseId: linkedExpense?.id || null,
      expenseSource: linkedExpense?.source || null,
    });

    res.status(201).json({
      success: true,
      message: `${product.name} added to Warranty Vault!`,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/warranties/:id - Update product asset
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const updateData = { ...req.body };

    // Recalculate warranty expiry if period or startDate changed
    if (updateData.warranty) {
      const w = updateData.warranty;
      if (w.hasWarranty && w.type !== 'lifetime') {
        const start = w.startDate ? new Date(w.startDate) : new Date();
        const months = Number(w.periodMonths) || 12;
        w.expiryDate = w.expiryDate ? new Date(w.expiryDate) : calculateWarrantyExpiry(start, months);
      }
    }

    const product = await ProductAsset.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.status(200).json({
      success: true,
      message: `${product.name} updated successfully!`,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/warranties/:id - Delete product asset
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await ProductAsset.findOneAndDelete({ _id: id, user: req.user._id });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Optionally cleanup linked transaction if user desires
    if (req.query.deleteLinkedExpense === 'true' && product.linkedExpenseId) {
      if (product.expenseSource === 'cash') {
        await CashTransaction.findByIdAndDelete(product.linkedExpenseId);
      } else {
        await Transaction.findByIdAndDelete(product.linkedExpenseId);
      }
    }

    res.status(200).json({
      success: true,
      message: `${product.name} removed from your vault.`,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/warranties/:id/claims - Add service claim/repair ticket
exports.addServiceClaim = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { issue, ticketNumber, serviceCenter, cost = 0, status = 'pending', resolutionNotes } = req.body;

    if (!issue) {
      return res.status(400).json({ success: false, message: 'Issue description is required' });
    }

    const product = await ProductAsset.findOne({ _id: id, user: req.user._id });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    product.claims.push({
      date: new Date(),
      issue: issue.trim(),
      ticketNumber: ticketNumber ? ticketNumber.trim() : '',
      serviceCenter: serviceCenter ? serviceCenter.trim() : '',
      cost: Number(cost) || 0,
      status,
      resolutionNotes: resolutionNotes ? resolutionNotes.trim() : '',
      resolvedAt: status === 'resolved' || status === 'replaced' ? new Date() : null,
    });

    if (status === 'in_progress') {
      product.status = 'in_service';
    } else if (status === 'resolved' || status === 'replaced') {
      product.status = 'active';
    }

    await product.save();

    res.status(201).json({
      success: true,
      message: 'Service claim logged successfully!',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/warranties/:id/claims/:claimId - Update service claim ticket
exports.updateServiceClaim = async (req, res, next) => {
  try {
    const { id, claimId } = req.params;
    const { status, resolutionNotes, cost } = req.body;

    const product = await ProductAsset.findOne({ _id: id, user: req.user._id });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const claim = product.claims.id(claimId);
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim record not found' });
    }

    if (status) {
      claim.status = status;
      if (status === 'resolved' || status === 'replaced') {
        claim.resolvedAt = new Date();
        product.status = 'active';
      } else if (status === 'in_progress') {
        product.status = 'in_service';
      }
    }
    if (resolutionNotes !== undefined) claim.resolutionNotes = resolutionNotes;
    if (cost !== undefined) claim.cost = Number(cost) || 0;

    await product.save();

    res.status(200).json({
      success: true,
      message: 'Claim status updated.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/warranties/export/csv - Download full home inventory & warranty register
exports.exportInventoryCsv = async (req, res, next) => {
  try {
    const products = await ProductAsset.find({ user: req.user._id }).sort({ category: 1, name: 1 });
    const now = new Date();

    const headers = [
      'Product Name',
      'Category',
      'Brand',
      'Model Number',
      'Serial Number',
      'Room Location',
      'Purchase Date',
      'Purchase Price (INR)',
      'Store Name',
      'Warranty Type',
      'Warranty Expiry',
      'Days Left',
      'Warranty Status',
      'Invoice Number',
      'Customer Care Helpline',
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = products.map((p) => {
      const wStatus = getWarrantyStatus(p.warranty, now);
      return [
        escapeCsv(p.name),
        escapeCsv(p.category),
        escapeCsv(p.brand),
        escapeCsv(p.modelNumber || 'N/A'),
        escapeCsv(p.serialNumber || 'N/A'),
        escapeCsv(p.roomLocation || 'Living Room'),
        escapeCsv(new Date(p.purchaseDate).toISOString().slice(0, 10)),
        escapeCsv(p.purchasePrice),
        escapeCsv(p.storeName || 'N/A'),
        escapeCsv(p.warranty?.type || 'standard'),
        escapeCsv(p.warranty?.expiryDate ? new Date(p.warranty.expiryDate).toISOString().slice(0, 10) : 'N/A'),
        escapeCsv(wStatus.daysRemaining !== null ? wStatus.daysRemaining : 'N/A'),
        escapeCsv(wStatus.label),
        escapeCsv(p.billDetails?.invoiceNumber || 'N/A'),
        escapeCsv(p.customerSupport?.helplinePhone || 'N/A'),
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Orbit_Home_Inventory_Warranties_${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
