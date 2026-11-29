import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  FileSpreadsheet,
  Filter,
  Flame,
  Gauge,
  Layers,
  Menu,
  Minus,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { AdminPage } from './components/AdminPage';
import { BulkUpdateModal } from './components/BulkUpdateModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { EquipmentMatrixView } from './components/EquipmentMatrixView';
import { EquipmentModal } from './components/EquipmentModal';
import { FloorEquipmentView } from './components/FloorEquipmentView';
import { FloorSummaryTable } from './components/FloorSummaryTable';
import { OverviewCharts } from './components/OverviewCharts';
import { getDefaultConditionForStatus } from './data/equipmentConditions';
import {
  buildDekkoNov2026Inventory,
  DEKKO_FACILITY_INFO,
  DEKKO_MIRPUR_CATEGORY_ITEMS,
  DEKKO_MIRPUR_FLOORS,
  EQUIPMENT_SYSTEM_GROUPS,
} from './data/dekkoMirpurTemplate';
import {
  INITIAL_CATEGORIES,
  INITIAL_EQUIPMENT,
  INITIAL_FLOORS,
  INITIAL_INSPECTORS,
} from './data/initialEquipment';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  createDekkoSpreadsheet,
  inspectSpreadsheet,
  loadEquipmentFromSheet,
  syncEquipmentToSheet,
} from './lib/googleSheetsService';
import {
  downloadEquipmentCsv,
  downloadProfessionalSummaryReport,
} from './lib/reportGenerator';
import {
  computeFloorSummaries,
  getDaysUntilDue,
  getUnitCount,
  inferSystemGroup,
  isItemDueOrActionable,
} from './lib/safetyCalculations';
import {
  ActiveView,
  AdminTab,
  BulkUpdatePayload,
  CategoryItem,
  FacilityInfo,
  FireEquipmentItem,
  FloorItem,
  OperationalStatus,
  PendingConfirmation,
  RegistrySubView,
  SheetConnection,
  ToastMessage,
} from './types/fireSafety';

const STORAGE_EQUIPMENT_KEY = 'dekko_fire_equipment_registry_v2';
const STORAGE_FLOORS_KEY = 'dekko_fire_floors_v2';
const STORAGE_CATEGORIES_V3_KEY = 'dekko_fire_categories_v3';
const STORAGE_CATEGORIES_V2_KEY = 'dekko_fire_categories_v2';
const STORAGE_INSPECTORS_KEY = 'dekko_fire_inspectors_v1';
const STORAGE_SHEET_META_KEY = 'dekko_fire_sheet_connection_v1';
const STORAGE_FACILITY_INFO_KEY = 'dekko_fire_facility_info_v1';

