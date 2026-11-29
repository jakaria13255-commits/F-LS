import { NOV_2026_MATRIX } from '../data/dekkoMirpurTemplate';
import {
  CategoryItem,
  FireEquipmentItem,
  FloorItem,
  FloorSummaryRow,
} from '../types/fireSafety';

export function getUnitCount(item: FireEquipmentItem): number {
  const n = Number(item.unitCount);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

const KNOWN_CATEGORY_GROUP_MAP = new Map<string, string>(
  NOV_2026_MATRIX.map((r) => [r.element.toLowerCase(), r.group])
);

export function inferSystemGroup(
  categoryName: string,
  explicitGroup?: string,
  customCategories: CategoryItem[] = []
): string {
  if (explicitGroup && explicitGroup.trim()) return explicitGroup.trim();

  const lower = categoryName.trim().toLowerCase();
  const customMatch = customCategories.find(
    (c) => c.name.trim().toLowerCase() === lower
  );
  if (customMatch?.group) return customMatch.group;

  const known = KNOWN_CATEGORY_GROUP_MAP.get(lower);
  if (known) return known;

  if (/pump|jockey/i.test(lower)) return 'Fire Pump';
  if (/fire door|occupancy|area/i.test(lower)) return 'General Information';
  if (/extinguisher|^dcp$|^co2$|^foam$/i.test(lower))
    return 'Fire Extinguisher';
  if (
    /detector|smoke|heat|alarm|call point|mcp|horn|strobe|^eol$|isolator|module/i.test(
      lower
    )
  ) {
    return 'Fire Detection';
  }
  if (/exit light|exit sign|emergency light|fog light/i.test(lower)) {
    return 'Illumination System';
  }
  if (
    /hydrant|hose|sprinkler|valve|riser|strainer|gauge|switch|flush|brigade/i.test(
      lower
    )
  ) {
    return 'Fire Protection';
  }
  if (
    /mask|musk|stretcher|glove|blanket|beater|bitter|hook|cutter|plug|plag|box|helmet|goggle|boot|pa box/i.test(
      lower
    )
  ) {
    return 'Floor Equipment';
  }

  return 'Floor Equipment';
}

export function computeFloorSummaries(
  equipment: FireEquipmentItem[],
  customFloors: FloorItem[] = [],
  customCategories: CategoryItem[] = []
): FloorSummaryRow[] {
  const floorMetaMap = new Map<string, FloorItem>();
  customFloors.forEach((fl) => {
    floorMetaMap.set(fl.name, fl);
  });

  const floorNames = Array.from(
    new Set([
      ...customFloors.map((f) => f.name),
      ...equipment.map((item) => item.floor).filter(Boolean),
    ])
  );

  return floorNames.map((floor) => {
    const items = equipment.filter((e) => e.floor === floor);
    const totalUnits = items.reduce((sum, i) => sum + getUnitCount(i), 0);

    const sumByGroup = (groupName: string) =>
      items
        .filter(
          (i) =>
            inferSystemGroup(i.category, i.systemGroup, customCategories) ===
            groupName
        )
        .reduce((sum, i) => sum + getUnitCount(i), 0);

    const extinguishers = sumByGroup('Fire Extinguisher');
    const hydrantsAndSprinklers = sumByGroup('Fire Protection');
    const detectionAndAlarms = sumByGroup('Fire Detection');
    const emergencyAndPpe =
      sumByGroup('Illumination System') + sumByGroup('Floor Equipment');
    const firePumps = sumByGroup('Fire Pump');
    const generalSafety = sumByGroup('General Information');

    const operationalCount = items
      .filter((i) => i.operationalStatus === 'Operational')
      .reduce((sum, i) => sum + getUnitCount(i), 0);

    const attentionCount = items
      .filter((i) => i.operationalStatus === 'Attention Needed')
      .reduce((sum, i) => sum + getUnitCount(i), 0);

    const criticalCount = items
      .filter((i) => i.operationalStatus === 'Critical')
      .reduce((sum, i) => sum + getUnitCount(i), 0);

    const readinessPercent =
      totalUnits > 0 ? Math.round((operationalCount / totalUnits) * 100) : 100;

    let statusLabel: 'Compliant' | 'Action Required' | 'Critical' =
      'Compliant';
    if (criticalCount > 0) {
      statusLabel = 'Critical';
    } else if (attentionCount > 0) {
      statusLabel = 'Action Required';
    }

    const meta = floorMetaMap.get(floor);

    return {
      floor,
      floorLocation: meta?.location || '',
      areaSft: meta?.areaSft || '',
      totalUnits,
      extinguishers,
      hydrantsAndSprinklers,
      detectionAndAlarms,
      emergencyAndPpe,
      firePumps,
      generalSafety,
      operationalCount,
      attentionCount,
      criticalCount,
      readinessPercent,
      statusLabel,
    };
  });
}

export function getDaysUntilDue(nextDueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(nextDueDate);
  if (Number.isNaN(due.getTime())) return 999;
  due.setHours(0, 0, 0, 0);
  const diffMs = due.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isItemDueOrActionable(item: FireEquipmentItem): boolean {
  if (item.operationalStatus !== 'Operational') return true;
  return getDaysUntilDue(item.nextDueDate) <= 30;
}
