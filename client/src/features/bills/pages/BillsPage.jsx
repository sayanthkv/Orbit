import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BillsProvider, useBills } from '../BillsContext';
import { BILL_PROVIDERS, BILL_PROVIDER_LIST, BILL_STATUS_META } from '../../../config/billProviders';
import AddBillModal from '../components/AddBillModal';
import PayBillModal from '../components/PayBillModal';
import ConfirmDialog from '../../../components/ConfirmDialog';
import EmptyState from '../../../components/EmptyState';
import OrbitLoader from '../../../components/OrbitLoader';
import Button from '../../../components/Button';
import ParallaxCard from '../../../components/parallax/ParallaxCard';
import ParallaxBackground from '../../../components/parallax/ParallaxBackground';
import { formatCurrency, formatDate } from '../../../lib/formatters';
import { useToast } from '../../../components/Toast';
import {
  Receipt,
  Plus,
  ArrowLeft,
  Zap,
  Droplets,
  Flame,
  Building2,
  ExternalLink,
  CheckCircle2,
  Pencil,
  Trash2,
  AlertTriangle,
  Clock,
  Repeat,
  Wallet,
} from 'lucide-react';

const PROVIDER_ICONS = {
  KSEB: Zap,
  KWA: Droplets,
  IOAGPL: Flame,
  OTHER: Building2,
};

