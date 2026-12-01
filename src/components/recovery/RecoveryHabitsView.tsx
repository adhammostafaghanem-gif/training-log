import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, HeartPulse, Moon, Wind } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAthlete } from '../../context/AthleteContext';
import { DailyRecord, RecoveryStatus } from '../../types/athlete';
import { formatShortDate, getRecentDates, getTodayStr } from '../../utils/date';
import {
  EmptyState,
  FieldLabel,
  SectionHeader,
  StatTile,
  TacticalCard,
  inputClassName,
} from '../ui/TacticalPrimitives';

const TOOLTIP_STYLE = {
  backgroundColor: '#1B211C',
  border: '1px solid #344034',
  borderRadius: '6px',
  color: '#E5E8DF',
  fontSize: '12px',
};

export const RecoveryHabitsView: React.FC = () => {
  const { data, upsertDailyRecord } = useAthlete();
  const todayStr = getTodayStr();
  const [activeDate, setActiveDate] = useState(todayStr);

  const rec: DailyRecord = data.dailyRecords[activeDate] ?? {
    date: activeDate,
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

  const recoveryStats = useMemo(() => {
    const last14 = getRecentDates(14, todayStr);
    const chartData = last14.map((d) => {
      const r = data.dailyRecords[d];
      return {
        date: d,
        label: formatShortDate(d),
        sleep: r?.sleepDuration ?? null,
        energy: r?.energyLevel ?? null,
        fatigue: r?.fatigueLevel ?? null,
        shoulderPain: r?.shoulderPain ?? null,
      };
    });

    const sleepVals = chartData
      .map((d) => d.sleep)
      .filter((v): v is number => v !== null);
    const avgSleep =
      sleepVals.length > 0
        ? (sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length).toFixed(1)
        : '—';

    const last30 = getRecentDates(30, todayStr);
    let restDays30 = 0;
    let mobility30 = 0;
    let breathing30 = 0;
    for (const d of last30) {
      const r = data.dailyRecords[d];
      if (r?.isRestDay) restDays30++;
      if (r?.mobilityCompleted) mobility30++;
      if (r?.breathingCompleted) breathing30++;
    }

    const painIncidents = Object.values(data.dailyRecords)
      .filter((r) => (r.shoulderPain ?? 0) >= 4)
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      chartData,
      hasChartData: chartData.some((d) => d.sleep !== null || d.energy !== null || d.fatigue !== null),
      avgSleep,
      restDays30,
      mobility30,
      breathing30,
      painIncidents,
    };
  }, [data.dailyRecords, todayStr]);

  const shoulderPain = rec.shoulderPain ?? 0;
  const soreness = rec.muscleSoreness ?? 0;
  const fatigue = rec.fatigueLevel ?? 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Recovery & Habits"
        subtitle="Sleep, nervous system readiness, joint pain monitoring, mobility, and breathing discipline"
        action={
          <input
            type="date"
            max={todayStr}
            value={activeDate}
            onChange={(e) => {
              if (e.target.value && e.target.value <= todayStr) {
                setActiveDate(e.target.value);
              }
            }}
            className="min-h-[40px] px-3 rounded-md bg-[#1B211C] border border-[#344034] text-sm font-mono-tabular text-[#E5E8DF]"
          />
        }
      />

      {/* Explicit Pain Warning Banner */}
      {(shoulderPain >= 3 || soreness >= 8 || fatigue >= 8) && (
        <div
          className={`rounded-lg p-4 border flex items-start gap-3 ${
            shoulderPain >= 5
              ? 'bg-[#B96D63]/20 border-[#B96D63]'
              : 'bg-[#C2A36B]/15 border-[#C2A36B]/70'
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              shoulderPain >= 5 ? 'text-[#B96D63]' : 'text-[#C2A36B]'
            }`}
          />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#E5E8DF]">
              {shoulderPain >= 5
                ? `Joint Pain Alert: Shoulder Pain ${shoulderPain}/10`
                : 'Elevated Strain / Recovery Advisory'}
            </h2>
            <p className="text-xs text-[#E5E8DF]/90 leading-relaxed">
              Do not train through sharp or escalating joint pain. Substitute high-load striking,
              grappling, or overhead lifting with rest, gentle pain-free range of motion, breathing
              work, or clinical evaluation. Long-term athletic evolution depends on protecting tissue
              integrity.
            </p>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="14-Day Avg Sleep"
          value={recoveryStats.avgSleep === '—' ? '—' : `${recoveryStats.avgSleep}h`}
          detail="Mean logged sleep duration"
          icon={Moon}
        />
        <StatTile
          label="Mobility Sessions (30d)"
          value={recoveryStats.mobility30}
          detail="Completed mobility days"
          tone="success"
          icon={HeartPulse}
        />
        <StatTile
          label="Breathing Sessions (30d)"
          value={recoveryStats.breathing30}
          detail="Down-regulation & nasal drills"
          icon={Wind}
        />
        <StatTile
          label="Logged Rest Days (30d)"
          value={recoveryStats.restDays30}
          detail="Intentional recovery days"
          tone="sand"
        />
      </div>

      {/* Recovery Entry Form + Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TacticalCard className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#2A332A]">
            <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
              Check-In ({activeDate})
            </h2>
            <button
              type="button"
              onClick={() =>
                upsertDailyRecord(activeDate, {
                  isRestDay: !rec.isRestDay,
                  recoveryStatus: !rec.isRestDay ? 'rest' : rec.recoveryStatus,
                })
              }
              className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer ${
                rec.isRestDay
                  ? 'bg-[#C2B28A]/25 border-[#C2B28A] text-[#C2B28A]'
                  : 'bg-[#111512] border-[#344034] text-[#858D80]'
              }`}
            >
              {rec.isRestDay ? 'Rest Day: ON' : 'Mark Rest Day'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="rec-sleep-dur">Sleep (hours)</FieldLabel>
              <input
                id="rec-sleep-dur"
                type="number"
                min={0}
                max={24}
                step={0.5}
                value={rec.sleepDuration ?? ''}
                onChange={(e) =>
                  upsertDailyRecord(activeDate, {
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
              <FieldLabel htmlFor="rec-sleep-qual">Sleep Quality (1–10)</FieldLabel>
              <input
                id="rec-sleep-qual"
                type="number"
                min={1}
                max={10}
                value={rec.sleepQuality ?? ''}
                onChange={(e) =>
                  upsertDailyRecord(activeDate, {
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
              <FieldLabel htmlFor="rec-energy">Energy (1–10)</FieldLabel>
              <input
                id="rec-energy"
                type="number"
                min={1}
                max={10}
                value={rec.energyLevel ?? ''}
                onChange={(e) =>
                  upsertDailyRecord(activeDate, {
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
              <FieldLabel htmlFor="rec-fatigue">Fatigue (1–10)</FieldLabel>
              <input
                id="rec-fatigue"
                type="number"
                min={1}
                max={10}
                value={rec.fatigueLevel ?? ''}
                onChange={(e) =>
                  upsertDailyRecord(activeDate, {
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
              <FieldLabel htmlFor="rec-soreness">Muscle Soreness (1–10)</FieldLabel>
              <input
                id="rec-soreness"
                type="number"
                min={1}
                max={10}
                value={rec.muscleSoreness ?? ''}
                onChange={(e) =>
                  upsertDailyRecord(activeDate, {
                    muscleSoreness:
                      e.target.value === ''
                        ? null
                        : Math.min(10, Math.max(1, Number(e.target.value))),
                  })
                }
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel htmlFor="rec-shoulder">Shoulder Pain (0–10)</FieldLabel>
              <input
                id="rec-shoulder"
                type="number"
                min={0}
                max={10}
                value={rec.shoulderPain ?? ''}
                onChange={(e) =>
                  upsertDailyRecord(activeDate, {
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

          <div>
            <FieldLabel htmlFor="rec-overall-status">Readiness Status</FieldLabel>
            <select
              id="rec-overall-status"
              value={rec.recoveryStatus}
              onChange={(e) =>
                upsertDailyRecord(activeDate, {
                  recoveryStatus: e.target.value as RecoveryStatus,
                })
              }
              className={inputClassName}
            >
              <option value="optimal">Optimal — Full Training</option>
              <option value="moderate">Moderate — Standard Load</option>
              <option value="fatigued">Fatigued — Reduce Volume</option>
              <option value="rest">Rest Day</option>
              <option value="injured">Injured / Pain Caution</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                upsertDailyRecord(activeDate, {
                  mobilityCompleted: !rec.mobilityCompleted,
                })
              }
              className={`min-h-[42px] px-3 rounded-md border text-xs font-medium flex items-center justify-between cursor-pointer ${
                rec.mobilityCompleted
                  ? 'bg-[#687653]/30 border-[#8CA477] text-[#E5E8DF]'
                  : 'bg-[#111512] border-[#2A332A] text-[#858D80]'
              }`}
            >
              <span>Mobility</span>
              {rec.mobilityCompleted && <Check className="w-3.5 h-3.5 text-[#8CA477]" />}
            </button>

            <button
              type="button"
              onClick={() =>
                upsertDailyRecord(activeDate, {
                  breathingCompleted: !rec.breathingCompleted,
                })
              }
              className={`min-h-[42px] px-3 rounded-md border text-xs font-medium flex items-center justify-between cursor-pointer ${
                rec.breathingCompleted
                  ? 'bg-[#687653]/30 border-[#8CA477] text-[#E5E8DF]'
                  : 'bg-[#111512] border-[#2A332A] text-[#858D80]'
              }`}
            >
              <span>Breathing</span>
              {rec.breathingCompleted && <Check className="w-3.5 h-3.5 text-[#8CA477]" />}
            </button>
          </div>

          <div>
            <FieldLabel htmlFor="rec-notes">Recovery Notes</FieldLabel>
            <textarea
              id="rec-notes"
              rows={3}
              placeholder="Joint feel, physio work, cold/heat exposure, sleep interruptions..."
              value={rec.recoveryNotes}
              onChange={(e) =>
                upsertDailyRecord(activeDate, { recoveryNotes: e.target.value })
              }
              className={`${inputClassName} min-h-[80px]`}
            />
          </div>
        </TacticalCard>

        {/* Right: Trends & Pain Log */}
        <div className="lg:col-span-2 space-y-5">
          <TacticalCard>
            <h2 className="font-display text-lg font-semibold text-[#E5E8DF] mb-1">
              Energy, Fatigue &amp; Sleep (14 Days)
            </h2>
            <p className="text-xs text-[#858D80] mb-4">
              Monitor balance between readiness (Energy / Sleep hours) and systemic Fatigue
            </p>
            {!recoveryStats.hasChartData ? (
              <EmptyState
                icon={HeartPulse}
                title="No recovery metrics logged yet"
                description="Log your sleep duration, energy, and fatigue levels to visualize recovery trends."
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={recoveryStats.chartData}>
                    <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                    <YAxis stroke="#858D80" fontSize={11} tickLine={false} domain={[0, 12]} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line
                      type="monotone"
                      dataKey="energy"
                      name="Energy (/10)"
                      stroke="#8CA477"
                      strokeWidth={2}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="fatigue"
                      name="Fatigue (/10)"
                      stroke="#C2A36B"
                      strokeWidth={2}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="sleep"
                      name="Sleep (hrs)"
                      stroke="#A3B18A"
                      strokeDasharray="4 4"
                      strokeWidth={2}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </TacticalCard>

          <TacticalCard>
            <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
              Joint Pain Log (Shoulder Pain ≥ 4/10)
            </h2>
            {recoveryStats.painIncidents.length === 0 ? (
              <p className="mt-3 text-xs text-[#858D80]">
                No elevated shoulder pain episodes recorded.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-[#2A332A]">
                {recoveryStats.painIncidents.map((item) => (
                  <div
                    key={item.date}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-mono-tabular text-[#E5E8DF]">{item.date}</span>
                      {item.recoveryNotes && (
                        <span className="ml-2 text-[#858D80]">{item.recoveryNotes}</span>
                      )}
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#B96D63]">
                      {item.shoulderPain}/10
                    </span>
                  </div>
                ))}
              </div>
            )}
          </TacticalCard>
        </div>
      </div>
    </div>
  );
};
