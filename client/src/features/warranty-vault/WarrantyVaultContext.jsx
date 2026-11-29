import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';

const WarrantyVaultContext = createContext(null);

export const WarrantyVaultProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: 'all',
    room: 'all',
    warrantyStatus: 'all',
    search: '',
  });

  const toast = useToast();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.category !== 'all') params.append('category', filters.category);
      if (filters.room !== 'all') params.append('room', filters.room);
      if (filters.warrantyStatus !== 'all') params.append('warrantyStatus', filters.warrantyStatus);
      if (filters.search.trim()) params.append('search', filters.search.trim());

      const res = await api.get(`/warranties?${params.toString()}`);
      if (res.success && res.data) {
        setProducts(res.data);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await api.get('/warranties/metrics');
      if (res.success && res.data) {
        setMetrics(res.data);
      }
    } catch (err) {
      console.error('Failed to load metrics:', err);
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await api.get('/warranties/alerts');
      if (res.success && res.data) {
        setAlerts(res.data);
      }
    } catch (err) {
      console.error('Failed to load warranty alerts:', err);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchMetrics();
    fetchAlerts();
  }, [fetchMetrics, fetchAlerts]);

  const createProduct = async (formData) => {
    try {
      const res = await api.post('/warranties', formData);
      if (res.success && res.data) {
        toast.success(res.message || 'Product asset saved!');
        await fetchProducts();
        await fetchMetrics();
        await fetchAlerts();
        return { success: true, data: res.data };
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add product');
      return { success: false, message: err.message };
    }
  };

  const updateProduct = async (id, updateData) => {
    try {
      const res = await api.put(`/warranties/${id}`, updateData);
      if (res.success && res.data) {
        toast.success(res.message || 'Product updated!');
        await fetchProducts();
        await fetchMetrics();
        await fetchAlerts();
        return { success: true, data: res.data };
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update product');
      return { success: false };
    }
  };

  const deleteProduct = async (id, deleteLinkedExpense = false) => {
    try {
      const res = await api.delete(`/warranties/${id}?deleteLinkedExpense=${deleteLinkedExpense}`);
      if (res.success) {
        toast.success(res.message || 'Product deleted');
        await fetchProducts();
        await fetchMetrics();
        await fetchAlerts();
        return { success: true };
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete product');
      return { success: false };
    }
  };

  const addClaim = async (productId, claimData) => {
    try {
      const res = await api.post(`/warranties/${productId}/claims`, claimData);
      if (res.success) {
        toast.success('Service claim logged!');
        await fetchProducts();
        return { success: true };
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add service claim');
      return { success: false };
    }
  };

  const updateClaim = async (productId, claimId, updateData) => {
    try {
      const res = await api.put(`/warranties/${productId}/claims/${claimId}`, updateData);
      if (res.success) {
        toast.success('Claim status updated');
        await fetchProducts();
        return { success: true };
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update claim');
      return { success: false };
    }
  };

  const downloadCsv = async () => {
    try {
      const baseUrl = api.defaults.baseURL || '/api';
      const token = localStorage.getItem('orbit_token');
      const url = `${baseUrl}/warranties/export/csv${token ? `?token=${token}` : ''}`;
      window.open(url, '_blank');
      toast.success('Exporting inventory report...');
    } catch {
      toast.error('Failed to export inventory CSV');
    }
  };

  return (
    <WarrantyVaultContext.Provider
      value={{
        products,
        metrics,
        alerts,
        loading,
        filters,
        setFilters,
        createProduct,
        updateProduct,
        deleteProduct,
        addClaim,
        updateClaim,
        downloadCsv,
        refresh: async () => {
          await fetchProducts();
          await fetchMetrics();
          await fetchAlerts();
        },
      }}
    >
      {children}
    </WarrantyVaultContext.Provider>
  );
};

export const useWarrantyVault = () => {
  const context = useContext(WarrantyVaultContext);
  if (!context) {
    throw new Error('useWarrantyVault must be used within a WarrantyVaultProvider');
  }
  return context;
};

export default WarrantyVaultContext;
