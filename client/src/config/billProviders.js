/**
 * Official utility provider configuration for Module 3: Bills & Dues Tracker.
 * Portal URLs are centralized here for easy maintenance.
 */
export const BILL_PROVIDERS = {
  KSEB: {
    id: 'KSEB',
    name: 'KSEB Electricity',
    shortName: 'KSEB',
    portalUrl: 'https://wss.kseb.in/selfservices/quickpay',
    colorClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    accentBg: 'from-amber-500 to-orange-500',
    description: 'Kerala State Electricity Board',
  },
  KWA: {
    id: 'KWA',
    name: 'Kerala Water Authority',
    shortName: 'KWA',
    portalUrl: 'https://epay.kwa.kerala.gov.in/',
    colorClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    accentBg: 'from-cyan-500 to-blue-500',
    description: 'Water Supply & Sewerage',
  },
  IOAGPL: {
    id: 'IOAGPL',
    name: 'IOAGPL Gas',
    shortName: 'IOAGPL',
    portalUrl: 'https://www.ioagpl.com/pay-bill',
    colorClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    accentBg: 'from-emerald-500 to-teal-500',
    description: 'IndianOil-Adani Piped Gas',
  },
  OTHER: {
    id: 'OTHER',
    name: 'Other Utility',
    shortName: 'Other',
    portalUrl: '',
    colorClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    accentBg: 'from-violet-500 to-purple-600',
    description: 'Custom Utility / Broadcasters',
  },
};

export const BILL_PROVIDER_LIST = Object.values(BILL_PROVIDERS);

export const BILL_STATUS_META = {
  upcoming: {
    label: 'Upcoming',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  },
  due_soon: {
    label: 'Due Soon',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
  },
  overdue: {
    label: 'Overdue',
    badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
  },
  paid: {
    label: 'Paid',
    badgeClass: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25',
  },
};
