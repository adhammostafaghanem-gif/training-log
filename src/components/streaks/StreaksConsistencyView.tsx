import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { useAthlete } from '../../context/AthleteContext';
import { OverallStreakRule } from '../../types/athlete';
import {
  WEEKDAY_SHORT,
  formatMonthYear,
  getMonthCalendarCells,
  getTodayStr,
} from '../../utils/date';
import {
  DayConsistencyStatus,
  calculateDailyActivityStreak,
  calculateOverallStreak,
  calculateSportStreak,
  getEarliestActivityDate,
  getOverallDayStatus,
  getSessionsByDateMap,
  getSportDayStatus,
} from '../../utils/streaks';
import {
  FieldLabel,
  SectionHeader,
  StatTile,
  TacticalCard,
  inputClassName,
} from '../ui/TacticalPrimitives';

export const StreaksConsistencyView: React.FC = () => {
  const { data, updateSettings, setSelectedDate, setActiveSection } = useAthlete();

  const todayStr = getTodayStr();
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [calendarScope, setCalendarScope] = useState<'overall' | string>('overall');

  const sessionsByDate = useMemo(
    () => getSessionsByDateMap(data.trainingSessions),
    [data.trainingSessions]
  );

  const overallStreak = useMemo(() => calculateOverallStreak(data), [data]);
  const dailyActivityStreak = useMemo(() => calculateDailyActivityStreak(data), [data]);
  const earliestOverall = useMemo(() => getEarliestActivityDate(data), [data]);

  const activeSports = useMemo(
    () => data.sports.filter((s) => !s.archived),
    [data.sports]
  );

  const sportStreaks = useMemo(
    () => activeSports.map((sp) => calculateSportStreak(sp, data, sessionsByDate)),
    [activeSports, data, sessionsByDate]
  );

  const selectedSport = useMemo(
    () => activeSports.find((s) => s.id === calendarScope) ?? null,
    [activeSports, calendarScope]
  );

  const sportEarliest = useMemo(() => {
    if (!selectedSport) return null;
    let earliest: string | null = null;
    for (const s of data.trainingSessions) {
      if (s.sportId === selectedSport.id && s.date <= todayStr) {
        if (!earliest || s.date < earliest) earliest = s.date;
      }
    }
    for (const [d, rec] of Object.entries(data.dailyRecords)) {
      if (d <= todayStr && rec.sportsPracticed.includes(selectedSport.id)) {
        if (!earliest || d < earliest) earliest = d;
      }
    }
    return earliest;
  }, [selectedSport, data.trainingSessions, data.dailyRecords, todayStr]);

  const calendarCells = useMemo(
    () => getMonthCalendarCells(calYear, calMonth),
    [calYear, calMonth]
  );

  const prevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const toggleGlobalRestDay = (dayNum: number) => {
    const exists = data.settings.scheduledRestDays.includes(dayNum);
    const next = exists
      ? data.settings.scheduledRestDays.filter((d) => d !== dayNum)
      : [...data.settings.scheduledRestDays, dayNum].sort((a, b) => a - b);
    updateSettings({ scheduledRestDays: next });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Streaks & Consistency"
        subtitle="Deterministic streak calculations from saved records · Scheduled rest days never break streaks"
      />

      {/* Primary Streak Indicators */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="Current Overall Streak"
          value={`${overallStreak.currentStreak}d`}
          detail={
            overallStreak.lastActiveDate
              ? `Last active: ${overallStreak.lastActiveDate}`
              : 'No active days logged'
          }
          tone={overallStreak.currentStreak > 0 ? 'success' : 'default'}
          icon={Flame}
        />
        <StatTile
          label="Longest Overall Streak"
          value={`${overallStreak.longestStreak}d`}
          detail={`${overallStreak.completedDaysCount} total active days`}
          tone="sand"
          icon={Flame}
        />
        <StatTile
          label="Daily Activity Streak"
          value={`${dailyActivityStreak.currentStreak}d`}
          detail={`Longest: ${dailyActivityStreak.longestStreak}d (Step goal / Walk / Run)`}
          tone={dailyActivityStreak.currentStreak > 0 ? 'success' : 'default'}
          icon={Flame}
        />
        <StatTile
          label="Rest Days Preserved"
          value={overallStreak.restDaysCount}
          detail={`${overallStreak.missedDaysCount} missed days recorded`}
          icon={Flame}
        />
      </div>

      {/* Sport-Specific Streaks Grid */}
      <TacticalCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#2A332A]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#E5E8DF]">
              Sport-Specific Streaks
            </h2>
            <p className="text-xs text-[#858D80]">
              Each sport follows its own scheduled weekdays. Missed scheduled days reset that sport&apos;s streak.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('sports')}
            className="text-xs text-[#A3B18A] hover:underline cursor-pointer self-start sm:self-auto"
          >
            Edit Sport Schedules
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sportStreaks.map((st) => (
            <div
              key={st.sportId}
              className="p-3.5 rounded-md bg-[#1B211C] border border-[#2A332A] flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: st.color }}
                  />
                  <span className="text-sm font-semibold text-[#E5E8DF] truncate">
                    {st.sportName}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-mono-tabular text-sm font-semibold text-[#A3B18A]">
                  <Flame
                    className={`w-3.5 h-3.5 ${
                      st.currentStreak > 0 ? 'text-[#C2A36B]' : 'text-[#858D80]'
                    }`}
                  />
                  {st.currentStreak}d
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-[#858D80]">
                <span>Best: {st.longestStreak}d</span>
                <span>30d adherence: {st.adherenceRate}%</span>
              </div>

              <div className="text-[11px] text-[#858D80] truncate">
                Scheduled:{' '}
                {st.scheduledDays.length > 0
                  ? st.scheduledDays.map((d) => WEEKDAY_SHORT[d]).join(', ')
                  : 'Flexible (no fixed days)'}
              </div>
            </div>
          ))}
        </div>
      </TacticalCard>

      {/* Interactive Activity Calendar + Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TacticalCard className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#2A332A]">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#E5E8DF]">
                Consistency Calendar — {formatMonthYear(calYear, calMonth)}
              </h2>
              <p className="text-xs text-[#858D80]">
                Click any past or current date to inspect or edit its daily record
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={calendarScope}
                onChange={(e) => setCalendarScope(e.target.value)}
                aria-label="Filter calendar by overall or sport"
                className="min-h-[38px] px-3 rounded-md bg-[#111512] border border-[#2F3A2F] text-xs text-[#E5E8DF]"
              >
                <option value="overall">Overall Consistency</option>
                {activeSports.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={prevMonth}
                className="min-h-[38px] min-w-[38px] rounded-md bg-[#1B211C] border border-[#344034] flex items-center justify-center cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="min-h-[38px] min-w-[38px] rounded-md bg-[#1B211C] border border-[#344034] flex items-center justify-center cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs text-[#858D80] mb-1.5">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((dateCell, idx) => {
              if (!dateCell) {
                return <div key={`blank-${idx}`} className="h-11 sm:h-12" />;
              }

              let status: DayConsistencyStatus = 'unscheduled';
              if (calendarScope === 'overall') {
                status = getOverallDayStatus(
                  dateCell,
                  data,
                  sessionsByDate,
                  earliestOverall
                );
              } else if (selectedSport) {
                status = getSportDayStatus(
                  dateCell,
                  selectedSport,
                  data,
                  sessionsByDate,
                  sportEarliest
                );
              }

              const dayNum = Number(dateCell.slice(8, 10));
              const isFuture = status === 'future';

              let cellStyle = 'bg-[#1B211C] border-[#2A332A] text-[#858D80]';
              let statusLabel = 'Unscheduled';

              if (status === 'completed') {
                cellStyle = 'bg-[#687653]/45 border-[#8CA477] text-[#E5E8DF]';
                statusLabel = 'Completed';
              } else if (status === 'missed') {
                cellStyle = 'bg-[#B96D63]/25 border-[#B96D63] text-[#E5E8DF]';
                statusLabel = 'Missed';
              } else if (status === 'rest') {
                cellStyle = 'bg-[#C2B28A]/20 border-[#C2B28A]/60 text-[#C2B28A]';
                statusLabel = 'Rest';
              } else if (status === 'pending') {
                cellStyle = 'bg-[#202920] border-[#A3B18A]/70 text-[#E5E8DF]';
                statusLabel = 'Today';
              }

              return (
                <button
                  key={dateCell}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    setSelectedDate(dateCell);
                    setActiveSection('daily');
                  }}
                  title={`${dateCell}: ${statusLabel}`}
                  className={`h-11 sm:h-12 rounded-md border flex flex-col items-center justify-center transition-colors ${cellStyle} ${
                    isFuture
                      ? 'opacity-30 cursor-not-allowed'
                      : 'cursor-pointer hover:ring-1 hover:ring-[#E5E8DF]'
                  }`}
                >
                  <span className="font-mono-tabular text-xs font-semibold">{dayNum}</span>
                  <span className="text-[9px] leading-none mt-0.5 hidden sm:inline">
                    {statusLabel === 'Unscheduled' ? '—' : statusLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#2A332A] flex flex-wrap gap-4 text-xs text-[#858D80]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#687653]/50 border border-[#8CA477]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#B96D63]/30 border border-[#B96D63]" />
              Missed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#C2B28A]/25 border border-[#C2B28A]" />
              Rest Day
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#1B211C] border border-[#2A332A]" />
              Unscheduled
            </span>
          </div>
        </TacticalCard>

        {/* Streak Rules Configuration */}
        <TacticalCard>
          <h2 className="font-display text-xl font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Streak Qualification Rules
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <FieldLabel htmlFor="streak-rule">Overall Streak Requirement</FieldLabel>
              <select
                id="streak-rule"
                value={data.settings.overallStreakRule}
                onChange={(e) =>
                  updateSettings({
                    overallStreakRule: e.target.value as OverallStreakRule,
                  })
                }
                className={inputClassName}
              >
                <option value="training_or_steps_or_mobility">
                  Training OR Min Steps OR Mobility/Breathing
                </option>
                <option value="training_only">Training Session Required</option>
                <option value="training_and_steps">Training AND Min Steps Required</option>
              </select>
              <p className="mt-1.5 text-xs text-[#858D80]">
                Streaks recalculate dynamically whenever rules or historical records change.
              </p>
            </div>

            <div>
              <FieldLabel htmlFor="min-steps-rule">Minimum Daily Steps for Activity Credit</FieldLabel>
              <input
                id="min-steps-rule"
                type="number"
                min={500}
                max={100000}
                step={500}
                value={data.settings.dailyMinStepsForActivity}
                onChange={(e) =>
                  updateSettings({
                    dailyMinStepsForActivity: Math.max(500, Number(e.target.value)),
                  })
                }
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel>Global Scheduled Rest Days</FieldLabel>
              <div className="grid grid-cols-7 gap-1">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const active = data.settings.scheduledRestDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleGlobalRestDay(d)}
                      className={`min-h-[36px] rounded border text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-[#C2B28A]/25 border-[#C2B28A] text-[#C2B28A]'
                          : 'bg-[#111512] border-[#2A332A] text-[#858D80]'
                      }`}
                    >
                      {WEEKDAY_SHORT[d].slice(0, 2)}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-[#858D80]">
                Rest days preserve streaks without requiring training and never inflate counts.
              </p>
            </div>
          </div>
        </TacticalCard>
      </div>
    </div>
  );
};
