export interface FloorItem {
  id: string;
  name: string;
  location: string;
  areaSft?: string;
}

export type FloorName = string;
export type EquipmentCategory = string;

export interface CategoryItem {
  id: string;
  group: string;
  name: string;
}

export type PressureCondition =
  | 'Nominal'
  | 'Refill Required'
  | 'Hydrotest Due'
  | 'Faulty / Out of Service';

export type OperationalStatus =
  | 'Operational'
  | 'Attention Needed'
  | 'Critical';

export interface FireEquipmentItem {
  id: string;
  floor: FloorName | string;
  zone: string;
  systemGroup?: string;
  category: EquipmentCategory | string;
  capacityQty: string;
  unitCount?: number;
  serialNumber: string;
  lastInspectionDate: string;
  nextDueDate: string;
  pressureCondition: PressureCondition | string;
  operationalStatus: OperationalStatus;
  inspectorName: string;
  remarks: string;
}

export interface FloorSummaryRow {
  floor: string;
  floorLocation?: string;
  areaSft?: string;
  totalUnits: number;
  extinguishers: number;
  hydrantsAndSprinklers: number;
  detectionAndAlarms: number;
  emergencyAndPpe: number;
  firePumps: number;
  generalSafety: number;
  operationalCount: number;
  attentionCount: number;
  criticalCount: number;
  readinessPercent: number;
  statusLabel: 'Compliant' | 'Action Required' | 'Critical';
}

export interface SheetConnection {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  registryTabName: string;
  summaryTabName: string;
  autoSyncEnabled: boolean;
  lastSyncedAt: string | null;
}

export interface FacilityInfo {
  companyName: string;
  address: string;
  totalAreaSft: string;
  waterTankVolume: string;
  pumps: string[];
  signOffRoles: string[];
}

export type ActiveView = 'overview' | 'registry' | 'admin';
export type RegistrySubView = 'list' | 'floor' | 'matrix';
export type AdminTab = 'facility' | 'catalog' | 'sheets' | 'standards';

export interface PendingConfirmation {
  title: string;
  message: string;
  details: string[];
  confirmLabel: string;
  variant: 'primary' | 'danger';
  onConfirm: () => Promise<void> | void;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface BulkUpdatePayload {
  lastInspectionDate?: string;
  nextDueDate?: string;
  pressureCondition?: string;
  operationalStatus?: OperationalStatus;
  inspectorName?: string;
  remarks?: string;
}
