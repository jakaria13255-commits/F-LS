import { OperationalStatus } from '../types/fireSafety';

export interface ConditionOption {
  label: string;
  defaultStatus: OperationalStatus;
}

export interface SystemStandardInfo {
  group: string;
  standardRef: string;
  inspectionFrequency: string;
  keyChecklist: string[];
  conditions: ConditionOption[];
}

export const SYSTEM_STANDARDS: Record<string, SystemStandardInfo> = {
  'General Information': {
    group: 'General Information',
    standardRef: 'NFPA 80 & RSC RMG Standard (Fire Doors & Compartmentation)',
    inspectionFrequency: 'Quarterly internal audit · Annual certified inspection',
    keyChecklist: [
      'UL/WHI fire-rating label permanently attached & unpainted',
      'Top & side clearances <= 1/8 in (3.2 mm); bottom <= 3/4 in (19 mm)',
      'Self-closing device closes & latches door fully from any angle',
      'Panic hardware operates smoothly; NEVER wedged, propped, or padlocked',
      'Intumescent smoke seals continuous & door swing unobstructed',
    ],
    conditions: [
      {
        label: 'Pass — Closes, Latches & Seals Properly',
        defaultStatus: 'Operational',
      },
      {
        label: 'Pass — UL Label, Panic Bar & Closer Intact',
        defaultStatus: 'Operational',
      },
      {
        label: 'Self-Closer / Hinge Adjustment Needed',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Smoke Seal / Gap Exceeds 3mm (1/8")',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Missing Signage / Faded Fire Label',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Door Wedged / Propped Open (Critical)',
        defaultStatus: 'Critical',
      },
      {
        label: 'Obstruction in Swing Path (Critical)',
        defaultStatus: 'Critical',
      },
      {
        label: 'Panic Bar / Latch Faulty or Locked',
        defaultStatus: 'Critical',
      },
    ],
  },
  'Fire Extinguisher': {
    group: 'Fire Extinguisher',
    standardRef: 'NFPA 10 (Portable Fire Extinguishers)',
    inspectionFrequency: 'Monthly visual check · Annual service · 5/12-yr hydrotest',
    keyChecklist: [
      'Pressure gauge needle inside green operable zone',
      'Safety pin & tamper seal intact; nozzle clear',
      'Unobstructed access & visible mounting signage',
      'No cylinder corrosion, dents, or leakage',
    ],
    conditions: [
      {
        label: 'Nominal — Gauge Green, Pin & Seal Intact',
        defaultStatus: 'Operational',
      },
      {
        label: 'Refill / Recharge Required',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Hydrotest Due',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Seal Broken / Signage Missing',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Faulty / Low Pressure / Out of Service',
        defaultStatus: 'Critical',
      },
    ],
  },
  'Fire Detection': {
    group: 'Fire Detection',
    standardRef: 'NFPA 72 (Fire Alarm & Signaling Systems)',
    inspectionFrequency: 'Weekly battery/panel check · Annual sensitivity test',
    keyChecklist: [
      'FACP shows normal AC power with zero trouble/supervisory alerts',
      'Backup batteries free of corrosion & pass load test',
      'Smoke/heat detectors, MCPs & modules clean and unobstructed',
      'Horns & strobes achieve audible/visual alert across all zones',
    ],
    conditions: [
      {
        label: 'Normal — Loop Active & Zero Faults',
        defaultStatus: 'Operational',
      },
      {
        label: 'Sensor Cleaning / Battery Check Due',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Trouble / Supervisory Signal',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Faulty / Disconnected / Panel Offline',
        defaultStatus: 'Critical',
      },
    ],
  },
  'Illumination System': {
    group: 'Illumination System',
    standardRef: 'NFPA 101 (Life Safety Code — Egress Lighting)',
    inspectionFrequency: 'Monthly 30-sec push test · Annual 90-min drain test',
    keyChecklist: [
      'Exit signs continuously illuminated & clearly directional',
      'Emergency & fog lights provide >= 90 min backup illumination',
      'Zero burned-out bulbs, cracked diffusers, or dead batteries',
    ],
    conditions: [
      {
        label: 'Operational — 90-Min Backup & Lamp OK',
        defaultStatus: 'Operational',
      },
      {
        label: 'Battery Weak / Backup Under 90 Min',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Dim Lamp / Sign Visibility Issue',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Dead / Not Illuminating on Power Loss',
        defaultStatus: 'Critical',
      },
    ],
  },
  'Fire Protection': {
    group: 'Fire Protection',
    standardRef: 'NFPA 25 & NFPA 14 (Sprinklers, Standpipes & Valves)',
    inspectionFrequency: 'Weekly valve check · Quarterly alarm/FDC · Annual main drain',
    keyChecklist: [
      'OS&Y / Zone control valves locked OPEN & tamper switches normal',
      '18-inch (457 mm) vertical clearance below all sprinkler deflectors',
      'Sprinkler heads free of paint, dust buildup, or mechanical damage',
      'Hydrant hoses, nozzles, gauges & FDC caps complete and leak-free',
    ],
    conditions: [
      {
        label: 'Open / Sealed & Pressure Normal',
        defaultStatus: 'Operational',
      },
      {
        label: 'Clearance < 18" / Valve Strapping Needed',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Minor Leak / Drain Test Due',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Gauge Calibration / Hose Cap Missing',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Valve Shut / Tamper Fault / Out of Service',
        defaultStatus: 'Critical',
      },
    ],
  },
  'Floor Equipment': {
    group: 'Floor Equipment',
    standardRef: 'BNBC / RSC Fire Fighting & Rescue PPE Gear',
    inspectionFrequency: 'Monthly inventory & seal verification',
    keyChecklist: [
      'Gas/dust masks sealed inside clean protective cabinets',
      'Fire blankets, stretchers, gloves, helmets & boots complete',
      'Lock cutters, hooks & beaters accessible in Fire Equip: Box',
      'PA Box audible and clear for floor evacuation instructions',
    ],
    conditions: [
      {
        label: 'Complete, Clean & Ready for Use',
        defaultStatus: 'Operational',
      },
      {
        label: 'Cartridge / Filter Expiry Soon',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Partial Kit / Replacement Needed',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Missing / Damaged / Unusable',
        defaultStatus: 'Critical',
      },
    ],
  },
  'Fire Pump': {
    group: 'Fire Pump',
    standardRef: 'NFPA 20 (Stationary Fire Pumps)',
    inspectionFrequency: 'Weekly no-flow churn test · Annual 100%/150% flow test',
    keyChecklist: [
      'Pump controller set to AUTOMATIC with normal power healthy',
      'Diesel tank >= 2/3 full; oil, coolant & dual batteries nominal',
      'Jockey pump maintains system pressure without short-cycling',
      'Weekly churn run (30 min diesel / 10 min electric) logged',
    ],
    conditions: [
      {
        label: 'Auto Mode — Churn & Pressure Normal',
        defaultStatus: 'Operational',
      },
      {
        label: 'Fuel < 2/3 / Battery Charger Check',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Weekly Churn / Annual Flow Test Due',
        defaultStatus: 'Attention Needed',
      },
      {
        label: 'Pump Fault / Manual Mode / Out of Service',
        defaultStatus: 'Critical',
      },
    ],
  },
};

export function getConditionsForGroup(groupName: string): ConditionOption[] {
  return (
    SYSTEM_STANDARDS[groupName]?.conditions ||
    SYSTEM_STANDARDS['Fire Extinguisher'].conditions
  );
}

export function getDefaultConditionForStatus(
  groupName: string,
  status: OperationalStatus
): string {
  const opts = getConditionsForGroup(groupName);
  const match = opts.find((o) => o.defaultStatus === status);
  return match ? match.label : opts[0].label;
}

export function getStatusForCondition(
  groupName: string,
  conditionLabel: string
): OperationalStatus {
  const opts = getConditionsForGroup(groupName);
  const match = opts.find((o) => o.label === conditionLabel);
  if (match) return match.defaultStatus;

  const lower = conditionLabel.toLowerCase();
  if (
    /critical|faulty|wedged|propped|obstruction|shut|dead|offline|missing|out of service|damaged/i.test(
      lower
    )
  ) {
    return 'Critical';
  }
  if (
    /refill|hydrotest|due|adjustment|gap|seal|weak|dim|leak|calibration|partial|expir|trouble/i.test(
      lower
    )
  ) {
    return 'Attention Needed';
  }
  return 'Operational';
}
