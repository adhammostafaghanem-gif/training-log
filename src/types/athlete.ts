export type NavSection =
  | 'dashboard'
  | 'daily'
  | 'training'
  | 'sports'
  | 'streaks'
  | 'steps'
  | 'nutrition'
  | 'analytics'
  | 'recovery'
  | 'settings';

export type SportTemplateType =
  | 'boxing'
  | 'kickboxing'
  | 'judo'
  | 'running'
  | 'gym'
  | 'mobility'
  | 'general';

export type SportCategory =
  | 'combat'
  | 'endurance'
  | 'strength'
  | 'mobility'
  | 'recovery'
  | 'activity'
  | 'custom';

export interface SportConfig {
  id: string;
  name: string;
  category: SportCategory;
  templateType: SportTemplateType;
  scheduledDays: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  restDays: number[]; // explicit sport rest days (0..6)
  color: string;
  description?: string;
  isCustom: boolean;
  archived: boolean;
}

export type RecoveryStatus = 'optimal' | 'moderate' | 'fatigued' | 'injured' | 'rest';

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  isRestDay: boolean;
  trainingCompleted: boolean;
  sportsPracticed: string[]; // SportConfig ids
  steps: number | null;
  caloriesManualTotal: number | null; // Optional manual daily total override if user prefers quick entry
  sleepDuration: number | null; // Hours
  sleepQuality: number | null; // 1-10
  energyLevel: number | null; // 1-10
  fatigueLevel: number | null; // 1-10
  muscleSoreness: number | null; // 1-10
  shoulderPain: number | null; // 0-10
  recoveryStatus: RecoveryStatus;
  mobilityCompleted: boolean;
  breathingCompleted: boolean;
  notes: string;
  recoveryNotes: string;
  updatedAt: string;
}

export interface GymExerciseEntry {
  id: string;
  exerciseName: string;
  sets: number;
  reps: number;
  weightKg: number;
  restSeconds: number;
  notes: string;
}

export interface BoxingDetails {
  rounds: number;
  roundDurationMin: number;
  restDurationSec: number;
  trainingType: string;
  technicalNotes: string;
}

export interface KickboxingDetails {
  rounds: number;
  kickingDrills: string;
  technique: string;
  notes: string;
}

export interface JudoDetails {
  technicalPractice: string;
  uchikomiCount: number;
  nageKomiCount: number;
  randoriRounds: number;
  notes: string;
}

export interface RunningDetails {
  distanceKm: number;
  averagePace: string; // e.g., "4:55"
  runningType: string;
}

export interface GymDetails {
  exercises: GymExerciseEntry[];
}

export interface MobilityDetails {
  bodyArea: string;
  exercises: string[];
  notes: string;
}

export interface GeneralDetails {
  focusArea: string;
  intensity: string;
}

export type SessionDetails =
  | { kind: 'boxing'; data: BoxingDetails }
  | { kind: 'kickboxing'; data: KickboxingDetails }
  | { kind: 'judo'; data: JudoDetails }
  | { kind: 'running'; data: RunningDetails }
  | { kind: 'gym'; data: GymDetails }
  | { kind: 'mobility'; data: MobilityDetails }
  | { kind: 'general'; data: GeneralDetails };

export interface TrainingSession {
  id: string;
  date: string; // YYYY-MM-DD
  sportId: string;
  sportName: string;
  sessionName: string;
  durationMinutes: number;
  rpe: number; // 1-10
  notes: string;
  details: SessionDetails;
  createdAt: string;
  updatedAt: string;
}

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'custom';

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealCategory;
  customLabel?: string;
  name: string;
  calories: number;
  notes: string;
  createdAt: string;
}

export type PerformanceCategory =
  | 'strength'
  | 'running'
  | 'boxing'
  | 'judo'
  | 'mobility'
  | 'endurance'
  | 'custom';

export interface PerformanceTestDefinition {
  id: string;
  name: string;
  category: PerformanceCategory;
  unit: string;
  higherIsBetter: boolean;
  description: string;
  isCustom: boolean;
}

export interface PerformanceRecord {
  id: string;
  testId: string;
  date: string; // YYYY-MM-DD
  value: number;
  notes: string;
  createdAt: string;
}

export type OverallStreakRule =
  | 'training_or_steps_or_mobility'
  | 'training_only'
  | 'training_and_steps';

export interface AthleteSettings {
  dailyStepGoal: number;
  dailyCalorieGoal: number;
  dailyActiveMinutesGoal: number;
  dailyMinStepsForActivity: number;
  overallStreakRule: OverallStreakRule;
  scheduledRestDays: number[]; // 0..6
  units: {
    distance: 'km' | 'mi';
    weight: 'kg' | 'lb';
    duration: 'min';
  };
  athleteName: string;
}

export interface AthleteAppData {
  schemaVersion: number;
  lastUpdated: string;
  settings: AthleteSettings;
  sports: SportConfig[];
  dailyRecords: Record<string, DailyRecord>;
  trainingSessions: TrainingSession[];
  mealEntries: MealEntry[];
  performanceTests: PerformanceTestDefinition[];
  performanceRecords: PerformanceRecord[];
  customExercises: string[];
}
