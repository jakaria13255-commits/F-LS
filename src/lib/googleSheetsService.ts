import {
  FireEquipmentItem,
  FloorSummaryRow,
  OperationalStatus,
  SheetConnection,
} from '../types/fireSafety';

import { inferSystemGroup } from './safetyCalculations';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export const REGISTRY_HEADERS = [
  'Floor',
  'System Group',
  'Equipment Name',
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
  'Record ID',
];

export const SUMMARY_HEADERS = [
  'Floor Name',
  'Floor Location',
  'Area (Sft)',
  'Total Units',
  'Extinguishers',
  'Hydrants & Sprinklers',
  'Detection & Alarms',
  'Emergency & PPE',
  'Operational',
  'Attention Needed',
  'Critical',
  'Readiness (%)',
  'Compliance Status',
];

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

function quoteSheetName(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

function equipmentToRow(item: FireEquipmentItem): (string | number)[] {
  return [
    item.floor,
    inferSystemGroup(item.category, item.systemGroup),
    item.category,
    item.zone,
    Number(item.unitCount) > 0 ? Number(item.unitCount) : 1,
    item.capacityQty,
    item.serialNumber,
    item.lastInspectionDate,
    item.nextDueDate,
    item.pressureCondition,
    item.operationalStatus,
    item.inspectorName,
    item.remarks,
    item.id,
  ];
}

function summaryToRow(row: FloorSummaryRow): (string | number)[] {
  return [
    row.floor,
    row.floorLocation || '',
    row.areaSft || '',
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
  ];
}

async function sheetsFetch(
  url: string,
  accessToken: string,
  options: RequestInit = {}
) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let errorMessage = 'Unable to sync with Google Sheets. Please check your connection or permissions.';
    try {
      const errData = await response.json();
      if (errData?.error?.message && !/api|token|key/i.test(errData.error.message)) {
        errorMessage = errData.error.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function createDekkoSpreadsheet(
  accessToken: string,
  equipment: FireEquipmentItem[],
  summaries: FloorSummaryRow[],
  companyName = 'Dekko Readywears Ltd'
): Promise<SheetConnection> {
  const title = `${companyName} — Fire Equipment Registry`;
  const registryTabName = 'Equipment Registry';
  const summaryTabName = 'Floor Summary';

  const created = await sheetsFetch(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: registryTabName,
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: summaryTabName,
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    }),
  });

  const connection: SheetConnection = {
    spreadsheetId: created.spreadsheetId,
    spreadsheetTitle: created.properties?.title || title,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    registryTabName,
    summaryTabName,
    autoSyncEnabled: true,
    lastSyncedAt: null,
  };

  // Style header rows
  const registrySheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;
  const summarySheetId = created.sheets?.[1]?.properties?.sheetId ?? 1;

  await sheetsFetch(
    `${SHEETS_API_BASE}/${connection.spreadsheetId}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [registrySheetId, summarySheetId].map((sheetId) => ({
          repeatCell: {
            range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
            cell: {
              userEnteredFormat: {
                backgroundColor: { red: 0.059, green: 0.09, blue: 0.165 },
                textFormat: {
                  foregroundColor: { red: 1, green: 1, blue: 1 },
                  bold: true,
                },
              },
            },
            fields: 'userEnteredFormat(backgroundColor,textFormat)',
          },
        })),
      }),
    }
  );

  const syncedAt = await syncEquipmentToSheet(
    accessToken,
    connection,
    equipment,
    summaries
  );

  return {
    ...connection,
    lastSyncedAt: syncedAt,
  };
}

export async function inspectSpreadsheet(
  accessToken: string,
  spreadsheetIdOrUrl: string
): Promise<{
  spreadsheetId: string;
  title: string;
  url: string;
  tabs: string[];
}> {
  const spreadsheetId = extractSpreadsheetId(spreadsheetIdOrUrl);
  const data = await sheetsFetch(
    `${SHEETS_API_BASE}/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    accessToken
  );

  const tabs: string[] = (data.sheets || [])
    .map((s: { properties?: { title?: string } }) => s.properties?.title)
    .filter(Boolean);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Connected Spreadsheet',
    url:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    tabs,
  };
}

