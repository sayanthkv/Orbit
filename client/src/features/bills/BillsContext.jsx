import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';

const BillsContext = createContext(null);

export const BillsProvider = ({ children }) => {
  const [bills, setBills] = useState([]);
  const [summary, setSummary] = useState({
    totalPendingAmount: 0,
    pendingCount: 0,
    dueSoonCount: 0,
    overdueCount: 0,
    nextDueBill: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchBills = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (providerFilter !== 'ALL') params.provider = providerFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const [billsRes, summaryRes] = await Promise.all([
        api.get('/bills', { params }),
        api.get('/bills/summary'),
      ]);

      if (billsRes.success) setBills(billsRes.data || []);
      if (summaryRes.success && summaryRes.data) setSummary(summaryRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load bills.');
    } finally {
      setLoading(false);
    }
  }, [providerFilter, statusFilter]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const createBill = async (payload) => {
    const res = await api.post('/bills', payload);
    if (res.success) {
      await fetchBills();
    }
    return res;
  };

  const updateBill = async (id, payload) => {
    const res = await api.put(`/bills/${id}`, payload);
    if (res.success) {
      await fetchBills();
    }
    return res;
  };

  const deleteBill = async (id) => {
    const res = await api.delete(`/bills/${id}`);
    if (res.success) {
      await fetchBills();
    }
    return res;
  };

  const payBill = async (id, payload = {}) => {
    const res = await api.patch(`/bills/${id}/pay`, payload);
    if (res.success) {
      await fetchBills();
    }
    return res;
  };

  return (
    <BillsContext.Provider
      value={{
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
      }}
    >
      {children}
    </BillsContext.Provider>
  );
};

export const useBills = () => {
  const ctx = useContext(BillsContext);
  if (!ctx) {
    throw new Error('useBills must be used within a BillsProvider');
  }
  return ctx;
};
