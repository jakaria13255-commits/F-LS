import React, { useEffect, useRef, useState } from 'react';
import { Layers, Plus, X } from 'lucide-react';
import { SYSTEM_STANDARDS } from '../data/equipmentConditions';
import {
  BulkUpdatePayload,
  OperationalStatus,
} from '../types/fireSafety';

interface BulkUpdateModalProps {
  isOpen: boolean;
  selectedCount: number;
  inspectors: string[];
  isSheetAutoSyncActive: boolean;
  onClose: () => void;
  onQuickAddInspector: (name: string) => void;
  onSubmit: (updates: BulkUpdatePayload) => void;
}

const STATUS_OPTIONS: OperationalStatus[] = [
  'Operational',
  'Attention Needed',
  'Critical',
];

export const BulkUpdateModal: React.FC<BulkUpdateModalProps> = ({
  isOpen,
  selectedCount,
  inspectors,
  isSheetAutoSyncActive,
  onClose,
  onQuickAddInspector,
  onSubmit,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const nextSixMonths = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [applyLastInspection, setApplyLastInspection] = useState(true);
  const [lastInspectionDate, setLastInspectionDate] = useState(today);

  const [applyNextDue, setApplyNextDue] = useState(true);
  const [nextDueDate, setNextDueDate] = useState(nextSixMonths);

  const [applyPressure, setApplyPressure] = useState(false);
  const [pressureCondition, setPressureCondition] = useState(
    'Nominal — Gauge Green, Pin & Seal Intact'
  );

  const [applyStatus, setApplyStatus] = useState(false);
  const [operationalStatus, setOperationalStatus] =
    useState<OperationalStatus>('Operational');

  const [applyInspector, setApplyInspector] = useState(false);
  const [inspectorName, setInspectorName] = useState('');
  const [showQuickAddInspector, setShowQuickAddInspector] = useState(false);
  const [newInspectorName, setNewInspectorName] = useState('');

  const [applyRemarks, setApplyRemarks] = useState(false);
  const [remarks, setRemarks] = useState('');

  const wasOpenRef = useRef<boolean>(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    setApplyLastInspection(true);
    setLastInspectionDate(today);
    setApplyNextDue(true);
    setNextDueDate(nextSixMonths);
    setApplyPressure(false);
    setPressureCondition('Nominal — Gauge Green, Pin & Seal Intact');
    setApplyStatus(false);
    setOperationalStatus('Operational');
    setApplyInspector(false);
    setInspectorName(inspectors[0] || '');
    setShowQuickAddInspector(inspectors.length === 0);
    setNewInspectorName('');
    setApplyRemarks(false);
    setRemarks('');
  }, [isOpen, inspectors]);

  if (!isOpen) return null;

  const hasAnySelectedField =
    applyLastInspection ||
    applyNextDue ||
    applyPressure ||
    applyStatus ||
    (applyInspector && Boolean(inspectorName.trim())) ||
    applyRemarks;

  const handleSaveQuickInspector = () => {
    const trimmed = newInspectorName.trim();
    if (!trimmed) return;
    onQuickAddInspector(trimmed);
    setInspectorName(trimmed);
    setApplyInspector(true);
    setNewInspectorName('');
    setShowQuickAddInspector(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnySelectedField) return;

    const payload: BulkUpdatePayload = {};
    if (applyLastInspection) payload.lastInspectionDate = lastInspectionDate;
    if (applyNextDue) payload.nextDueDate = nextDueDate;
    if (applyPressure) payload.pressureCondition = pressureCondition;
    if (applyStatus) payload.operationalStatus = operationalStatus;
    if (applyInspector && inspectorName.trim()) {
      payload.inspectorName = inspectorName.trim();
    }
    if (applyRemarks) payload.remarks = remarks.trim();

    onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-update-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-900">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="bulk-update-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                Bulk Update {selectedCount} Selected{' '}
                {selectedCount === 1 ? 'Record' : 'Records'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Check the fields you want to update simultaneously across all
                selected fire equipment items.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close bulk update modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Last Inspection */}
            <div className="rounded-lg border border-slate-200 p-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={applyLastInspection}
                  onChange={(e) => setApplyLastInspection(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                Last Inspection Date
              </label>
              <input
                type="date"
                value={lastInspectionDate}
                disabled={!applyLastInspection}
                onChange={(e) => setLastInspectionDate(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 disabled:bg-slate-100 disabled:opacity-50"
              />
            </div>

            {/* Next Due Date */}
            <div className="rounded-lg border border-slate-200 p-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={applyNextDue}
                  onChange={(e) => setApplyNextDue(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                Next Due Date
              </label>
              <input
                type="date"
                value={nextDueDate}
                disabled={!applyNextDue}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 disabled:bg-slate-100 disabled:opacity-50"
              />
            </div>

            {/* Physical Condition */}
            <div className="rounded-lg border border-slate-200 p-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={applyPressure}
                  onChange={(e) => setApplyPressure(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                Physical Condition
              </label>
              <select
                value={pressureCondition}
                disabled={!applyPressure}
                onChange={(e) => setPressureCondition(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:bg-slate-100 disabled:opacity-50"
              >
                {Object.values(SYSTEM_STANDARDS).map((std) => (
                  <optgroup key={std.group} label={std.group}>
                    {std.conditions.map((opt) => (
                      <option key={`${std.group}-${opt.label}`} value={opt.label}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Operational Status */}
            <div className="rounded-lg border border-slate-200 p-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={applyStatus}
                  onChange={(e) => setApplyStatus(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                Operational Status
              </label>
              <select
                value={operationalStatus}
                disabled={!applyStatus}
                onChange={(e) =>
                  setOperationalStatus(e.target.value as OperationalStatus)
                }
                className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:bg-slate-100 disabled:opacity-50"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Assigned Safety Officer / Inspector Dropdown */}
          <div className="rounded-lg border border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={applyInspector}
                  onChange={(e) => setApplyInspector(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                Assigned Safety Officer / Inspector
              </label>
              <button
                type="button"
                onClick={() => setShowQuickAddInspector((v) => !v)}
                className="text-[11px] font-medium text-slate-600 underline hover:text-slate-900"
              >
                {showQuickAddInspector ? 'Hide add' : '+ Add to dropdown'}
              </button>
            </div>

            <select
              value={inspectorName}
              disabled={!applyInspector}
              onChange={(e) => setInspectorName(e.target.value)}
              className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:bg-slate-100 disabled:opacity-50"
            >
              {inspectors.length === 0 ? (
                <option value="">-- Add inspector name below first --</option>
              ) : (
                inspectors.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))
              )}
            </select>

            {showQuickAddInspector && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newInspectorName}
                  onChange={(e) => setNewInspectorName(e.target.value)}
                  placeholder="Inspector name (e.g., Md. Arifur Rahman)"
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleSaveQuickInspector}
                  disabled={!newInspectorName.trim()}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>
            )}
          </div>

          {/* Remarks */}
          <div className="rounded-lg border border-slate-200 p-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
              <input
                type="checkbox"
                checked={applyRemarks}
                onChange={(e) => setApplyRemarks(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900"
              />
              Inspection Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              disabled={!applyRemarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g., Monthly pressure & seal verification completed."
              className="mt-2 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 disabled:bg-slate-100 disabled:opacity-50"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-500">
              {isSheetAutoSyncActive
                ? 'Google Sheets Auto-Sync is active and will prompt to confirm sync.'
                : 'Updates all selected rows in your workspace.'}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!hasAnySelectedField}
                className="whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Apply to {selectedCount} Items
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
