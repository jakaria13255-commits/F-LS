import {
  CategoryItem,
  FacilityInfo,
  FireEquipmentItem,
  FloorItem,
} from '../types/fireSafety';
import { getDefaultConditionForStatus } from './equipmentConditions';

export const EQUIPMENT_SYSTEM_GROUPS = [
  'General Information',
  'Fire Extinguisher',
  'Fire Detection',
  'Illumination System',
  'Fire Protection',
  'Floor Equipment',
  'Fire Pump',
] as const;

export const DEKKO_FACILITY_INFO: FacilityInfo = {
  companyName: 'Dekko Readywears Ltd',
  address: 'Plot # M/1, Road # 7, Sec # 7, Mirpur, Dhaka-1216',
  totalAreaSft: '272,005 Sft',
  pumps: [
    'Electrical Pump: 1000 GPM @ MH-120',
    'Diesel Pump: 1000 GPM @ MH-120',
    'Jockey Pump: 44 GPM @ 98 MH',
  ],
  waterTankVolume: '71,213 US Gallon',
  signOffRoles: [
    'Asst. Manager (Fire & Safety)',
    'Compliance',
    'AGM-Maintenance',
  ],
};

export const DEKKO_MIRPUR_FLOORS: FloorItem[] = [
  {
    id: 'fl-dekko-bm',
    name: 'Basement',
    location: 'Accessories Store, Fire Pump Room, Wastage Area',
    areaSft: '24,225 Sft',
  },
  {
    id: 'fl-dekko-gf',
    name: 'Ground Floor',
    location:
      'Doctors Room, Child Care Room, Fair Shop, Fabric Store, Fabrics Inspection Room, Office Room, Compressor Room',
    areaSft: '24,225 Sft',
  },
  {
    id: 'fl-dekko-1f',
    name: '1st Floor',
    location:
      'Packing Section, Finished Goods Area & Inspection Room, Metal Detector Area, Dehumidify Room',
    areaSft: '23,485 Sft',
  },
  {
    id: 'fl-dekko-2f',
    name: '2nd Floor',
    location: 'Sewing (17-24 Line), Office, Maintenance Room, Needle Issue',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-3f',
    name: '3rd Floor',
    location: 'Sample, Button & CAD Section',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-4f',
    name: '4th Floor',
    location: 'Sewing (09-16 Line), Maintenance Room, Needle Issue, Office',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-5f',
    name: '5th Floor',
    location: 'Finishing, Spot Removing Room',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-6f',
    name: '6th Floor',
    location: 'Sewing (01-08 Line), Maintenance Room, Needle Issue, Office',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-7f',
    name: '7th Floor',
    location: 'Cutting, SMS Line & Worker Training Center',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-8f',
    name: '8th Floor',
    location:
      "Worker's Dining, Canteen, Maintenance Room, Idle Machine Room, Male & Female Rest Room, Leftover Room",
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-9f',
    name: '9th Floor',
    location:
      'Office Room, Design & Development Room, Conference Room, Gym Room, IT Room, Display Room',
    areaSft: '24,590 Sft',
  },
  {
    id: 'fl-dekko-rt',
    name: 'Roof Top',
    location: 'Water Tank (Total Volume: 71,213 US Gallon)',
    areaSft: '0 Sft',
  },
  {
    id: 'fl-dekko-ut',
    name: 'Utility',
    location: 'Generator & Boiler',
    areaSft: '3,350 Sft',
  },
];

interface MatrixRow {
  group: string;
  element: string;
  capacityNote?: string;
  counts: number[]; // Matches DEKKO_MIRPUR_FLOORS order (13 floors)
}

