import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AthleteAppData,
  AthleteSettings,
  DailyRecord,
  MealEntry,
  NavSection,
  PerformanceRecord,
  PerformanceTestDefinition,
  SportConfig,
  TrainingSession,
} from '../types/athlete';
import { loadAppData, saveAppData } from '../storage/athleteStorage';
import { createInitialAppData } from '../storage/defaults';
import { getTodayStr } from '../utils/date';

interface AthleteContextValue {
  data: AthleteAppData;
  corruptedWarning: string | null;
  dismissCorruptedWarning: () => void;
  activeSection: NavSection;
  setActiveSection: (sec: NavSection) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  openSessionModalRequested: boolean;
  requestOpenSessionModal: (open: boolean) => void;
  upsertDailyRecord: (date: string, updates: Partial<DailyRecord>) => void;
  addTrainingSession: (
    input: Omit<TrainingSession, 'id' | 'createdAt' | 'updatedAt'>
  ) => TrainingSession;
  updateTrainingSession: (
    id: string,
    updates: Partial<Omit<TrainingSession, 'id' | 'createdAt'>>
  ) => void;
  deleteTrainingSession: (id: string) => void;
  addSport: (input: Omit<SportConfig, 'id' | 'isCustom' | 'archived'>) => SportConfig;
  updateSport: (id: string, updates: Partial<SportConfig>) => void;
  addMealEntry: (input: Omit<MealEntry, 'id' | 'createdAt'>) => MealEntry;
  updateMealEntry: (id: string, updates: Partial<Omit<MealEntry, 'id' | 'createdAt'>>) => void;
  deleteMealEntry: (id: string) => void;
  addPerformanceTest: (
    input: Omit<PerformanceTestDefinition, 'id' | 'isCustom'>
  ) => PerformanceTestDefinition;
  addPerformanceRecord: (input: Omit<PerformanceRecord, 'id' | 'createdAt'>) => PerformanceRecord;
  deletePerformanceRecord: (id: string) => void;
  addCustomExercise: (name: string) => void;
  updateSettings: (updates: Partial<AthleteSettings>) => void;
  importAppData: (incoming: AthleteAppData, mode: 'replace' | 'merge') => void;
  resetAllData: () => void;
}

