import React, { useState, useEffect } from 'react';
import Modal from '../../../components/Modal';
import Button from '../../../components/Button';
import api from '../../../lib/api';
import { formatCurrency } from '../../../lib/formatters';
import { useToast } from '../../../components/Toast';
import { CheckCircle2, Landmark, Banknote } from 'lucide-react';

export const PayBillModal = ({ isOpen, onClose, bill, onConfirmPay }) => {
  const toast = useToast();
  const [accounts, setAccounts] = useState([]);
  const [source, setSource] = useState('bank');
  const [accountId, setAccountId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api
        .get('/accounts')
        .then((res) => {
          const list = (res.data || []).filter((a) => !a.isArchived);
          setAccounts(list);
          if (list.length > 0) {
            setSource('bank');
            setAccountId(list[0]._id);
          } else {
            setSource('cash');
            setAccountId('');
          }
        })
        .catch(() => {
          setSource('cash');
        });
    }
  }, [isOpen]);

  if (!bill) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await onConfirmPay(bill._id, {
        source,
        accountId: source === 'bank' ? accountId : null,
      });
      toast.success(res.message || 'Bill marked as paid & expense logged!');
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to mark bill as paid');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mark Bill as Paid"
      description="Logs an automatic 'Bills & Utilities' expense in your Expense Tracker."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">{bill.nickname}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {bill.provider === 'OTHER' && bill.customProviderName
                ? bill.customProviderName
                : bill.provider}{' '}
              • {bill.consumerNumberMasked}
            </p>
          </div>
          <span className="text-lg font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(bill.amount)}
          </span>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Payment Source
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={accounts.length === 0}
              onClick={() => setSource('bank')}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 ${
                source === 'bank'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>Bank Account</span>
            </button>

            <button
              type="button"
              onClick={() => setSource('cash')}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                source === 'cash'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Cash in Hand</span>
            </button>
          </div>
        </div>

        {source === 'bank' && accounts.length > 0 && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
              Select Bank Account
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full bg-white dark:bg-[#121216] text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/10 text-sm rounded-xl px-3.5 py-2.5 outline-none focus:border-emerald-500"
            >
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.name} ({acc.type})
                </option>
              ))}
            </select>
          </div>
        )}

        {bill.recurring && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-white/5 p-3 rounded-xl">
            Recurring is enabled ({bill.recurrenceInterval}). A new upcoming bill will be generated automatically.
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            icon={CheckCircle2}
            isLoading={submitting}
          >
            Confirm & Log Expense
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default PayBillModal;
