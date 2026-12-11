import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../lib/api';
import { formatCurrency, formatDate } from '../../../lib/formatters';
import { BILL_STATUS_META } from '../../../config/billProviders';
import ParallaxCard from '../../../components/parallax/ParallaxCard';
import { Receipt, ArrowRight, AlertTriangle } from 'lucide-react';

/**
 * Compact Upcoming Bills widget for the Expense Tracker Dashboard.
 */
export const UpcomingBillsWidget = () => {
  const [bills, setBills] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/bills'), api.get('/bills/summary')])
      .then(([billsRes, summaryRes]) => {
        const unpaid = (billsRes.data || []).filter((b) => b.status !== 'paid').slice(0, 3);
        setBills(unpaid);
        if (summaryRes.success) setSummary(summaryRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || (bills.length === 0 && !summary?.pendingCount)) {
    return null;
  }

  return (
    <ParallaxCard
      depth={6}
      className="bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 shadow-md backdrop-blur-xl"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white font-display">
                Upcoming Bills & Dues
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {summary?.pendingCount || 0} pending • {formatCurrency(summary?.totalPendingAmount || 0)}
              </p>
            </div>
          </div>

          <Link
            to="/bills"
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
          >
            <span>Manage</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {(summary?.overdueCount > 0 || summary?.dueSoonCount > 0) && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {summary.overdueCount > 0 ? `${summary.overdueCount} overdue` : ''}
              {summary.overdueCount > 0 && summary.dueSoonCount > 0 ? ' and ' : ''}
              {summary.dueSoonCount > 0 ? `${summary.dueSoonCount} due soon` : ''}
            </span>
          </div>
        )}

        <div className="divide-y divide-zinc-100 dark:divide-white/5">
          {bills.map((bill) => {
            const meta = BILL_STATUS_META[bill.status] || BILL_STATUS_META.upcoming;
            return (
              <div key={bill._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-zinc-900 dark:text-white truncate">{bill.nickname}</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {bill.provider} • Due {formatDate(bill.dueDate)}
                  </p>
                </div>
                <div className="text-right shrink-0 flex items-center gap-2.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-zinc-900 dark:text-white">
                    {formatCurrency(bill.amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ParallaxCard>
  );
};

export default UpcomingBillsWidget;