export const NOV_2026_MATRIX: MatrixRow[] = [
  // General Information
  { group: 'General Information', element: 'Fire Door Single', counts: [1, 13, 1, 1, 3, 1, 1, 1, 1, 5, 1, 0, 2] },
  { group: 'General Information', element: 'Fire Door Double', counts: [5, 4, 4, 2, 2, 2, 2, 2, 2, 5, 2, 0, 1] },
  // Fire Extinguisher
  { group: 'Fire Extinguisher', element: 'DCP', counts: [30, 30, 29, 30, 30, 30, 30, 30, 30, 30, 30, 3, 3] },
  { group: 'Fire Extinguisher', element: 'CO2', counts: [14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 3, 4] },
  { group: 'Fire Extinguisher', element: 'FOAM', counts: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3] },
  // Fire Detection
  { group: 'Fire Detection', element: 'Fire Alarm Control Panel', counts: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Detection', element: 'Heat Detector', counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Detection', element: 'Smoke Detector', counts: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2] },
  { group: 'Fire Detection', element: 'Horn', counts: [10, 6, 7, 6, 6, 6, 6, 6, 6, 7, 7, 2, 1] },
  { group: 'Fire Detection', element: 'Horn With Strobe', counts: [3, 11, 3, 3, 3, 3, 3, 3, 3, 5, 4, 0, 0] },
  { group: 'Fire Detection', element: 'Manual Call Point', counts: [7, 14, 6, 3, 3, 3, 3, 3, 3, 8, 8, 5, 1] },
  { group: 'Fire Detection', element: 'EOL', counts: [1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0] },
  { group: 'Fire Detection', element: 'Isolator', counts: [1, 2, 1, 2, 1, 1, 1, 1, 1, 2, 1, 0, 0] },
  { group: 'Fire Detection', element: 'Relay Module', counts: [2, 4, 2, 2, 2, 2, 2, 1, 1, 1, 0, 1, 3] },
  { group: 'Fire Detection', element: 'Monitor Module', counts: [27, 8, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0] },
  // Illumination System
  { group: 'Illumination System', element: 'Exit Light', counts: [10, 10, 10, 10, 7, 10, 7, 10, 7, 10, 23, 3, 3] },
  { group: 'Illumination System', element: 'Emergency Exit Sign', counts: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1] },
  { group: 'Illumination System', element: 'Directional Exit Sign', counts: [1, 1, 1, 0, 1, 0, 0, 0, 8, 5, 4, 0, 0] },
  { group: 'Illumination System', element: 'Emergency Light', counts: [6, 8, 8, 32, 23, 28, 45, 30, 53, 35, 30, 0, 4] },
  { group: 'Illumination System', element: 'Fog Light', counts: [12, 14, 20, 22, 21, 20, 17, 21, 15, 21, 20, 0, 2] },
  // Fire Protection
  { group: 'Fire Protection', element: 'Sprinkler Riser-6"', counts: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Hydrant Riser-6"', counts: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Hydrant Riser-4"', counts: [0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Pillar Hydrant', counts: [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Hose Box', counts: [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Landing Valve Class-I', counts: [1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 0] },
  { group: 'Fire Protection', element: 'Fire Brigade Connection Four Way', counts: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'OS&Y Gate Valve-6"', counts: [7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'OS&Y Gate Valve-8"', counts: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'OS&Y Gate Valve-4"', counts: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'OS&Y Gate Valve-2.5"', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'OS&Y Gate Valve-2"', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Tamper Switch', counts: [12, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Check Valve-6"', counts: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Check Valve-4"', counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0] },
  { group: 'Fire Protection', element: 'Check Valve-2.5"', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Y-Strainer-8"', counts: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Y-Strainer-2"', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Butterfly Valve-4"', counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0] },
  { group: 'Fire Protection', element: 'Pressure Gauge', counts: [8, 3, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4, 0] },
  { group: 'Fire Protection', element: 'Water Flow Switch-6"', counts: [1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0] },
  { group: 'Fire Protection', element: 'Water Flow Switch-4"', counts: [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0] },
  { group: 'Fire Protection', element: 'Air Release Valve', counts: [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0] },
  { group: 'Fire Protection', element: 'Zone Control Valve', counts: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0] },
  { group: 'Fire Protection', element: 'Upright Sprinkler K-5.6', counts: [12, 93, 139, 260, 275, 258, 257, 257, 256, 208, 279, 15, 0] },
  { group: 'Fire Protection', element: 'Pendent Sprinkler K-5.6', counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Upright Sprinkler K-8', counts: [219, 167, 117, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Upright Sprinkler K-11.2', counts: [13, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Protection', element: 'Flush Line', counts: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0] },
  // Floor Equipment
  { group: 'Floor Equipment', element: 'Gas Mask', counts: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 0, 0, 0] },
  { group: 'Floor Equipment', element: 'Dust Mask', counts: [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 1] },
  { group: 'Floor Equipment', element: 'Stretcher', counts: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1] },
  { group: 'Floor Equipment', element: 'Hand Gloves', counts: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 0, 0, 2] },
  { group: 'Floor Equipment', element: 'Blanket', counts: [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 2] },
  { group: 'Floor Equipment', element: 'Beater', counts: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1] },
  { group: 'Floor Equipment', element: 'Hook', counts: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1] },
  { group: 'Floor Equipment', element: 'Lock Cutter', counts: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1] },
  { group: 'Floor Equipment', element: 'Ear Plug', counts: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4] },
  { group: 'Floor Equipment', element: 'Fire Equip: Box', counts: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1] },
  { group: 'Floor Equipment', element: 'Helmet', counts: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 0, 0, 4] },
  { group: 'Floor Equipment', element: 'Goggles', counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1] },
  { group: 'Floor Equipment', element: 'Gum Boot', counts: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 0, 0, 2] },
  { group: 'Floor Equipment', element: 'PA Box', counts: [10, 16, 16, 16, 16, 16, 16, 16, 16, 16, 10, 2, 4] },
  // Fire Pump
  { group: 'Fire Pump', element: 'Electrical Pump (GPM)', capacityNote: '1000 GPM @ MH-120', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Pump', element: 'Diesel Pump (GPM)', capacityNote: '1000 GPM @ MH-120', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { group: 'Fire Pump', element: 'Jockey Pump (GPM)', capacityNote: '44 GPM @ 98 MH', counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
];

