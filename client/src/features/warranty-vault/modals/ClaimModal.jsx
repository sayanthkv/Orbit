import React, { useState } from 'react';
import Modal from '../../../components/Modal';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import { Wrench } from 'lucide-react';

export const ClaimModal = ({ isOpen, onClose, onSave, productName }) => {
  const [formData, setFormData] = useState({
    issue: '',
    ticketNumber: '',
    serviceCenter: '',
    cost: '',
    status: 'pending', // 'pending' | 'in_progress' | 'resolved' | 'replaced'
    resolutionNotes: '',
  });

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.issue.trim()) return;
    setIsLoading(true);
    const success = await onSave(formData);
    setIsLoading(false);
    if (success) {
      setFormData({
        issue: '',
        ticketNumber: '',
        serviceCenter: '',
        cost: '',
        status: 'pending',
        resolutionNotes: '',
      });
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Log Service Claim for ${productName || 'Product'}`} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Issue / Problem Description"
          placeholder="e.g. Display backlight flickering, cooling gas leak"
          required
          value={formData.issue}
          onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Service Ticket / RMA Number"
            placeholder="e.g. SR-89210-IN"
            value={formData.ticketNumber}
            onChange={(e) => setFormData({ ...formData, ticketNumber: e.target.value })}
          />

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5 font-display">
              Claim Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141418] text-sm text-zinc-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
            >
              <option value="pending">Claim Raised / Pending</option>
              <option value="in_progress">Technician Assigned / Under Repair</option>
              <option value="resolved">Resolved / Fixed</option>
              <option value="replaced">Unit Replaced with New</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Service Center / Technician"
            placeholder="e.g. Official Brand Care Center"
            value={formData.serviceCenter}
            onChange={(e) => setFormData({ ...formData, serviceCenter: e.target.value })}
          />

          <Input
            label="Out of Pocket Cost (₹, 0 if free)"
            type="number"
            placeholder="0"
            value={formData.cost}
            onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
          />
        </div>

        <Input
          label="Resolution Notes (Optional)"
          placeholder="e.g. Replaced display panel under free warranty coverage"
          value={formData.resolutionNotes}
          onChange={(e) => setFormData({ ...formData, resolutionNotes: e.target.value })}
        />

        <div className="flex items-center justify-end gap-3 pt-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isLoading} icon={Wrench}>
            Save Service Ticket
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ClaimModal;
