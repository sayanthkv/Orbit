import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWarrantyVault } from '../WarrantyVaultContext';
import Button from '../../../components/Button';
import ParallaxCard from '../../../components/parallax/ParallaxCard';
import ParallaxSection from '../../../components/parallax/ParallaxSection';
import AddProductModal from '../modals/AddProductModal';
import ClaimModal from '../modals/ClaimModal';
import {
  ShieldCheck,
  Plus,
  Search,
  Clock,
  Phone,
  FileText,
  Wrench,
  Trash2,
  Edit,
  ExternalLink,
  Tag,
  MapPin,
  Calendar,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

const CATEGORY_TABS = [
  { id: 'all', label: 'All Items' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'appliances', label: 'Appliances' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'furniture', label: 'Furniture' },
  { id: 'wearables', label: 'Wearables' },
  { id: 'fitness', label: 'Fitness' },
  { id: 'tools', label: 'Tools' },
];

export const AssetsListPage = () => {
  const { products, loading, filters, setFilters, createProduct, updateProduct, deleteProduct, addClaim } =
    useWarrantyVault();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [claimProduct, setClaimProduct] = useState(null);

  const handleSaveProduct = async (data) => {
    if (editingProduct) {
      return await updateProduct(editingProduct._id, data);
    }
    return await createProduct(data);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Remove "${name}" and all warranty records from your vault?`)) {
      await deleteProduct(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Category Pills Bar */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilters({ ...filters, category: tab.id })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap font-display ${
              filters.category === tab.id
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'bg-zinc-100 dark:bg-white/5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product, brand, serial # or invoice..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs sm:text-sm bg-white dark:bg-[#121217] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Status filter selector */}
        <div className="flex gap-2">
          <select
            value={filters.warrantyStatus}
            onChange={(e) => setFilters({ ...filters, warrantyStatus: e.target.value })}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-[#121217] border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Warranties</option>
            <option value="active">Active Coverage</option>
            <option value="expiring_soon">Expiring Soon (&lt;30d)</option>
            <option value="expired">Expired</option>
            <option value="lifetime">Lifetime</option>
          </select>

          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingProduct(null);
              setIsAddModalOpen(true);
            }}
            className="font-bold shadow-md shadow-emerald-500/20"
          >
            Add Asset
          </Button>
        </div>
      </div>

      {/* Products Grid */}
      {products.length === 0 ? (
        <ParallaxCard depth={5} className="p-12 text-center bg-white/60 dark:bg-[#121217]/60 border border-zinc-200/80 dark:border-white/10 rounded-3xl backdrop-blur-xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-black text-zinc-900 dark:text-white font-display">No Assets Found</h3>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Save bills, warranties, serial numbers, and customer care hotlines for your home appliances, electronics, and devices.
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => {
              setEditingProduct(null);
              setIsAddModalOpen(true);
            }}
            className="font-bold shadow-md shadow-emerald-500/20 mx-auto"
          >
            Add First Product
          </Button>
        </ParallaxCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((product) => {
            const wStatus = product.warrantyStatus || {};
            const isExp = wStatus.status === 'expired';
            const isUrg = wStatus.status === 'expiring_soon';
            const isLife = wStatus.status === 'lifetime';

            return (
              <ParallaxCard
                key={product._id}
                depth={6}
                className="p-5 rounded-3xl bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/90 dark:border-white/10 backdrop-blur-xl shadow-xl flex flex-col justify-between space-y-4 group transition-all hover:border-emerald-500/40"
              >
                <div className="space-y-3">
                  {/* Top Bar: Brand & Warranty Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-white/5 font-display">
                      {product.brand}
                    </span>

                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                        isLife
                          ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20'
                          : isUrg
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 animate-pulse'
                          : isExp
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      }`}
                    >
                      {wStatus.label || 'Covered'}
                    </span>
                  </div>

                  {/* Title & Specs */}
                  <div>
                    <h3 className="text-base font-black text-zinc-900 dark:text-white font-display line-clamp-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-zinc-500 font-medium mt-0.5 flex items-center gap-2">
                      <span className="capitalize">{product.category}</span>
                      <span>•</span>
                      <span>{product.roomLocation}</span>
                    </p>
                  </div>

                  {/* Key Metadata Pill Box */}
                  <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/60 dark:border-white/5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-zinc-500">Purchase Value:</span>
                      <span className="font-black text-zinc-900 dark:text-white tabular-nums font-display">
                        ₹{Number(product.purchasePrice).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {product.serialNumber && (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-zinc-500">Serial #:</span>
                        <span className="font-mono text-[10px] text-zinc-700 dark:text-zinc-300 font-bold">
                          {product.serialNumber}
                        </span>
                      </div>
                    )}

                    {product.billDetails?.invoiceNumber && (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-zinc-500">Invoice #:</span>
                        <span className="text-[11px] text-zinc-700 dark:text-zinc-300 font-medium">
                          {product.billDetails.invoiceNumber}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-2 border-t border-zinc-100 dark:border-white/5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {product.customerSupport?.helplinePhone && (
                      <a
                        href={`tel:${product.customerSupport.helplinePhone}`}
                        className="p-1.5 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                        title={`Call Brand Support: ${product.customerSupport.helplinePhone}`}
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}

                    {product.billDetails?.invoiceUrl && (
                      <a
                        href={product.billDetails.invoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-zinc-400 hover:text-cyan-600 dark:hover:text-cyan-400 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                        title="View Attached Digital Invoice"
                      >
                        <FileText className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setClaimProduct(product)}
                      className="p-1.5 text-zinc-400 hover:text-amber-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                      title="Log Service Ticket / Claim"
                    >
                      <Wrench className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(product);
                        setIsAddModalOpen(true);
                      }}
                      className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product._id, product.name)}
                      className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                      title="Delete"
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

      {/* Add / Edit Modal */}
      <AddProductModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
        initialData={editingProduct}
      />

      {/* Service Claim Modal */}
      <ClaimModal
        isOpen={!!claimProduct}
        onClose={() => setClaimProduct(null)}
        productName={claimProduct?.name}
        onSave={(data) => addClaim(claimProduct._id, data)}
      />
    </div>
  );
};

export default AssetsListPage;
