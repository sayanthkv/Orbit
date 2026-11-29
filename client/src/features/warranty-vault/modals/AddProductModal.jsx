import React, { useState, useEffect } from 'react';
import Modal from '../../../components/Modal';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import ReceiptUpload from '../../../components/ReceiptUpload';
import api from '../../../lib/api';
import { ShieldCheck, Plus, Package, Clock, Phone, MapPin, Receipt, Wallet } from 'lucide-react';

const CATEGORIES = [
  { id: 'electronics', label: 'Electronics & Computing' },
  { id: 'appliances', label: 'Major Home Appliances' },
  { id: 'kitchen', label: 'Kitchen Appliances' },
  { id: 'furniture', label: 'Furniture & Living' },
  { id: 'wearables', label: 'Wearables & Audio' },
  { id: 'fitness', label: 'Fitness & Sports' },
  { id: 'tools', label: 'Power Tools & Hardware' },
  { id: 'other', label: 'Other Product' },
];

const ROOMS = [
  'Living Room',
  'Master Bedroom',
  'Kitchen',
  'Home Office',
  'Guest Bedroom',
  'Balcony / Utility',
  'Garage / Storage',
  'Personal Carry',
];

export const AddProductModal = ({ isOpen, onClose, onSave, initialData = null }) => {
  const [formData, setFormData] = useState({
    name: '',
    category: 'electronics',
    brand: '',
    modelNumber: '',
    serialNumber: '',
    purchaseDate: new Date().toISOString().slice(0, 10),
    purchasePrice: '',
    storeName: '',
    roomLocation: 'Living Room',
    warranty: {
      hasWarranty: true,
      type: 'standard',
      periodMonths: 12,
      startDate: new Date().toISOString().slice(0, 10),
      extendedProvider: '',
      policyNumber: '',
      additionalCost: 0,
    },
    billDetails: {
      invoiceNumber: '',
      invoiceUrl: null,
      notes: '',
    },
    customerSupport: {
      helplinePhone: '',
      supportEmail: '',
      claimWebsite: '',
      serviceCenterAddress: '',
    },
    alsoRecordExpense: !initialData,
    expenseSource: 'account',
    expenseAccountId: '',
  });

  const [accounts, setAccounts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic'); // 'basic' | 'warranty' | 'bill' | 'support'
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        purchaseDate: initialData.purchaseDate
          ? new Date(initialData.purchaseDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        warranty: {
          hasWarranty: initialData.warranty?.hasWarranty !== false,
          type: initialData.warranty?.type || 'standard',
          periodMonths: initialData.warranty?.periodMonths || 12,
          startDate: initialData.warranty?.startDate
            ? new Date(initialData.warranty.startDate).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10),
          extendedProvider: initialData.warranty?.extendedProvider || '',
          policyNumber: initialData.warranty?.policyNumber || '',
          additionalCost: initialData.warranty?.additionalCost || 0,
        },
        billDetails: {
          invoiceNumber: initialData.billDetails?.invoiceNumber || '',
          invoiceUrl: initialData.billDetails?.invoiceUrl || null,
          notes: initialData.billDetails?.notes || '',
        },
        customerSupport: {
          helplinePhone: initialData.customerSupport?.helplinePhone || '',
          supportEmail: initialData.customerSupport?.supportEmail || '',
          claimWebsite: initialData.customerSupport?.claimWebsite || '',
          serviceCenterAddress: initialData.customerSupport?.serviceCenterAddress || '',
        },
        alsoRecordExpense: false,
      });
    } else {
      setFormData({
        name: '',
        category: 'electronics',
        brand: '',
        modelNumber: '',
        serialNumber: '',
        purchaseDate: new Date().toISOString().slice(0, 10),
        purchasePrice: '',
        storeName: '',
        roomLocation: 'Living Room',
        warranty: {
          hasWarranty: true,
          type: 'standard',
          periodMonths: 12,
          startDate: new Date().toISOString().slice(0, 10),
          extendedProvider: '',
          policyNumber: '',
          additionalCost: 0,
        },
        billDetails: {
          invoiceNumber: '',
          invoiceUrl: null,
          notes: '',
        },
        customerSupport: {
          helplinePhone: '',
          supportEmail: '',
          claimWebsite: '',
          serviceCenterAddress: '',
        },
        alsoRecordExpense: true,
        expenseSource: 'account',
        expenseAccountId: accounts[0]?._id || '',
      });
    }
  }, [initialData, isOpen, accounts]);

  useEffect(() => {
    if (isOpen) {
      api.get('/accounts').then((res) => {
        if (res.success && res.data?.accounts) {
          setAccounts(res.data.accounts);
          if (res.data.accounts.length > 0 && !formData.expenseAccountId) {
            setFormData((prev) => ({ ...prev, expenseAccountId: res.data.accounts[0]._id }));
          }
        }
      }).catch(() => {});
    }
  }, [isOpen]);

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Product name is required';
    if (!formData.brand.trim()) errs.brand = 'Brand / Manufacturer is required';
    if (formData.purchasePrice === '' || Number(formData.purchasePrice) < 0) {
      errs.purchasePrice = 'Valid purchase price is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setActiveTab('basic');
      return;
    }
    setIsLoading(true);
    const success = await onSave(formData);
    setIsLoading(false);
    if (success) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Product & Warranty' : 'Add New Home Asset / Product'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Step navigation tabs */}
        <div className="flex p-1 rounded-2xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-xs font-bold font-display">
          <button
            type="button"
            onClick={() => setActiveTab('basic')}
            className={`flex-1 py-1.5 rounded-xl transition-all ${
              activeTab === 'basic'
                ? 'bg-white dark:bg-[#18181f] text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            1. Product Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('warranty')}
            className={`flex-1 py-1.5 rounded-xl transition-all ${
              activeTab === 'warranty'
                ? 'bg-white dark:bg-[#18181f] text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            2. Warranty & Expiry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bill')}
            className={`flex-1 py-1.5 rounded-xl transition-all ${
              activeTab === 'bill'
                ? 'bg-white dark:bg-[#18181f] text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            3. Bill & Receipt
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('support')}
            className={`flex-1 py-1.5 rounded-xl transition-all ${
              activeTab === 'support'
                ? 'bg-white dark:bg-[#18181f] text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            4. Support Contacts
          </button>
        </div>

        {/* TAB 1: BASIC DETAILS */}
        {activeTab === 'basic' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Product Name"
                placeholder="e.g. Sony Bravia 55' OLED 4K, MacBook Pro M3"
                required
                value={formData.name}
                error={errors.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />

              <Input
                label="Brand / Manufacturer"
                placeholder="e.g. Sony, Apple, Samsung, LG, Bosch"
                required
                value={formData.brand}
                error={errors.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5 font-display">
                  Product Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141418] text-sm text-zinc-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5 font-display">
                  Room / Location
                </label>
                <select
                  value={formData.roomLocation}
                  onChange={(e) => setFormData({ ...formData, roomLocation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141418] text-sm text-zinc-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
                >
                  {ROOMS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Purchase Price (₹)"
                type="number"
                placeholder="e.g. 74990"
                required
                value={formData.purchasePrice}
                error={errors.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
              />

              <Input
                label="Purchase Date"
                type="date"
                required
                value={formData.purchaseDate}
                onChange={(e) => {
                  const d = e.target.value;
                  setFormData({
                    ...formData,
                    purchaseDate: d,
                    warranty: { ...formData.warranty, startDate: d },
                  });
                }}
              />

              <Input
                label="Purchased From"
                placeholder="e.g. Amazon, Croma, Store"
                value={formData.storeName}
                onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Model Number (Optional)"
                placeholder="e.g. KD-55A80L, A2992"
                value={formData.modelNumber}
                onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
              />

              <Input
                label="Serial Number (Crucial for Claims)"
                placeholder="e.g. S01948201940"
                value={formData.serialNumber}
                onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
              />
            </div>

            {/* Optional link with Expense Tracker */}
            {!initialData && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.alsoRecordExpense}
                    onChange={(e) => setFormData({ ...formData, alsoRecordExpense: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-zinc-300 dark:border-white/20"
                  />
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    Also record this purchase in Expense Tracker
                  </span>
                </label>

                {formData.alsoRecordExpense && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                        Paid From
                      </label>
                      <div className="flex rounded-xl bg-zinc-200/50 dark:bg-white/5 p-1 border border-zinc-200 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, expenseSource: 'account' })}
                          className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all ${
                            formData.expenseSource === 'account'
                              ? 'bg-white dark:bg-zinc-800 text-emerald-600 shadow-sm'
                              : 'text-zinc-500'
                          }`}
                        >
                          Bank Account
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, expenseSource: 'cash' })}
                          className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all ${
                            formData.expenseSource === 'cash'
                              ? 'bg-white dark:bg-zinc-800 text-emerald-600 shadow-sm'
                              : 'text-zinc-500'
                          }`}
                        >
                          Cash in Hand
                        </button>
                      </div>
                    </div>

                    {formData.expenseSource === 'account' && (
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                          Select Account
                        </label>
                        <select
                          value={formData.expenseAccountId}
                          onChange={(e) => setFormData({ ...formData, expenseAccountId: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141418] text-xs text-zinc-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
                        >
                          {accounts.map((acc) => (
                            <option key={acc._id} value={acc._id}>
                              {acc.bankName} - {acc.accountName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WARRANTY & EXPIRY */}
        {activeTab === 'warranty' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-zinc-100/70 dark:bg-white/5 border border-zinc-200/70 dark:border-white/10 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-900 dark:text-white">Is this product covered by warranty?</p>
                <p className="text-[11px] text-zinc-500">Track expiry dates, remaining days, and claim reminders.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    warranty: { ...formData.warranty, hasWarranty: !formData.warranty.hasWarranty },
                  })
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  formData.warranty.hasWarranty
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-zinc-200 text-zinc-600 dark:bg-white/10 dark:text-zinc-400'
                }`}
              >
                {formData.warranty.hasWarranty ? 'Yes (Covered)' : 'No Warranty'}
              </button>
            </div>

            {formData.warranty.hasWarranty && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5 font-display">
                      Warranty Coverage Type
                    </label>
                    <select
                      value={formData.warranty.type}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          warranty: { ...formData.warranty, type: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141418] text-sm text-zinc-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="standard">Standard Manufacturer Warranty</option>
                      <option value="extended">Extended Care / Protection Plan</option>
                      <option value="store_plan">Store Warranty / AMC</option>
                      <option value="lifetime">Lifetime Warranty</option>
                    </select>
                  </div>

                  {formData.warranty.type !== 'lifetime' && (
                    <Input
                      label="Warranty Period (Months)"
                      type="number"
                      placeholder="12, 24, 36"
                      value={formData.warranty.periodMonths}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          warranty: { ...formData.warranty, periodMonths: Number(e.target.value) },
                        })
                      }
                    />
                  )}
                </div>

                {formData.warranty.type === 'extended' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                    <Input
                      label="Extended Care Provider"
                      placeholder="e.g. AppleCare+, OneAssist, Croma ZipCare"
                      value={formData.warranty.extendedProvider}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          warranty: { ...formData.warranty, extendedProvider: e.target.value },
                        })
                      }
                    />
                    <Input
                      label="Care Policy / Agreement #"
                      placeholder="e.g. AC-98420-IN"
                      value={formData.warranty.policyNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          warranty: { ...formData.warranty, policyNumber: e.target.value },
                        })
                      }
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 3: BILL & ATTACHMENT */}
        {activeTab === 'bill' && (
          <div className="space-y-4">
            <Input
              label="Invoice / Tax Bill Number"
              placeholder="e.g. INV-2025-09842"
              value={formData.billDetails.invoiceNumber}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  billDetails: { ...formData.billDetails, invoiceNumber: e.target.value },
                })
              }
            />

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5 font-display">
                Upload Digital Bill / Invoice / Receipt
              </label>
              <ReceiptUpload
                receipt={
                  formData.billDetails.invoiceUrl
                    ? { url: formData.billDetails.invoiceUrl }
                    : null
                }
                onUploadComplete={(res) => {
                  if (res?.url) {
                    setFormData({
                      ...formData,
                      billDetails: { ...formData.billDetails, invoiceUrl: res.url },
                    });
                  }
                }}
                onRemove={() =>
                  setFormData({
                    ...formData,
                    billDetails: { ...formData.billDetails, invoiceUrl: null },
                  })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5 font-display">
                Special Notes / Items Included
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Includes 3 year compressor warranty, remote controller, power cable..."
                value={formData.billDetails.notes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billDetails: { ...formData.billDetails, notes: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141418] text-sm text-zinc-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        )}

        {/* TAB 4: SUPPORT CONTACTS */}
        {activeTab === 'support' && (
          <div className="space-y-4">
            <p className="text-xs text-zinc-500">
              Save the official customer care helpline and claim portal URL so you can initiate claims with a single tap.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Helpline Phone / Toll Free"
                placeholder="e.g. 1800-419-6633"
                value={formData.customerSupport.helplinePhone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    customerSupport: { ...formData.customerSupport, helplinePhone: e.target.value },
                  })
                }
              />

              <Input
                label="Support Email"
                placeholder="e.g. support@brand.com"
                value={formData.customerSupport.supportEmail}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    customerSupport: { ...formData.customerSupport, supportEmail: e.target.value },
                  })
                }
              />
            </div>

            <Input
              label="Service Portal / Claim Website"
              placeholder="e.g. https://service.samsung.com/in"
              value={formData.customerSupport.claimWebsite}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  customerSupport: { ...formData.customerSupport, claimWebsite: e.target.value },
                })
              }
            />

            <Input
              label="Nearby Service Center Address"
              placeholder="e.g. MG Road Authorized Center, Kochi"
              value={formData.customerSupport.serviceCenterAddress}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  customerSupport: { ...formData.customerSupport, serviceCenterAddress: e.target.value },
                })
              }
            />
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-white/10">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>

          <div className="flex gap-2">
            {activeTab !== 'basic' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (activeTab === 'support') setActiveTab('bill');
                  else if (activeTab === 'bill') setActiveTab('warranty');
                  else if (activeTab === 'warranty') setActiveTab('basic');
                }}
              >
                ← Back
              </Button>
            )}

            {activeTab !== 'support' ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  if (activeTab === 'basic') {
                    if (validate()) setActiveTab('warranty');
                  } else if (activeTab === 'warranty') {
                    setActiveTab('bill');
                  } else if (activeTab === 'bill') {
                    setActiveTab('support');
                  }
                }}
              >
                Next Step →
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isLoading}
                icon={ShieldCheck}
              >
                {initialData ? 'Save Changes' : 'Add to Vault'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default AddProductModal;
