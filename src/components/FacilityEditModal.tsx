import React, { useEffect, useState } from 'react';
import { Building2, X } from 'lucide-react';
import { FacilityInfo } from '../types/fireSafety';

interface FacilityEditModalProps {
  isOpen: boolean;
  facilityInfo: FacilityInfo;
  onClose: () => void;
  onSave: (updated: FacilityInfo) => void;
}

export const FacilityEditModal: React.FC<FacilityEditModalProps> = ({
  isOpen,
  facilityInfo,
  onClose,
  onSave,
}) => {
  const [companyName, setCompanyName] = useState(facilityInfo.companyName);
  const [address, setAddress] = useState(facilityInfo.address);
  const [totalAreaSft, setTotalAreaSft] = useState(facilityInfo.totalAreaSft);
  const [waterTankVolume, setWaterTankVolume] = useState(
    facilityInfo.waterTankVolume
  );
  const [pump1, setPump1] = useState(facilityInfo.pumps[0] || '');
  const [pump2, setPump2] = useState(facilityInfo.pumps[1] || '');
  const [pump3, setPump3] = useState(facilityInfo.pumps[2] || '');
  const [role1, setRole1] = useState(facilityInfo.signOffRoles[0] || '');
  const [role2, setRole2] = useState(facilityInfo.signOffRoles[1] || '');
  const [role3, setRole3] = useState(facilityInfo.signOffRoles[2] || '');

  useEffect(() => {
    if (!isOpen) return;
    setCompanyName(facilityInfo.companyName);
    setAddress(facilityInfo.address);
    setTotalAreaSft(facilityInfo.totalAreaSft);
    setWaterTankVolume(facilityInfo.waterTankVolume);
    setPump1(facilityInfo.pumps[0] || '');
    setPump2(facilityInfo.pumps[1] || '');
    setPump3(facilityInfo.pumps[2] || '');
    setRole1(facilityInfo.signOffRoles[0] || '');
    setRole2(facilityInfo.signOffRoles[1] || '');
    setRole3(facilityInfo.signOffRoles[2] || '');
  }, [isOpen, facilityInfo]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    onSave({
      companyName: companyName.trim(),
      address: address.trim(),
      totalAreaSft: totalAreaSft.trim(),
      waterTankVolume: waterTankVolume.trim(),
      pumps: [pump1.trim(), pump2.trim(), pump3.trim()].filter(Boolean),
      signOffRoles: [role1.trim(), role2.trim(), role3.trim()].filter(Boolean),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="facility-edit-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-slate-700" />
            <div>
              <h2
                id="facility-edit-title"
                className="font-display text-base font-semibold text-slate-900"
              >
                Edit Factory Header &amp; Report Details
              </h2>
              <p className="text-xs text-slate-500">
                Updates the dashboard header and PDF Executive Summary Report
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Factory / Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Total Floor Area (Sft)
              </label>
              <input
                type="text"
                value={totalAreaSft}
                onChange={(e) => setTotalAreaSft(e.target.value)}
                placeholder="e.g., 272,005 Sft"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Factory Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Water Tank Reserve Volume
              </label>
              <input
                type="text"
                value={waterTankVolume}
                onChange={(e) => setWaterTankVolume(e.target.value)}
                placeholder="e.g., 71,213 US Gallon"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-semibold text-slate-700">
              Fire Pump Specifications
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={pump1}
                onChange={(e) => setPump1(e.target.value)}
                placeholder="Electrical Pump"
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <input
                type="text"
                value={pump2}
                onChange={(e) => setPump2(e.target.value)}
                placeholder="Diesel Pump"
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <input
                type="text"
                value={pump3}
                onChange={(e) => setPump3(e.target.value)}
                placeholder="Jockey Pump"
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-semibold text-slate-700">
              PDF Report Sign-Off Designations
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={role1}
                onChange={(e) => setRole1(e.target.value)}
                placeholder="Role 1"
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <input
                type="text"
                value={role2}
                onChange={(e) => setRole2(e.target.value)}
                placeholder="Role 2"
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <input
                type="text"
                value={role3}
                onChange={(e) => setRole3(e.target.value)}
                placeholder="Role 3"
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Header Details
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
