import { AthleteAppData, DailyRecord, MealEntry } from '../types/athlete';
import { addDays, formatShortDate, getRecentDates, getTodayStr } from './date';
import { getSessionsByDateMap, isOverallDayCompleted } from './streaks';

export function getDayMealCalories(
  dateStr: string,
  mealEntries: MealEntry[]
): { mealTotal: number; entryCount: number } {
  let mealTotal = 0;
  let entryCount = 0;
  for (const m of mealEntries) {
    if (m.date === dateStr) {
      mealTotal += m.calories;
      entryCount += 1;
    }
  }
  return { mealTotal, entryCount };
}

export function getDayEffectiveCalories(
  dateStr: string,
  data: AthleteAppData
): { total: number | null; source: 'meals' | 'manual' | 'none'; mealCount: number } {
  const { mealTotal, entryCount } = getDayMealCalories(dateStr, data.mealEntries);
  if (entryCount > 0) {
    return { total: mealTotal, source: 'meals', mealCount: entryCount };
  }
  const rec = data.dailyRecords[dateStr];
  if (rec && rec.caloriesManualTotal !== null) {
    return { total: rec.caloriesManualTotal, source: 'manual', mealCount: 0 };
  }
  return { total: null, source: 'none', mealCount: 0 };
}

export interface DashboardMetrics {
  todayStr: string;
  todayRecord: DailyRecord | undefined;
  todaySessionsCount: number;
  todayTrainingMinutes: number;
  todayScheduledSports: { id: string; name: string; color: string; completed: boolean }[];
  totalSessions: number;
  totalTrainingMinutes: number;
  todaySteps: number | null;
  todayCalories: number | null;
  todayCaloriesSource: 'meals' | 'manual' | 'none';
  weeklyMinutes: number;
  weeklySessions: number;
  weeklyActiveDays: number;
  weeklyChartData: { date: string; label: string; minutes: number; sessions: number }[];
  monthlyFrequencyData: { weekLabel: string; sessions: number; minutes: number }[];
  dailyStepsChartData: { date: string; label: string; steps: number; goal: number }[];
  dailyCaloriesChartData: { date: string; label: string; calories: number; goal: number }[];
  sportDistributionData: { name: string; minutes: number; sessions: number; color: string }[];
  consistencyChartData: { date: string; label: string; active: number; rest: number }[];
}

export function computeDashboardMetrics(data: AthleteAppData): DashboardMetrics {
  const todayStr = getTodayStr();
  const sessionsByDate = getSessionsByDateMap(data.trainingSessions);
  const todayRecord = data.dailyRecords[todayStr];
  const todaySessions = sessionsByDate.get(todayStr) || [];
  const todayTrainingMinutes = todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const todayWeekday = new Date().getDay();
  const completedSportIdsToday = new Set<string>([
    ...todaySessions.map((s) => s.sportId),
    ...(todayRecord?.sportsPracticed || []),
  ]);

  const todayScheduledSports = data.sports
    .filter((s) => !s.archived && s.scheduledDays.includes(todayWeekday))
    .map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      completed: completedSportIdsToday.has(s.id),
    }));

  const totalSessions = data.trainingSessions.length;
  const totalTrainingMinutes = data.trainingSessions.reduce(
    (acc, s) => acc + s.durationMinutes,
    0
  );

  const todaySteps = todayRecord?.steps ?? null;
  const calInfo = getDayEffectiveCalories(todayStr, data);

  // Last 7 days charts & summary
  const last7 = getRecentDates(7, todayStr);
  let weeklyMinutes = 0;
  let weeklySessions = 0;
  let weeklyActiveDays = 0;

  const weeklyChartData = last7.map((d) => {
    const daySess = sessionsByDate.get(d) || [];
    const mins = daySess.reduce((acc, s) => acc + s.durationMinutes, 0);
    weeklyMinutes += mins;
    weeklySessions += daySess.length;
    if (isOverallDayCompleted(d, data, sessionsByDate)) {
      weeklyActiveDays += 1;
    }
    return {
      date: d,
      label: formatShortDate(d),
      minutes: mins,
      sessions: daySess.length,
    };
  });

  // Last 4 weeks (28 days) frequency grouped by 7-day buckets
  const monthlyFrequencyData: { weekLabel: string; sessions: number; minutes: number }[] = [];
  for (let w = 3; w >= 0; w--) {
    const bucketEnd = addDays(todayStr, -w * 7);
    const bucketDates = getRecentDates(7, bucketEnd);
    let sessCount = 0;
    let minsCount = 0;
    for (const d of bucketDates) {
      const ds = sessionsByDate.get(d) || [];
      sessCount += ds.length;
      minsCount += ds.reduce((a, s) => a + s.durationMinutes, 0);
    }
    monthlyFrequencyData.push({
      weekLabel: `${formatShortDate(bucketDates[0])}`,
      sessions: sessCount,
      minutes: minsCount,
    });
  }

  // Last 14 days steps & calories
  const last14 = getRecentDates(14, todayStr);
  const dailyStepsChartData = last14.map((d) => ({
    date: d,
    label: formatShortDate(d),
    steps: data.dailyRecords[d]?.steps ?? 0,
    goal: data.settings.dailyStepGoal,
  }));

  const dailyCaloriesChartData = last14.map((d) => {
    const eff = getDayEffectiveCalories(d, data);
    return {
      date: d,
      label: formatShortDate(d),
      calories: eff.total ?? 0,
      goal: data.settings.dailyCalorieGoal,
    };
  });

  // Sport distribution
  const sportMap = new Map<string, { name: string; minutes: number; sessions: number; color: string }>();
  for (const s of data.trainingSessions) {
    const cfg = data.sports.find((sp) => sp.id === s.sportId);
    const existing = sportMap.get(s.sportId);
    if (existing) {
      existing.minutes += s.durationMinutes;
      existing.sessions += 1;
    } else {
      sportMap.set(s.sportId, {
        name: cfg?.name ?? s.sportName,
        minutes: s.durationMinutes,
        sessions: 1,
        color: cfg?.color ?? '#A3B18A',
      });
    }
  }
  const sportDistributionData = Array.from(sportMap.values()).sort(
    (a, b) => b.minutes - a.minutes
  );

  // Last 14 days consistency
  const consistencyChartData = last14.map((d) => {
    const active = isOverallDayCompleted(d, data, sessionsByDate) ? 1 : 0;
    const isRest = data.dailyRecords[d]?.isRestDay ? 1 : 0;
    return {
      date: d,
      label: formatShortDate(d),
      active,
      rest: active === 0 && isRest ? 1 : 0,
    };
  });

  return {
    todayStr,
    todayRecord,
    todaySessionsCount: todaySessions.length,
    todayTrainingMinutes,
    todayScheduledSports,
    totalSessions,
    totalTrainingMinutes,
    todaySteps,
    todayCalories: calInfo.total,
    todayCaloriesSource: calInfo.source,
    weeklyMinutes,
    weeklySessions,
    weeklyActiveDays,
    weeklyChartData,
    monthlyFrequencyData,
    dailyStepsChartData,
    dailyCaloriesChartData,
    sportDistributionData,
    consistencyChartData,
  };
}
