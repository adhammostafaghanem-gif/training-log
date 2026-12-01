import {
  AthleteAppData,
  AthleteSettings,
  DailyRecord,
  MealEntry,
  PerformanceRecord,
  PerformanceTestDefinition,
  SportConfig,
  TrainingSession,
} from '../types/athlete';
import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_GYM_EXERCISES,
  DEFAULT_PERFORMANCE_TESTS,
  DEFAULT_SETTINGS,
  DEFAULT_SPORTS,
  createInitialAppData,
} from './defaults';

export const STORAGE_KEY = 'project_athlete_data_v1';

export interface LoadResult {
  data: AthleteAppData;
  corruptedWarning: string | null;
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isValidDateStr(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function nullableNumber(val: unknown, min: number, max: number): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.min(max, Math.max(min, num));
}

function sanitizeSettings(raw: unknown): AthleteSettings {
  if (!isObject(raw)) return { ...DEFAULT_SETTINGS };
  const unitsRaw = isObject(raw.units) ? raw.units : {};
  const rule = raw.overallStreakRule;
  const validRule =
    rule === 'training_only' ||
    rule === 'training_and_steps' ||
    rule === 'training_or_steps_or_mobility'
      ? rule
      : DEFAULT_SETTINGS.overallStreakRule;

  return {
    dailyStepGoal: clampNumber(raw.dailyStepGoal, 500, 100000, DEFAULT_SETTINGS.dailyStepGoal),
    dailyCalorieGoal: clampNumber(
      raw.dailyCalorieGoal,
      500,
      15000,
      DEFAULT_SETTINGS.dailyCalorieGoal
    ),
    dailyActiveMinutesGoal: clampNumber(
      raw.dailyActiveMinutesGoal,
      5,
      600,
      DEFAULT_SETTINGS.dailyActiveMinutesGoal
    ),
    dailyMinStepsForActivity: clampNumber(
      raw.dailyMinStepsForActivity,
      500,
      100000,
      DEFAULT_SETTINGS.dailyMinStepsForActivity
    ),
    overallStreakRule: validRule,
    scheduledRestDays: Array.isArray(raw.scheduledRestDays)
      ? raw.scheduledRestDays
          .map((d) => Number(d))
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [...DEFAULT_SETTINGS.scheduledRestDays],
    units: {
      distance: unitsRaw.distance === 'mi' ? 'mi' : 'km',
      weight: unitsRaw.weight === 'lb' ? 'lb' : 'kg',
      duration: 'min',
    },
    athleteName:
      typeof raw.athleteName === 'string' && raw.athleteName.trim()
        ? raw.athleteName.trim().slice(0, 60)
        : DEFAULT_SETTINGS.athleteName,
  };
}

function sanitizeSports(raw: unknown): SportConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_SPORTS.map((s) => ({ ...s }));
  }
  const valid: SportConfig[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (!isObject(item) || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    const tpl = item.templateType;
    const templateType =
      tpl === 'boxing' ||
      tpl === 'kickboxing' ||
      tpl === 'judo' ||
      tpl === 'running' ||
      tpl === 'gym' ||
      tpl === 'mobility' ||
      tpl === 'general'
        ? tpl
        : 'general';
    const cat = item.category;
    const category =
      cat === 'combat' ||
      cat === 'endurance' ||
      cat === 'strength' ||
      cat === 'mobility' ||
      cat === 'recovery' ||
      cat === 'activity' ||
      cat === 'custom'
        ? cat
        : 'custom';

    valid.push({
      id: item.id,
      name: item.name.trim() || 'Activity',
      category,
      templateType,
      scheduledDays: Array.isArray(item.scheduledDays)
        ? item.scheduledDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : [],
      restDays: Array.isArray(item.restDays)
        ? item.restDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : [],
      color: typeof item.color === 'string' ? item.color : '#A3B18A',
      description: typeof item.description === 'string' ? item.description : '',
      isCustom: Boolean(item.isCustom),
      archived: Boolean(item.archived),
    });
  }
  // Ensure default sports exist if missing unless intentionally archived
  for (const def of DEFAULT_SPORTS) {
    if (!seenIds.has(def.id)) {
      valid.push({ ...def });
    }
  }
  return valid;
}

