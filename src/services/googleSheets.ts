import { WellnessRecord, getPlayerStatus } from '../types';

export interface LinkedSpreadsheet {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetTitle: string;
  lastSyncedAt?: string;
}

export class AuthExpiredError extends Error {
  constructor(message = 'Tu sesión de Google ha caducado. Vuelve a iniciar sesión.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

const SHEET_HEADERS = [
  'Fecha',
  'Hora',
  'Jugador',
  'Descanso (1-10)',
  'Energía (1-10)',
  'Estado',
  '¿Molestia?',
  'Zona afectada',
  'Limitación',
  'Detalle de la molestia',
];

function formatDateForSheet(): string {
  return new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function recordToRow(record: WellnessRecord, dateLabel?: string): (string | number)[] {
  const status = getPlayerStatus(record);
  return [
    dateLabel || formatDateForSheet(),
    record.timestamp,
    record.name,
    record.sleep,
    record.energy,
    status.label,
    record.hasInjury ? 'Sí' : 'No',
    record.injuryZone || '',
    record.injurySeverity || '',
    record.injuryDetails || '',
  ];
}

function quoteSheetName(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

async function sheetsFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new AuthExpiredError();
  }

  if (!res.ok) {
    let errorDetail = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error?.message) {
        errorDetail = data.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(errorDetail);
  }

  return res.json();
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; title: string; sheetTitle: string }> {
  const data = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );

  const firstSheetTitle = data.sheets?.[0]?.properties?.title;
  if (!firstSheetTitle) {
    throw new Error('No se encontró ninguna pestaña en la hoja de cálculo.');
  }

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    title: data.properties?.title || 'Control Pre-Entreno',
    sheetTitle: firstSheetTitle,
  };
}

export async function createWellnessSpreadsheet(
  accessToken: string,
  records: WellnessRecord[]
): Promise<LinkedSpreadsheet> {
  const todayStr = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const title = `Control Pre-Entreno · C.F.U. Mira-Sol Baco`;
  const sheetTitle = 'Respuestas';

  const created = await sheetsFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title,
        locale: 'es_ES',
      },
      sheets: [
        {
          properties: {
            sheetId: 0,
            title: sheetTitle,
            gridProperties: {
              rowCount: Math.max(200, records.length + 50),
              columnCount: SHEET_HEADERS.length,
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  const spreadsheetId: string = created.spreadsheetId;
  const spreadsheetUrl: string =
    created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
  const actualSheetTitle: string = created.sheets?.[0]?.properties?.title || sheetTitle;
  const sheetId: number = created.sheets?.[0]?.properties?.sheetId ?? 0;

  // Populate header row and any current player records
  const rows: (string | number)[][] = [
    SHEET_HEADERS,
    ...records.map((r) => recordToRow(r, todayStr)),
  ];

  const range = `${quoteSheetName(actualSheetTitle)}!A1:J${rows.length}`;
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: rows }),
    }
  );

  // Format header styling, column widths, and basic filter (best-effort)
  const columnWidths = [105, 78, 210, 125, 115, 115, 95, 150, 190, 290];
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: SHEET_HEADERS.length,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.024, green: 0.306, blue: 0.231 },
                  horizontalAlignment: 'CENTER',
                  verticalAlignment: 'MIDDLE',
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                    fontSize: 10,
                  },
                },
              },
              fields:
                'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)',
            },
          },
          {
            updateDimensionProperties: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: 0,
                endIndex: 1,
              },
              properties: { pixelSize: 36 },
              fields: 'pixelSize',
            },
          },
          ...columnWidths.map((px, idx) => ({
            updateDimensionProperties: {
              range: {
                sheetId,
                dimension: 'COLUMNS',
                startIndex: idx,
                endIndex: idx + 1,
              },
              properties: { pixelSize: px },
              fields: 'pixelSize',
            },
          })),
          {
            setBasicFilter: {
              filter: {
                range: {
                  sheetId,
                  startRowIndex: 0,
                  endRowIndex: Math.max(rows.length, 2),
                  startColumnIndex: 0,
                  endColumnIndex: SHEET_HEADERS.length,
                },
              },
            },
          },
        ],
      }),
    }
  ).catch((err) => {
    console.warn('No se pudo aplicar el formato visual de la hoja:', err);
  });

  return {
    spreadsheetId,
    spreadsheetUrl,
    title,
    sheetTitle: actualSheetTitle,
    lastSyncedAt: new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export async function appendRecordToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  record: WellnessRecord
): Promise<void> {
  const range = `${quoteSheetName(sheetTitle)}!A:J`;
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [recordToRow(record)],
      }),
    }
  );
}

export async function syncAllRecordsToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  records: WellnessRecord[]
): Promise<void> {
  const clearRange = `${quoteSheetName(sheetTitle)}!A1:J1000`;
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(clearRange)}:clear`,
    accessToken,
    { method: 'POST' }
  );

  const todayStr = formatDateForSheet();
  const rows: (string | number)[][] = [
    SHEET_HEADERS,
    ...records.map((r) => recordToRow(r, todayStr)),
  ];

  const writeRange = `${quoteSheetName(sheetTitle)}!A1:J${rows.length}`;
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: rows }),
    }
  );
}