export default function App() {
  const [floors, setFloors] = useState<FloorItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FLOORS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_FLOORS;
  });

  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    try {
      const savedV3 = localStorage.getItem(STORAGE_CATEGORIES_V3_KEY);
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        if (Array.isArray(parsed)) return parsed;
      }
      const savedV2 = localStorage.getItem(STORAGE_CATEGORIES_V2_KEY);
      if (savedV2) {
        const parsed = JSON.parse(savedV2);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: unknown, idx: number) => {
            if (typeof item === 'string') {
              return {
                id: `cat-mig-${idx}`,
                group: inferSystemGroup(item),
                name: item,
              };
            }
            const obj = item as Partial<CategoryItem>;
            return {
              id: obj.id || `cat-mig-${idx}`,
              group: obj.group || inferSystemGroup(obj.name || ''),
              name: obj.name || '',
            };
          });
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_CATEGORIES;
  });

  const [inspectors, setInspectors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_INSPECTORS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_INSPECTORS;
  });

  const [equipment, setEquipment] = useState<FireEquipmentItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_EQUIPMENT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_EQUIPMENT;
  });

  const [sheetConnection, setSheetConnection] =
    useState<SheetConnection | null>(() => {
      try {
        const saved = localStorage.getItem(STORAGE_SHEET_META_KEY);
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
      return null;
    });

  const [facilityInfo, setFacilityInfo] = useState<FacilityInfo>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FACILITY_INFO_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.companyName) return parsed;
      }
    } catch {
      // ignore
    }
    return DEKKO_FACILITY_INFO;
  });

  // Google Workspace Auth
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Navigation, Segregation & Filters (Side menu hidden by default)
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [registrySubView, setRegistrySubView] =
    useState<RegistrySubView>('list');
  const [adminTab, setAdminTab] = useState<AdminTab>('facility');
  const [dueOnly, setDueOnly] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedFloor, setSelectedFloor] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals & Quick Entry defaults (remembers last selected floor/group/inspector)
  const [equipmentModalOpen, setEquipmentModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<FireEquipmentItem | null>(
    null
  );
  const [modalDefaultFloor, setModalDefaultFloor] = useState<
    string | undefined
  >(undefined);
  const [modalDefaultGroup, setModalDefaultGroup] = useState<
    string | undefined
  >(undefined);
  const [modalDefaultCategory, setModalDefaultCategory] = useState<
    string | undefined
  >(undefined);
  const [modalDefaultInspector, setModalDefaultInspector] = useState<
    string | undefined
  >(undefined);
  const [lastEntryContext, setLastEntryContext] = useState<{
    floor?: string;
    group?: string;
    category?: string;
    inspector?: string;
  }>({});

  const [bulkModalOpen, setBulkModalOpen] = useState<boolean>(false);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);
  const [isConfirmProcessing, setIsConfirmProcessing] =
    useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (
    type: ToastMessage['type'],
    title: string,
    description?: string
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  // Persist non-sensitive local state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FLOORS_KEY, JSON.stringify(floors));
    } catch {
      // ignore
    }
  }, [floors]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CATEGORIES_V3_KEY,
        JSON.stringify(categories)
      );
    } catch {
      // ignore
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INSPECTORS_KEY, JSON.stringify(inspectors));
    } catch {
      // ignore
    }
  }, [inspectors]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EQUIPMENT_KEY, JSON.stringify(equipment));
    } catch {
      // ignore
    }
  }, [equipment]);

  useEffect(() => {
    try {
      if (sheetConnection) {
        localStorage.setItem(
          STORAGE_SHEET_META_KEY,
          JSON.stringify(sheetConnection)
        );
      } else {
        localStorage.removeItem(STORAGE_SHEET_META_KEY);
      }
    } catch {
      // ignore
    }
  }, [sheetConnection]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_FACILITY_INFO_KEY,
        JSON.stringify(facilityInfo)
      );
    } catch {
      // ignore
    }
  }, [facilityInfo]);

  useEffect(() => {
    const idSet = new Set(equipment.map((e) => e.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
  }, [equipment]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
      },
      (maybeUser) => {
        setUser(maybeUser);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // Combined merged lists
  const allFloorNames = useMemo(() => {
    return Array.from(
      new Set([
        ...floors.map((f) => f.name),
        ...equipment.map((e) => e.floor).filter(Boolean),
      ])
    );
  }, [floors, equipment]);

  const mergedCategoryItems = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    categories.forEach((c) => {
      map.set(`${c.group}::${c.name}`.toLowerCase(), c);
    });
    equipment.forEach((eq, idx) => {
      if (!eq.category) return;
      const grp = inferSystemGroup(eq.category, eq.systemGroup, categories);
      const key = `${grp}::${eq.category}`.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: `cat-eq-${idx}-${eq.category}`,
          group: grp,
          name: eq.category,
        });
      }
    });
    return Array.from(map.values());
  }, [categories, equipment]);

  const allCategoryNames = useMemo(() => {
    return Array.from(new Set(mergedCategoryItems.map((c) => c.name)));
  }, [mergedCategoryItems]);

  const categoriesInFilterGroup = useMemo(() => {
    if (selectedGroup === 'ALL') return allCategoryNames;
    return Array.from(
      new Set(
        mergedCategoryItems
          .filter((c) => c.group === selectedGroup)
          .map((c) => c.name)
      )
    );
  }, [mergedCategoryItems, selectedGroup, allCategoryNames]);

  const allSystemGroups = useMemo(() => {
    return Array.from(
      new Set([
        ...EQUIPMENT_SYSTEM_GROUPS,
        ...mergedCategoryItems.map((c) => c.group).filter(Boolean),
      ])
    );
  }, [mergedCategoryItems]);

  const allInspectorNames = useMemo(() => {
    return Array.from(
      new Set([
        ...inspectors,
        ...equipment.map((e) => e.inspectorName).filter(Boolean),
      ])
    );
  }, [inspectors, equipment]);

  // Floor Summaries & Metrics
  const floorSummaries = useMemo(
    () => computeFloorSummaries(equipment, floors, categories),
    [equipment, floors, categories]
  );

  const metrics = useMemo(() => {
    const total = equipment.reduce((sum, e) => sum + getUnitCount(e), 0);
    const operational = equipment
      .filter((e) => e.operationalStatus === 'Operational')
      .reduce((sum, e) => sum + getUnitCount(e), 0);
    const attention = equipment
      .filter((e) => e.operationalStatus === 'Attention Needed')
      .reduce((sum, e) => sum + getUnitCount(e), 0);
    const critical = equipment
      .filter((e) => e.operationalStatus === 'Critical')
      .reduce((sum, e) => sum + getUnitCount(e), 0);
    const dueWithin30 = equipment
      .filter((e) => getDaysUntilDue(e.nextDueDate) <= 30)
      .reduce((sum, e) => sum + getUnitCount(e), 0);
    const readinessPercent =
      total > 0 ? Math.round((operational / total) * 100) : 0;
    const dueRowsCount = equipment.filter(isItemDueOrActionable).length;

    return {
      total,
      rowCount: equipment.length,
      operational,
      attention,
      critical,
      dueWithin30,
      dueRowsCount,
      readinessPercent,
    };
  }, [equipment]);

  // System Group Segregated Summary Cards Data
  const systemGroupStats = useMemo(() => {
    return allSystemGroups.map((group) => {
      const groupItems = equipment.filter(
        (e) =>
          inferSystemGroup(e.category, e.systemGroup, categories) === group
      );
      const totalUnits = groupItems.reduce((s, e) => s + getUnitCount(e), 0);
      const operational = groupItems
        .filter((e) => e.operationalStatus === 'Operational')
        .reduce((s, e) => s + getUnitCount(e), 0);
      const issues = totalUnits - operational;
      const readiness =
        totalUnits > 0 ? Math.round((operational / totalUnits) * 100) : 100;

      // Top 3 elements inside this group
      const elementTotals = new Map<string, number>();
      groupItems.forEach((item) => {
        elementTotals.set(
          item.category,
          (elementTotals.get(item.category) || 0) + getUnitCount(item)
        );
      });
      const topElements = Array.from(elementTotals.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      return {
        group,
        totalUnits,
        operational,
        issues,
        readiness,
        topElements,
        configuredTypes: mergedCategoryItems.filter((c) => c.group === group)
          .length,
      };
    });
  }, [allSystemGroups, equipment, categories, mergedCategoryItems]);

  // Filtered Equipment for Registry Equipment List
  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      const itemGroup = inferSystemGroup(
        item.category,
        item.systemGroup,
        categories
      );
      if (dueOnly && !isItemDueOrActionable(item)) return false;
      if (selectedGroup !== 'ALL' && itemGroup !== selectedGroup) return false;
      if (selectedFloor !== 'ALL' && item.floor !== selectedFloor) return false;
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory)
        return false;
      if (
        selectedStatus !== 'ALL' &&
        item.operationalStatus !== selectedStatus
      )
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          item.floor,
          itemGroup,
          item.zone,
          item.category,
          item.capacityQty,
          item.serialNumber,
          item.inspectorName,
          item.remarks,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    equipment,
    categories,
    dueOnly,
    selectedGroup,
    selectedFloor,
    selectedCategory,
    selectedStatus,
    searchQuery,
  ]);

  const allFilteredSelected =
    filteredEquipment.length > 0 &&
    filteredEquipment.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredEquipment.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filteredEquipment.map((i) => i.id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Floor, Categorized Equipment & Inspector Management Handlers
  const handleAddFloor = (newFloor: FloorItem) => {
    if (
      floors.some(
        (f) => f.name.toLowerCase() === newFloor.name.toLowerCase()
      )
    ) {
      pushToast(
        'info',
        'Floor Already Exists',
        `"${newFloor.name}" is already in the list.`
      );
      return;
    }
    setFloors((prev) => [...prev, newFloor]);
    pushToast(
      'success',
      'Floor Added',
      `${newFloor.name}${newFloor.location ? ` · ${newFloor.location}` : ''}`
    );
  };

  const handleUpdateFloor = (updated: FloorItem) => {
    const oldFloor = floors.find((f) => f.id === updated.id);
    setFloors((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    if (oldFloor && oldFloor.name !== updated.name) {
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.floor === oldFloor.name ? { ...eq, floor: updated.name } : eq
        )
      );
      if (selectedFloor === oldFloor.name) {
        setSelectedFloor(updated.name);
      }
    }
    pushToast('success', 'Floor Updated', updated.name);
  };

  const handleDeleteFloor = (floorId: string) => {
    const target = floors.find((f) => f.id === floorId);
    setFloors((prev) => prev.filter((f) => f.id !== floorId));
    if (target && selectedFloor === target.name) {
      setSelectedFloor('ALL');
    }
    if (target) {
      pushToast('info', 'Floor Removed', target.name);
    }
  };

  const handleAddCategory = (newCat: CategoryItem) => {
    if (
      categories.some(
        (c) =>
          c.name.toLowerCase() === newCat.name.toLowerCase() &&
          c.group.toLowerCase() === newCat.group.toLowerCase()
      )
    ) {
      pushToast(
        'info',
        'Equipment Already Exists',
        `"${newCat.name}" is already under ${newCat.group}.`
      );
      return;
    }
    setCategories((prev) => [...prev, newCat]);
    pushToast('success', 'Equipment Added', `${newCat.group} → ${newCat.name}`);
  };

  const handleUpdateCategory = (updated: CategoryItem) => {
    const oldCat = categories.find((c) => c.id === updated.id);
    setCategories((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
    if (oldCat) {
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.category === oldCat.name
            ? { ...eq, category: updated.name, systemGroup: updated.group }
            : eq
        )
      );
      if (selectedCategory === oldCat.name) {
        setSelectedCategory(updated.name);
      }
    }
    pushToast(
      'success',
      'Equipment Updated',
      `${updated.group} → ${updated.name}`
    );
  };

  const handleDeleteCategory = (catId: string) => {
    const target = categories.find((c) => c.id === catId);
    setCategories((prev) => prev.filter((c) => c.id !== catId));
    if (target && selectedCategory === target.name) {
      setSelectedCategory('ALL');
    }
    if (target) {
      pushToast('info', 'Equipment Removed', target.name);
    }
  };

  const handleAddInspector = (name: string) => {
    if (inspectors.some((i) => i.toLowerCase() === name.toLowerCase())) {
      pushToast(
        'info',
        'Inspector Already Exists',
        `"${name}" is already in the list.`
      );
      return;
    }
    setInspectors((prev) => [...prev, name]);
    pushToast('success', 'Safety Officer Added', name);
  };

  const handleRenameInspector = (oldName: string, newName: string) => {
    setInspectors((prev) => prev.map((i) => (i === oldName ? newName : i)));
    setEquipment((prev) =>
      prev.map((eq) =>
        eq.inspectorName === oldName ? { ...eq, inspectorName: newName } : eq
      )
    );
    pushToast('success', 'Safety Officer Updated', `${oldName} → ${newName}`);
  };

  const handleDeleteInspector = (name: string) => {
    setInspectors((prev) => prev.filter((i) => i !== name));
    pushToast('info', 'Safety Officer Removed', name);
  };

  // Open Quick Entry Modal with optional prefill (remembers last entry context)
  const openAddEquipmentModal = (
    floorName?: string,
    groupName?: string,
    categoryName?: string
  ) => {
    setEditingItem(null);
    setModalDefaultFloor(floorName ?? lastEntryContext.floor);
    setModalDefaultGroup(groupName ?? lastEntryContext.group);
    setModalDefaultCategory(categoryName ?? lastEntryContext.category);
    setModalDefaultInspector(lastEntryContext.inspector);
    setEquipmentModalOpen(true);
  };

  // Optional Dekko Mirpur Presets
  const handleLoadDekkoTemplateStructure = () => {
    setFloors((prev) => {
      const next = [...prev];
      DEKKO_MIRPUR_FLOORS.forEach((fl) => {
        if (!next.some((existing) => existing.name === fl.name)) {
          next.push(fl);
        }
      });
      return next;
    });
    setCategories((prev) => {
      const next = [...prev];
      DEKKO_MIRPUR_CATEGORY_ITEMS.forEach((cat) => {
        if (
          !next.some(
            (existing) =>
              existing.name.toLowerCase() === cat.name.toLowerCase() &&
              existing.group.toLowerCase() === cat.group.toLowerCase()
          )
        ) {
          next.push(cat);
        }
      });
      return next;
    });
    setInspectors((prev) =>
      Array.from(
        new Set([
          ...prev,
          'Asst. Manager (Fire & Safety)',
          'Compliance',
          'AGM-Maintenance',
        ])
      )
    );
    pushToast(
      'success',
      'Loaded Segregated Floors & Equipment Groups',
      '13 Mirpur floors and all 7 equipment groups are ready in your dropdowns.'
    );
  };

  const handleLoadDekkoNov2026Full = () => {
    const importedItems = buildDekkoNov2026Inventory(
      inspectors[0] || 'Asst. Manager (Fire & Safety)'
    );

    setPendingConfirmation({
      title: 'Import Dekko Readywears Ltd (Nov-2026) Master Inventory?',
      message:
        'This loads all 13 Mirpur factory floors, 7 segregated equipment groups, Fire Pumps, and November 2026 floor-by-floor quantities.',
      details: [
        `Facility: ${DEKKO_FACILITY_INFO.address}`,
        `Floors: 13 (Basement through 9th Floor, Roof Top, Utility)`,
        `System Groups: 7 (General Info, Extinguisher, Detection, Illumination, Protection, Floor Equipment, Fire Pump)`,
        `Matrix Records: ${importedItems.length} rows`,
        ...(sheetConnection?.autoSyncEnabled && !needsAuth
          ? [
              `Will also sync to Google Sheet "${sheetConnection.spreadsheetTitle}"`,
            ]
          : []),
      ],
      confirmLabel: 'Confirm Import',
      variant: 'primary',
      onConfirm: async () => {
        setFloors(DEKKO_MIRPUR_FLOORS);
        setCategories(DEKKO_MIRPUR_CATEGORY_ITEMS);
        setInspectors((prev) =>
          Array.from(
            new Set([
              ...prev,
              'Asst. Manager (Fire & Safety)',
              'Compliance',
              'AGM-Maintenance',
            ])
          )
        );
        setEquipment(importedItems);
        if (sheetConnection?.autoSyncEnabled && !needsAuth) {
          await executeSheetSync(
            importedItems,
            sheetConnection,
            DEKKO_MIRPUR_FLOORS
          );
        } else {
          pushToast(
            'success',
            'Nov-2026 Master Inventory Imported',
            `Loaded ${importedItems.length} segregated floor & equipment records.`
          );
        }
      },
    });
  };

  // Auth Handlers
  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        pushToast(
          'success',
          'Signed in with Google',
          `Connected as ${result.user.email || 'Google User'}`
        );
      }
    } catch (err: any) {
      pushToast(
        'error',
        'Google Sign-In Failed',
        err?.message || 'Unable to complete Google authentication.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    pushToast('info', 'Signed out of Google Workspace');
  };

  const ensureValidToken = async (): Promise<string | null> => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      pushToast(
        'info',
        'Google Sign-In Required',
        'Please sign in with Google to access or update Google Sheets.'
      );
      return null;
    }
    return token;
  };

  // Sync helper
  const executeSheetSync = async (
    nextEquipment: FireEquipmentItem[],
    conn: SheetConnection,
    nextFloors: FloorItem[] = floors
  ) => {
    const token = await ensureValidToken();
    if (!token) return;

    setIsSyncing(true);
    try {
      const nextSummaries = computeFloorSummaries(
        nextEquipment,
        nextFloors,
        categories
      );
      const syncedAt = await syncEquipmentToSheet(
        token,
        conn,
        nextEquipment,
        nextSummaries
      );
      setSheetConnection((prev) =>
        prev ? { ...prev, lastSyncedAt: syncedAt } : conn
      );
      pushToast(
        'success',
        'Google Sheet Updated',
        `Saved ${nextEquipment.length} records & ${nextSummaries.length} floor summaries.`
      );
    } catch (err: any) {
      pushToast(
        'error',
        'Google Sheets Sync Error',
        err?.message || 'Could not update the spreadsheet.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateNewSheet = async () => {
    const token = await ensureValidToken();
    if (!token) return;

    setIsSyncing(true);
    try {
      const created = await createDekkoSpreadsheet(
        token,
        equipment,
        floorSummaries,
        facilityInfo.companyName
      );
      setSheetConnection(created);
      pushToast(
        'success',
        'Google Sheet Created & Synced',
        `Created "${created.spreadsheetTitle}" with ${equipment.length} equipment rows.`
      );
    } catch (err: any) {
      pushToast(
        'error',
        'Failed to Create Spreadsheet',
        err?.message || 'Check permissions and try again.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleInspectSheetTabs = async (sheetUrlOrId: string) => {
    const token = await ensureValidToken();
    if (!token) return null;
    try {
      return await inspectSpreadsheet(token, sheetUrlOrId);
    } catch (err: any) {
      pushToast(
        'error',
        'Could Not Inspect Spreadsheet',
        err?.message || 'Verify the Spreadsheet URL or ID and your access.'
      );
      return null;
    }
  };

  const handleConnectExistingSheet = async (
    spreadsheetId: string,
    preferredTab?: string
  ) => {
    const token = await ensureValidToken();
    if (!token) return;

    const meta = await inspectSpreadsheet(token, spreadsheetId);
    const registryTabName = preferredTab || 'Equipment Registry';
    const summaryTabName = 'Floor Summary';

    setPendingConfirmation({
      title: `Connect & Sync to "${meta.title}"?`,
      message: `This will bind your ${facilityInfo.companyName} registry to the selected Google Sheet and update its data tabs.`,
      details: [
        `Spreadsheet: ${meta.title}`,
        `Target Registry Tab: "${registryTabName}" (${equipment.length} equipment rows)`,
        `Target Summary Tab: "${summaryTabName}" (${floorSummaries.length} floor rows)`,
        `Auto-Sync will be enabled for future updates.`,
      ],
      confirmLabel: 'Confirm Connect & Sync',
      variant: 'primary',
      onConfirm: async () => {
        const newConn: SheetConnection = {
          spreadsheetId: meta.spreadsheetId,
          spreadsheetTitle: meta.title,
          spreadsheetUrl: meta.url,
          registryTabName,
          summaryTabName,
          autoSyncEnabled: true,
          lastSyncedAt: null,
        };
        setSheetConnection(newConn);
        await executeSheetSync(equipment, newConn);
      },
    });
  };

  const handlePullFromSheet = async () => {
    if (!sheetConnection) return;
    const token = await ensureValidToken();
    if (!token) return;

    setPendingConfirmation({
      title: `Load Equipment Data from "${sheetConnection.spreadsheetTitle}"?`,
      message:
        'This will replace your current local dashboard table with the rows currently stored in the connected Google Sheet.',
      details: [
        `Source Tab: "${sheetConnection.registryTabName}"`,
        `Current local record count: ${equipment.length}`,
      ],
      confirmLabel: 'Load from Sheet',
      variant: 'primary',
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          const loaded = await loadEquipmentFromSheet(
            token,
            sheetConnection.spreadsheetId,
            sheetConnection.registryTabName
          );
          if (loaded.length === 0) {
            pushToast(
              'info',
              'Sheet Tab Empty',
              `No equipment rows found under header in "${sheetConnection.registryTabName}".`
            );
          } else {
            setEquipment(loaded);
            const importedFloors = Array.from(
              new Set(loaded.map((i) => i.floor).filter(Boolean))
            );
            setFloors((prev) => {
              const next = [...prev];
              importedFloors.forEach((name) => {
                if (!next.some((f) => f.name === name)) {
                  next.push({
                    id: `fl-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    name,
                    location: '',
                  });
                }
              });
              return next;
            });

            setCategories((prev) => {
              const next = [...prev];
              loaded.forEach((item, idx) => {
                if (!item.category) return;
                const grp = inferSystemGroup(
                  item.category,
                  item.systemGroup,
                  prev
                );
                if (
                  !next.some(
                    (c) =>
                      c.name.toLowerCase() === item.category.toLowerCase() &&
                      c.group.toLowerCase() === grp.toLowerCase()
                  )
                ) {
                  next.push({
                    id: `cat-imp-${Date.now()}-${idx}`,
                    group: grp,
                    name: item.category,
                  });
                }
              });
              return next;
            });

            const importedInspectors = Array.from(
              new Set(loaded.map((i) => i.inspectorName).filter(Boolean))
            );
            setInspectors((prev) =>
              Array.from(new Set([...prev, ...importedInspectors]))
            );

            pushToast(
              'success',
              'Loaded from Google Sheets',
              `Imported ${loaded.length} equipment records.`
            );
          }
        } catch (err: any) {
          pushToast(
            'error',
            'Import Failed',
            err?.message || 'Unable to read spreadsheet values.'
          );
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleSyncNow = () => {
    if (!sheetConnection) {
      setAdminTab('sheets');
      setActiveView('admin');
      return;
    }
    setPendingConfirmation({
      title: `Update "${sheetConnection.spreadsheetTitle}"?`,
      message:
        'Confirm updating your connected Google Sheet with the latest floor-wise fire equipment inventory and readiness summary.',
      details: [
        `Tab "${sheetConnection.registryTabName}": ${equipment.length} equipment rows`,
        `Tab "${sheetConnection.summaryTabName}": ${floorSummaries.length} floor summary rows`,
      ],
      confirmLabel: 'Confirm & Sync',
      variant: 'primary',
      onConfirm: async () => {
        await executeSheetSync(equipment, sheetConnection);
      },
    });
  };

  // Add / Edit Equipment Submission
  const handleSaveEquipment = (
    items: FireEquipmentItem[],
    isEdit: boolean
  ) => {
    if (items.length === 0) return;
    const primaryItem = items[0];
    const resolvedGroup =
      primaryItem.systemGroup ||
      inferSystemGroup(primaryItem.category, undefined, categories);

    setLastEntryContext({
      floor: primaryItem.floor,
      group: resolvedGroup,
      category: primaryItem.category,
      inspector: primaryItem.inspectorName,
    });

    const nextEquipment = isEdit
      ? equipment.map((existing) =>
          existing.id === primaryItem.id ? primaryItem : existing
        )
      : [...items, ...equipment];

    const willAutoSync =
      Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth;

    if (willAutoSync && sheetConnection) {
      setPendingConfirmation({
        title: isEdit
          ? `Save & Sync Changes for ${primaryItem.category}?`
          : `Save & Sync ${primaryItem.category} to Google Sheets?`,
        message: `Confirm saving this record and updating "${sheetConnection.spreadsheetTitle}" automatically.`,
        details: [
          `Floor: ${primaryItem.floor}`,
          `System Group: ${resolvedGroup}`,
          `Equipment: ${primaryItem.category} (${getUnitCount(primaryItem)} units)`,
          `Inspector: ${primaryItem.inspectorName}`,
          `Status: ${primaryItem.operationalStatus} · Condition: ${primaryItem.pressureCondition}`,
        ],
        confirmLabel: 'Confirm Save & Sync',
        variant: 'primary',
        onConfirm: async () => {
          setEquipment(nextEquipment);
          setEquipmentModalOpen(false);
          setEditingItem(null);
          await executeSheetSync(nextEquipment, sheetConnection, floors);
        },
      });
    } else {
      setEquipment(nextEquipment);
      setEquipmentModalOpen(false);
      setEditingItem(null);
      pushToast(
        'success',
        isEdit ? 'Equipment Updated' : 'Equipment Saved',
        `${primaryItem.floor} · ${primaryItem.category} (${getUnitCount(primaryItem)} units)`
      );
    }
  };

  // Inline 1-click Quantity Stepper (works on By Floor and By Equipment views)
  const handleQuickAdjustQty = (item: FireEquipmentItem, delta: number) => {
    const current = getUnitCount(item);
    const nextQty = Math.max(1, current + delta);
    if (nextQty === current) return;

    const updated: FireEquipmentItem = {
      ...item,
      unitCount: nextQty,
    };
    setEquipment((prev) =>
      prev.map((e) => (e.id === item.id ? updated : e))
    );
  };

  // Inline 1-click Operational Status Update (validated per System Group)
  const handleQuickChangeStatus = (
    item: FireEquipmentItem,
    nextStatus: OperationalStatus
  ) => {
    const itemGroup = inferSystemGroup(
      item.category,
      item.systemGroup,
      categories
    );
    const nextCondition = getDefaultConditionForStatus(itemGroup, nextStatus);
    const updated: FireEquipmentItem = {
      ...item,
      operationalStatus: nextStatus,
      pressureCondition: nextCondition,
    };
    setEquipment((prev) =>
      prev.map((e) => (e.id === item.id ? updated : e))
    );
    pushToast(
      'info',
      `${item.category} (${item.floor})`,
      `${nextStatus} · ${nextCondition}`
    );
  };

  // Bulk Update Selected Records
  const handleApplyBulkUpdate = (updates: BulkUpdatePayload) => {
    const selectedSet = new Set(selectedIds);
    const nextEquipment = equipment.map((item) => {
      if (!selectedSet.has(item.id)) return item;
      return {
        ...item,
        ...(updates.lastInspectionDate !== undefined
          ? { lastInspectionDate: updates.lastInspectionDate }
          : {}),
        ...(updates.nextDueDate !== undefined
          ? { nextDueDate: updates.nextDueDate }
          : {}),
        ...(updates.pressureCondition !== undefined
          ? { pressureCondition: updates.pressureCondition }
          : {}),
        ...(updates.operationalStatus !== undefined
          ? { operationalStatus: updates.operationalStatus }
          : {}),
        ...(updates.inspectorName !== undefined
          ? { inspectorName: updates.inspectorName }
          : {}),
        ...(updates.remarks !== undefined ? { remarks: updates.remarks } : {}),
      };
    });

    const willAutoSync =
      Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth;

    const changedSummary: string[] = [];
    if (updates.lastInspectionDate)
      changedSummary.push(`Last Inspection → ${updates.lastInspectionDate}`);
    if (updates.nextDueDate)
      changedSummary.push(`Next Due Date → ${updates.nextDueDate}`);
    if (updates.pressureCondition)
      changedSummary.push(`Condition → ${updates.pressureCondition}`);
    if (updates.operationalStatus)
      changedSummary.push(`Status → ${updates.operationalStatus}`);
    if (updates.inspectorName)
      changedSummary.push(`Inspector → ${updates.inspectorName}`);
    if (updates.remarks !== undefined) changedSummary.push('Remarks updated');

    if (willAutoSync && sheetConnection) {
      setPendingConfirmation({
        title: `Bulk Update & Sync ${selectedIds.length} Items?`,
        message: `This will update ${selectedIds.length} selected items and sync the changes to "${sheetConnection.spreadsheetTitle}".`,
        details: [
          ...changedSummary,
          `Updates tabs "${sheetConnection.registryTabName}" and "${sheetConnection.summaryTabName}"`,
        ],
        confirmLabel: `Confirm Bulk Update (${selectedIds.length})`,
        variant: 'primary',
        onConfirm: async () => {
          setEquipment(nextEquipment);
          setBulkModalOpen(false);
          setSelectedIds([]);
          await executeSheetSync(nextEquipment, sheetConnection);
        },
      });
    } else {
      setEquipment(nextEquipment);
      setBulkModalOpen(false);
      setSelectedIds([]);
      pushToast(
        'success',
        `Updated ${selectedIds.length} Selected Records`,
        changedSummary.join(' · ')
      );
    }
  };

  const handleBulkInspectToday = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextSixMonths = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const selectedSet = new Set(selectedIds);
    const nextEquipment = equipment.map((item) => {
      if (!selectedSet.has(item.id)) return item;
      const grp = inferSystemGroup(item.category, item.systemGroup, categories);
      return {
        ...item,
        lastInspectionDate: today,
        nextDueDate: nextSixMonths,
        pressureCondition: getDefaultConditionForStatus(grp, 'Operational'),
        operationalStatus: 'Operational' as OperationalStatus,
        remarks: `Bulk routine inspection verified on ${today}.`,
      };
    });

    const willAutoSync =
      Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth;

    setPendingConfirmation({
      title: `Mark ${selectedIds.length} Selected Items Inspected Today?`,
      message: willAutoSync
        ? `Marks all ${selectedIds.length} selected items as Operational (inspected ${today}) and syncs to "${sheetConnection?.spreadsheetTitle}".`
        : `Marks all ${selectedIds.length} selected items as Operational (inspected ${today}).`,
      details: [
        `Last Inspection Date: ${today}`,
        `Next Due Date: ${nextSixMonths}`,
        `Condition: Group-validated Operational · Status: Operational`,
      ],
      confirmLabel: 'Confirm Bulk Inspection',
      variant: 'primary',
      onConfirm: async () => {
        setEquipment(nextEquipment);
        setSelectedIds([]);
        if (willAutoSync && sheetConnection) {
          await executeSheetSync(nextEquipment, sheetConnection);
        } else {
          pushToast(
            'success',
            `Inspected ${selectedIds.length} Items`,
            `All marked Operational · Next due ${nextSixMonths}`
          );
        }
      },
    });
  };

  const handleBulkDeleteSelected = () => {
    const selectedSet = new Set(selectedIds);
    const nextEquipment = equipment.filter((item) => !selectedSet.has(item.id));
    const willAutoSync =
      Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth;

    setPendingConfirmation({
      title: `Delete ${selectedIds.length} Selected Records?`,
      message: willAutoSync
        ? `This will permanently delete ${selectedIds.length} records and update "${sheetConnection?.spreadsheetTitle}".`
        : `This will permanently delete ${selectedIds.length} records from your registry.`,
      details: [
        `Records to remove: ${selectedIds.length}`,
        `Remaining records: ${nextEquipment.length}`,
      ],
      confirmLabel: willAutoSync
        ? `Delete ${selectedIds.length} & Sync`
        : `Delete ${selectedIds.length} Records`,
      variant: 'danger',
      onConfirm: async () => {
        setEquipment(nextEquipment);
        setSelectedIds([]);
        if (willAutoSync && sheetConnection) {
          await executeSheetSync(nextEquipment, sheetConnection);
        } else {
          pushToast('info', `Deleted ${selectedIds.length} records`);
        }
      },
    });
  };

  const handleQuickInspect = (item: FireEquipmentItem) => {
    const today = new Date().toISOString().slice(0, 10);
    const nextSixMonths = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const grp = inferSystemGroup(item.category, item.systemGroup, categories);

    const updated: FireEquipmentItem = {
      ...item,
      lastInspectionDate: today,
      nextDueDate: nextSixMonths,
      pressureCondition: getDefaultConditionForStatus(grp, 'Operational'),
      operationalStatus: 'Operational',
      remarks: `Routine check verified on ${today}.`,
    };

    const nextEquipment = equipment.map((e) =>
      e.id === item.id ? updated : e
    );

    const itemLabel = item.serialNumber
      ? `${item.category} (${item.serialNumber})`
      : item.category;

    if (sheetConnection?.autoSyncEnabled && !needsAuth) {
      setPendingConfirmation({
        title: `Log Inspection & Sync ${item.category}?`,
        message: `Mark ${itemLabel} on ${item.floor} as Operational (inspected ${today}) and sync to "${sheetConnection.spreadsheetTitle}".`,
        details: [
          `Floor: ${item.floor}`,
          `Next Due Date updated to: ${nextSixMonths}`,
        ],
        confirmLabel: 'Confirm & Sync Inspection',
        variant: 'primary',
        onConfirm: async () => {
          setEquipment(nextEquipment);
          await executeSheetSync(nextEquipment, sheetConnection);
        },
      });
    } else {
      setEquipment(nextEquipment);
      pushToast(
        'success',
        `Inspected ${itemLabel}`,
        `${item.floor} · Marked Operational`
      );
    }
  };

  const handleDeleteEquipment = (item: FireEquipmentItem) => {
    const nextEquipment = equipment.filter((e) => e.id !== item.id);
    const willAutoSync =
      Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth;
    const itemLabel = item.serialNumber
      ? `${item.category} (${item.serialNumber})`
      : item.category;

    setPendingConfirmation({
      title: `Delete ${itemLabel}?`,
      message: willAutoSync
        ? `This will permanently remove this entry from the registry and update "${sheetConnection?.spreadsheetTitle}".`
        : `This will remove this entry from your local registry.`,
      details: [
        `Floor: ${item.floor}`,
        `Equipment: ${item.category} (${getUnitCount(item)} units)`,
        ...(item.serialNumber ? [`Serial No.: ${item.serialNumber}`] : []),
      ],
      confirmLabel: willAutoSync ? 'Delete & Update Sheet' : 'Delete Record',
      variant: 'danger',
      onConfirm: async () => {
        setEquipment(nextEquipment);
        if (willAutoSync && sheetConnection) {
          await executeSheetSync(nextEquipment, sheetConnection);
        } else {
          pushToast('info', `Removed ${itemLabel}`);
        }
      },
    });
  };

  const handleDownloadSummaryReport = () => {
    try {
      const fileName = downloadProfessionalSummaryReport(
        equipment,
        floorSummaries,
        allCategoryNames,
        sheetConnection?.spreadsheetTitle,
        facilityInfo
      );
      pushToast('success', 'Summary Report Downloaded', `Saved ${fileName}`);
    } catch (err: any) {
      pushToast(
        'error',
        'Report Generation Failed',
        err?.message || 'Unable to generate PDF summary report.'
      );
    }
  };

  const handleDownloadCsv = () => {
    const fileName = downloadEquipmentCsv(filteredEquipment);
    pushToast('success', 'CSV Exported', `Saved ${fileName}`);
  };

  const handleConfirmModalExecute = async () => {
    if (!pendingConfirmation) return;
    setIsConfirmProcessing(true);
    try {
      await pendingConfirmation.onConfirm();
    } finally {
      setIsConfirmProcessing(false);
      setPendingConfirmation(null);
    }
  };

  const openAdminSection = (tab: AdminTab) => {
    setAdminTab(tab);
    setActiveView('admin');
  };

  const renderStatusBadge = (status: OperationalStatus) => {
    if (status === 'Operational') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          Operational
        </span>
      );
    }
    if (status === 'Attention Needed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          Attention Needed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Critical
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900">
      {/* Minimal Top Bar: 3 Navigation Options + 1 Add Button */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Menu Toggle + Editable Brand */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-label="Toggle side menu"
              aria-expanded={sidebarOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveView('overview');
              }}
              className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-base"
            >
              <Flame className="h-4 w-4 text-red-600 shrink-0" />
              <span>{facilityInfo.companyName}</span>
            </a>
          </div>

          {/* Zone 2: Exactly 3 Clean Navigation Options */}
          <nav className="hidden sm:flex items-center gap-6 text-xs font-semibold">
            {(
              [
                ['overview', 'Home'],
                ['registry', 'Registry'],
                ['admin', 'Admin'],
              ] as const
            ).map(([viewKey, label]) => (
              <button
                key={viewKey}
                type="button"
                onClick={() => setActiveView(viewKey)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-[18px] transition-colors ${
                  activeView === viewKey
                    ? 'border-red-600 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Clean Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                openAddEquipmentModal(
                  selectedFloor !== 'ALL' ? selectedFloor : undefined,
                  selectedGroup !== 'ALL' ? selectedGroup : undefined
                )
              }
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Add Equipment
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Side Menu Drawer (Hidden by Default) */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[1px]"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col justify-between border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!sidebarOpen}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
          <span className="font-display text-sm font-semibold text-slate-900">
            Navigation
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close side menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5">
          <div className="mb-6 space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Main Menu
            </div>
            {(
              [
                ['overview', 'Home Analytics'],
                ['registry', 'Equipment Registry'],
                ['admin', 'Admin & Settings'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveView(key);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  activeView === key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>

          {allFloorNames.length > 0 && (
            <div className="border-t border-slate-200 pt-5">
              <div className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Jump to Floor
              </div>
              <div className="space-y-1">
                {allFloorNames.map((flName) => {
                  const count = equipment
                    .filter((e) => e.floor === flName)
                    .reduce((sum, e) => sum + getUnitCount(e), 0);
                  return (
                    <button
                      key={flName}
                      type="button"
                      onClick={() => {
                        setSelectedFloor(flName);
                        setRegistrySubView('floor');
                        setActiveView('registry');
                        setSidebarOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                        selectedFloor === flName &&
                        activeView === 'registry' &&
                        registrySubView === 'floor'
                          ? 'bg-slate-900 font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">{flName}</span>
                      <span className="font-mono tabular-nums text-[11px] opacity-80">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => {
              openAdminSection('sheets');
              setSidebarOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <span className="flex items-center gap-2">
              <Settings className="h-3.5 w-3.5 text-slate-500" />
              Admin &amp; Sheets Sync
            </span>
            <span className="text-[11px] text-slate-500">
              {sheetConnection ? 'Linked' : 'Setup'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="space-y-4">
          {/* Mobile 3-Option Switcher */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 sm:hidden">
            {(
              [
                ['overview', 'Home'],
                ['registry', 'Registry'],
                ['admin', 'Admin'],
              ] as const
            ).map(([viewKey, label]) => (
              <button
                key={viewKey}
                type="button"
                onClick={() => setActiveView(viewKey)}
                className={`flex-1 rounded-md py-1.5 text-xs font-semibold ${
                  activeView === viewKey
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* VIEW 1: HOME (Executive Analytics, Graphs, Zero Edit/Download/Junk Buttons) */}
          {activeView === 'overview' && (
            <div className="space-y-4">
              {/* Clean Read-Only Facility Banner (No Buttons) */}
              <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-white shadow-sm">
                <div className="h-1 w-full bg-red-600" />
                <div className="flex flex-col gap-2 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                      <span className="font-semibold text-white">
                        {facilityInfo.companyName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{facilityInfo.address}</span>
                      {facilityInfo.totalAreaSft && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-300">
                            {facilityInfo.totalAreaSft}
                          </span>
                        </>
                      )}
                    </div>
                    <h1 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                      Fire &amp; Life Safety Command Center
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Droplets className="h-3.5 w-3.5 text-sky-400" />
                      Water Tank: {facilityInfo.waterTankVolume || '—'}
                    </span>
                    {facilityInfo.pumps.length > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                        {facilityInfo.pumps.join(' · ')}
                      </span>
                    )}
                    {sheetConnection && (
                      <span className="inline-flex items-center gap-1.5 text-amber-300">
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Sheet Synced
                      </span>
                    )}
                  </div>
                </div>
              </section>

              {/* 4-Column Executive KPI Strip (Purely Informational, Zero Buttons) */}
              <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 border-t-4 border-t-slate-900 bg-white p-3.5 shadow-xs">
                  <div className="text-[11px] font-medium text-slate-500">
                    Total Equipment Units
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
                      {metrics.total}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {floorSummaries.length}{' '}
                      {floorSummaries.length === 1 ? 'floor' : 'floors'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {metrics.rowCount} categorized entries
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 border-t-4 border-t-emerald-600 bg-white p-3.5 shadow-xs">
                  <div className="text-[11px] font-medium text-slate-500">
                    Operational Readiness
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-xl font-bold tabular-nums text-emerald-700 sm:text-2xl">
                      {metrics.total > 0 ? `${metrics.readinessPercent}%` : '—'}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {metrics.operational} nominal
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{
                        width: `${metrics.total > 0 ? metrics.readinessPercent : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 border-t-4 border-t-amber-500 bg-white p-3.5 shadow-xs">
                  <div className="text-[11px] font-medium text-slate-500">
                    Attention / Service Due
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-xl font-bold tabular-nums text-amber-700 sm:text-2xl">
                      {metrics.attention}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {metrics.dueWithin30} due ≤30d
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Refill, hydrotest, or door service
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 border-t-4 border-t-red-600 bg-white p-3.5 shadow-xs">
                  <div className="text-[11px] font-medium text-slate-500">
                    Critical / Out of Service
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-xl font-bold tabular-nums text-red-700 sm:text-2xl">
                      {metrics.critical}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {metrics.dueRowsCount} alerts
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Immediate corrective action
                  </div>
                </div>
              </section>

              {/* Interactive Safety Analytics & Graphs */}
              <OverviewCharts
                totalUnits={metrics.total}
                operationalUnits={metrics.operational}
                attentionUnits={metrics.attention}
                criticalUnits={metrics.critical}
                readinessPercent={metrics.readinessPercent}
                floorSummaries={floorSummaries}
                systemGroupStats={systemGroupStats}
                onDrillDownFloor={(fl) => {
                  setSelectedFloor(fl);
                  setRegistrySubView('floor');
                  setActiveView('registry');
                }}
                onDrillDownGroup={(grp) => {
                  setSelectedGroup(grp);
                  setSelectedCategory('ALL');
                  setRegistrySubView('list');
                  setActiveView('registry');
                }}
              />

              {/* Floor-by-Floor Readiness Matrix (Read-only on Home, click row to inspect) */}
              <FloorSummaryTable
                summaries={floorSummaries}
                selectedFloor={selectedFloor}
                onSelectFloor={setSelectedFloor}
                onInspectFloorView={(fl) => {
                  setSelectedFloor(fl);
                  setRegistrySubView('floor');
                  setActiveView('registry');
                }}
                showAdminActions={false}
              />
            </div>
          )}

          {/* VIEW 2: REGISTRY (Sub-Menu: Equipment List | Floor View | Matrix) */}
          {activeView === 'registry' && (
            <div className="space-y-4">
              {/* Registry 3-Option Sub-Menu Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
                <div>
                  <h1 className="font-display text-sm font-bold text-slate-900">
                    Segregated Fire Equipment Registry
                  </h1>
                  <p className="text-[11px] text-slate-500">
                    Switch between Equipment List, Floor View, and Cross-Floor
                    Matrix
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      ['list', 'Equipment List'],
                      ['floor', 'Floor View'],
                      ['matrix', 'Matrix'],
                    ] as const
                  ).map(([subKey, label]) => (
                    <button
                      key={subKey}
                      type="button"
                      onClick={() => setRegistrySubView(subKey)}
                      className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        registrySubView === subKey
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sub-View A: Floor View */}
              {registrySubView === 'floor' && (
                <FloorEquipmentView
                  floors={floors}
                  summaries={floorSummaries}
                  categories={mergedCategoryItems}
                  equipment={equipment}
                  activeFloorName={selectedFloor}
                  onSelectFloor={setSelectedFloor}
                  onOpenAddForFloor={(fl, grp) =>
                    openAddEquipmentModal(fl, grp)
                  }
                  onEditItem={(item) => {
                    setEditingItem(item);
                    setEquipmentModalOpen(true);
                  }}
                  onDeleteItem={handleDeleteEquipment}
                  onQuickInspect={handleQuickInspect}
                  onQuickAdjustQty={handleQuickAdjustQty}
                  onQuickChangeStatus={handleQuickChangeStatus}
                  onOpenFloorManager={() => openAdminSection('catalog')}
                />
              )}

              {/* Sub-View B: Cross-Floor Matrix */}
              {registrySubView === 'matrix' && (
                <EquipmentMatrixView
                  floors={floors}
                  categories={mergedCategoryItems}
                  equipment={equipment}
                  onCellClickEdit={(item) => {
                    setEditingItem(item);
                    setEquipmentModalOpen(true);
                  }}
                  onCellClickAdd={(fl, grp, cat) =>
                    openAddEquipmentModal(fl, grp, cat)
                  }
                  onOpenSetup={() => openAdminSection('catalog')}
                />
              )}

              {/* Sub-View C: Equipment List */}
              {registrySubView === 'list' && (
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                  {/* Compact Single-Row Filter Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 px-4 py-3">
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <div className="relative min-w-[180px] flex-1 max-w-xs">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search item, floor, inspector..."
                          className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                        />
                      </div>

                      <Filter className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />

                      <select
                        value={selectedGroup}
                        onChange={(e) => {
                          setSelectedGroup(e.target.value);
                          setSelectedCategory('ALL');
                        }}
                        aria-label="Filter by system group"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="ALL">
                          All Systems ({metrics.total})
                        </option>
                        {systemGroupStats.map((stat) => (
                          <option key={stat.group} value={stat.group}>
                            {stat.group} ({stat.totalUnits})
                          </option>
                        ))}
                      </select>

                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        aria-label="Filter by equipment"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="ALL">All Equipment</option>
                        {categoriesInFilterGroup.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>

                      <select
                        value={selectedFloor}
                        onChange={(e) => setSelectedFloor(e.target.value)}
                        aria-label="Filter by floor"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="ALL">All Floors</option>
                        {allFloorNames.map((fl) => (
                          <option key={fl} value={fl}>
                            {fl}
                          </option>
                        ))}
                      </select>

                      <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        aria-label="Filter by status"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="ALL">All Status</option>
                        <option value="Operational">Operational</option>
                        <option value="Attention Needed">
                          Attention Needed
                        </option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDueOnly((v) => !v)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        dueOnly
                          ? 'border-red-600 bg-red-600 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Due Only
                      {metrics.dueRowsCount > 0 && (
                        <span className="font-mono text-[11px]">
                          ({metrics.dueRowsCount})
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Bulk Selection Action Bar */}
                  {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-2.5 text-white">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-mono font-semibold tabular-nums">
                          {selectedIds.length} selected
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedIds([])}
                          className="text-slate-300 underline underline-offset-2 hover:text-white"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setBulkModalOpen(true)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
                        >
                          <Layers className="h-3.5 w-3.5" />
                          Bulk Update
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkInspectToday}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5 text-emerald-400" />
                          Inspect Today
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkDeleteSelected}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-500/40 bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}

                  {equipment.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                      <p className="font-display text-sm font-semibold text-slate-900">
                        No Fire Equipment Logged Yet
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                        Click &ldquo;Add Equipment&rdquo; at the top right, or
                        open Admin to configure floors or import the Nov-2026
                        master sheet.
                      </p>
                    </div>
                  ) : filteredEquipment.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                      <p className="font-display text-sm font-semibold text-slate-900">
                        No matching fire equipment records
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {dueOnly
                          ? 'All registered equipment is currently operational and up to date.'
                          : 'Try clearing a system group, floor, or status filter.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setDueOnly(false);
                          setSelectedGroup('ALL');
                          setSelectedFloor('ALL');
                          setSelectedCategory('ALL');
                          setSelectedStatus('ALL');
                          setSearchQuery('');
                        }}
                        className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="w-10 px-4 py-2.5">
                            <input
                              type="checkbox"
                              checked={allFilteredSelected}
                              onChange={toggleSelectAllFiltered}
                              aria-label="Select all filtered rows"
                              className="h-4 w-4 rounded border-slate-300 text-slate-900"
                            />
                          </th>
                          <th className="px-4 py-2.5">System Group &amp; Item</th>
                          <th className="px-4 py-2.5">Floor &amp; Spot</th>
                          <th className="px-4 py-2.5 text-center">
                            Quick Qty
                          </th>
                          <th className="px-4 py-2.5">Rating / Serial</th>
                          <th className="px-4 py-2.5">Next Due</th>
                          <th className="px-4 py-2.5">Inspector</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-5 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredEquipment.map((item) => {
                          const daysLeft = getDaysUntilDue(item.nextDueDate);
                          const isChecked = selectedIds.includes(item.id);
                          const units = getUnitCount(item);
                          const itemGroup = inferSystemGroup(
                            item.category,
                            item.systemGroup,
                            categories
                          );
                          return (
                            <tr
                              key={item.id}
                              className={`transition-colors ${
                                isChecked
                                  ? 'bg-slate-100/90'
                                  : 'hover:bg-slate-50/80'
                              }`}
                            >
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectRow(item.id)}
                                  aria-label={`Select ${item.category}`}
                                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-[11px] font-medium text-slate-400">
                                  {itemGroup}
                                </div>
                                <div className="text-xs font-semibold text-slate-900">
                                  {item.category}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-xs font-semibold text-slate-800">
                                  {item.floor}
                                </div>
                                {item.zone && (
                                  <div className="max-w-[200px] truncate text-[11px] text-slate-500">
                                    {item.zone}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center whitespace-nowrap">
                                <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleQuickAdjustQty(item, -1)
                                    }
                                    disabled={units <= 1}
                                    className="px-1.5 py-1 text-slate-600 hover:bg-slate-200/70 disabled:opacity-35"
                                    aria-label={`Decrease ${item.category} quantity`}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="min-w-[2.25rem] px-1.5 text-center font-mono text-xs font-bold tabular-nums text-slate-900">
                                    {units}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleQuickAdjustQty(item, 1)
                                    }
                                    className="px-1.5 py-1 text-slate-600 hover:bg-slate-200/70"
                                    aria-label={`Increase ${item.category} quantity`}
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                                <div>{item.capacityQty || '—'}</div>
                                {item.serialNumber && (
                                  <div className="text-[11px] text-slate-400">
                                    #{item.serialNumber}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                                <div
                                  className={
                                    daysLeft <= 0
                                      ? 'font-semibold text-red-700'
                                      : daysLeft <= 30
                                      ? 'font-semibold text-amber-700'
                                      : 'text-slate-700'
                                  }
                                >
                                  {item.nextDueDate}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {daysLeft <= 0
                                    ? 'Overdue'
                                    : `${daysLeft}d left`}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-700">
                                <div className="max-w-[150px] truncate">
                                  {item.inspectorName}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div>
                                  {renderStatusBadge(item.operationalStatus)}
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-500 whitespace-nowrap">
                                  {item.pressureCondition}
                                </div>
                              </td>
                              <td className="px-5 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickInspect(item)}
                                    title="Mark Inspected Today"
                                    className="rounded-md p-1.5 text-emerald-700 transition-colors hover:bg-emerald-50"
                                    aria-label={`Inspect ${item.category}`}
                                  >
                                    <ClipboardCheck className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingItem(item);
                                      setEquipmentModalOpen(true);
                                    }}
                                    title="Edit Equipment"
                                    className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                                    aria-label={`Edit ${item.category}`}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteEquipment(item)}
                                    title="Delete Equipment"
                                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                    aria-label={`Delete ${item.category}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-500">
                    <span>
                      Showing{' '}
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {filteredEquipment.length}
                      </span>{' '}
                      of{' '}
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {equipment.length}
                      </span>{' '}
                      records (
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {filteredEquipment.reduce(
                          (s, i) => s + getUnitCount(i),
                          0
                        )}
                      </span>{' '}
                      units)
                    </span>
                    <span>
                      {facilityInfo.companyName} · {facilityInfo.address}
                    </span>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* VIEW 3: ADMIN (All Edits, Setup, Reports, Sheets & NFPA Standards) */}
          {activeView === 'admin' && (
            <AdminPage
              activeTab={adminTab}
              onChangeTab={setAdminTab}
              facilityInfo={facilityInfo}
              onSaveFacilityInfo={(updated) => {
                setFacilityInfo(updated);
                pushToast(
                  'success',
                  'Facility Header Updated',
                  `${updated.companyName} · ${updated.address}`
                );
              }}
              floors={floors}
              categories={categories}
              inspectors={inspectors}
              onAddFloor={handleAddFloor}
              onUpdateFloor={handleUpdateFloor}
              onDeleteFloor={handleDeleteFloor}
              onAddCategory={handleAddCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteCategory={handleDeleteCategory}
              onAddInspector={handleAddInspector}
              onRenameInspector={handleRenameInspector}
              onDeleteInspector={handleDeleteInspector}
              onLoadDekkoTemplateStructure={handleLoadDekkoTemplateStructure}
              onLoadDekkoNov2026Full={handleLoadDekkoNov2026Full}
              onDownloadPdfReport={handleDownloadSummaryReport}
              onDownloadCsv={handleDownloadCsv}
              equipmentCount={equipment.length}
              user={user}
              needsAuth={needsAuth}
              isLoggingIn={isLoggingIn}
              isSyncing={isSyncing}
              sheetConnection={sheetConnection}
              onLogin={handleGoogleLogin}
              onLogout={handleLogout}
              onCreateNewSheet={handleCreateNewSheet}
              onConnectExistingSheet={handleConnectExistingSheet}
              onInspectSheetTabs={handleInspectSheetTabs}
              onPullFromSheet={handlePullFromSheet}
              onSyncNow={handleSyncNow}
              onToggleAutoSync={(enabled) =>
                setSheetConnection((prev) =>
                  prev ? { ...prev, autoSyncEnabled: enabled } : null
                )
              }
              onDisconnectSheet={() => {
                setSheetConnection(null);
                pushToast('info', 'Disconnected Google Sheet');
              }}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <EquipmentModal
        isOpen={equipmentModalOpen}
        editingItem={editingItem}
        floors={floors}
        categories={mergedCategoryItems}
        inspectors={allInspectorNames}
        defaultFloor={modalDefaultFloor}
        defaultGroup={modalDefaultGroup}
        defaultCategory={modalDefaultCategory}
        defaultInspector={modalDefaultInspector}
        isSheetAutoSyncActive={
          Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth
        }
        onClose={() => {
          setEquipmentModalOpen(false);
          setEditingItem(null);
        }}
        onQuickAddFloor={handleAddFloor}
        onQuickAddCategory={handleAddCategory}
        onQuickAddInspector={handleAddInspector}
        onSubmit={handleSaveEquipment}
      />

      <BulkUpdateModal
        isOpen={bulkModalOpen}
        selectedCount={selectedIds.length}
        inspectors={allInspectorNames}
        isSheetAutoSyncActive={
          Boolean(sheetConnection?.autoSyncEnabled) && !needsAuth
        }
        onClose={() => setBulkModalOpen(false)}
        onQuickAddInspector={handleAddInspector}
        onSubmit={handleApplyBulkUpdate}
      />

      <ConfirmationModal
        confirmation={pendingConfirmation}
        isProcessing={isConfirmProcessing}
        onCancel={() => setPendingConfirmation(null)}
        onConfirm={handleConfirmModalExecute}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
            >
              <div className="flex items-start gap-2.5">
                {toast.type === 'success' && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {toast.type === 'error' && (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                {toast.type === 'info' && (
                  <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                )}
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {toast.title}
                  </div>
                  {toast.description && (
                    <div className="mt-0.5 text-xs text-slate-500">
                      {toast.description}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setToasts((prev) => prev.filter((t) => t.id !== toast.id))
                }
                className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
