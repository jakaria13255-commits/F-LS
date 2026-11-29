import React from 'react';
import {
  Building2,
  ClipboardCheck,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { EQUIPMENT_SYSTEM_GROUPS } from '../data/dekkoMirpurTemplate';
import { getUnitCount, inferSystemGroup } from '../lib/safetyCalculations';
import {
  CategoryItem,
  FireEquipmentItem,
  FloorItem,
  FloorSummaryRow,
  OperationalStatus,
} from '../types/fireSafety';

interface FloorEquipmentViewProps {
  floors: FloorItem[];
  summaries: FloorSummaryRow[];
  categories: CategoryItem[];
  equipment: FireEquipmentItem[];
  activeFloorName: string;
  onSelectFloor: (floorName: string) => void;
  onOpenAddForFloor: (floorName: string, groupName?: string) => void;
  onEditItem: (item: FireEquipmentItem) => void;
  onDeleteItem: (item: FireEquipmentItem) => void;
  onQuickInspect: (item: FireEquipmentItem) => void;
  onQuickAdjustQty: (item: FireEquipmentItem, delta: number) => void;
  onQuickChangeStatus: (
    item: FireEquipmentItem,
    status: OperationalStatus
  ) => void;
  onOpenFloorManager: () => void;
}

export const FloorEquipmentView: React.FC<FloorEquipmentViewProps> = ({
  floors,
  summaries,
  categories,
  equipment,
  activeFloorName,
  onSelectFloor,
  onOpenAddForFloor,
  onEditItem,
  onDeleteItem,
  onQuickInspect,
  onQuickAdjustQty,
  onQuickChangeStatus,
  onOpenFloorManager,
}) => {
  if (summaries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <Building2 className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
          No Factory Floors Added Yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
          Add your floors and occupancy details first so you can view and update
          fire equipment floor-by-floor.
        </p>
        <button
          type="button"
          onClick={onOpenFloorManager}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Floors &amp; Locations
        </button>
      </div>
    );
  }

  const currentFloorName =
    summaries.some((s) => s.floor === activeFloorName)
      ? activeFloorName
      : summaries[0].floor;

  const currentSummary = summaries.find((s) => s.floor === currentFloorName)!;
  const currentFloorMeta = floors.find((f) => f.name === currentFloorName);
  const floorItems = equipment.filter((e) => e.floor === currentFloorName);

  const orderedGroups = Array.from(
    new Set([
      ...EQUIPMENT_SYSTEM_GROUPS,
      ...categories.map((c) => c.group).filter(Boolean),
      ...floorItems.map((i) =>
        inferSystemGroup(i.category, i.systemGroup, categories)
      ),
    ])
  );

  const groupedFloorItems = orderedGroups
    .map((group) => ({
      group,
      items: floorItems.filter(
        (i) =>
          inferSystemGroup(i.category, i.systemGroup, categories) === group
      ),
    }))
    .filter((entry) => entry.items.length > 0);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Floor Directory Rail */}
      <div className="lg:col-span-3">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Factory Floors ({summaries.length})
            </span>
            <button
              type="button"
              onClick={onOpenFloorManager}
              className="text-[11px] font-medium text-slate-600 underline hover:text-slate-900"
            >
              Edit
            </button>
          </div>
          <div className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
            {summaries.map((row) => {
              const isSelected = row.floor === currentFloorName;
              return (
                <button
                  key={row.floor}
                  type="button"
                  onClick={() => onSelectFloor(row.floor)}
                  className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">
                      {row.floor}
                    </div>
                    <div
                      className={`truncate text-[11px] ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {row.areaSft || row.floorLocation || 'Floor section'}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-xs font-bold tabular-nums">
                      {row.totalUnits}
                    </div>
                    <div
                      className={`font-mono text-[10px] ${
                        isSelected
                          ? 'text-slate-300'
                          : row.criticalCount > 0
                          ? 'text-red-600'
                          : row.attentionCount > 0
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {row.totalUnits > 0 ? `${row.readinessPercent}%` : '—'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Segregated Floor Workspace */}
      <div className="space-y-4 lg:col-span-9">
        {/* Selected Floor Profile Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {currentFloorName}
                </h2>
                {currentSummary.areaSft && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                    {currentSummary.areaSft}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">
                  Occupancy:
                </span>{' '}
                {currentFloorMeta?.location || 'Not specified'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenAddForFloor(currentFloorName)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to {currentFloorName}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                Total Floor Units
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                {currentSummary.totalUnits}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                Operational
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-700">
                {currentSummary.operationalCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                Attention Needed
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-700">
                {currentSummary.attentionCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                Critical
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-red-700">
                {currentSummary.criticalCount}
              </div>
            </div>
          </div>
        </div>

        {/* Segregated Equipment Groups for This Floor */}
        {groupedFloorItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No equipment logged on {currentFloorName} yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use the &ldquo;Add to {currentFloorName}&rdquo; button above to
              record DCP/CO2 extinguishers, detectors, lights, valves, or PPE.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedFloorItems.map(({ group, items }) => {
              const groupUnits = items.reduce(
                (sum, i) => sum + getUnitCount(i),
                0
              );
              return (
                <div
                  key={group}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                        {group}
                      </h3>
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        · {groupUnits} units
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAddForFloor(currentFloorName, group)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add {group}
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const units = getUnitCount(item);
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-slate-900">
                                {item.category}
                              </span>
                              {item.capacityQty && (
                                <span className="font-mono text-[11px] text-slate-500">
                                  ({item.capacityQty})
                                </span>
                              )}
                              {item.serialNumber && (
                                <span className="font-mono text-[11px] text-slate-400">
                                  #{item.serialNumber}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
                              <span className="font-medium text-slate-700">
                                {item.pressureCondition}
                              </span>
                              <span>· {item.inspectorName}</span>
                              <span>· Due {item.nextDueDate}</span>
                              {item.remarks && (
                                <span className="truncate max-w-xs">
                                  · {item.remarks}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            {/* Inline Quick Qty Stepper */}
                            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                              <button
                                type="button"
                                onClick={() => onQuickAdjustQty(item, -1)}
                                disabled={units <= 1}
                                className="px-2 py-1 text-slate-600 hover:bg-slate-200/60 disabled:opacity-40"
                                title="Decrease quantity by 1"
                                aria-label={`Decrease ${item.category} quantity`}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[2.5rem] px-2 text-center font-mono text-xs font-bold tabular-nums text-slate-900">
                                {units}
                              </span>
                              <button
                                type="button"
                                onClick={() => onQuickAdjustQty(item, 1)}
                                className="px-2 py-1 text-slate-600 hover:bg-slate-200/60"
                                title="Increase quantity by 1"
                                aria-label={`Increase ${item.category} quantity`}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            {/* Quick Status Selector */}
                            <select
                              value={item.operationalStatus}
                              onChange={(e) =>
                                onQuickChangeStatus(
                                  item,
                                  e.target.value as OperationalStatus
                                )
                              }
                              aria-label={`Change status for ${item.category}`}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold focus:outline-none ${
                                item.operationalStatus === 'Operational'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : item.operationalStatus ===
                                    'Attention Needed'
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-red-200 bg-red-50 text-red-800'
                              }`}
                            >
                              <option value="Operational">Operational</option>
                              <option value="Attention Needed">
                                Attention Needed
                              </option>
                              <option value="Critical">Critical</option>
                            </select>

                            {/* Quick Actions */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onQuickInspect(item)}
                                title="Mark Inspected Today"
                                className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-50"
                                aria-label={`Mark ${item.category} inspected today`}
                              >
                                <ClipboardCheck className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditItem(item)}
                                title="Edit Details"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                aria-label={`Edit ${item.category}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteItem(item)}
                                title="Delete"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                aria-label={`Delete ${item.category}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