const AthleteContext = createContext<AthleteContextValue | null>(null);

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const AthleteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialLoad] = useState(() => loadAppData());
  const [data, setData] = useState<AthleteAppData>(initialLoad.data);
  const [corruptedWarning, setCorruptedWarning] = useState<string | null>(
    initialLoad.corruptedWarning
  );
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayStr());
  const [openSessionModalRequested, setOpenSessionModalRequested] = useState(false);

  // Automatic persistence to LocalStorage on every data state change
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const dismissCorruptedWarning = useCallback(() => setCorruptedWarning(null), []);

  const requestOpenSessionModal = useCallback((open: boolean) => {
    setOpenSessionModalRequested(open);
  }, []);

  const upsertDailyRecord = useCallback((date: string, updates: Partial<DailyRecord>) => {
    setData((prev) => {
      const existing: DailyRecord = prev.dailyRecords[date] ?? {
        date,
        isRestDay: false,
        trainingCompleted: false,
        sportsPracticed: [],
        steps: null,
        caloriesManualTotal: null,
        sleepDuration: null,
        sleepQuality: null,
        energyLevel: null,
        fatigueLevel: null,
        muscleSoreness: null,
        shoulderPain: null,
        recoveryStatus: 'moderate',
        mobilityCompleted: false,
        breathingCompleted: false,
        notes: '',
        recoveryNotes: '',
        updatedAt: new Date().toISOString(),
      };
      const next: DailyRecord = {
        ...existing,
        ...updates,
        date,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        dailyRecords: {
          ...prev.dailyRecords,
          [date]: next,
        },
      };
    });
  }, []);

  const addTrainingSession = useCallback(
    (input: Omit<TrainingSession, 'id' | 'createdAt' | 'updatedAt'>): TrainingSession => {
      const now = new Date().toISOString();
      const created: TrainingSession = {
        ...input,
        id: generateId('sess'),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => {
        const nextExercises = [...prev.customExercises];
        if (input.details.kind === 'gym') {
          for (const ex of input.details.data.exercises) {
            const trimmed = ex.exerciseName.trim();
            if (trimmed && !nextExercises.includes(trimmed)) {
              nextExercises.push(trimmed);
            }
          }
        }
        return {
          ...prev,
          trainingSessions: [created, ...prev.trainingSessions],
          customExercises: nextExercises,
        };
      });
      return created;
    },
    []
  );

  const updateTrainingSession = useCallback(
    (id: string, updates: Partial<Omit<TrainingSession, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        trainingSessions: prev.trainingSessions.map((s) =>
          s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
        ),
      }));
    },
    []
  );

  const deleteTrainingSession = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      trainingSessions: prev.trainingSessions.filter((s) => s.id !== id),
    }));
  }, []);

  const addSport = useCallback(
    (input: Omit<SportConfig, 'id' | 'isCustom' | 'archived'>): SportConfig => {
      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const created: SportConfig = {
        ...input,
        id: `${slug || 'sport'}_${Date.now().toString(36)}`,
        isCustom: true,
        archived: false,
      };
      setData((prev) => ({
        ...prev,
        sports: [...prev.sports, created],
      }));
      return created;
    },
    []
  );

  const updateSport = useCallback((id: string, updates: Partial<SportConfig>) => {
    setData((prev) => ({
      ...prev,
      sports: prev.sports.map((sp) => (sp.id === id ? { ...sp, ...updates } : sp)),
    }));
  }, []);

  const addMealEntry = useCallback((input: Omit<MealEntry, 'id' | 'createdAt'>): MealEntry => {
    const created: MealEntry = {
      ...input,
      id: generateId('meal'),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      mealEntries: [created, ...prev.mealEntries],
    }));
    return created;
  }, []);

  const updateMealEntry = useCallback(
    (id: string, updates: Partial<Omit<MealEntry, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        mealEntries: prev.mealEntries.map((m) => (m.id === id ? { ...m, ...updates } : m)),
      }));
    },
    []
  );

  const deleteMealEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      mealEntries: prev.mealEntries.filter((m) => m.id !== id),
    }));
  }, []);

  const addPerformanceTest = useCallback(
    (input: Omit<PerformanceTestDefinition, 'id' | 'isCustom'>): PerformanceTestDefinition => {
      const created: PerformanceTestDefinition = {
        ...input,
        id: generateId('ptest'),
        isCustom: true,
      };
      setData((prev) => ({
        ...prev,
        performanceTests: [...prev.performanceTests, created],
      }));
      return created;
    },
    []
  );

  const addPerformanceRecord = useCallback(
    (input: Omit<PerformanceRecord, 'id' | 'createdAt'>): PerformanceRecord => {
      const created: PerformanceRecord = {
        ...input,
        id: generateId('prec'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        performanceRecords: [created, ...prev.performanceRecords],
      }));
      return created;
    },
    []
  );

  const deletePerformanceRecord = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      performanceRecords: prev.performanceRecords.filter((r) => r.id !== id),
    }));
  }, []);

  const addCustomExercise = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setData((prev) => {
      if (prev.customExercises.includes(trimmed)) return prev;
      return {
        ...prev,
        customExercises: [...prev.customExercises, trimmed],
      };
    });
  }, []);

  const updateSettings = useCallback((updates: Partial<AthleteSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...updates,
        units: updates.units ? { ...prev.settings.units, ...updates.units } : prev.settings.units,
      },
    }));
  }, []);

  const importAppData = useCallback((incoming: AthleteAppData, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setData(incoming);
      return;
    }
    setData((prev) => {
      const sportIds = new Set(prev.sports.map((s) => s.id));
      const mergedSports = [
        ...prev.sports,
        ...incoming.sports.filter((s) => !sportIds.has(s.id)),
      ];

      const sessIds = new Set(prev.trainingSessions.map((s) => s.id));
      const mergedSessions = [
        ...prev.trainingSessions,
        ...incoming.trainingSessions.filter((s) => !sessIds.has(s.id)),
      ];

      const mealIds = new Set(prev.mealEntries.map((m) => m.id));
      const mergedMeals = [
        ...prev.mealEntries,
        ...incoming.mealEntries.filter((m) => !mealIds.has(m.id)),
      ];

      const testIds = new Set(prev.performanceTests.map((t) => t.id));
      const mergedTests = [
        ...prev.performanceTests,
        ...incoming.performanceTests.filter((t) => !testIds.has(t.id)),
      ];

      const precIds = new Set(prev.performanceRecords.map((r) => r.id));
      const mergedPrecs = [
        ...prev.performanceRecords,
        ...incoming.performanceRecords.filter((r) => !precIds.has(r.id)),
      ];

      return {
        ...prev,
        dailyRecords: {
          ...prev.dailyRecords,
          ...incoming.dailyRecords,
        },
        sports: mergedSports,
        trainingSessions: mergedSessions,
        mealEntries: mergedMeals,
        performanceTests: mergedTests,
        performanceRecords: mergedPrecs,
        customExercises: Array.from(
          new Set([...prev.customExercises, ...incoming.customExercises])
        ),
      };
    });
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = createInitialAppData();
    setData(fresh);
    saveAppData(fresh);
  }, []);

  return (
    <AthleteContext.Provider
      value={{
        data,
        corruptedWarning,
        dismissCorruptedWarning,
        activeSection,
        setActiveSection,
        selectedDate,
        setSelectedDate,
        openSessionModalRequested,
        requestOpenSessionModal,
        upsertDailyRecord,
        addTrainingSession,
        updateTrainingSession,
        deleteTrainingSession,
        addSport,
        updateSport,
        addMealEntry,
        updateMealEntry,
        deleteMealEntry,
        addPerformanceTest,
        addPerformanceRecord,
        deletePerformanceRecord,
        addCustomExercise,
        updateSettings,
        importAppData,
        resetAllData,
      }}
    >
      {children}
    </AthleteContext.Provider>
  );
};

export function useAthlete(): AthleteContextValue {
  const ctx = useContext(AthleteContext);
  if (!ctx) {
    throw new Error('useAthlete must be used inside AthleteProvider');
  }
  return ctx;
}