export async function ensureRequiredTabs(
  accessToken: string,
  spreadsheetId: string,
  desiredRegistryTab: string,
  desiredSummaryTab: string
): Promise<{ registryTabName: string; summaryTabName: string }> {
  const meta = await inspectSpreadsheet(accessToken, spreadsheetId);
  const requests: Record<string, unknown>[] = [];

  if (!meta.tabs.includes(desiredRegistryTab)) {
    requests.push({
      addSheet: {
        properties: {
          title: desiredRegistryTab,
          gridProperties: { frozenRowCount: 1 },
        },
      },
    });
  }

  if (!meta.tabs.includes(desiredSummaryTab)) {
    requests.push({
      addSheet: {
        properties: {
          title: desiredSummaryTab,
          gridProperties: { frozenRowCount: 1 },
        },
      },
    });
  }

  if (requests.length > 0) {
    await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({ requests }),
    });
  }

  return {
    registryTabName: desiredRegistryTab,
    summaryTabName: desiredSummaryTab,
  };
}

export async function loadEquipmentFromSheet(
  accessToken: string,
  spreadsheetId: string,
  tabName: string
): Promise<FireEquipmentItem[]> {
  const range = `${quoteSheetName(tabName)}!A1:N2000`;
  const data = await sheetsFetch(
    `${SHEETS_API_BASE}/${spreadsheetId}/values/${encodeURIComponent(range)}`,
    accessToken
  );

  const rows: string[][] = data.values || [];
  if (rows.length <= 1) {
    return [];
  }

  const parsed: FireEquipmentItem[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every((cell) => !String(cell || '').trim())) continue;

    const statusRaw = (r[10] || 'Operational').trim();
    const operationalStatus: OperationalStatus =
      statusRaw === 'Critical' || statusRaw === 'Attention Needed'
        ? statusRaw
        : 'Operational';

    const parsedCount = parseInt(String(r[4] || '1'), 10);
    const categoryName = (r[2] || '').trim();
    const explicitGroup = (r[1] || '').trim();

    parsed.push({
      id: (r[13] || `eq-sheet-${i}`).trim(),
      floor: (r[0] || '').trim(),
      systemGroup: inferSystemGroup(categoryName, explicitGroup),
      category: categoryName,
      zone: (r[3] || '').trim(),
      unitCount: Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 1,
      capacityQty: (r[5] || '').trim(),
      serialNumber: (r[6] || '').trim(),
      lastInspectionDate: (r[7] || new Date().toISOString().slice(0, 10)).trim(),
      nextDueDate: (r[8] || new Date().toISOString().slice(0, 10)).trim(),
      pressureCondition: (r[9] || 'Nominal').trim(),
      operationalStatus,
      inspectorName: (r[11] || 'Safety Officer').trim(),
      remarks: (r[12] || '').trim(),
    });
  }

  return parsed;
}

export async function syncEquipmentToSheet(
  accessToken: string,
  connection: SheetConnection,
  equipment: FireEquipmentItem[],
  summaries: FloorSummaryRow[]
): Promise<string> {
  const { registryTabName, summaryTabName } = await ensureRequiredTabs(
    accessToken,
    connection.spreadsheetId,
    connection.registryTabName || 'Equipment Registry',
    connection.summaryTabName || 'Floor Summary'
  );

  const registryRange = `${quoteSheetName(registryTabName)}!A1:N2000`;
  const summaryRange = `${quoteSheetName(summaryTabName)}!A1:M200`;

  // Clear old rows first to prevent stale rows when items are deleted
  await sheetsFetch(
    `${SHEETS_API_BASE}/${connection.spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: [registryRange, summaryRange],
      }),
    }
  );

  const registryValues = [REGISTRY_HEADERS, ...equipment.map(equipmentToRow)];
  const summaryValues = [SUMMARY_HEADERS, ...summaries.map(summaryToRow)];

  await sheetsFetch(
    `${SHEETS_API_BASE}/${connection.spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `${quoteSheetName(registryTabName)}!A1`,
            values: registryValues,
          },
          {
            range: `${quoteSheetName(summaryTabName)}!A1`,
            values: summaryValues,
          },
        ],
      }),
    }
  );

  return new Date().toISOString();
}
