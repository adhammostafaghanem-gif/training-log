import {
  AthleteAppData,
  DailyRecord,
  SportConfig,
  TrainingSession,
} from '../types/athlete';
import { addDays, getDatesInRange, getTodayStr, getWeekday } from './date';

export type DayConsistencyStatus =
  | 'completed'
  | 'missed'
  | 'rest'
  | 'unscheduled'
  | 'pending'
  | 'future';

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  completedDaysCount: number;
  restDaysCount: number;
  missedDaysCount: number;
  lastActiveDate: string | null;
}

export interface SportStreakSummary extends StreakSummary {
  sportId: string;
  sportName: string;
  color: string;
  scheduledDays: number[];
  adherenceRate: number; // % of scheduled (non-rest) days completed over last 30 days
}

export function getEarliestActivityDate(data: AthleteAppData): string {
  const today = getTodayStr();
  let earliest = today;
  for (const d of Object.keys(data.dailyRecords)) {
    if (d <= today && d < earliest) earliest = d;
  }
  for (const s of data.trainingSessions) {
    if (s.date <= today && s.date < earliest) earliest = s.date;
  }
  for (const m of data.mealEntries) {
    if (m.date <= today && m.date < earliest) earliest = m.date;
  }
  return earliest;
}

export function getSessionsByDateMap(sessions: TrainingSession[]): Map<string, TrainingSession[]> {
  const map = new Map<string, TrainingSession[]>();
  for (const s of sessions) {
    const arr = map.get(s.date);
    if (arr) {
      arr.push(s);
    } else {
      map.set(s.date, [s]);
    }
  }
  return map;
}

export function isOverallDayCompleted(
  dateStr: string,
  data: AthleteAppData,
  sessionsByDate: Map<string, TrainingSession[]>
): boolean {
  if (dateStr > getTodayStr()) return false;
  const record: DailyRecord | undefined = data.dailyRecords[dateStr];
  const daySessions = sessionsByDate.get(dateStr) || [];
  const hasTraining = daySessions.length > 0 || Boolean(record?.trainingCompleted);
  const steps = record?.steps ?? 0;
  const meetsSteps = steps >= data.settings.dailyMinStepsForActivity;
  const hasMobilityOrBreathing = Boolean(
    record?.mobilityCompleted || record?.breathingCompleted
  );

  switch (data.settings.overallStreakRule) {
    case 'training_only':
      return hasTraining;
    case 'training_and_steps':
      return hasTraining && meetsSteps;
    case 'training_or_steps_or_mobility':
    default:
      return hasTraining || meetsSteps || hasMobilityOrBreathing;
  }
}

export function getOverallDayStatus(
  dateStr: string,
  data: AthleteAppData,
  sessionsByDate: Map<string, TrainingSession[]>,
  earliestDate: string
): DayConsistencyStatus {
  const today = getTodayStr();
  if (dateStr > today) return 'future';

  // Completed always wins (even if scheduled as rest day, user still trained/logged activity)
  if (isOverallDayCompleted(dateStr, data, sessionsByDate)) {
    return 'completed';
  }

  const record = data.dailyRecords[dateStr];
  const weekday = getWeekday(dateStr);
  const isRest =
    Boolean(record?.isRestDay) || data.settings.scheduledRestDays.includes(weekday);

  if (isRest) {
    return 'rest';
  }

  if (dateStr === today) {
    return 'pending';
  }

  // Only mark as missed if on or after the athlete started tracking
  if (dateStr < earliestDate) {
    return 'unscheduled';
  }

  return 'missed';
}

export function calculateOverallStreak(data: AthleteAppData): StreakSummary {
  const today = getTodayStr();
  const sessionsByDate = getSessionsByDateMap(data.trainingSessions);
  const hasAnyRecords =
    Object.keys(data.dailyRecords).length > 0 || data.trainingSessions.length > 0;

  if (!hasAnyRecords) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      completedDaysCount: 0,
      restDaysCount: 0,
      missedDaysCount: 0,
      lastActiveDate: null,
    };
  }

  const earliest = getEarliestActivityDate(data);
  const dates = getDatesInRange(earliest, today);

  let running = 0;
  let longest = 0;
  let completedDaysCount = 0;
  let restDaysCount = 0;
  let missedDaysCount = 0;
  let lastActiveDate: string | null = null;

  for (const d of dates) {
    const status = getOverallDayStatus(d, data, sessionsByDate, earliest);
    if (status === 'completed') {
      running += 1;
      completedDaysCount += 1;
      lastActiveDate = d;
      if (running > longest) longest = running;
    } else if (status === 'rest') {
      // Rest days preserve the streak without incrementing it
      restDaysCount += 1;
    } else if (status === 'missed') {
      missedDaysCount += 1;
      running = 0;
    }
    // 'pending' (today before logged) or 'unscheduled' preserves current streak up to yesterday
  }

  return {
    currentStreak: running,
    longestStreak: longest,
    completedDaysCount,
    restDaysCount,
    missedDaysCount,
    lastActiveDate,
  };
}

