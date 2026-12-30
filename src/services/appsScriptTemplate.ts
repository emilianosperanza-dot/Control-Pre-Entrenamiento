import { WellnessRecord, getPlayerStatus } from '../types';

export const APPS_SCRIPT_CODE = `const SHEET_NAME = 'Respuestas';
const HEADERS = [
  'Fecha',
  'Hora',
  'Jugador',
  'Descanso (1-10)',
  'Energía (1-10)',
  'Estado',
  '¿Molestia?',
  'Zona afectada',
  'Limitación',
  'Detalle de la molestia'
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setBackground('#064e3b')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setHorizontalAlignment('center');
  }
  return sheet;
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet();
    const row = [
      data.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy'),
      data.timestamp || '',
      data.name || '',
      Number(data.sleep) || '',
      Number(data.energy) || '',
      data.status || '',
      data.hasInjury ? 'Sí' : 'No',
      data.injuryZone || '',
      data.injurySeverity || '',
      data.injuryDetails || ''
    ];
    sheet.appendRow(row);
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  try {
    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, records: [] }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues();
    const records = values
      .filter(r => r[2])
      .map((r, i) => ({
        id: 'gs-' + (i + 2) + '-' + String(r[1] || ''),
        date: String(r[0] || ''),
        timestamp: String(r[1] || ''),
        name: String(r[2] || ''),
        sleep: Number(r[3]) || 0,
        energy: Number(r[4]) || 0,
        hasInjury: String(r[6]).toLowerCase() === 'sí' || String(r[6]).toLowerCase() === 'si',
        injuryZone: String(r[7] || ''),
        injurySeverity: String(r[8] || ''),
        injuryDetails: String(r[9] || '')
      }))
      .reverse();

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, records }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

export function buildWebhookPayload(record: WellnessRecord) {
  const status = getPlayerStatus(record);
  return {
    id: record.id,
    date: new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
    timestamp: record.timestamp,
    name: record.name,
    sleep: record.sleep,
    energy: record.energy,
    status: status.label,
    hasInjury: record.hasInjury,
    injuryZone: record.injuryZone || '',
    injurySeverity: record.injurySeverity || '',
    injuryDetails: record.injuryDetails || '',
  };
}

export async function postRecordToWebhook(
  webhookUrl: string,
  record: WellnessRecord
): Promise<void> {
  await fetch(webhookUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(buildWebhookPayload(record)),
  });
}

function normalizeSheetDate(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) return s;
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }
  return s;
}

function normalizeSheetTime(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  const hhmm = s.match(/(\d{1,2}:\d{2})/);
  if (hhmm?.[1]) return hhmm[1];
  return s;
}

export async function fetchRecordsFromWebhook(
  webhookUrl: string
): Promise<WellnessRecord[]> {
  const separator = webhookUrl.includes('?') ? '&' : '?';
  const cacheBustedUrl = `${webhookUrl}${separator}t=${Date.now()}`;

  const res = await fetch(cacheBustedUrl, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`No se pudo leer la hoja (Error ${res.status}).`);
  }

  const text = await res.text();
  let data: { ok?: boolean; error?: string; records?: unknown[] };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      'Apps Script no devolvió JSON válido. Revisa que hayas pegado la función doGet() y vuelto a implementar.'
    );
  }

  if (!data?.ok || !Array.isArray(data.records)) {
    throw new Error(
      data?.error ||
        'El script no devolvió registros válidos. Revisa que copiaste el código completo.'
    );
  }

  return data.records
    .filter(
      (r: unknown): r is Record<string, unknown> =>
        typeof r === 'object' &&
        r !== null &&
        typeof (r as { name?: unknown }).name === 'string' &&
        String((r as { name?: unknown }).name).trim().length > 0
    )
    .map((r: Record<string, unknown>, index: number) => ({
      id: typeof r.id === 'string' && r.id ? r.id : `gs-${index}-${Date.now()}`,
      name: String(r.name).trim(),
      sleep: Number(r.sleep) || 0,
      energy: Number(r.energy) || 0,
      hasInjury: Boolean(r.hasInjury),
      injuryZone: r.injuryZone ? String(r.injuryZone) : '',
      injurySeverity: r.injurySeverity ? String(r.injurySeverity) : '',
      injuryDetails: r.injuryDetails ? String(r.injuryDetails) : '',
      date: normalizeSheetDate(r.date),
      timestamp: normalizeSheetTime(r.timestamp),
    }));
}