function sanitizeDailyRecords(raw: unknown): Record<string, DailyRecord> {
  if (!isObject(raw)) return {};
  const result: Record<string, DailyRecord> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!isValidDateStr(key) || !isObject(val)) continue;
    const recStatus = val.recoveryStatus;
    const recoveryStatus =
      recStatus === 'optimal' ||
      recStatus === 'moderate' ||
      recStatus === 'fatigued' ||
      recStatus === 'injured' ||
      recStatus === 'rest'
        ? recStatus
        : 'moderate';

    result[key] = {
      date: key,
      isRestDay: Boolean(val.isRestDay),
      trainingCompleted: Boolean(val.trainingCompleted),
      sportsPracticed: Array.isArray(val.sportsPracticed)
        ? val.sportsPracticed.filter((s): s is string => typeof s === 'string')
        : [],
      steps: nullableNumber(val.steps, 0, 250000),
      caloriesManualTotal: nullableNumber(val.caloriesManualTotal, 0, 25000),
      sleepDuration: nullableNumber(val.sleepDuration, 0, 24),
      sleepQuality: nullableNumber(val.sleepQuality, 1, 10),
      energyLevel: nullableNumber(val.energyLevel, 1, 10),
      fatigueLevel: nullableNumber(val.fatigueLevel, 1, 10),
      muscleSoreness: nullableNumber(val.muscleSoreness, 1, 10),
      shoulderPain: nullableNumber(val.shoulderPain, 0, 10),
      recoveryStatus,
      mobilityCompleted: Boolean(val.mobilityCompleted),
      breathingCompleted: Boolean(val.breathingCompleted),
      notes: typeof val.notes === 'string' ? val.notes : '',
      recoveryNotes: typeof val.recoveryNotes === 'string' ? val.recoveryNotes : '',
      updatedAt: typeof val.updatedAt === 'string' ? val.updatedAt : new Date().toISOString(),
    };
  }
  return result;
}

function sanitizeTrainingSessions(raw: unknown): TrainingSession[] {
  if (!Array.isArray(raw)) return [];
  const valid: TrainingSession[] = [];
  for (const item of raw) {
    if (!isObject(item) || typeof item.id !== 'string' || !isValidDateStr(item.date)) continue;
    const details = isObject(item.details)
      ? (item.details as TrainingSession['details'])
      : ({ kind: 'general', data: { focusArea: '', intensity: 'Moderate' } } as const);

    valid.push({
      id: item.id,
      date: item.date,
      sportId: typeof item.sportId === 'string' ? item.sportId : 'conditioning',
      sportName: typeof item.sportName === 'string' ? item.sportName : 'Training',
      sessionName: typeof item.sessionName === 'string' ? item.sessionName : 'Training Session',
      durationMinutes: clampNumber(item.durationMinutes, 1, 1440, 30),
      rpe: clampNumber(item.rpe, 1, 10, 6),
      notes: typeof item.notes === 'string' ? item.notes : '',
      details,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    });
  }
  return valid;
}

function sanitizeMealEntries(raw: unknown): MealEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: MealEntry[] = [];
  for (const item of raw) {
    if (!isObject(item) || typeof item.id !== 'string' || !isValidDateStr(item.date)) continue;
    const mt = item.mealType;
    const mealType =
      mt === 'breakfast' ||
      mt === 'lunch' ||
      mt === 'dinner' ||
      mt === 'snacks' ||
      mt === 'custom'
        ? mt
        : 'custom';
    valid.push({
      id: item.id,
      date: item.date,
      mealType,
      customLabel: typeof item.customLabel === 'string' ? item.customLabel : undefined,
      name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Meal',
      calories: clampNumber(item.calories, 0, 15000, 0),
      notes: typeof item.notes === 'string' ? item.notes : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    });
  }
  return valid;
}

function sanitizePerformanceTests(raw: unknown): PerformanceTestDefinition[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_PERFORMANCE_TESTS.map((t) => ({ ...t }));
  }
  const valid: PerformanceTestDefinition[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!isObject(item) || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const cat = item.category;
    const category =
      cat === 'strength' ||
      cat === 'running' ||
      cat === 'boxing' ||
      cat === 'judo' ||
      cat === 'mobility' ||
      cat === 'endurance' ||
      cat === 'custom'
        ? cat
        : 'custom';
    valid.push({
      id: item.id,
      name: item.name,
      category,
      unit: typeof item.unit === 'string' ? item.unit : 'pts',
      higherIsBetter: item.higherIsBetter !== false,
      description: typeof item.description === 'string' ? item.description : '',
      isCustom: Boolean(item.isCustom),
    });
  }
  for (const def of DEFAULT_PERFORMANCE_TESTS) {
    if (!seen.has(def.id)) {
      valid.push({ ...def });
    }
  }
  return valid;
}

