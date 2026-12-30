export type TabView = 'player' | 'coach';

export type StatusKey = 'red' | 'yellow' | 'green';

export type FilterKey = 'all' | StatusKey;

export type ToastType = 'success' | 'error' | 'info';

export interface WellnessRecord {
  id: string;
  name: string;
  sleep: number;
  energy: number;
  hasInjury: boolean;
  injuryZone?: string;
  injurySeverity?: string;
  injuryDetails: string;
  date?: string;
  timestamp: string;
}

export interface PlayerStatus {
  key: StatusKey;
  label: string;
  textClass: string;
  surfaceClass: string;
  dotClass: string;
  scoreClass: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export const STORAGE_KEY = 'control_pre_entreno_data_v2';
export const ROSTER_KEY = 'control_pre_entreno_roster_v2';
export const SHEETS_URL_KEY = 'control_pre_entreno_sheets_url_v2';
export const DEFAULT_SHEETS_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbwkXpfffA7vS7vG4n30NzqxqN73EauKoLZxxXhMtSe9ve2ovVEa5Y81oZEpKUryUDrK/exec';
export const DEFAULT_PUBLIC_APP_URL =
  'https://emilianosperanza-dot.github.io/Control-Pre-Entrenamiento/';
export const COACH_PIN = '1984';

export const DEFAULT_ROSTER: string[] = [
  'ABU',
  'AITOR',
  'ALEX',
  'ALVAREZ',
  'CARLOS',
  'EMILIO',
  'GIACOMO',
  'GILI',
  'GUILLEM MARTIN',
  'HUGO',
  'IGNASI',
  'JAN ANDRADE',
  'JAVI',
  'LUCAS',
  'MANSO',
  'MARTI ARMENGOL',
  'MARTI GONZALEZ',
  'MASU',
  'MATTHEW',
  'NEBOT',
  'PARDO',
  'PATIÑO',
  'PUGA',
  'RAUL',
  'SERGI',
  'XAVI',
  'XAVI LABORDE',
];

export const INITIAL_RECORDS: WellnessRecord[] = [];

export const SCALE_LABELS: Record<number, string> = {
  1: 'Pésimo',
  2: 'Muy bajo',
  3: 'Bajo',
  4: 'Regular',
  5: 'Aceptable',
  6: 'Normal',
  7: 'Bien',
  8: 'Muy bien',
  9: 'Genial',
  10: 'Excelente',
};

export const INJURY_ZONES: string[] = [
  'Isquiotibiales',
  'Cuádriceps',
  'Aductores',
  'Gemelo / Sóleo',
  'Tobillo',
  'Rodilla',
  'Espalda / Lumbar',
  'Otra zona',
];

export const INJURY_SEVERITIES: string[] = [
  'Leve (puede entrenar)',
  'Moderada (adaptar carga)',
  'Fuerte (no entrenar)',
];

export function getPlayerStatus(record: WellnessRecord): PlayerStatus {
  if (record.hasInjury || record.sleep < 5 || record.energy < 5) {
    return {
      key: 'red',
      label: record.hasInjury ? 'Molestia' : 'Fatiga alta',
      textClass: 'text-rose-400',
      surfaceClass: 'bg-rose-500/10 border-rose-500/30',
      dotClass: 'bg-rose-500',
      scoreClass: 'text-rose-400',
    };
  }
  if (record.sleep <= 6 || record.energy <= 6) {
    return {
      key: 'yellow',
      label: 'Precaución',
      textClass: 'text-amber-400',
      surfaceClass: 'bg-amber-500/10 border-amber-500/30',
      dotClass: 'bg-amber-500',
      scoreClass: 'text-amber-400',
    };
  }
  return {
    key: 'green',
    label: 'Óptimo',
    textClass: 'text-emerald-400',
    surfaceClass: 'bg-emerald-500/10 border-emerald-500/30',
    dotClass: 'bg-emerald-500',
    scoreClass: 'text-emerald-400',
  };
}

export function getScoreColorClass(value: number): string {
  if (value < 5) return 'text-rose-400';
  if (value <= 6) return 'text-amber-400';
  return 'text-emerald-400';
}

export function isValidWebhookUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