const BillsContent = () => {
  const {
    bills,
    summary,
    loading,
    error,
    providerFilter,
    setProviderFilter,
    statusFilter,
    setStatusFilter,
    fetchBills,
    createBill,
    updateBill,
    deleteBill,
    payBill,
  } = useBills();

  const toast = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [payingBill, setPayingBill] = useState(null);
  const [deletingBill, setDeletingBill] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSaveBill = async (payload, id) => {
    if (id) {
      await updateBill(id, payload);
    } else {
      await createBill(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBill) return;
    setIsDeleting(true);
    try {
      await deleteBill(deletingBill._id);
      toast.success('Bill deleted');
      setDeletingBill(null);
    } catch (err) {
      toast.error(err.message || 'Failed to delete bill');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenPortal = (bill) => {
    const providerMeta = BILL_PROVIDERS[bill.provider];
    if (providerMeta?.portalUrl) {
      window.open(providerMeta.portalUrl, '_blank', 'noopener,noreferrer');
    } else {
      toast.info('No official portal URL configured for this custom provider.');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen relative overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
      <ParallaxBackground />

      {/* Top Header */}
      <div className="relative z-20 border-b border-zinc-200/80 dark:border-white/10 bg-white/75 dark:bg-[#0e0e12]/75 backdrop-blur-xl sticky top-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
              title="Back to Orbit Hub"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-black text-zinc-900 dark:text-white font-display leading-tight">
                  Bills & Dues Tracker
                </h1>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider hidden sm:block">
                  KSEB • Kerala Water • IOAGPL Gas • Utilities
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingBill(null);
              setIsAddOpen(true);
            }}
            className="text-xs font-bold shadow-md shadow-emerald-500/20"
          >
            Add Bill
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-6xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6 flex-1">
        {/* In-App Reminder Banner */}
        {(summary.overdueCount > 0 || summary.dueSoonCount > 0) && (
          <div
            role="alert"
            className={`p-4 rounded-2xl border backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              summary.overdueCount > 0
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 sm:mt-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-extrabold">
                  {summary.overdueCount > 0
                    ? `Action Needed: ${summary.overdueCount} overdue bill${summary.overdueCount > 1 ? 's' : ''}`
                    : `Reminder: ${summary.dueSoonCount} bill${summary.dueSoonCount > 1 ? 's' : ''} due within 5 days`}
                </p>
                {summary.nextDueBill && (
                  <p className="text-[11px] opacity-85 mt-0.5">
                    Next due: <strong>{summary.nextDueBill.nickname}</strong> ({formatCurrency(summary.nextDueBill.amount)}) on{' '}
                    {formatDate(summary.nextDueBill.dueDate)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {summary.overdueCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('overdue')}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 transition-colors cursor-pointer"
                >
                  View Overdue
                </button>
              )}
              {summary.dueSoonCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('due_soon')}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-500 transition-colors cursor-pointer"
                >
                  View Due Soon
                </button>
              )}
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ParallaxCard
            depth={6}
            className="bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 p-5 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between text-xs font-bold text-zinc-500 dark:text-zinc-400">
              <span>Total Pending</span>
              <Wallet className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-black font-mono tabular-nums text-zinc-900 dark:text-white mt-2">
              {formatCurrency(summary.totalPendingAmount)}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              {summary.pendingCount} unpaid bill{summary.pendingCount === 1 ? '' : 's'}
            </p>
          </ParallaxCard>

          <ParallaxCard
            depth={6}
            className="bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 p-5 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between text-xs font-bold text-zinc-500 dark:text-zinc-400">
              <span>Due Soon (≤ 5 days)</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-black font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-2">
              {summary.dueSoonCount}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Bills approaching due date
            </p>
          </ParallaxCard>

          <ParallaxCard
            depth={6}
            className="bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 p-5 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between text-xs font-bold text-zinc-500 dark:text-zinc-400">
              <span>Overdue</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-2xl font-black font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-2">
              {summary.overdueCount}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Past due & awaiting payment
            </p>
          </ParallaxCard>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/80 dark:bg-[#121217]/80 border border-zinc-200/80 dark:border-white/10 rounded-2xl p-3.5 backdrop-blur-xl">
          {/* Provider Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setProviderFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                providerFilter === 'ALL'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/10'
              }`}
            >
              All Providers
            </button>
            {BILL_PROVIDER_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProviderFilter(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  providerFilter === p.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/10'
                }`}
              >
                {p.shortName}
              </button>
            ))}
          </div>

          {/* Status Select */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="bill-status-filter" className="text-xs font-bold text-zinc-500">
              Status:
            </label>
            <select
              id="bill-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-zinc-100 dark:bg-white/5 text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/10 text-xs font-bold rounded-xl px-3 py-1.5 outline-none focus:border-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="due_soon">Due Soon</option>
              <option value="overdue">Overdue</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>

        {/* Bills Grid / States */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <OrbitLoader size="lg" label="Loading bills..." />
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center space-y-3">
            <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchBills}>
              Retry
            </Button>
          </div>
        ) : bills.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No utility bills found"
            description="Add your KSEB electricity, Kerala Water Authority, IOAGPL gas, or other utility bills to track due dates and avoid late fees."
            actionLabel="Add Your First Bill"
            onAction={() => {
              setEditingBill(null);
              setIsAddOpen(true);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bills.map((bill) => {
              const providerMeta = BILL_PROVIDERS[bill.provider] || BILL_PROVIDERS.OTHER;
              const statusMeta = BILL_STATUS_META[bill.status] || BILL_STATUS_META.upcoming;
              const ProviderIcon = PROVIDER_ICONS[bill.provider] || Building2;
              const displayProvider =
                bill.provider === 'OTHER' && bill.customProviderName
                  ? bill.customProviderName
                  : providerMeta.name;
              const isPaid = bill.status === 'paid';

              return (
                <ParallaxCard
                  key={bill._id}
                  depth={5}
                  className={`bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 p-5 backdrop-blur-xl flex flex-col justify-between gap-4 ${
                    isPaid ? 'opacity-75' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${providerMeta.accentBg} text-white flex items-center justify-center shrink-0 shadow-md`}
                        >
                          <ProviderIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-white truncate font-display">
                            {bill.nickname}
                          </h3>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {displayProvider} • <span className="font-mono">{bill.consumerNumberMasked}</span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shrink-0 ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between pt-2 border-t border-zinc-100 dark:border-white/5">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                          {isPaid ? 'Paid On' : 'Due Date'}
                        </span>
                        <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          {isPaid && bill.paidAt ? formatDate(bill.paidAt) : formatDate(bill.dueDate)}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                          Amount
                        </span>
                        <span className="text-xl font-black font-mono tabular-nums text-zinc-900 dark:text-white">
                          {formatCurrency(bill.amount)}
                        </span>
                      </div>
                    </div>

                    {(bill.billingPeriod || bill.recurring || bill.notes) && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {bill.billingPeriod && (
                          <span className="px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-white/5">
                            {bill.billingPeriod}
                          </span>
                        )}
                        {bill.recurring && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <Repeat className="w-3 h-3" />
                            {bill.recurrenceInterval}
                          </span>
                        )}
                        {bill.notes && <span className="truncate max-w-full">{bill.notes}</span>}
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-white/5">
                    <div className="flex items-center gap-2">
                      {!isPaid && providerMeta.portalUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={ExternalLink}
                          iconPosition="right"
                          onClick={() => handleOpenPortal(bill)}
                          className="text-xs"
                        >
                          Pay now
                        </Button>
                      )}

                      {!isPaid && (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={CheckCircle2}
                          onClick={() => setPayingBill(bill)}
                          className="text-xs"
                        >
                          Mark as paid
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBill(bill);
                          setIsAddOpen(true);
                        }}
                        title="Edit bill"
                        className="p-2 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingBill(bill)}
                        title="Delete bill"
                        className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </ParallaxCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      <AddBillModal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingBill(null);
        }}
        onSave={handleSaveBill}
        editingBill={editingBill}
      />

      <PayBillModal
        isOpen={Boolean(payingBill)}
        onClose={() => setPayingBill(null)}
        bill={payingBill}
        onConfirmPay={payBill}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingBill)}
        onClose={() => setDeletingBill(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Utility Bill"
        message={`Are you sure you want to delete "${deletingBill?.nickname}"? Any previously logged expense transactions will remain in your Expense Tracker.`}
        isLoading={isDeleting}
      />
    </div>
  );
};

export const BillsPage = () => {
  return (
    <BillsProvider>
      <BillsContent />
    </BillsProvider>
  );
};

export default BillsPage;