export const DEKKO_MIRPUR_CATEGORY_ITEMS: CategoryItem[] = NOV_2026_MATRIX.map(
  (row, idx) => ({
    id: `cat-dekko-${idx}`,
    group: row.group,
    name: row.element,
  })
);

export const DEKKO_MIRPUR_CATEGORIES: string[] = NOV_2026_MATRIX.map(
  (row) => row.element
);

export function buildDekkoNov2026Inventory(
  defaultInspector = 'Asst. Manager (Fire & Safety)'
): FireEquipmentItem[] {
  const today = '2026-11-28';
  const nextDue = '2027-05-28';
  const items: FireEquipmentItem[] = [];

  NOV_2026_MATRIX.forEach((row, rowIdx) => {
    row.counts.forEach((count, floorIdx) => {
      if (count <= 0) return;
      const floor = DEKKO_MIRPUR_FLOORS[floorIdx];
      items.push({
        id: `dekko-nov26-${rowIdx}-${floorIdx}`,
        floor: floor.name,
        zone: row.group === 'Fire Pump' ? 'Fire Pump Room' : floor.location,
        systemGroup: row.group,
        category: row.element,
        capacityQty:
          row.capacityNote || `${count} ${count === 1 ? 'Unit' : 'Units'}`,
        unitCount: count,
        serialNumber: '',
        lastInspectionDate: today,
        nextDueDate: nextDue,
        pressureCondition: getDefaultConditionForStatus(
          row.group,
          'Operational'
        ),
        operationalStatus: 'Operational',
        inspectorName: defaultInspector,
        remarks: `November 2026 baseline inventory (${count} ${count === 1 ? 'unit' : 'units'}).`,
      });
    });
  });

  return items;
}
