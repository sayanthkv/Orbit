import React, { useState, useEffect } from 'react';
import Modal from '../../../components/Modal';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { BILL_PROVIDER_LIST } from '../../../config/billProviders';
import { useToast } from '../../../components/Toast';

export const AddBillModal = ({ isOpen, onClose, onSave, editingBill = null }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    provider: 'KSEB',
    customProviderName: '',
    consumerNumber: '',
    nickname: '',
    amount: '',
    dueDate: '',
    billingPeriod: '',
    notes: '',
    recurring: false,
    recurrenceInterval: 'monthly',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingBill) {
        setForm({
          provider: editingBill.provider || 'KSEB',
          customProviderName: editingBill.customProviderName || '',
          consumerNumber: '', // Keep masked; user enters new value only if changing
          nickname: editingBill.nickname || '',
          amount: editingBill.amount?.toString() || '',
          dueDate: editingBill.dueDate ? new Date(editingBill.dueDate).toISOString().split('T')[0] : '',
          billingPeriod: editingBill.billingPeriod || '',
          notes: editingBill.notes || '',
          recurring: Boolean(editingBill.recurring),
          recurrenceInterval: editingBill.recurrenceInterval || 'monthly',
        });
      } else {
        setForm({
          provider: 'KSEB',
          customProviderName: '',
          consumerNumber: '',
          nickname: '',
          amount: '',
          dueDate: new Date().toISOString().split('T')[0],
          billingPeriod: '',
          notes: '',
          recurring: false,
          recurrenceInterval: 'monthly',
        });
      }
      setErrors({});
    }
  }, [isOpen, editingBill]);

  const validate = () => {
    const errs = {};
    if (form.provider === 'OTHER' && !form.customProviderName.trim()) {
      errs.customProviderName = 'Please enter the custom provider name';
    }
    if (!editingBill && (!form.consumerNumber.trim() || form.consumerNumber.trim().length < 3)) {
      errs.consumerNumber = 'Consumer number must be at least 3 characters';
    }
    if (editingBill && form.consumerNumber.trim() && form.consumerNumber.trim().length < 3) {
      errs.consumerNumber = 'Consumer number must be at least 3 characters';
    }
    if (!form.nickname.trim()) {
      errs.nickname = 'Nickname is required (e.g. Home Electricity)';
    }
    if (!form.amount || Number(form.amount) <= 0) {
      errs.amount = 'Enter a valid bill amount greater than 0';
    }
    if (!form.dueDate) {
      errs.dueDate = 'Due date is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        provider: form.provider,
        customProviderName: form.provider === 'OTHER' ? form.customProviderName.trim() : '',
        nickname: form.nickname.trim(),
        amount: Number(form.amount),
        dueDate: form.dueDate,
        billingPeriod: form.billingPeriod.trim(),
        notes: form.notes.trim(),
        recurring: form.recurring,
        recurrenceInterval: form.recurrenceInterval,
      };
      if (form.consumerNumber.trim()) {
        payload.consumerNumber = form.consumerNumber.trim();
      }

      await onSave(payload, editingBill?._id);
      toast.success(editingBill ? 'Bill updated successfully' : 'Bill added to tracker');
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to save bill');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBill ? 'Edit Bill' : 'Add Utility Bill'}
      description="Consumer numbers are AES-encrypted at rest. Portal passwords are never stored."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
              Provider <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              className="w-full bg-white dark:bg-[#121216] text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/10 text-sm rounded-xl px-3.5 py-2.5 outline-none focus:border-emerald-500"
            >
              {BILL_PROVIDER_LIST.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Nickname"
            placeholder="e.g. Home Electricity"
            required
            value={form.nickname}
            error={errors.nickname}
            onChange={(e) => setForm({ ...form, nickname: e.target.value })}
          />
        </div>

        {form.provider === 'OTHER' && (
          <Input
            label="Custom Provider Name"
            placeholder="e.g. Asianet Broadband"
            required
            value={form.customProviderName}
            error={errors.customProviderName}
            onChange={(e) => setForm({ ...form, customProviderName: e.target.value })}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Consumer / Account Number"
            placeholder={editingBill ? `Current: ${editingBill.consumerNumberMasked}` : 'e.g. 1155223344556'}
            required={!editingBill}
            value={form.consumerNumber}
            error={errors.consumerNumber}
            helperText={editingBill ? 'Leave blank to keep existing number' : 'Encrypted before saving'}
            onChange={(e) => setForm({ ...form, consumerNumber: e.target.value })}
          />

          <Input
            label="Amount (₹)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            required
            value={form.amount}
            error={errors.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Due Date"
            type="date"
            required
            value={form.dueDate}
            error={errors.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
          />

          <Input
            label="Billing Period (Optional)"
            placeholder="e.g. Nov - Dec 2026"
            value={form.billingPeriod}
            onChange={(e) => setForm({ ...form, billingPeriod: e.target.value })}
          />
        </div>

        {/* Recurring Toggle */}
        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                Recurring Utility Bill
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Automatically schedule the next bill when marked paid
              </span>
            </div>
            <input
              type="checkbox"
              checked={form.recurring}
              onChange={(e) => setForm({ ...form, recurring: e.target.checked })}
              className="w-4 h-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>

          {form.recurring && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                Recurrence Interval
              </label>
              <select
                value={form.recurrenceInterval}
                onChange={(e) => setForm({ ...form, recurrenceInterval: e.target.value })}
                className="w-full bg-white dark:bg-[#121216] text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/10 text-xs rounded-xl px-3 py-2 outline-none focus:border-emerald-500"
              >
                <option value="monthly">Monthly</option>
                <option value="bi-monthly">Bi-Monthly (Every 2 months, e.g. KSEB)</option>
                <option value="quarterly">Quarterly (Every 3 months)</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            placeholder="Meter reading notes or reminder details..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full bg-white dark:bg-[#121216] text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/10 text-sm rounded-xl px-3.5 py-2 outline-none focus:border-emerald-500 placeholder:text-zinc-400"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" isLoading={submitting}>
            {editingBill ? 'Save Changes' : 'Add Bill'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddBillModal;
