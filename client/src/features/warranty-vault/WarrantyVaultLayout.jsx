import React, { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { WarrantyVaultProvider, useWarrantyVault } from './WarrantyVaultContext';
import AddProductModal from './modals/AddProductModal';
import ParallaxBackground from '../../components/parallax/ParallaxBackground';
import Button from '../../components/Button';
import {
  ShieldCheck,
  Package,
  Clock,
  PieChart,
  Plus,
  Bell,
  ArrowLeft,
  FileDown,
} from 'lucide-react';

const WarrantyVaultContent = () => {
  const { alerts, downloadCsv, createProduct } = useWarrantyVault();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const navItems = [
    { label: 'All Assets & Warranties', to: '/tools/warranty-vault', end: true, icon: Package },
    { label: 'Expiring Alerts', to: '/tools/warranty-vault/expiring', icon: Clock, count: alerts.length },
    { label: 'Asset Valuation', to: '/tools/warranty-vault/analytics', icon: PieChart },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-screen relative overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
      <ParallaxBackground />

      {/* Top Header */}
      <div className="relative z-20 border-b border-zinc-200/80 dark:border-white/10 bg-white/70 dark:bg-[#0e0e12]/70 backdrop-blur-xl sticky top-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
              title="Back to Orbit Command Deck"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-600 to-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-black text-zinc-900 dark:text-white font-display leading-tight">
                  Warranty & Bill Vault
                </h1>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider hidden sm:block">
                  Home Assets & Protection Registry
                </p>
              </div>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={FileDown}
              onClick={downloadCsv}
              className="hidden sm:inline-flex text-xs font-bold"
            >
              Export CSV
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAddOpen(true)}
              className="font-bold shadow-md shadow-emerald-500/20 text-xs"
            >
              Add Product
            </Button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto no-scrollbar pt-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap font-display ${
                    isActive
                      ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.count > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black">
                    {item.count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Main Feature Content Container */}
      <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 md:p-8">
        <Outlet />
      </div>

      <AddProductModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSave={createProduct}
      />
    </div>
  );
};

export const WarrantyVaultLayout = () => {
  return (
    <WarrantyVaultProvider>
      <WarrantyVaultContent />
    </WarrantyVaultProvider>
  );
};

export default WarrantyVaultLayout;
