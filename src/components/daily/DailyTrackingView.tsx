import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Moon,
  Plus,
} from 'lucide-react';
import { useAthlete } from '../../context/AthleteContext';
import { DailyRecord, RecoveryStatus } from '../../types/athlete';
import {
  addDays,
  formatMonthYear,
  formatReadableDate,
  getMonthCalendarCells,
  getTodayStr,
} from '../../utils/date';
import { getDayEffectiveCalories } from '../../utils/analytics';
import {
  getEarliestActivityDate,
  getOverallDayStatus,
  getSessionsByDateMap,
} from '../../utils/streaks';
import {
  FieldLabel,
  SectionHeader,
  TacticalCard,
  inputClassName,
} from '../ui/TacticalPrimitives';

const RECOVERY_OPTIONS: { value: RecoveryStatus; label: string }[] = [
  { value: 'optimal', label: 'Optimal' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'fatigued', label: 'Fatigued' },
  { value: 'rest', label: 'Rest Day' },
  { value: 'injured', label: 'Injured / Pain' },
];

export const DailyTrackingView: React.FC = () => {
  const {
    data,
    selectedDate,
    setSelectedDate,
    upsertDailyRecord,
    setActiveSection,
    requestOpenSessionModal,
  } = useAthlete();

  const todayStr = getTodayStr();
  const initialDateObj = new Date(
    Number(selectedDate.slice(0, 4)),
    Number(selectedDate.slice(5, 7)) - 1,
    1
  );
  const [calYear, setCalYear] = useState(initialDateObj.getFullYear());
  const [calMonth, setCalMonth] = useState(initialDateObj.getMonth());

  const record: DailyRecord = data.dailyRecords[selectedDate] ?? {
    date: selectedDate,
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
    updatedAt: '',
  };

  const sessionsForDay = useMemo(
    () => data.trainingSessions.filter((s) => s.date === selectedDate),
    [data.trainingSessions, selectedDate]
  );

  const caloriesInfo = useMemo(
    () => getDayEffectiveCalories(selectedDate, data),
    [selectedDate, data]
  );

  const sessionsByDate = useMemo(
    () => getSessionsByDateMap(data.trainingSessions),
    [data.trainingSessions]
  );
  const earliestDate = useMemo(() => getEarliestActivityDate(data), [data]);

  const calendarCells = useMemo(
    () => getMonthCalendarCells(calYear, calMonth),
    [calYear, calMonth]
  );

  const activeSports = useMemo(
    () => data.sports.filter((s) => !s.archived),
    [data.sports]
  );

  const handleToggleSport = (sportId: string) => {
    const exists = record.sportsPracticed.includes(sportId);
    const updated = exists
      ? record.sportsPracticed.filter((id) => id !== sportId)
      : [...record.sportsPracticed, sportId];
    upsertDailyRecord(selectedDate, {
      sportsPracticed: updated,
      trainingCompleted: updated.length > 0 ? true : record.trainingCompleted,
    });
  };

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

  const historyList = useMemo(() => {
    const keys = new Set<string>([
      ...Object.keys(data.dailyRecords),
      ...data.trainingSessions.map((s) => s.date),
    ]);
    return Array.from(keys)
      .filter((d) => d <= todayStr)
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 14);
  }, [data.dailyRecords, data.trainingSessions, todayStr]);

  // Daily completion summary
  const completionChecks = [
    {
      label: 'Training / Rest Logged',
      done:
        record.trainingCompleted ||
        sessionsForDay.length > 0 ||
        record.isRestDay,
    },
    {
      label: 'Steps Recorded',
      done: record.steps !== null && record.steps > 0,
    },
    {
      label: 'Calories Tracked',
      done: caloriesInfo.total !== null && caloriesInfo.total > 0,
    },
    {
      label: 'Sleep & Recovery',
      done: record.sleepDuration !== null || record.energyLevel !== null,
    },
    { label: 'Mobility', done: record.mobilityCompleted },
    { label: 'Breathing', done: record.breathingCompleted },
  ];
  const completedCount = completionChecks.filter((c) => c.done).length;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Daily Tracking"
        subtitle="Editable daily operational record · Automatic local saving · Rest days supported"
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-md bg-[#1B211C] border border-[#344034] text-[#E5E8DF] hover:bg-[#263026] flex items-center justify-center cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              max={todayStr}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value && e.target.value <= todayStr) {
                  setSelectedDate(e.target.value);
                }
              }}
              className="min-h-[40px] px-3 rounded-md bg-[#1B211C] border border-[#344034] text-sm font-mono-tabular text-[#E5E8DF]"
            />
            <button
              type="button"
              disabled={selectedDate >= todayStr}
              onClick={() => {
                const next = addDays(selectedDate, 1);
                if (next <= todayStr) setSelectedDate(next);
              }}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-md bg-[#1B211C] border border-[#344034] text-[#E5E8DF] hover:bg-[#263026] disabled:opacity-40 flex items-center justify-center cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {selectedDate !== todayStr && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="min-h-[40px] px-3 rounded-md bg-[#687653] text-xs font-medium text-[#E5E8DF] cursor-pointer whitespace-nowrap"
              >
                Today
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: Editable Daily Form */}
        <div className="xl:col-span-2 space-y-5">
          {/* Summary & Rest Day Toggle */}
          <TacticalCard>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#2A332A]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#E5E8DF]">
                  {formatReadableDate(selectedDate)}
                </h2>
                <p className="text-xs text-[#858D80] mt-0.5">
                  Completion summary: {completedCount} of {completionChecks.length} items recorded
                  {record.updatedAt ? ` · Saved automatically` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  upsertDailyRecord(selectedDate, {
                    isRestDay: !record.isRestDay,
                    recoveryStatus: !record.isRestDay ? 'rest' : record.recoveryStatus,
                  })
                }
                className={`min-h-[42px] px-4 py-2 rounded-md border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  record.isRestDay
                    ? 'bg-[#C2B28A]/20 border-[#C2B28A] text-[#C2B28A]'
                    : 'bg-[#1B211C] border-[#344034] text-[#E5E8DF] hover:border-[#C2B28A]/60'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{record.isRestDay ? 'Rest Day Active' : 'Mark as Rest Day'}</span>
              </button>
            </div>

            {/* Completion indicators */}
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {completionChecks.map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1.5 ${
                    item.done ? 'text-[#8CA477]' : 'text-[#858D80]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {item.label}
                </span>
              ))}
            </div>
          </TacticalCard>

          {/* Training & Sports Practiced */}
          <TacticalCard>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#2A332A]">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#E5E8DF]">
                  Training &amp; Disciplines
                </h3>
                <p className="text-xs text-[#858D80]">
                  Sessions logged in Training Log auto-link here, or check disciplines manually.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('training');
                  requestOpenSessionModal(true);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-md bg-[#687653] hover:bg-[#778760] text-xs font-medium text-[#E5E8DF] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Detailed Session</span>
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <label className="flex items-center gap-3 min-h-[40px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={record.trainingCompleted || sessionsForDay.length > 0}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, { trainingCompleted: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#687653]"
                />
                <span className="text-sm font-medium text-[#E5E8DF]">
                  Training completed on this day
                </span>
              </label>

              <div>
                <FieldLabel>Sports &amp; Activities Practiced</FieldLabel>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activeSports.map((sp) => {
                    const checked =
                      record.sportsPracticed.includes(sp.id) ||
                      sessionsForDay.some((s) => s.sportId === sp.id);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => handleToggleSport(sp.id)}
                        className={`min-h-[42px] px-3 py-2 rounded-md border text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#687653]/25 border-[#8CA477] text-[#E5E8DF]'
                            : 'bg-[#111512] border-[#2A332A] text-[#858D80] hover:text-[#E5E8DF]'
                        }`}
                      >
                        <span className="truncate">{sp.name}</span>
                        {checked && <Check className="w-3.5 h-3.5 text-[#8CA477] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {sessionsForDay.length > 0 && (
                <div className="pt-3 border-t border-[#2A332A]">
                  <div className="text-xs font-medium text-[#A3B18A] mb-2">
                    Logged Sessions for {selectedDate}
                  </div>
                  <div className="space-y-1.5">
                    {sessionsForDay.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-xs bg-[#1B211C] border border-[#2A332A] rounded-md px-3 py-2"
                      >
                        <span className="text-[#E5E8DF] font-medium">
                          {s.sportName} · {s.sessionName}
                        </span>
                        <span className="font-mono-tabular text-[#858D80]">
                          {s.durationMinutes} min · RPE {s.rpe}/10
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TacticalCard>

          {/* Steps, Calories & Habits */}
          <TacticalCard>
            <h3 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
              Activity, Nutrition &amp; Habits
            </h3>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="daily-steps">Daily Steps (Manual)</FieldLabel>
                <input
                  id="daily-steps"
                  type="number"
                  min={0}
                  max={250000}
                  placeholder="e.g. 9500"
                  value={record.steps ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                    upsertDailyRecord(selectedDate, { steps: val });
                  }}
                  className={inputClassName}
                />
                <p className="mt-1 text-xs text-[#858D80]">
                  Goal: {data.settings.dailyStepGoal.toLocaleString()} steps
                </p>
              </div>

              <div>
                <FieldLabel htmlFor="daily-cal-manual">
                  Calories Consumed ({caloriesInfo.source === 'meals' ? 'Auto from Meals' : 'Manual Entry'})
                </FieldLabel>
                {caloriesInfo.source === 'meals' ? (
                  <div className="min-h-[42px] px-3 py-2 rounded-md bg-[#1B211C] border border-[#2F3A2F] flex items-center justify-between text-sm">
                    <span className="font-mono-tabular text-[#E5E8DF] font-semibold">
                      {caloriesInfo.total?.toLocaleString()} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSection('nutrition')}
                      className="text-xs text-[#A3B18A] hover:underline cursor-pointer"
                    >
                      Edit {caloriesInfo.mealCount} meal{caloriesInfo.mealCount === 1 ? '' : 's'}
                    </button>
                  </div>
                ) : (
                  <input
                    id="daily-cal-manual"
                    type="number"
                    min={0}
                    max={25000}
                    placeholder="Enter total kcal or log meals"
                    value={record.caloriesManualTotal ?? ''}
                    onChange={(e) => {
                      const val =
                        e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                      upsertDailyRecord(selectedDate, { caloriesManualTotal: val });
                    }}
                    className={inputClassName}
                  />
                )}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#2A332A] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-3 min-h-[44px] px-3 rounded-md bg-[#1B211C] border border-[#2A332A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={record.mobilityCompleted}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, { mobilityCompleted: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#687653]"
                />
                <span className="text-sm text-[#E5E8DF]">Mobility completed</span>
              </label>

              <label className="flex items-center gap-3 min-h-[44px] px-3 rounded-md bg-[#1B211C] border border-[#2A332A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={record.breathingCompleted}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, { breathingCompleted: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#687653]"
                />
                <span className="text-sm text-[#E5E8DF]">Breathing exercises completed</span>
              </label>
            </div>
          </TacticalCard>

          {/* Recovery & Sleep */}
          <TacticalCard>
            <h3 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
              Sleep, Readiness &amp; Daily Notes
            </h3>

            {(record.shoulderPain ?? 0) >= 4 && (
              <div className="mt-3 p-3 rounded-md bg-[#B96D63]/15 border border-[#B96D63]/50 flex items-center gap-2.5 text-xs text-[#E5E8DF]">
                <AlertTriangle className="w-4 h-4 text-[#B96D63] shrink-0" />
                <span>
                  Pain warning ({record.shoulderPain}/10): Do not train through joint pain. Prioritize rest or pain-free recovery.
                </span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <FieldLabel htmlFor="daily-sleep-dur">Sleep Duration (hours)</FieldLabel>
                <input
                  id="daily-sleep-dur"
                  type="number"
                  min={0}
                  max={24}
                  step={0.5}
                  placeholder="e.g. 7.5"
                  value={record.sleepDuration ?? ''}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, {
                      sleepDuration:
                        e.target.value === ''
                          ? null
                          : Math.min(24, Math.max(0, Number(e.target.value))),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="daily-sleep-qual">Sleep Quality (1–10)</FieldLabel>
                <input
                  id="daily-sleep-qual"
                  type="number"
                  min={1}
                  max={10}
                  placeholder="1–10"
                  value={record.sleepQuality ?? ''}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, {
                      sleepQuality:
                        e.target.value === ''
                          ? null
                          : Math.min(10, Math.max(1, Number(e.target.value))),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="daily-rec-status">Recovery Status</FieldLabel>
                <select
                  id="daily-rec-status"
                  value={record.recoveryStatus}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, {
                      recoveryStatus: e.target.value as RecoveryStatus,
                    })
                  }
                  className={inputClassName}
                >
                  {RECOVERY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="daily-energy">Energy Level (1–10)</FieldLabel>
                <input
                  id="daily-energy"
                  type="number"
                  min={1}
                  max={10}
                  placeholder="1–10"
                  value={record.energyLevel ?? ''}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, {
                      energyLevel:
                        e.target.value === ''
                          ? null
                          : Math.min(10, Math.max(1, Number(e.target.value))),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="daily-fatigue">Fatigue Level (1–10)</FieldLabel>
                <input
                  id="daily-fatigue"
                  type="number"
                  min={1}
                  max={10}
                  placeholder="1–10"
                  value={record.fatigueLevel ?? ''}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, {
                      fatigueLevel:
                        e.target.value === ''
                          ? null
                          : Math.min(10, Math.max(1, Number(e.target.value))),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="daily-shoulder-pain">Shoulder Pain (0–10)</FieldLabel>
                <input
                  id="daily-shoulder-pain"
                  type="number"
                  min={0}
                  max={10}
                  placeholder="0–10"
                  value={record.shoulderPain ?? ''}
                  onChange={(e) =>
                    upsertDailyRecord(selectedDate, {
                      shoulderPain:
                        e.target.value === ''
                          ? null
                          : Math.min(10, Math.max(0, Number(e.target.value))),
                    })
                  }
                  className={inputClassName}
                />
              </div>
            </div>

            <div className="mt-4">
              <FieldLabel htmlFor="daily-notes">Daily Notes</FieldLabel>
              <textarea
                id="daily-notes"
                rows={3}
                placeholder="Observations on energy, execution, soreness, or adjustments..."
                value={record.notes}
                onChange={(e) => upsertDailyRecord(selectedDate, { notes: e.target.value })}
                className={`${inputClassName} min-h-[84px]`}
              />
            </div>
          </TacticalCard>
        </div>

        {/* Right Column: Calendar View & History */}
        <div className="space-y-5">
          <TacticalCard>
            <div className="flex items-center justify-between pb-3 border-b border-[#2A332A]">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#A3B18A]" />
                <h3 className="font-display text-lg font-semibold text-[#E5E8DF]">
                  {formatMonthYear(calYear, calMonth)}
                </h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="min-h-[36px] min-w-[36px] rounded-md bg-[#1B211C] border border-[#2A332A] flex items-center justify-center text-[#E5E8DF] cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="min-h-[36px] min-w-[36px] rounded-md bg-[#1B211C] border border-[#2A332A] flex items-center justify-center text-[#E5E8DF] cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] text-[#858D80] mb-1">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <div key={i} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((dateCell, idx) => {
                if (!dateCell) {
                  return <div key={`empty-${idx}`} className="aspect-square" />;
                }
                const status = getOverallDayStatus(
                  dateCell,
                  data,
                  sessionsByDate,
                  earliestDate
                );
                const isSelected = dateCell === selectedDate;
                const isFuture = dateCell > todayStr;
                const dayNum = Number(dateCell.slice(8, 10));

                let bgClass = 'bg-[#1B211C] text-[#858D80] border-[#2A332A]';
                if (status === 'completed') {
                  bgClass = 'bg-[#687653]/40 text-[#E5E8DF] border-[#8CA477]';
                } else if (status === 'rest') {
                  bgClass = 'bg-[#C2B28A]/20 text-[#C2B28A] border-[#C2B28A]/50';
                } else if (status === 'missed') {
                  bgClass = 'bg-[#B96D63]/20 text-[#E5E8DF] border-[#B96D63]/60';
                }

                return (
                  <button
                    key={dateCell}
                    type="button"
                    disabled={isFuture}
                    onClick={() => setSelectedDate(dateCell)}
                    className={`aspect-square rounded-md border text-xs font-mono-tabular flex items-center justify-center transition-colors ${bgClass} ${
                      isSelected ? 'ring-2 ring-[#E5E8DF]' : ''
                    } ${isFuture ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer hover:border-[#A3B18A]'}`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#2A332A] flex flex-wrap gap-3 text-[11px] text-[#858D80]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#687653] border border-[#8CA477]" />
                Active
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#C2B28A]/40 border border-[#C2B28A]" />
                Rest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#B96D63]/40 border border-[#B96D63]" />
                Missed
              </span>
            </div>
          </TacticalCard>

          {/* Daily History */}
          <TacticalCard>
            <h3 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
              Recent Daily History
            </h3>
            {historyList.length === 0 ? (
              <p className="mt-3 text-xs text-[#858D80]">
                No historical daily records yet. Editing today&apos;s metrics creates your first entry.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-[#2A332A]">
                {historyList.map((d) => {
                  const r = data.dailyRecords[d];
                  const sessCount = (sessionsByDate.get(d) || []).length;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={`w-full py-2.5 px-2 text-left flex items-center justify-between gap-2 rounded hover:bg-[#1B211C] transition-colors cursor-pointer ${
                        d === selectedDate ? 'bg-[#1B211C]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono-tabular text-xs font-medium text-[#E5E8DF]">
                          {d}
                        </div>
                        <div className="text-[11px] text-[#858D80] truncate">
                          {r?.isRestDay
                            ? 'Rest Day'
                            : sessCount > 0
                              ? `${sessCount} session${sessCount === 1 ? '' : 's'}`
                              : r?.trainingCompleted
                                ? 'Training marked'
                                : 'Check-in'}
                          {r?.steps ? ` · ${r.steps.toLocaleString()} steps` : ''}
                        </div>
                      </div>
                      <span className="text-xs text-[#A3B18A] shrink-0">Edit</span>
                    </button>
                  );
                })}
              </div>
            )}
          </TacticalCard>
        </div>
      </div>
    </div>
  );
};
