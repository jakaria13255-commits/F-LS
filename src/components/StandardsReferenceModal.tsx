import React from 'react';
import { BookOpen, CheckCircle2, X } from 'lucide-react';
import { SYSTEM_STANDARDS } from '../data/equipmentConditions';

interface StandardsReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StandardsReferenceModal: React.FC<StandardsReferenceModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const entries = Object.values(SYSTEM_STANDARDS);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="standards-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-red-600" />
            <div>
              <h2
                id="standards-modal-title"
                className="font-display text-base font-semibold text-slate-900"
              >
                NFPA &amp; RMG Fire Safety Inspection Standards Reference
              </h2>
              <p className="text-xs text-slate-500">
                Compliance criteria used to validate Fire Doors (NFPA 80),
                Extinguishers (NFPA 10), Pumps (NFPA 20), Sprinklers (NFPA 25),
                &amp; Alarms (NFPA 72)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close standards guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {entries.map((std) => (
            <div
              key={std.group}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
                  {std.group}
                </h3>
                <span className="text-[11px] font-medium text-red-700">
                  {std.standardRef.split('(')[0].trim()}
                </span>
              </div>
              <div className="mt-1.5 text-[11px] font-medium text-slate-500">
                Frequency: {std.inspectionFrequency}
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {std.keyChecklist.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-1.5 text-xs text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-200 pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
