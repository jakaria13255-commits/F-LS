import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  Layers,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { EQUIPMENT_SYSTEM_GROUPS } from '../data/dekkoMirpurTemplate';
import { CategoryItem, FloorItem } from '../types/fireSafety';

interface FloorCategoryManagerModalProps {
  isOpen: boolean;
  initialTab?: 'floors' | 'categories' | 'inspectors';
  floors: FloorItem[];
  categories: CategoryItem[];
  inspectors: string[];
  onClose: () => void;
  onAddFloor: (floor: FloorItem) => void;
  onUpdateFloor: (floor: FloorItem) => void;
  onDeleteFloor: (floorId: string) => void;
  onAddCategory: (cat: CategoryItem) => void;
  onUpdateCategory: (cat: CategoryItem) => void;
  onDeleteCategory: (catId: string) => void;
  onAddInspector: (name: string) => void;
  onRenameInspector: (oldName: string, newName: string) => void;
  onDeleteInspector: (name: string) => void;
  onLoadDekkoTemplateStructure: () => void;
  onLoadDekkoNov2026Full: () => void;
}

export const FloorCategoryManagerModal: React.FC<
  FloorCategoryManagerModalProps
> = ({
  isOpen,
  initialTab = 'floors',
  floors,
  categories,
  inspectors,
  onClose,
  onAddFloor,
  onUpdateFloor,
  onDeleteFloor,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddInspector,
  onRenameInspector,
  onDeleteInspector,
  onLoadDekkoTemplateStructure,
  onLoadDekkoNov2026Full,
}) => {
  const [activeTab, setActiveTab] = useState<
    'floors' | 'categories' | 'inspectors'
  >(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Floor form state
  const [floorName, setFloorName] = useState('');
  const [floorLocation, setFloorLocation] = useState('');
  const [floorAreaSft, setFloorAreaSft] = useState('');
  const [editingFloorId, setEditingFloorId] = useState<string | null>(null);

  // Category form state (System Group + Equipment Name)
  const [categoryGroup, setCategoryGroup] = useState<string>(
    'Fire Extinguisher'
  );
  const [customGroupInput, setCustomGroupInput] = useState<string>('');
  const [categoryName, setCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  );

  // Inspector form state
  const [inspectorInput, setInspectorInput] = useState('');
  const [editingInspectorOldName, setEditingInspectorOldName] = useState<
    string | null
  >(null);

  const availableGroups = useMemo(() => {
    return Array.from(
      new Set([
        ...EQUIPMENT_SYSTEM_GROUPS,
        ...categories.map((c) => c.group).filter(Boolean),
      ])
    );
  }, [categories]);

  const groupedCategories = useMemo(() => {
    const map = new Map<string, CategoryItem[]>();
    availableGroups.forEach((g) => map.set(g, []));
    categories.forEach((cat) => {
      const grp = cat.group || 'Floor Equipment';
      const list = map.get(grp) || [];
      list.push(cat);
      map.set(grp, list);
    });
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [categories, availableGroups]);

  if (!isOpen) return null;

  const handleFloorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = floorName.trim();
    if (!trimmedName) return;

    if (editingFloorId) {
      onUpdateFloor({
        id: editingFloorId,
        name: trimmedName,
        location: floorLocation.trim(),
        areaSft: floorAreaSft.trim(),
      });
      setEditingFloorId(null);
    } else {
      onAddFloor({
        id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        location: floorLocation.trim(),
        areaSft: floorAreaSft.trim(),
      });
    }
    setFloorName('');
    setFloorLocation('');
    setFloorAreaSft('');
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = categoryName.trim();
    const effectiveGroup =
      categoryGroup === '__custom__'
        ? customGroupInput.trim() || 'Floor Equipment'
        : categoryGroup;
    if (!trimmedName) return;

    if (editingCategoryId) {
      onUpdateCategory({
        id: editingCategoryId,
        group: effectiveGroup,
        name: trimmedName,
      });
      setEditingCategoryId(null);
    } else {
      onAddCategory({
        id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        group: effectiveGroup,
        name: trimmedName,
      });
    }
    setCategoryName('');
    setCustomGroupInput('');
  };

  const handleInspectorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inspectorInput.trim();
    if (!trimmed) return;

    if (editingInspectorOldName) {
      onRenameInspector(editingInspectorOldName, trimmed);
      setEditingInspectorOldName(null);
    } else {
      onAddInspector(trimmed);
    }
    setInspectorInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="manager-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Setup Floors, Equipment Groups &amp; Safety Officers
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Organize your factory floors and segregate equipment under clear
              system groups.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close manager modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Optional Dekko Mirpur Nov-2026 Quick Preset Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-900">
              Dekko Readywears Ltd (Mirpur) Preset:
            </span>{' '}
            Load all 13 floors &amp; 7 segregated equipment groups (66 items).
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoadDekkoTemplateStructure}
              className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
            >
              Load Floors &amp; Groups Only
            </button>
            <button
              type="button"
              onClick={onLoadDekkoNov2026Full}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Import Full Nov-2026 Inventory
            </button>
          </div>
        </div>

        {/* Segmented Tabs */}
        <div className="mt-4 inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('floors')}
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'floors'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Floors &amp; Locations ({floors.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'categories'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Equipment by Group ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inspectors')}
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'inspectors'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Safety Officers ({inspectors.length})
          </button>
        </div>

        {/* Floors & Locations Tab */}
        {activeTab === 'floors' && (
          <div className="mt-5 space-y-5">
            <form
              onSubmit={handleFloorSubmit}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700">
                  Floor Name
                </label>
                <input
                  type="text"
                  value={floorName}
                  onChange={(e) => setFloorName(e.target.value)}
                  required
                  placeholder="e.g., 2nd Floor"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700">
                  Occupancy Type / Section
                </label>
                <input
                  type="text"
                  value={floorLocation}
                  onChange={(e) => setFloorLocation(e.target.value)}
                  placeholder="e.g., Sewing (17-24 Line)"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  Area (Sft)
                </label>
                <input
                  type="text"
                  value={floorAreaSft}
                  onChange={(e) => setFloorAreaSft(e.target.value)}
                  placeholder="24,590 Sft"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingFloorId ? 'Update' : 'Add'}
                </button>
              </div>
              {editingFloorId && (
                <div className="sm:col-span-12">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFloorId(null);
                      setFloorName('');
                      setFloorLocation('');
                      setFloorAreaSft('');
                    }}
                    className="text-xs text-slate-600 underline hover:text-slate-900"
                  >
                    Cancel editing floor
                  </button>
                </div>
              )}
            </form>

            {floors.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-800">
                  No floors added yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add a Floor Name and Occupancy Type above to start organizing
                  floor-wise equipment.
                </p>
              </div>
            ) : (
              <div className="max-h-72 divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200">
                {floors.map((fl) => (
                  <div
                    key={fl.id}
                    className="flex items-center justify-between gap-4 bg-white px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-slate-900">
                          {fl.name}
                        </span>
                        {fl.areaSft && (
                          <span className="font-mono text-xs text-slate-400">
                            · {fl.areaSft}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-500">
                        {fl.location || 'No occupancy specified'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFloorId(fl.id);
                          setFloorName(fl.name);
                          setFloorLocation(fl.location);
                          setFloorAreaSft(fl.areaSft || '');
                        }}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        aria-label={`Edit ${fl.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFloor(fl.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Delete ${fl.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Categorized Equipment by System Group Tab */}
        {activeTab === 'categories' && (
          <div className="mt-5 space-y-5">
            <form
              onSubmit={handleCategorySubmit}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-slate-700">
                  Equipment System Group
                </label>
                <select
                  value={categoryGroup}
                  onChange={(e) => setCategoryGroup(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {availableGroups.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom System Group...</option>
                </select>
                {categoryGroup === '__custom__' && (
                  <input
                    type="text"
                    value={customGroupInput}
                    onChange={(e) => setCustomGroupInput(e.target.value)}
                    required
                    placeholder="Enter custom group name"
                    className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                )}
              </div>
              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-slate-700">
                  Equipment Name
                </label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  required
                  placeholder="e.g., DCP, CO2, Smoke Detector"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingCategoryId ? 'Update' : 'Add'}
                </button>
              </div>
              {editingCategoryId && (
                <div className="sm:col-span-12">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategoryId(null);
                      setCategoryName('');
                    }}
                    className="text-xs text-slate-600 underline hover:text-slate-900"
                  >
                    Cancel editing equipment
                  </button>
                </div>
              )}
            </form>

            {categories.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-800">
                  No equipment items added yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Pick a System Group above (like Fire Extinguisher or Fire
                  Detection) and add equipment names, or click &ldquo;Load
                  Floors &amp; Groups Only&rdquo; above.
                </p>
              </div>
            ) : (
              <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                {groupedCategories.map(([groupName, groupItems]) => (
                  <div
                    key={groupName}
                    className="overflow-hidden rounded-lg border border-slate-200"
                  >
                    <div className="flex items-center justify-between bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800">
                      <span>{groupName}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {groupItems.length} items
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                      {groupItems.map((cat) => (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between gap-4 px-4 py-2"
                        >
                          <span className="truncate text-xs font-medium text-slate-800">
                            {cat.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryId(cat.id);
                                setCategoryGroup(cat.group);
                                setCategoryName(cat.name);
                              }}
                              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Edit ${cat.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCategory(cat.id)}
                              className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label={`Delete ${cat.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Assigned Safety Officers / Inspectors Tab */}
        {activeTab === 'inspectors' && (
          <div className="mt-5 space-y-5">
            <form
              onSubmit={handleInspectorSubmit}
              className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-700">
                  Safety Officer / Inspector Name (Dropdown Option)
                </label>
                <input
                  type="text"
                  value={inspectorInput}
                  onChange={(e) => setInspectorInput(e.target.value)}
                  required
                  placeholder="e.g., Md. Arifur Rahman — Fire Safety Officer"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                {editingInspectorOldName && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingInspectorOldName(null);
                      setInspectorInput('');
                    }}
                    className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingInspectorOldName
                    ? 'Update Name'
                    : 'Add to Dropdown'}
                </button>
              </div>
            </form>

            {inspectors.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-800">
                  No Safety Officers / Inspectors added yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add your safety officer names above so they appear in the
                  Assigned Safety Officer dropdown menu.
                </p>
              </div>
            ) : (
              <div className="max-h-72 divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200">
                {inspectors.map((name, idx) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-4 bg-white px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-mono text-xs tabular-nums text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate text-sm font-medium text-slate-900">
                        {name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingInspectorOldName(name);
                          setInspectorInput(name);
                        }}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        aria-label={`Edit ${name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteInspector(name)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Delete ${name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