function sanitizePerformanceRecords(raw: unknown): PerformanceRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: PerformanceRecord[] = [];
  for (const item of raw) {
    if (
      !isObject(item) ||
      typeof item.id !== 'string' ||
      typeof item.testId !== 'string' ||
      !isValidDateStr(item.date)
    ) {
      continue;
    }
    const num = Number(item.value);
    if (!Number.isFinite(num)) continue;
    valid.push({
      id: item.id,
      testId: item.testId,
      date: item.date,
      value: num,
      notes: typeof item.notes === 'string' ? item.notes : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    });
  }
  return valid;
}

export function validateAndMigrateAppData(raw: unknown): AthleteAppData {
  if (!isObject(raw)) {
    throw new Error('Invalid backup format: root must be a JSON object.');
  }

  // Future schema migrations can be applied sequentially here based on raw.schemaVersion
  const customExercises = Array.isArray(raw.customExercises)
    ? Array.from(
        new Set(
          raw.customExercises
            .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
            .map((e) => e.trim())
        )
      )
    : [...DEFAULT_GYM_EXERCISES];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated:
      typeof raw.lastUpdated === 'string' ? raw.lastUpdated : new Date().toISOString(),
    settings: sanitizeSettings(raw.settings),
    sports: sanitizeSports(raw.sports),
    dailyRecords: sanitizeDailyRecords(raw.dailyRecords),
    trainingSessions: sanitizeTrainingSessions(raw.trainingSessions),
    mealEntries: sanitizeMealEntries(raw.mealEntries),
    performanceTests: sanitizePerformanceTests(raw.performanceTests),
    performanceRecords: sanitizePerformanceRecords(raw.performanceRecords),
    customExercises,
  };
}

export function loadAppData(): LoadResult {
  try {
    const rawStr = localStorage.getItem(STORAGE_KEY);
    if (!rawStr) {
      return { data: createInitialAppData(), corruptedWarning: null };
    }
    const parsed = JSON.parse(rawStr);
    const data = validateAndMigrateAppData(parsed);
    return { data, corruptedWarning: null };
  } catch (err) {
    console.error('Failed to load PROJECT ATHLETE data from LocalStorage:', err);
    return {
      data: createInitialAppData(),
      corruptedWarning:
        'Saved local data appeared corrupted or unreadable. A clean workspace was initialized while preserving recovery.',
    };
  }
}

export function saveAppData(data: AthleteAppData): boolean {
  try {
    const payload: AthleteAppData = {
      ...data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.error('Failed to persist PROJECT ATHLETE data:', err);
    return false;
  }
}

export function exportAppDataJson(data: AthleteAppData): string {
  return JSON.stringify(
    {
      ...data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      application: 'PROJECT ATHLETE',
    },
    null,
    2
  );
}

export function parseAndValidateBackupJson(jsonText: string): {
  data: AthleteAppData;
  summary: {
    dailyRecords: number;
    trainingSessions: number;
    mealEntries: number;
    performanceRecords: number;
    sports: number;
  };
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  if (!isObject(parsed)) {
    throw new Error('Backup JSON must contain a root object.');
  }
  // Verify at least one expected domain key exists
  const hasDomainKeys =
    'settings' in parsed ||
    'dailyRecords' in parsed ||
    'trainingSessions' in parsed ||
    'mealEntries' in parsed ||
    'sports' in parsed;
  if (!hasDomainKeys) {
    throw new Error('JSON file does not match PROJECT ATHLETE data structure.');
  }

  const data = validateAndMigrateAppData(parsed);
  return {
    data,
    summary: {
      dailyRecords: Object.keys(data.dailyRecords).length,
      trainingSessions: data.trainingSessions.length,
      mealEntries: data.mealEntries.length,
      performanceRecords: data.performanceRecords.length,
      sports: data.sports.length,
    },
  };
}
