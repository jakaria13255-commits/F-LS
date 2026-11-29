import React, { useMemo, useState } from 'react';
import { Building2, Layers, Plus } from 'lucide-react';
import { EQUIPMENT_SYSTEM_GROUPS } from '../data/dekkoMirpurTemplate';
import { getUnitCount, inferSystemGroup } from '../lib/safetyCalculations';
import {
  CategoryItem,
  FireEquipmentItem,
  FloorItem,
} from '../types/fireSafety';

interface EquipmentMatrixViewProps {
  floors: FloorItem[];
  categories: CategoryItem[];
  equipment: FireEquipmentItem[];
  onCellClickEdit: (item: FireEquipmentItem) => void;
  onCellClickAdd: (
    floorName: string,
    groupName: string,
    categoryName: string
  ) => void;
  onOpenSetup: () => void;
}

export const EquipmentMatrixView: React.FC<EquipmentMatrixViewProps> = ({
  floors,
  categories,
  equipment,
  onCellClickEdit,
  onCellClickAdd,
  onOpenSetup,
}) => {
  const availableGroups = useMemo(() => {
    return Array.from(
      new Set([
        ...EQUIPMENT_SYSTEM_GROUPS,
        ...categories.map((c) => c.group).filter(Boolean),
        ...equipment.map((e) =>
          inferSystemGroup(e.category, e.systemGroup, categories)
        ),
      ])
    );
  }, [categories, equipment]);

  const [selectedGroup, setSelectedGroup] = useState<string>(
    'Fire Extinguisher'
  );

  const floorNames = useMemo(() => {
    return Array.from(
      new Set([
        ...floors.map((f) => f.name),
        ...equipment.map((e) => e.floor).filter(Boolean),
      ])
    );
  }, [floors, equipment]);

  const groupRows = useMemo(() => {
    const namesFromCats = categories
      .filter((c) => c.group === selectedGroup)
      .map((c) => c.name);
    const namesFromEquipment = equipment
      .filter(
        (e) =>
          inferSystemGroup(e.category, e.systemGroup, categories) ===
          selectedGroup
      )
      .map((e) => e.category);
    return Array.from(new Set([...namesFromCats, ...namesFromEquipment]));
  }, [categories, equipment, selectedGroup]);

  if (floorNames.length === 0 || categories.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <Layers className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
          Floor × Equipment Matrix Ready Once Configured
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
          Add your floors and equipment groups (or load the Dekko Mirpur
          preset) to view the full cross-floor quantity matrix.
        </p>
        <button
          type="button"
          onClick={onOpenSetup}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Building2 className="h-3.5 w-3.5" />
          Setup Floors &amp; Equipment
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            {selectedGroup} · Floor-by-Floor Matrix
          </h2>
          <p className="text-xs text-slate-500">
            Click any cell to add or update equipment count for that floor
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="matrix-group-select"
            className="text-xs font-medium text-slate-600"
          >
            System Group:
          </label>
          <select
            id="matrix-group-select"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
          >
            {availableGroups.map((grp) => {
              const grpTotal = equipment
                .filter(
                  (e) =>
                    inferSystemGroup(e.category, e.systemGroup, categories) ===
                    grp
                )
                .reduce((s, e) => s + getUnitCount(e), 0);
              return (
                <option key={grp} value={grp}>
                  {grp} ({grpTotal})
                </option>
              );
            })}
          </select>
          <span className="font-mono text-xs text-slate-500">
            {groupRows.length} types × {floorNames.length} floors
          </span>
        </div>
      </div>

        {groupRows.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            No equipment items configured under {selectedGroup} yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="sticky left-0 z-10 min-w-[210px] border-r border-slate-200 bg-slate-50 px-4 py-2.5">
                    Equipment Element
                  </th>
                  {floorNames.map((fl) => (
                    <th
                      key={fl}
                      className="min-w-[82px] px-2.5 py-2.5 text-center whitespace-nowrap"
                    >
                      {fl}
                    </th>
                  ))}
                  <th className="border-l border-slate-200 bg-slate-100 px-4 py-2.5 text-right font-bold text-slate-900">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {groupRows.map((catName) => {
                  const rowTotal = equipment
                    .filter(
                      (e) =>
                        e.category === catName &&
                        inferSystemGroup(
                          e.category,
                          e.systemGroup,
                          categories
                        ) === selectedGroup
                    )
                    .reduce((sum, e) => sum + getUnitCount(e), 0);

                  return (
                    <tr key={catName} className="hover:bg-slate-50/70">
                      <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-900">
                        {catName}
                      </td>
                      {floorNames.map((flName) => {
                        const cellItems = equipment.filter(
                          (e) =>
                            e.floor === flName &&
                            e.category === catName &&
                            inferSystemGroup(
                              e.category,
                              e.systemGroup,
                              categories
                            ) === selectedGroup
                        );
                        const cellSum = cellItems.reduce(
                          (s, i) => s + getUnitCount(i),
                          0
                        );
                        const hasCritical = cellItems.some(
                          (i) => i.operationalStatus === 'Critical'
                        );
                        const hasAttention = cellItems.some(
                          (i) => i.operationalStatus === 'Attention Needed'
                        );

                        return (
                          <td
                            key={flName}
                            className="p-1 text-center font-mono tabular-nums"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (cellItems.length > 0) {
                                  onCellClickEdit(cellItems[0]);
                                } else {
                                  onCellClickAdd(
                                    flName,
                                    selectedGroup,
                                    catName
                                  );
                                }
                              }}
                              title={
                                cellItems.length > 0
                                  ? `Edit ${catName} on ${flName}`
                                  : `Add ${catName} to ${flName}`
                              }
                              className={`inline-flex h-7 min-w-[2.5rem] items-center justify-center rounded-md px-2 text-xs transition-colors ${
                                cellSum === 0
                                  ? 'text-slate-300 hover:bg-slate-100 hover:text-slate-700'
                                  : hasCritical
                                  ? 'bg-red-50 font-bold text-red-700 hover:bg-red-100'
                                  : hasAttention
                                  ? 'bg-amber-50 font-bold text-amber-700 hover:bg-amber-100'
                                  : 'bg-slate-100 font-semibold text-slate-900 hover:bg-slate-200'
                              }`}
                            >
                              {cellSum > 0 ? (
                                cellSum
                              ) : (
                                <Plus className="h-3 w-3 opacity-60" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                      <td className="border-l border-slate-200 bg-slate-50 px-4 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900">
                        {rowTotal}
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
