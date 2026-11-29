import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DEKKO_FACILITY_INFO } from '../data/dekkoMirpurTemplate';
import {
  FacilityInfo,
  FireEquipmentItem,
  FloorSummaryRow,
} from '../types/fireSafety';
import {
  getDaysUntilDue,
  getUnitCount,
  inferSystemGroup,
  isItemDueOrActionable,
} from './safetyCalculations';

interface ExtendedJsPDF extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

export function downloadProfessionalSummaryReport(
  equipment: FireEquipmentItem[],
  floorSummaries: FloorSummaryRow[],
  customCategories: string[] = [],
  sheetTitle?: string,
  facilityInfo: FacilityInfo = DEKKO_FACILITY_INFO
): string {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  }) as ExtendedJsPDF;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const todayStr = new Date().toISOString().slice(0, 10);
  const generatedTimestamp = new Date().toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const totalUnits = equipment.reduce((sum, e) => sum + getUnitCount(e), 0);
  const operationalUnits = equipment
    .filter((e) => e.operationalStatus === 'Operational')
    .reduce((sum, e) => sum + getUnitCount(e), 0);
  const attentionUnits = equipment
    .filter((e) => e.operationalStatus === 'Attention Needed')
    .reduce((sum, e) => sum + getUnitCount(e), 0);
  const criticalUnits = equipment
    .filter((e) => e.operationalStatus === 'Critical')
    .reduce((sum, e) => sum + getUnitCount(e), 0);
  const overallReadiness =
    totalUnits > 0 ? Math.round((operationalUnits / totalUnits) * 100) : 0;
  const dueSoonCount = equipment
    .filter((e) => getDaysUntilDue(e.nextDueDate) <= 30)
    .reduce((sum, e) => sum + getUnitCount(e), 0);

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setFillColor(220, 38, 38);
  doc.rect(0, 32, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(facilityInfo.companyName.toUpperCase(), 14, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(facilityInfo.address, 14, 18.5);
  doc.text(
    'Fire & Life Safety Equipment Inventory & Compliance Summary Report',
    14,
    24.5
  );

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Audit Date: ${todayStr}`, pageWidth - 14, 12, { align: 'right' });
  doc.text(
    `Overall Readiness: ${
      totalUnits > 0 ? `${overallReadiness}%` : '—'
    } (${operationalUnits}/${totalUnits} Units Nominal)`,
    pageWidth - 14,
    18,
    { align: 'right' }
  );
  if (sheetTitle) {
    doc.text(`Synced Sheet: ${sheetTitle}`, pageWidth - 14, 24, {
      align: 'right',
    });
  }

  // Executive KPI Strip
  const kpiStartY = 39;
  const kpiWidth = (pageWidth - 28 - 12) / 5;
  const kpis = [
    { label: 'TOTAL UNITS', value: `${totalUnits} Units`, accent: [15, 23, 42] },
    {
      label: 'OPERATIONAL READINESS',
      value:
        totalUnits > 0 ? `${overallReadiness}% (${operationalUnits})` : '0 Units',
      accent: [22, 163, 74],
    },
    { label: 'ATTENTION NEEDED', value: `${attentionUnits} Units`, accent: [217, 119, 6] },
    { label: 'CRITICAL / OUT OF SERVICE', value: `${criticalUnits} Units`, accent: [220, 38, 38] },
    { label: 'DUE WITHIN 30 DAYS', value: `${dueSoonCount} Units`, accent: [51, 65, 85] },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (kpiWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, kpiStartY, kpiWidth, 17, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 4, kpiStartY + 6);

    doc.setFontSize(11.5);
    doc.setTextColor(kpi.accent[0], kpi.accent[1], kpi.accent[2]);
    doc.text(kpi.value, x + 4, kpiStartY + 13);
  });

  // Fire Pump & Water Reserve Strip
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Fire Pump Room: ${facilityInfo.pumps.join('  |  ')}  |  Total Water Tank Volume: ${facilityInfo.waterTankVolume}`,
    14,
    62
  );

  // Section 1: Floor-by-Floor Readiness Matrix
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Floor-by-Floor Fire Safety Readiness Matrix', 14, 69);

  autoTable(doc, {
    startY: 72,
    margin: { left: 14, right: 14 },
    head: [
      [
        'Floor Name',
        'Occupancy / Location',
        'Area',
        'Total',
        'Extinguishers',
        'Protection',
        'Detection',
        'Illum. & PPE',
        'Nominal',
        'Attention',
        'Critical',
        'Readiness',
        'Status',
      ],
    ],
    body:
      floorSummaries.length > 0
        ? floorSummaries.map((row) => [
            row.floor,
            row.floorLocation || '—',
            row.areaSft || '—',
            row.totalUnits,
            row.extinguishers,
            row.hydrantsAndSprinklers,
            row.detectionAndAlarms,
            row.emergencyAndPpe,
            row.operationalCount,
            row.attentionCount,
            row.criticalCount,
            row.totalUnits > 0 ? `${row.readinessPercent}%` : '—',
            row.statusLabel,
          ])
        : [['No floors registered yet', '—', '—', 0, 0, 0, 0, 0, 0, 0, 0, '—', '—']],
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontSize: 7.5,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.1,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
    },
    columnStyles: {
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right' },
      10: { halign: 'right' },
      11: { halign: 'right', fontStyle: 'bold' },
      12: { fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 12) {
        const val = String(data.cell.raw);
        if (val === 'Critical') data.cell.styles.textColor = [220, 38, 38];
        else if (val === 'Action Required')
          data.cell.styles.textColor = [217, 119, 6];
        else if (val === 'Compliant') data.cell.styles.textColor = [22, 163, 74];
      }
    },
  });

  // Section 2: Equipment Category Distribution (Dynamic)
  const afterFloorY = (doc.lastAutoTable?.finalY ?? 135) + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Equipment Category Compliance Summary', 14, afterFloorY);

  const allCategories = Array.from(
    new Set([
      ...customCategories,
      ...equipment.map((e) => e.category).filter(Boolean),
    ])
  );

  const categoryRows = allCategories.map((cat) => {
    const items = equipment.filter((e) => e.category === cat);
    const total = items.reduce((s, e) => s + getUnitCount(e), 0);
    const op = items
      .filter((e) => e.operationalStatus === 'Operational')
      .reduce((s, e) => s + getUnitCount(e), 0);
    const att = items
      .filter((e) => e.operationalStatus === 'Attention Needed')
      .reduce((s, e) => s + getUnitCount(e), 0);
    const crit = items
      .filter((e) => e.operationalStatus === 'Critical')
      .reduce((s, e) => s + getUnitCount(e), 0);
    const rate = total > 0 ? `${Math.round((op / total) * 100)}%` : '—';
    return [cat, total, op, att, crit, rate];
  });

  autoTable(doc, {
    startY: afterFloorY + 3,
    margin: { left: 14, right: 14 },
    head: [
      [
        'Equipment Category',
        'Total Units',
        'Operational',
        'Attention Needed',
        'Critical',
        'Compliance Rate',
      ],
    ],
    body:
      categoryRows.length > 0
        ? categoryRows
        : [['No equipment categories registered yet', 0, 0, 0, 0, '—']],
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Section 3: Actionable / Maintenance Priority Items
  const actionableItems = equipment.filter(isItemDueOrActionable);
  if (actionableItems.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `3. Corrective Action & Upcoming Maintenance Schedule (${actionableItems.length} Entries)`,
      14,
      16
    );

    autoTable(doc, {
      startY: 19,
      margin: { left: 14, right: 14 },
      head: [
        [
          'Serial No.',
          'Floor',
          'Zone / Location',
          'Equipment',
          'Units',
          'Condition',
          'Next Due Date',
          'Status',
          'Inspector & Remarks',
        ],
      ],
      body: actionableItems.map((item) => [
        item.serialNumber || '—',
        item.floor,
        item.zone,
        item.category,
        getUnitCount(item),
        item.pressureCondition,
        item.nextDueDate,
        item.operationalStatus,
        `${item.inspectorName}: ${item.remarks}`,
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: [185, 28, 28],
        textColor: 255,
        fontSize: 8,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2.2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
      },
    });
  }

  // Section 4: Complete Floor-Wise Equipment Registry Appendix
  if (equipment.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `4. Complete Floor-Wise Fire Equipment Registry (${equipment.length} Records · ${totalUnits} Total Units)`,
      14,
      16
    );

    autoTable(doc, {
      startY: 19,
      margin: { left: 14, right: 14 },
      head: [
        [
          'Floor',
          'System Group',
          'Equipment',
          'Zone / Location',
          'Units',
          'Capacity / Rating',
          'Serial No.',
          'Last Check',
          'Next Due',
          'Inspector',
          'Condition',
          'Status',
        ],
      ],
      body: equipment.map((item) => [
        item.floor,
        inferSystemGroup(item.category, item.systemGroup),
        item.category,
        item.zone || '—',
        getUnitCount(item),
        item.capacityQty || '—',
        item.serialNumber || '—',
        item.lastInspectionDate,
        item.nextDueDate,
        item.inspectorName,
        item.pressureCondition,
        item.operationalStatus,
      ]),
      theme: 'striped',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: 255,
        fontSize: 7.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
      },
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 11) {
          const val = String(data.cell.raw);
          if (val === 'Critical') data.cell.styles.textColor = [220, 38, 38];
          else if (val === 'Attention Needed')
            data.cell.styles.textColor = [217, 119, 6];
          else data.cell.styles.textColor = [22, 163, 74];
        }
      },
    });
  }

  // Official Sign-off Block on last page
  const lastTableY = doc.lastAutoTable?.finalY ?? 150;
  let signOffY = lastTableY + 18;
  if (signOffY > pageHeight - 28) {
    doc.addPage();
    signOffY = 30;
  }

  const signOffList =
    facilityInfo.signOffRoles.length > 0
      ? facilityInfo.signOffRoles
      : DEKKO_FACILITY_INFO.signOffRoles;
  const colSpan = (pageWidth - 28) / signOffList.length;
  signOffList.forEach((role, idx) => {
    const x = 14 + idx * colSpan;
    doc.setDrawColor(148, 163, 184);
    doc.line(x + 6, signOffY, x + colSpan - 12, signOffY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(role, x + (colSpan - 6) / 2, signOffY + 5, { align: 'center' });
  });

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${facilityInfo.companyName} · ${facilityInfo.address} · Generated ${generatedTimestamp}`,
      14,
      pageHeight - 7
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 7, {
      align: 'right',
    });
  }

  const fileName = `Dekko_Readywears_Fire_Safety_Summary_Report_${todayStr}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function downloadEquipmentCsv(equipment: FireEquipmentItem[]): string {
  const headers = [
    'Floor',
    'System Group',
    'Equipment',
    'Zone / Location',
    'Unit Count',
    'Capacity / Rating',
    'Serial Number',
    'Last Inspection',
    'Next Due Date',
    'Pressure / Condition',
    'Operational Status',
    'Inspector Name',
    'Remarks',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [
    headers.map(escapeCsv).join(','),
    ...equipment.map((item) =>
      [
        item.floor,
        inferSystemGroup(item.category, item.systemGroup),
        item.category,
        item.zone,
        getUnitCount(item),
        item.capacityQty,
        item.serialNumber,
        item.lastInspectionDate,
        item.nextDueDate,
        item.pressureCondition,
        item.operationalStatus,
        item.inspectorName,
        item.remarks,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const todayStr = new Date().toISOString().slice(0, 10);
  const fileName = `Dekko_Readywears_Fire_Equipment_${todayStr}.csv`;
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return fileName;
}
