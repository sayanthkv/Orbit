import React from 'react';
import { useWarrantyVault } from '../WarrantyVaultContext';
import ParallaxCard from '../../../components/parallax/ParallaxCard';
import ParallaxSection from '../../../components/parallax/ParallaxSection';
import { AlertTriangle, Clock, Phone, ExternalLink, ShieldAlert, CheckCircle2 } from 'lucide-react';

export const ExpiringWarrantiesPage = () => {
  const { alerts, loading } = useWarrantyVault();

  return (
    <div className="space-y-6">
      <ParallaxSection offset={15} speed={0.08}>
        <div>
          <h2 className="text-2xl font-black text-zinc-900 dark:text-white font-display flex items-center gap-2.5">
            <Clock className="w-6 h-6 text-amber-500" />
            <span>Expiring Warranties & Claim Alerts</span>
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Products whose warranty coverage is running out in the next 30 days. Inspect hardware or schedule free maintenance before it expires.
          </p>
        </div>
      </ParallaxSection>

      {alerts.length === 0 ? (
        <ParallaxCard depth={6} className="p-12 text-center bg-white/70 dark:bg-[#121217]/70 border border-zinc-200/80 dark:border-white/10 rounded-3xl backdrop-blur-xl space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-zinc-900 dark:text-white font-display">All Warranties Safe</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            None of your registered home assets or appliances have warranties expiring in the next 30 days.
          </p>
        </ParallaxCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.map((item) => (
            <ParallaxCard
              key={item.productId}
              depth={8}
              className="p-5 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-lg space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                    {item.brand} • {item.category}
                  </span>
                  <h3 className="text-base font-black text-zinc-900 dark:text-white font-display">
                    {item.productName}
                  </h3>
                </div>

                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-display">
                  {item.label}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-amber-500/5 border border-amber-500/15 text-xs text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                <span>Warranty Expiry:</span>
                <span className="font-bold text-zinc-900 dark:text-white">
                  {new Date(item.expiryDate).toLocaleDateString()}
                </span>
              </div>

              {/* Action shortcuts */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-zinc-400 italic">Recommended: schedule service checkup</span>

                <div className="flex items-center gap-2">
                  {item.helplinePhone && (
                    <a
                      href={`tel:${item.helplinePhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm shadow-emerald-600/20 hover:bg-emerald-500 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Care</span>
                    </a>
                  )}

                  {item.claimWebsite && (
                    <a
                      href={item.claimWebsite}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-200 text-xs font-bold hover:bg-zinc-200 dark:hover:bg-white/15 transition-colors"
                    >
                      <span>Claim Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </ParallaxCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExpiringWarrantiesPage;
