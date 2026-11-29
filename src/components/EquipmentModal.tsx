import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Minus, Plus, X } from 'lucide-react';
import {
  getConditionsForGroup,
  getDefaultConditionForStatus,
  getStatusForCondition,
  SYSTEM_STANDARDS,
} from '../data/equipmentConditions';
import { EQUIPMENT_SYSTEM_GROUPS } from '../data/dekkoMirpurTemplate';
import {
  CategoryItem,
  FireEquipmentItem,
  FloorItem,
  OperationalStatus,
} from '../types/fireSafety';

interface EquipmentModalProps {
  isOpen: boolean;
  editingItem: FireEquipmentItem | null;
  floors: FloorItem[];
  categories: CategoryItem[];
  inspectors: string[];
  defaultFloor?: string;
  defaultGroup?: string;
  defaultCategory?: string;
  defaultInspector?: string;
  isSheetAutoSyncActive: boolean;
  onClose: () => void;
  onQuickAddFloor: (floor: FloorItem) => void;
  onQuickAddCategory: (cat: CategoryItem) => void;
  onQuickAddInspector: (inspectorName: string) => void;
  onSubmit: (items: FireEquipmentItem[], isEdit: boolean) => void;
}

const STATUS_OPTIONS: OperationalStatus[] = [
  'Operational',
  'Attention Needed',
  'Critical',
];

