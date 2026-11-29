import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { FloorSummaryRow } from '../types/fireSafety';

interface FloorSummaryTableProps {
  summaries: FloorSummaryRow[];
  selectedFloor: string;
  onSelectFloor: (floor: string) => void;
  onInspectFloorView: (floor: string) => void;
  onOpenFloorManager?: () => void;
  showAdminActions?: boolean;
}

export const FloorSummaryTable: React.FC<FloorSummaryTableProps> = ({
  summaries,
  selectedFloor,
  onSelectFloor,
  onInspectFloorView,
  onOpenFloorManager,
  showAdminActions = false,
}) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/60 px-5 py-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Floor-by-Floor Readiness Matrix
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any floor row to inspect equipment for that floor
          </p>
        </div>
        {showAdminActions && onOpenFloorManager && (
          <div className="flex items-center gap-3">
            {selectedFloor !== 'ALL' && (
              <button
                type="button"
                onClick={() => onSelectFloor('ALL')}
                className="whitespace-nowrap shrink-0 text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
              >
                Clear Floor Filter
              </button>
            )}
            <button
              type="button"
              onClick={onOpenFloorManager}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Building2 className="h-3.5 w-3.5" />
              Manage Floors
            </button>
          </div>
        )}
      </div>

      {summaries.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="font-display text-sm font-semibold text-slate-900">
            No factory floors configured yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add your factory floor names, occupancy types, and area (Sft) to
            monitor floor-wise fire safety compliance.
          </p>
          <button
            type="button"
            onClick={onOpenFloorManager}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Floor &amp; Location
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-2.5">Floor &amp; Occupancy</th>
                <th className="px-3 py-2.5 text-right">Area</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5 text-right">Extinguishers</th>
                <th className="px-3 py-2.5 text-right">Protection</th>
                <th className="px-3 py-2.5 text-right">Detection</th>
                <th className="px-3 py-2.5 text-right">Illum. &amp; PPE</th>
                <th className="px-3 py-2.5 text-right">Doors / Pumps</th>
                <th className="px-4 py-2.5">Readiness</th>
                <th className="px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {summaries.map((row) => {
                const isSelected = selectedFloor === row.floor;
                return (
                  <tr
                    key={row.floor}
                    onClick={() => {
                      onSelectFloor(row.floor);
                      onInspectFloorView(row.floor);
                    }}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-5 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                            <span>{row.floor}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>
                          {row.floorLocation && (
                            <div className="max-w-xs truncate text-[11px] font-normal text-slate-500">
                              {row.floorLocation}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {row.areaSft || '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums font-bold text-slate-900">
                      {row.totalUnits}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.extinguishers}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.hydrantsAndSprinklers}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.detectionAndAlarms}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.emergencyAndPpe}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {row.generalSafety + row.firePumps}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${
                              row.totalUnits === 0
                                ? 'bg-slate-300'
                                : row.readinessPercent >= 95
                                ? 'bg-emerald-600'
                                : row.readinessPercent >= 80
                                ? 'bg-amber-500'
                                : 'bg-red-600'
                            }`}
                            style={{
                              width: `${row.totalUnits > 0 ? row.readinessPercent : 0}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums font-semibold text-slate-900">
                          {row.totalUnits > 0 ? `${row.readinessPercent}%` : '—'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {row.totalUnits === 0 ? (
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          No units
                        </span>
                      ) : row.statusLabel === 'Compliant' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Compliant
                        </span>
                      ) : row.statusLabel === 'Action Required' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          Attention ({row.attentionCount})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          Critical ({row.criticalCount})
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