export function getSportDayStatus(
  dateStr: string,
  sport: SportConfig,
  data: AthleteAppData,
  sessionsByDate: Map<string, TrainingSession[]>,
  sportEarliestDate: string | null
): DayConsistencyStatus {
  const today = getTodayStr();
  if (dateStr > today) return 'future';

  const record = data.dailyRecords[dateStr];
  const daySessions = sessionsByDate.get(dateStr) || [];
  const practicedInSession = daySessions.some((s) => s.sportId === sport.id);
  const practicedInDaily = Boolean(record?.sportsPracticed.includes(sport.id));

  if (practicedInSession || practicedInDaily) {
    return 'completed';
  }

  const weekday = getWeekday(dateStr);
  const isRest =
    Boolean(record?.isRestDay) ||
    sport.restDays.includes(weekday) ||
    data.settings.scheduledRestDays.includes(weekday);

  if (isRest) {
    return 'rest';
  }

  const isScheduled = sport.scheduledDays.includes(weekday);
  if (!isScheduled) {
    return 'unscheduled';
  }

  if (dateStr === today) {
    return 'pending';
  }

  if (!sportEarliestDate || dateStr < sportEarliestDate) {
    return 'unscheduled';
  }

  return 'missed';
}

export function calculateSportStreak(
  sport: SportConfig,
  data: AthleteAppData,
  sessionsByDate?: Map<string, TrainingSession[]>
): SportStreakSummary {
  const map = sessionsByDate ?? getSessionsByDateMap(data.trainingSessions);
  const today = getTodayStr();

  // Find earliest date this sport has been logged
  let earliestForSport: string | null = null;
  for (const s of data.trainingSessions) {
    if (s.sportId === sport.id && s.date <= today) {
      if (!earliestForSport || s.date < earliestForSport) earliestForSport = s.date;
    }
  }
  for (const [d, rec] of Object.entries(data.dailyRecords)) {
    if (d <= today && rec.sportsPracticed.includes(sport.id)) {
      if (!earliestForSport || d < earliestForSport) earliestForSport = d;
    }
  }

  if (!earliestForSport) {
    return {
      sportId: sport.id,
      sportName: sport.name,
      color: sport.color,
      scheduledDays: sport.scheduledDays,
      currentStreak: 0,
      longestStreak: 0,
      completedDaysCount: 0,
      restDaysCount: 0,
      missedDaysCount: 0,
      lastActiveDate: null,
      adherenceRate: 0,
    };
  }

  const dates = getDatesInRange(earliestForSport, today);
  let running = 0;
  let longest = 0;
  let completedDaysCount = 0;
  let restDaysCount = 0;
  let missedDaysCount = 0;
  let lastActiveDate: string | null = null;

  for (const d of dates) {
    const status = getSportDayStatus(d, sport, data, map, earliestForSport);
    if (status === 'completed') {
      running += 1;
      completedDaysCount += 1;
      lastActiveDate = d;
      if (running > longest) longest = running;
    } else if (status === 'rest' || status === 'unscheduled' || status === 'pending') {
      if (status === 'rest') restDaysCount += 1;
    } else if (status === 'missed') {
      missedDaysCount += 1;
      running = 0;
    }
  }

  // Last 30 days adherence rate
  const thirtyStart = addDays(today, -29);
  const windowStart = thirtyStart > earliestForSport ? thirtyStart : earliestForSport;
  const windowDates = getDatesInRange(windowStart, today);
  let scheduledOpp = 0;
  let scheduledDone = 0;
  for (const d of windowDates) {
    const st = getSportDayStatus(d, sport, data, map, earliestForSport);
    if (st === 'completed') {
      scheduledDone += 1;
      scheduledOpp += 1;
    } else if (st === 'missed') {
      scheduledOpp += 1;
    }
  }
  const adherenceRate = scheduledOpp > 0 ? Math.round((scheduledDone / scheduledOpp) * 100) : 0;

  return {
    sportId: sport.id,
    sportName: sport.name,
    color: sport.color,
    scheduledDays: sport.scheduledDays,
    currentStreak: running,
    longestStreak: longest,
    completedDaysCount,
    restDaysCount,
    missedDaysCount,
    lastActiveDate,
    adherenceRate,
  };
}

export function calculateDailyActivityStreak(data: AthleteAppData): StreakSummary {
  // Specifically tracks consecutive days with steps >= dailyMinStepsForActivity or active training
  const today = getTodayStr();
  const sessionsByDate = getSessionsByDateMap(data.trainingSessions);
  const datesWithStepsOrRecord = Object.keys(data.dailyRecords).filter((d) => d <= today);
  if (datesWithStepsOrRecord.length === 0 && data.trainingSessions.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      completedDaysCount: 0,
      restDaysCount: 0,
      missedDaysCount: 0,
      lastActiveDate: null,
    };
  }
  const earliest = getEarliestActivityDate(data);
  const dates = getDatesInRange(earliest, today);

  let running = 0;
  let longest = 0;
  let completed = 0;
  let rest = 0;
  let missed = 0;
  let lastActiveDate: string | null = null;

  for (const d of dates) {
    const rec = data.dailyRecords[d];
    const hasSteps = (rec?.steps ?? 0) >= data.settings.dailyStepGoal;
    const hasWalkingSession = (sessionsByDate.get(d) || []).some(
      (s) => s.sportId === 'walking' || s.sportId === 'running'
    );
    if (hasSteps || hasWalkingSession) {
      running += 1;
      completed += 1;
      lastActiveDate = d;
      if (running > longest) longest = running;
    } else if (rec?.isRestDay || data.settings.scheduledRestDays.includes(getWeekday(d))) {
      rest += 1;
    } else if (d < today) {
      missed += 1;
      running = 0;
    }
  }

  return {
    currentStreak: running,
    longestStreak: longest,
    completedDaysCount: completed,
    restDaysCount: rest,
    missedDaysCount: missed,
    lastActiveDate,
  };
}