export const EquipmentModal: React.FC<EquipmentModalProps> = ({
  isOpen,
  editingItem,
  floors,
  categories,
  inspectors,
  defaultFloor,
  defaultGroup,
  defaultCategory,
  defaultInspector,
  isSheetAutoSyncActive,
  onClose,
  onQuickAddFloor,
  onQuickAddCategory,
  onQuickAddInspector,
  onSubmit,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const nextSixMonths = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [floor, setFloor] = useState<string>('');
  const [showQuickAddFloor, setShowQuickAddFloor] = useState<boolean>(false);
  const [newFloorName, setNewFloorName] = useState<string>('');
  const [newFloorLocation, setNewFloorLocation] = useState<string>('');

  const [systemGroup, setSystemGroup] = useState<string>('Fire Extinguisher');
  const [category, setCategory] = useState<string>('');
  const [showQuickAddCategory, setShowQuickAddCategory] =
    useState<boolean>(false);
  const [newCategoryName, setNewCategoryName] = useState<string>('');

  const [inspectorName, setInspectorName] = useState<string>('');
  const [showQuickAddInspector, setShowQuickAddInspector] =
    useState<boolean>(false);
  const [newInspectorName, setNewInspectorName] = useState<string>('');

  const [unitCount, setUnitCount] = useState<number>(1);
  const [operationalStatus, setOperationalStatus] =
    useState<OperationalStatus>('Operational');
  const [pressureCondition, setPressureCondition] = useState<string>(
    getDefaultConditionForStatus('Fire Extinguisher', 'Operational')
  );
  const [lastInspectionDate, setLastInspectionDate] = useState<string>(today);
  const [nextDueDate, setNextDueDate] = useState<string>(nextSixMonths);

  const [showOptionalDetails, setShowOptionalDetails] =
    useState<boolean>(false);
  const [zone, setZone] = useState<string>('');
  const [capacityQty, setCapacityQty] = useState<string>('');
  const [serialNumber, setSerialNumber] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');

  const wasOpenRef = useRef<boolean>(false);
  const prevEditingIdRef = useRef<string | null>(null);

  const availableGroups = useMemo(() => {
    return Array.from(
      new Set([
        ...EQUIPMENT_SYSTEM_GROUPS,
        ...categories.map((c) => c.group).filter(Boolean),
        ...(editingItem?.systemGroup ? [editingItem.systemGroup] : []),
      ])
    );
  }, [categories, editingItem]);

  const categoriesInSelectedGroup = useMemo(() => {
    const items = categories
      .filter((c) => c.group === systemGroup)
      .map((c) => c.name);
    if (
      editingItem?.category &&
      editingItem.systemGroup === systemGroup &&
      !items.includes(editingItem.category)
    ) {
      items.unshift(editingItem.category);
    }
    return Array.from(new Set(items));
  }, [categories, systemGroup, editingItem]);

  // Only initialize form values when modal opens OR target editingItem changes
  // (never reset while user is editing or quick-adding options!)
  useEffect(() => {
    const currentEditingId = editingItem?.id ?? null;
    const justOpened = isOpen && !wasOpenRef.current;
    const editingTargetChanged =
      isOpen && currentEditingId !== prevEditingIdRef.current;

    wasOpenRef.current = isOpen;
    prevEditingIdRef.current = currentEditingId;

    if (!isOpen) return;
    if (!justOpened && !editingTargetChanged) return;

    setShowQuickAddFloor(floors.length === 0);
    setShowQuickAddInspector(inspectors.length === 0);
    setNewFloorName('');
    setNewFloorLocation('');
    setNewCategoryName('');
    setNewInspectorName('');

    if (editingItem) {
      const resolvedGroup =
        editingItem.systemGroup ||
        categories.find((c) => c.name === editingItem.category)?.group ||
        'Fire Extinguisher';
      const validGroupConditions = getConditionsForGroup(resolvedGroup);
      const conditionExists = validGroupConditions.some(
        (c) => c.label === editingItem.pressureCondition
      );

      setFloor(editingItem.floor);
      setSystemGroup(resolvedGroup);
      setCategory(editingItem.category);
      setInspectorName(editingItem.inspectorName);
      setUnitCount(
        Number(editingItem.unitCount) > 0 ? Number(editingItem.unitCount) : 1
      );
      setOperationalStatus(editingItem.operationalStatus);
      setPressureCondition(
        conditionExists
          ? editingItem.pressureCondition
          : getDefaultConditionForStatus(
              resolvedGroup,
              editingItem.operationalStatus
            )
      );
      setLastInspectionDate(editingItem.lastInspectionDate);
      setNextDueDate(editingItem.nextDueDate);
      setZone(editingItem.zone);
      setCapacityQty(editingItem.capacityQty);
      setSerialNumber(editingItem.serialNumber);
      setRemarks(editingItem.remarks);
      setShowQuickAddCategory(false);
      setShowOptionalDetails(
        Boolean(editingItem.serialNumber || editingItem.remarks)
      );
    } else {
      const initialFloor =
        defaultFloor && defaultFloor !== 'ALL'
          ? defaultFloor
          : floors[0]?.name || '';
      const initialGroup =
        defaultGroup && defaultGroup !== 'ALL'
          ? defaultGroup
          : categories[0]?.group || 'Fire Extinguisher';
      const matchingCats = categories
        .filter((c) => c.group === initialGroup)
        .map((c) => c.name);
      const initialCat =
        defaultCategory && matchingCats.includes(defaultCategory)
          ? defaultCategory
          : matchingCats[0] || '';
      const initialInspector =
        defaultInspector && inspectors.includes(defaultInspector)
          ? defaultInspector
          : inspectors[0] || '';

      setFloor(initialFloor);
      setSystemGroup(initialGroup);
      setCategory(initialCat);
      setShowQuickAddCategory(matchingCats.length === 0);
      setInspectorName(initialInspector);
      setUnitCount(1);
      setOperationalStatus('Operational');
      setPressureCondition(
        getDefaultConditionForStatus(initialGroup, 'Operational')
      );
      setLastInspectionDate(today);
      setNextDueDate(nextSixMonths);
      setZone('');
      setCapacityQty('');
      setSerialNumber('');
      setRemarks('');
      setShowOptionalDetails(false);
    }
  }, [
    isOpen,
    editingItem,
    defaultFloor,
    defaultGroup,
    defaultCategory,
    defaultInspector,
    floors,
    categories,
    inspectors,
  ]);

  const handleGroupChange = (newGroup: string) => {
    setSystemGroup(newGroup);
    const matching = categories
      .filter((c) => c.group === newGroup)
      .map((c) => c.name);
    setCategory(matching[0] || '');
    setShowQuickAddCategory(matching.length === 0);
    setPressureCondition(
      getDefaultConditionForStatus(newGroup, operationalStatus)
    );
  };

  if (!isOpen) return null;

  const conditionOptions = getConditionsForGroup(systemGroup);
  const standardMeta = SYSTEM_STANDARDS[systemGroup];

  const handleSaveQuickFloor = () => {
    const trimmed = newFloorName.trim();
    if (!trimmed) return;
    onQuickAddFloor({
      id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      location: newFloorLocation.trim(),
    });
    setFloor(trimmed);
    setNewFloorName('');
    setNewFloorLocation('');
    setShowQuickAddFloor(false);
  };

  const handleSaveQuickCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    onQuickAddCategory({
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      group: systemGroup,
      name: trimmed,
    });
    setCategory(trimmed);
    setNewCategoryName('');
    setShowQuickAddCategory(false);
  };

  const handleSaveQuickInspector = () => {
    const trimmed = newInspectorName.trim();
    if (!trimmed) return;
    onQuickAddInspector(trimmed);
    setInspectorName(trimmed);
    setNewInspectorName('');
    setShowQuickAddInspector(false);
  };

  const handleStatusSelect = (status: OperationalStatus) => {
    setOperationalStatus(status);
    setPressureCondition(getDefaultConditionForStatus(systemGroup, status));
  };

  const handleConditionChange = (newCondition: string) => {
    setPressureCondition(newCondition);
    setOperationalStatus(getStatusForCondition(systemGroup, newCondition));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFloor = floor.trim();
    const cleanCategory = category.trim();
    const cleanInspector = inspectorName.trim();
    if (!cleanFloor || !cleanCategory || !cleanInspector) return;

    const safeUnitCount = Number(unitCount) > 0 ? Math.floor(unitCount) : 1;
    const selectedFloorObj = floors.find((f) => f.name === cleanFloor);

    const itemPayload: FireEquipmentItem = {
      id: editingItem ? editingItem.id : `eq-${Date.now()}`,
      floor: cleanFloor,
      systemGroup,
      category: cleanCategory,
      zone: zone.trim() || selectedFloorObj?.location || '',
      capacityQty:
        capacityQty.trim() ||
        `${safeUnitCount} ${safeUnitCount === 1 ? 'Unit' : 'Units'}`,
      unitCount: safeUnitCount,
      serialNumber: serialNumber.trim(),
      lastInspectionDate,
      nextDueDate,
      pressureCondition,
      operationalStatus,
      inspectorName: cleanInspector,
      remarks: remarks.trim(),
    };

    onSubmit([itemPayload], Boolean(editingItem));
  };

  const dropdownFloors = Array.from(
    new Set([
      ...floors.map((f) => f.name),
      ...(editingItem?.floor ? [editingItem.floor] : []),
    ])
  );

  const dropdownInspectors = Array.from(
    new Set([
      ...inspectors,
      ...(editingItem?.inspectorName ? [editingItem.inspectorName] : []),
    ])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipment-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3.5">
          <div>
            <h2
              id="equipment-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              {editingItem
                ? `Update · ${editingItem.category}`
                : 'Register Equipment'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {standardMeta?.standardRef ||
                'Pick Floor → System Group → Equipment & Condition'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Step 1: Categorized Floor & Equipment Selection */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700">
                    Floor
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQuickAddFloor((v) => !v)}
                    className="text-[11px] font-medium text-slate-600 underline hover:text-slate-900"
                  >
                    {showQuickAddFloor ? 'Hide add floor' : '+ New floor'}
                  </button>
                </div>
                <select
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {dropdownFloors.length === 0 ? (
                    <option value="">-- Add a floor below first --</option>
                  ) : (
                    dropdownFloors.map((flName) => {
                      const flObj = floors.find((f) => f.name === flName);
                      return (
                        <option key={flName} value={flName}>
                          {flName}
                          {flObj?.location ? ` — ${flObj.location}` : ''}
                        </option>
                      );
                    })
                  )}
                </select>

                {showQuickAddFloor && (
                  <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-white p-2.5">
                    <input
                      type="text"
                      value={newFloorName}
                      onChange={(e) => setNewFloorName(e.target.value)}
                      placeholder="Floor name (e.g., 2nd Floor)"
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newFloorLocation}
                        onChange={(e) => setNewFloorLocation(e.target.value)}
                        placeholder="Occupancy / Section (optional)"
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveQuickFloor}
                        disabled={!newFloorName.trim()}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  System Group
                </label>
                <select
                  value={systemGroup}
                  onChange={(e) => handleGroupChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {availableGroups.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700">
                    Equipment Item
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQuickAddCategory((v) => !v)}
                    className="text-[11px] font-medium text-slate-600 underline hover:text-slate-900"
                  >
                    {showQuickAddCategory ? 'Hide add' : '+ Add item'}
                  </button>
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {categoriesInSelectedGroup.length === 0 ? (
                    <option value="">-- Add item to {systemGroup} --</option>
                  ) : (
                    categoriesInSelectedGroup.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {showQuickAddCategory && (
              <div className="flex gap-2 rounded-lg border border-slate-200 bg-white p-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveQuickCategory();
                    }
                  }}
                  placeholder={`New item under ${systemGroup}`}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveQuickCategory}
                  disabled={!newCategoryName.trim()}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>
            )}
          </div>

          {/* Step 2: Quantity & Group-Validated Condition */}
          <div className="space-y-3 rounded-lg border border-slate-200 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700">
                  Quantity
                </label>
                <div className="mt-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setUnitCount((v) => Math.max(1, v - 1))}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={unitCount}
                    onChange={(e) =>
                      setUnitCount(Math.max(1, Number(e.target.value) || 1))
                    }
                    required
                    className="h-8 w-full rounded-md border border-slate-300 px-2 text-center font-mono text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setUnitCount((v) => Math.min(5000, v + 1))}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="sm:col-span-8">
                <label className="block text-xs font-medium text-slate-700">
                  Physical Condition ({systemGroup})
                </label>
                <select
                  value={pressureCondition}
                  onChange={(e) => handleConditionChange(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {conditionOptions.map((opt) => (
                    <option key={opt.label} value={opt.label}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((st) => {
                const active = operationalStatus === st;
                const activeStyle =
                  st === 'Operational'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : st === 'Attention Needed'
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-red-600 bg-red-50 text-red-800';
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusSelect(st)}
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? activeStyle
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Inspector & Dates */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700">
                  Assigned Safety Officer / Inspector
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickAddInspector((v) => !v)}
                  className="text-[11px] font-medium text-slate-600 underline hover:text-slate-900"
                >
                  {showQuickAddInspector ? 'Hide add' : '+ Add inspector'}
                </button>
              </div>

              <select
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {dropdownInspectors.length === 0 ? (
                  <option value="">
                    -- Add Safety Officer name below first --
                  </option>
                ) : (
                  dropdownInspectors.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))
                )}
              </select>

              {showQuickAddInspector && (
                <div className="mt-2 flex gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <input
                    type="text"
                    value={newInspectorName}
                    onChange={(e) => setNewInspectorName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveQuickInspector();
                      }
                    }}
                    placeholder="Safety officer name"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveQuickInspector}
                    disabled={!newInspectorName.trim()}
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Last Inspection
              </label>
              <input
                type="date"
                value={lastInspectionDate}
                onChange={(e) => setLastInspectionDate(e.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Next Due Date
              </label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Details Accordion */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/40">
            <button
              type="button"
              onClick={() => setShowOptionalDetails((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              <span>
                Optional Spot / Capacity / Serial Number / Remarks
              </span>
              {showOptionalDetails ? (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {showOptionalDetails && (
              <div className="grid grid-cols-1 gap-3 border-t border-slate-200 p-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Specific Spot / Door / Pillar (Optional)
                  </label>
                  <input
                    type="text"
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    placeholder="Defaults to floor occupancy"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Capacity / Fire Rating (Optional)
                  </label>
                  <input
                    type="text"
                    value={capacityQty}
                    onChange={(e) => setCapacityQty(e.target.value)}
                    placeholder="e.g., 6 kg, 90-Min Rated, 1000 GPM"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Serial Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Seal, closer, latch, or clearance notes"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3.5">
            <p className="text-[11px] text-slate-500">
              {isSheetAutoSyncActive
                ? 'Auto-Sync enabled · Prompts before updating Sheet.'
                : 'Saved locally · Sync anytime to Google Sheets.'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  !floor.trim() || !category.trim() || !inspectorName.trim()
                }
                className="whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {editingItem ? 'Save Changes' : 'Save Equipment'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
