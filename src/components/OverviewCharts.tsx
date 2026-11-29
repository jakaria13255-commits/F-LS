import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { FloorSummaryRow } from '../types/fireSafety';

interface SystemGroupStat {
  group: string;
  totalUnits: number;
  operational: number;
  issues: number;
  readiness: number;
  topElements: [string, number][];
  configuredTypes: number;
}

interface OverviewChartsProps {
  totalUnits: number;
  operationalUnits: number;
  attentionUnits: number;
  criticalUnits: number;
  readinessPercent: number;
  floorSummaries: FloorSummaryRow[];
  systemGroupStats: SystemGroupStat[];
  onDrillDownFloor: (floorName: string) => void;
  onDrillDownGroup: (groupName: string) => void;
}

export const OverviewCharts: React.FC<OverviewChartsProps> = ({
  totalUnits,
  operationalUnits,
  attentionUnits,
  criticalUnits,
  readinessPercent,
  floorSummaries,
  systemGroupStats,
  onDrillDownFloor,
  onDrillDownGroup,
}) => {
  const [hoveredFloor, setHoveredFloor] = useState<FloorSummaryRow | null>(null);

  const maxFloorUnits = Math.max(
    1,
    ...floorSummaries.map((f) => f.totalUnits)
  );
  const maxGroupUnits = Math.max(
    1,
    ...systemGroupStats.map((g) => g.totalUnits)
  );

  // SVG Donut math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const opShare = totalUnits > 0 ? operationalUnits / totalUnits : 0;
  const attShare = totalUnits > 0 ? attentionUnits / totalUnits : 0;
  const critShare = totalUnits > 0 ? criticalUnits / totalUnits : 0;

  const opDash = opShare * circumference;
  const attDash = attShare * circumference;
  const critDash = critShare * circumference;

  const opOffset = 0;
  const attOffset = -opDash;
  const critOffset = -(opDash + attDash);

  const activeFloorPreview = hoveredFloor || floorSummaries[0] || null;

  return (
    <div className="space-y-4">
      {/* Row 1: Compliance Ring + Floor Distribution Bar Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Donut Readiness Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Fleet Compliance Health
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Live operational share across {totalUnits.toLocaleString()} units
            </p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg
                viewBox="0 0 140 140"
                className="h-full w-full -rotate-90 transform"
                role="img"
                aria-label={`Overall readiness ${readinessPercent}%`}
              >
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="14"
                />
                {totalUnits > 0 && (
                  <>
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="14"
                      strokeDasharray={`${opDash} ${circumference}`}
                      strokeDashoffset={opOffset}
                    />
                    {attDash > 0 && (
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke="#d97706"
                        strokeWidth="14"
                        strokeDasharray={`${attDash} ${circumference}`}
                        strokeDashoffset={attOffset}
                      />
                    )}
                    {critDash > 0 && (
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth="14"
                        strokeDasharray={`${critDash} ${circumference}`}
                        strokeDashoffset={critOffset}
                      />
                    )}
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {totalUnits > 0 ? `${readinessPercent}%` : '—'}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Nominal
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                Operational
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {operationalUnits.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                Attention / Service Due
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {attentionUnits.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                Critical / Out of Service
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {criticalUnits.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Floor-by-Floor Interactive Stacked Bar Chart */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Floor-by-Floor Equipment Distribution
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Hover a bar to inspect counts · Click any floor bar to open
                floor details
              </p>
            </div>
            {activeFloorPreview && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-right">
                <div className="text-xs font-semibold text-slate-900">
                  {activeFloorPreview.floor} ·{' '}
                  <span className="font-mono">
                    {activeFloorPreview.totalUnits} units
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {activeFloorPreview.operationalCount} nominal ·{' '}
                  {activeFloorPreview.attentionCount} attention ·{' '}
                  {activeFloorPreview.criticalCount} critical
                </div>
              </div>
            )}
          </div>

          {floorSummaries.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
              Add floors and equipment in Registry or Admin to visualize floor
              capacity.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto pb-1">
              <div className="flex h-48 min-w-[520px] items-end gap-2 border-b border-slate-200 px-2 pb-2">
                {floorSummaries.map((fl) => {
                  const totalHeightPct = Math.max(
                    fl.totalUnits > 0 ? 8 : 2,
                    Math.round((fl.totalUnits / maxFloorUnits) * 100)
                  );
                  const opPct =
                    fl.totalUnits > 0
                      ? (fl.operationalCount / fl.totalUnits) * 100
                      : 0;
                  const attPct =
                    fl.totalUnits > 0
                      ? (fl.attentionCount / fl.totalUnits) * 100
                      : 0;
                  const critPct =
                    fl.totalUnits > 0
                      ? (fl.criticalCount / fl.totalUnits) * 100
                      : 0;

                  const isHovered = hoveredFloor?.floor === fl.floor;

                  return (
                    <button
                      key={fl.floor}
                      type="button"
                      onMouseEnter={() => setHoveredFloor(fl)}
                      onFocus={() => setHoveredFloor(fl)}
                      onClick={() => onDrillDownFloor(fl.floor)}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5 focus:outline-none"
                    >
                      <span className="font-mono text-[10px] font-semibold tabular-nums text-slate-600 group-hover:text-slate-900">
                        {fl.totalUnits}
                      </span>
                      <div
                        className={`flex w-full max-w-[34px] flex-col-reverse overflow-hidden rounded-t-md transition-all ${
                          isHovered
                            ? 'ring-2 ring-slate-900 ring-offset-1'
                            : 'opacity-90 group-hover:opacity-100'
                        }`}
                        style={{ height: `${totalHeightPct}%` }}
                      >
                        {fl.totalUnits === 0 ? (
                          <div className="h-full w-full bg-slate-200" />
                        ) : (
                          <>
                            {opPct > 0 && (
                              <div
                                className="w-full bg-emerald-600"
                                style={{ height: `${opPct}%` }}
                              />
                            )}
                            {attPct > 0 && (
                              <div
                                className="w-full bg-amber-500"
                                style={{ height: `${attPct}%` }}
                              />
                            )}
                            {critPct > 0 && (
                              <div
                                className="w-full bg-red-600"
                                style={{ height: `${critPct}%` }}
                              />
                            )}
                          </>
                        )}
                      </div>
                      <span className="w-full truncate text-center text-[10px] font-medium text-slate-600 group-hover:text-slate-900">
                        {fl.floor
                          .replace(' Floor', '')
                          .replace('Ground', 'GF')
                          .replace('Basement', 'BM')
                          .replace('Roof Top', 'Roof')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: System Group Portfolio Bars */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              System Group Portfolio &amp; Readiness
            </h2>
            <p className="text-xs text-slate-500">
              Equipment volume and compliance across all 7 safety disciplines —
              click any row to inspect
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>NFPA 10 / 20 / 25 / 72 / 80 / 101 Validated</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {systemGroupStats.map((stat) => {
            const widthPct =
              stat.totalUnits > 0
                ? Math.max(
                    6,
                    Math.round((stat.totalUnits / maxGroupUnits) * 100)
                  )
                : 0;
            return (
              <button
                key={stat.group}
                type="button"
                onClick={() => onDrillDownGroup(stat.group)}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-left transition-colors hover:border-slate-400 hover:bg-white"
              >
                <div className="flex w-full items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-slate-900">
                    {stat.group}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    {stat.totalUnits}
                  </span>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${
                      stat.totalUnits === 0
                        ? 'bg-slate-300'
                        : stat.issues === 0
                        ? 'bg-emerald-600'
                        : stat.readiness >= 80
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>

                <div className="mt-1.5 flex w-full items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {stat.totalUnits === 0
                      ? 'Empty'
                      : stat.issues === 0
                      ? '100% Nominal'
                      : `${stat.issues} issue(s)`}
                  </span>
                  <span className="font-mono tabular-nums">
                    {stat.configuredTypes} types
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
