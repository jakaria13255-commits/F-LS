import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { SYSTEM_STANDARDS } from '../data/equipmentConditions';
import { EQUIPMENT_SYSTEM_GROUPS } from '../data/dekkoMirpurTemplate';
import {
  AdminTab,
  CategoryItem,
  FacilityInfo,
  FloorItem,
  SheetConnection,
} from '../types/fireSafety';
import { SheetsSyncPanel } from './SheetsSyncPanel';

interface AdminPageProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  facilityInfo: FacilityInfo;
  onSaveFacilityInfo: (updated: FacilityInfo) => void;
  floors: FloorItem[];
  categories: CategoryItem[];
  inspectors: string[];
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
  onDownloadPdfReport: () => void;
  onDownloadCsv: () => void;
  equipmentCount: number;
  // Google Sheets props
  user: User | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  isSyncing: boolean;
  sheetConnection: SheetConnection | null;
  onLogin: () => void;
  onLogout: () => void;
  onCreateNewSheet: () => void;
  onConnectExistingSheet: (
    spreadsheetId: string,
    preferredTab?: string
  ) => void;
  onInspectSheetTabs: (
    sheetUrlOrId: string
  ) => Promise<{
    spreadsheetId: string;
    title: string;
    url: string;
    tabs: string[];
  } | null>;
  onPullFromSheet: () => void;
  onSyncNow: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onDisconnectSheet: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  activeTab,
  onChangeTab,
  facilityInfo,
  onSaveFacilityInfo,
  floors,
  categories,
  inspectors,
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
  onDownloadPdfReport,
  onDownloadCsv,
  equipmentCount,
  user,
  needsAuth,
  isLoggingIn,
  isSyncing,
  sheetConnection,
  onLogin,
  onLogout,
  onCreateNewSheet,
  onConnectExistingSheet,
  onInspectSheetTabs,
  onPullFromSheet,
  onSyncNow,
  onToggleAutoSync,
  onDisconnectSheet,
}) => {
  // Facility header form state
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
  }, [facilityInfo]);

  // Catalog sub-section selector
  const [catalogSection, setCatalogSection] = useState<
    'floors' | 'categories' | 'inspectors'
  >('floors');

  // Floor form state
  const [floorName, setFloorName] = useState('');
  const [floorLocation, setFloorLocation] = useState('');
  const [floorAreaSft, setFloorAreaSft] = useState('');
  const [editingFloorId, setEditingFloorId] = useState<string | null>(null);

  // Category form state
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

  const handleSaveHeader = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    onSaveFacilityInfo({
      companyName: companyName.trim(),
      address: address.trim(),
      totalAreaSft: totalAreaSft.trim(),
      waterTankVolume: waterTankVolume.trim(),
      pumps: [pump1.trim(), pump2.trim(), pump3.trim()].filter(Boolean),
      signOffRoles: [role1.trim(), role2.trim(), role3.trim()].filter(Boolean),
    });
  };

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
    <div className="space-y-4">
      {/* Admin Sub-Menu Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
        <div>
          <h1 className="font-display text-sm font-bold text-slate-900">
            Administration &amp; Configuration
          </h1>
          <p className="text-[11px] text-slate-500">
            Manage factory header, dropdown lists, reports, and Google Sheets
            auto-save
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              ['facility', 'Factory & Reports'],
              ['catalog', 'Floors & Catalog'],
              ['sheets', 'Google Sheets'],
              ['standards', 'NFPA Guide'],
            ] as const
          ).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => onChangeTab(tabKey)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === tabKey
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Factory Header & Reports */}
      {activeTab === 'facility' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <form
            onSubmit={handleSaveHeader}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8"
          >
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Factory Header &amp; Engineering Specs
              </h2>
              <p className="text-xs text-slate-500">
                Updates your top bar, Home banner, Google Sheet title, and PDF
                summary report
              </p>
            </div>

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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Total Area (Sft)
                </label>
                <input
                  type="text"
                  value={totalAreaSft}
                  onChange={(e) => setTotalAreaSft(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Factory Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-semibold text-slate-700">
                Fire Pump Ratings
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
                PDF Sign-Off Designations
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={role1}
                  onChange={(e) => setRole1(e.target.value)}
                  placeholder="Prepared By Role"
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={role2}
                  onChange={(e) => setRole2(e.target.value)}
                  placeholder="Reviewed By Role"
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={role3}
                  onChange={(e) => setRole3(e.target.value)}
                  placeholder="Approved By Role"
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 pt-3">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Save Header Details
              </button>
            </div>
          </form>

          {/* Downloads & Master Import Card */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Reports &amp; Exports
              </h2>
              <p className="text-xs text-slate-500">
                Download audit-ready PDF summaries or CSV spreadsheets
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onDownloadPdfReport}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF Summary Report
              </button>

              <button
                type="button"
                onClick={onDownloadCsv}
                disabled={equipmentCount === 0}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Export Registry CSV ({equipmentCount} rows)
              </button>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold text-slate-900">
                Dekko Readywears Ltd (Mirpur) Preset
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Optionally load all 13 floors, 7 system groups, and Nov-2026
                baseline inventory.
              </p>
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={onLoadDekkoTemplateStructure}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  Load Floors &amp; Groups Only
                </button>
                <button
                  type="button"
                  onClick={onLoadDekkoNov2026Full}
                  className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Import Full Nov-2026 Master Sheet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Floors, Equipment Catalog & Safety Officers */}
      {activeTab === 'catalog' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setCatalogSection('floors')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  catalogSection === 'floors'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Floors ({floors.length})
              </button>
              <button
                type="button"
                onClick={() => setCatalogSection('categories')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  catalogSection === 'categories'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Equipment Catalog ({categories.length})
              </button>
              <button
                type="button"
                onClick={() => setCatalogSection('inspectors')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  catalogSection === 'inspectors'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                Safety Officers ({inspectors.length})
              </button>
            </div>
          </div>

          {/* Floors Section */}
          {catalogSection === 'floors' && (
            <div className="mt-4 space-y-4">
              <form
                onSubmit={handleFloorSubmit}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-12"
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
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Occupancy / Section
                  </label>
                  <input
                    type="text"
                    value={floorLocation}
                    onChange={(e) => setFloorLocation(e.target.value)}
                    placeholder="e.g., Sewing (17-24 Line)"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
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
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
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
                      className="text-xs text-slate-600 underline"
                    >
                      Cancel editing
                    </button>
                  </div>
                )}
              </form>

              {floors.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  No floors added yet. Add your first floor above or load the
                  Dekko preset in Factory &amp; Reports.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                  {floors.map((fl) => (
                    <div
                      key={fl.id}
                      className="flex items-center justify-between gap-4 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                          <span>{fl.name}</span>
                          {fl.areaSft && (
                            <span className="font-mono text-[11px] font-normal text-slate-500">
                              · {fl.areaSft}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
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
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label={`Edit ${fl.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFloor(fl.id)}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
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

          {/* Equipment Catalog Section */}
          {catalogSection === 'categories' && (
            <div className="mt-4 space-y-4">
              <form
                onSubmit={handleCategorySubmit}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-700">
                    System Group
                  </label>
                  <select
                    value={categoryGroup}
                    onChange={(e) => setCategoryGroup(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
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
                      placeholder="Custom group name"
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
                    placeholder="e.g., DCP, CO2, Fire Door Single"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {editingCategoryId ? 'Update' : 'Add'}
                  </button>
                </div>
              </form>

              {categories.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  No equipment items added yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {groupedCategories.map(([groupName, groupItems]) => (
                    <div
                      key={groupName}
                      className="overflow-hidden rounded-lg border border-slate-200"
                    >
                      <div className="flex items-center justify-between bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800">
                        <span>{groupName}</span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {groupItems.length} items
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100 bg-white">
                        {groupItems.map((cat) => (
                          <div
                            key={cat.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-1.5"
                          >
                            <span className="truncate text-xs text-slate-800">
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
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                aria-label={`Edit ${cat.name}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCategory(cat.id)}
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                aria-label={`Delete ${cat.name}`}
                              >
                                <Trash2 className="h-3 w-3" />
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

          {/* Safety Officers Section */}
          {catalogSection === 'inspectors' && (
            <div className="mt-4 space-y-4">
              <form
                onSubmit={handleInspectorSubmit}
                className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-end"
              >
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Safety Officer / Inspector Name
                  </label>
                  <input
                    type="text"
                    value={inspectorInput}
                    onChange={(e) => setInspectorInput(e.target.value)}
                    required
                    placeholder="e.g., Asst. Manager (Fire & Safety)"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingInspectorOldName ? 'Update' : 'Add Officer'}
                </button>
              </form>

              {inspectors.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  No Safety Officers added yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                  {inspectors.map((name, idx) => (
                    <div
                      key={name}
                      className="flex items-center justify-between gap-4 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-slate-400">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-medium text-slate-900">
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
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label={`Edit ${name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteInspector(name)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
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
        </div>
      )}

      {/* TAB 3: Google Sheets Sync */}
      {activeTab === 'sheets' && (
        <SheetsSyncPanel
          user={user}
          needsAuth={needsAuth}
          isLoggingIn={isLoggingIn}
          isSyncing={isSyncing}
          connection={sheetConnection}
          equipmentCount={equipmentCount}
          onLogin={onLogin}
          onLogout={onLogout}
          onCreateNewSheet={onCreateNewSheet}
          onConnectExistingSheet={onConnectExistingSheet}
          onInspectSheetTabs={onInspectSheetTabs}
          onPullFromSheet={onPullFromSheet}
          onSyncNow={onSyncNow}
          onToggleAutoSync={onToggleAutoSync}
          onDisconnectSheet={onDisconnectSheet}
        />
      )}

      {/* TAB 4: NFPA Standards Reference */}
      {activeTab === 'standards' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <BookOpen className="h-4 w-4 text-red-600" />
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                NFPA &amp; RMG Compliance Inspection Checklists
              </h2>
              <p className="text-xs text-slate-500">
                Physical Condition dropdown options are validated against these
                standards
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {Object.values(SYSTEM_STANDARDS).map((std) => (
              <div
                key={std.group}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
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
        </div>
      )}
    </div>
  );
};
