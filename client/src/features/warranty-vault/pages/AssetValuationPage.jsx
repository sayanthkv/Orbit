import React from 'react';
import { useWarrantyVault } from '../WarrantyVaultContext';
import ParallaxCard from '../../../components/parallax/ParallaxCard';
import ParallaxSection from '../../../components/parallax/ParallaxSection';
import {
  PieChart,
  ShieldCheck,
  TrendingUp,
  MapPin,
  Layers,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';

export const AssetValuationPage = () => {
  const { metrics, loading } = useWarrantyVault();

  if (!metrics) {
    return (
      <div className="p-8 text-center text-zinc-500 font-medium">
        Loading household portfolio metrics...
      </div>
    );
  }

  const categoryEntries = Object.entries(metrics.categoryBreakdown || {}).sort((a, b) => b[1] - a[1]);
  const roomEntries = Object.entries(metrics.roomBreakdown || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-8">
      <ParallaxSection offset={15} speed={0.08}>
        <div>
          <h2 className="text-2xl font-black text-zinc-900 dark:text-white font-display flex items-center gap-2.5">
            <PieChart className="w-6 h-6 text-emerald-500" />
            <span>Household Asset Portfolio & Valuation</span>
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Total capital invested in your home gadgets, appliances, and coverage distribution.
          </p>
        </div>
      </ParallaxSection>

      {/* Top Valuation Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ParallaxCard depth={8} className="p-6 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-xl space-y-2">
          <p className="text-xs font-black uppercase tracking-wider text-zinc-500 font-display">Total Asset Value</p>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums font-display">
            ₹{Number(metrics.totalAssetValue || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-400 font-medium">{metrics.totalProducts} items cataloged</p>
        </ParallaxCard>

        <ParallaxCard depth={8} className="p-6 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-xl space-y-2">
          <p className="text-xs font-black uppercase tracking-wider text-zinc-500 font-display">Protected Under Warranty</p>
          <p className="text-3xl font-black text-cyan-600 dark:text-cyan-400 tabular-nums font-display">
            ₹{Number(metrics.activeWarrantyValue || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-400 font-medium">{metrics.activeWarrantyCount} products covered</p>
        </ParallaxCard>

        <ParallaxCard depth={8} className="p-6 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-xl space-y-2">
          <p className="text-xs font-black uppercase tracking-wider text-zinc-500 font-display">Warranty Coverage Ratio</p>
          <p className="text-3xl font-black text-zinc-900 dark:text-white tabular-nums font-display">
            {metrics.warrantyCoveragePercent}%
          </p>
          <p className="text-[11px] text-zinc-400 font-medium">of home assets protected</p>
        </ParallaxCard>
      </div>

      {/* Breakdown: Category & Room Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <ParallaxCard depth={10} className="p-6 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-xl space-y-4">
          <h3 className="text-sm font-black uppercase tracking-wider text-zinc-500 font-display flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-500" />
            <span>Category Valuation</span>
          </h3>

          <div className="space-y-3.5">
            {categoryEntries.map(([cat, val]) => {
              const pct = metrics.totalAssetValue > 0 ? Math.round((val / metrics.totalAssetValue) * 100) : 0;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="capitalize text-zinc-700 dark:text-zinc-300">{cat}</span>
                    <span className="tabular-nums text-zinc-900 dark:text-white">
                      ₹{val.toLocaleString('en-IN')} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-white/5 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ParallaxCard>

        {/* Room Distribution */}
        <ParallaxCard depth={10} className="p-6 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-xl space-y-4">
          <h3 className="text-sm font-black uppercase tracking-wider text-zinc-500 font-display flex items-center gap-2">
            <MapPin className="w-4 h-4 text-cyan-500" />
            <span>Room & Location Distribution</span>
          </h3>

          <div className="space-y-3.5">
            {roomEntries.map(([room, val]) => {
              const pct = metrics.totalAssetValue > 0 ? Math.round((val / metrics.totalAssetValue) * 100) : 0;
              return (
                <div key={room} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-zinc-700 dark:text-zinc-300">{room}</span>
                    <span className="tabular-nums text-zinc-900 dark:text-white">
                      ₹{val.toLocaleString('en-IN')} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-white/5 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ParallaxCard>
      </div>
    </div>
  );
};

export default AssetValuationPage;
