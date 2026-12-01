import React, { useMemo, useState } from 'react';
import { Award, Check, Footprints, Target, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAthlete } from '../../context/AthleteContext';
import { addDays, formatShortDate, getRecentDates, getTodayStr } from '../../utils/date';
import {
  EmptyState,
  FieldLabel,
  PrimaryButton,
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

export const StepsTrackerView: React.FC = () => {
  const { data, upsertDailyRecord, updateSettings } = useAthlete();
  const todayStr = getTodayStr();

  const [entryDate, setEntryDate] = useState(todayStr);
  const [stepsInput, setStepsInput] = useState<string>(() => {
    const existing = data.dailyRecords[todayStr]?.steps;
    return existing !== null && existing !== undefined ? String(existing) : '';
  });
  const [goalEditing, setGoalEditing] = useState(false);
  const [goalInput, setGoalInput] = useState(String(data.settings.dailyStepGoal));
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDateSwitch = (nextDate: string) => {
    setEntryDate(nextDate);
    const existing = data.dailyRecords[nextDate]?.steps;
    setStepsInput(existing !== null && existing !== undefined ? String(existing) : '');
    setError(null);
  };

  const handleSaveSteps = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryDate || entryDate > todayStr) {
      setError('Cannot log steps for future dates.');
      return;
    }
    const num = Number(stepsInput);
    if (stepsInput.trim() === '' || !Number.isFinite(num) || num < 0 || num > 250000) {
      setError('Enter a valid step count between 0 and 250,000.');
      return;
    }
    upsertDailyRecord(entryDate, { steps: Math.round(num) });
    setError(null);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleSaveGoal = () => {
    const num = Number(goalInput);
    if (!Number.isFinite(num) || num < 500 || num > 100000) return;
    updateSettings({ dailyStepGoal: Math.round(num) });
    setGoalEditing(false);
  };

  const stats = useMemo(() => {
    const recordsWithSteps = Object.values(data.dailyRecords).filter(
      (r) => r.steps !== null && r.date <= todayStr
    );

    const last7Dates = getRecentDates(7, todayStr);
    const last7Values = last7Dates
      .map((d) => data.dailyRecords[d]?.steps)
      .filter((v): v is number => v !== null && v !== undefined);
    const weeklyAvg =
      last7Values.length > 0
        ? Math.round(last7Values.reduce((a, b) => a + b, 0) / last7Values.length)
        : 0;

    const last30Dates = getRecentDates(30, todayStr);
    const last30Values = last30Dates
      .map((d) => data.dailyRecords[d]?.steps)
      .filter((v): v is number => v !== null && v !== undefined);
    const monthlyAvg =
      last30Values.length > 0
        ? Math.round(last30Values.reduce((a, b) => a + b, 0) / last30Values.length)
        : 0;

    let highestDay: { date: string; steps: number } | null = null;
    for (const r of recordsWithSteps) {
      if (r.steps !== null && (!highestDay || r.steps > highestDay.steps)) {
        highestDay = { date: r.date, steps: r.steps };
      }
    }

    const todaySteps = data.dailyRecords[todayStr]?.steps ?? 0;
    const goalCompletionPct =
      data.settings.dailyStepGoal > 0
        ? Math.round((todaySteps / data.settings.dailyStepGoal) * 100)
        : 0;

    const dailyChart = getRecentDates(14, todayStr).map((d) => ({
      date: d,
      label: formatShortDate(d),
      steps: data.dailyRecords[d]?.steps ?? 0,
    }));

    // Weekly averages across last 4 weeks
    const weeklyChart: { week: string; average: number }[] = [];
    for (let w = 3; w >= 0; w--) {
      const end = addDays(todayStr, -w * 7);
      const dates = getRecentDates(7, end);
      const vals = dates
        .map((d) => data.dailyRecords[d]?.steps)
        .filter((v): v is number => v !== null && v !== undefined);
      const avg = vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
      weeklyChart.push({ week: formatShortDate(dates[0]), average: avg });
    }

    const history = recordsWithSteps.sort((a, b) => b.date.localeCompare(a.date));

    return {
      weeklyAvg,
      monthlyAvg,
      highestDay,
      todaySteps,
      goalCompletionPct,
      dailyChart,
      weeklyChart,
      history,
    };
  }, [data.dailyRecords, data.settings.dailyStepGoal, todayStr]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Steps Tracker"
        subtitle="Manual daily step logging and movement consistency analysis"
        action={
          goalEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={500}
                max={100000}
                step={500}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="w-28 min-h-[38px] px-2.5 rounded-md bg-[#1B211C] border border-[#344034] text-sm font-mono-tabular text-[#E5E8DF]"
              />
              <PrimaryButton onClick={handleSaveGoal}>Save Goal</PrimaryButton>
            </div>
          ) : (
            <PrimaryButton variant="secondary" onClick={() => setGoalEditing(true)}>
              <Target className="w-4 h-4" />
              <span>Goal: {data.settings.dailyStepGoal.toLocaleString()}</span>
            </PrimaryButton>
          )
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="Today Goal Completion"
          value={`${stats.goalCompletionPct}%`}
          detail={`${stats.todaySteps.toLocaleString()} / ${data.settings.dailyStepGoal.toLocaleString()}`}
          tone={stats.goalCompletionPct >= 100 ? 'success' : 'default'}
          icon={Target}
        />
        <StatTile
          label="7-Day Average"
          value={stats.weeklyAvg > 0 ? stats.weeklyAvg.toLocaleString() : '—'}
          detail="Mean of logged days (7d)"
          icon={Footprints}
        />
        <StatTile
          label="30-Day Average"
          value={stats.monthlyAvg > 0 ? stats.monthlyAvg.toLocaleString() : '—'}
          detail="Mean of logged days (30d)"
          icon={TrendingUp}
        />
        <StatTile
          label="Highest Day"
          value={stats.highestDay ? stats.highestDay.steps.toLocaleString() : '—'}
          detail={stats.highestDay ? `Recorded ${stats.highestDay.date}` : 'No step history'}
          tone="sand"
          icon={Award}
        />
      </div>

      {/* Entry Form + Daily Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Log Daily Steps
          </h2>
          {error && <p className="mt-3 text-xs text-[#B96D63]">{error}</p>}
          <form onSubmit={handleSaveSteps} className="mt-4 space-y-4">
            <div>
              <FieldLabel htmlFor="steps-date">Date</FieldLabel>
              <input
                id="steps-date"
                type="date"
                max={todayStr}
                value={entryDate}
                onChange={(e) => handleDateSwitch(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel htmlFor="steps-count">Total Steps (Manual Entry)</FieldLabel>
              <input
                id="steps-count"
                type="number"
                min={0}
                max={250000}
                placeholder="e.g. 10450"
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <PrimaryButton type="submit" className="w-full">
                {savedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save Steps</span>
                )}
              </PrimaryButton>
            </div>
          </form>
        </TacticalCard>

        <TacticalCard className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] mb-1">
            Daily Steps (Last 14 Days)
          </h2>
          <p className="text-xs text-[#858D80] mb-4">
            Dashed line indicates your {data.settings.dailyStepGoal.toLocaleString()} step daily goal
          </p>
          {stats.history.length === 0 ? (
            <EmptyState
              icon={Footprints}
              title="No steps recorded yet"
              description="Enter your step count for today or any past date to visualize your movement volume."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.dailyChart}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: unknown) => [Number(val).toLocaleString(), 'Steps']}
                  />
                  <ReferenceLine
                    y={data.settings.dailyStepGoal}
                    stroke="#C2B28A"
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="steps" fill="#8CA477" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>
      </div>

      {/* Weekly Chart + History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] mb-1">
            Weekly Average Steps (4 Weeks)
          </h2>
          <p className="text-xs text-[#858D80] mb-4">7-day rolling block averages</p>
          {stats.history.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="Insufficient weekly data"
              description="Weekly step averages will populate once you record daily step entries."
            />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.weeklyChart}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: unknown) => [Number(val).toLocaleString(), 'Daily Avg']}
                  />
                  <Bar dataKey="average" fill="#687653" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>

        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Steps History
          </h2>
          {stats.history.length === 0 ? (
            <p className="mt-4 text-xs text-[#858D80]">No historical step entries found.</p>
          ) : (
            <div className="mt-2 max-h-60 overflow-y-auto divide-y divide-[#2A332A]">
              {stats.history.map((rec) => {
                const pct = Math.round(
                  ((rec.steps ?? 0) / data.settings.dailyStepGoal) * 100
                );
                return (
                  <div
                    key={rec.date}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <span className="font-mono-tabular text-[#E5E8DF]">{rec.date}</span>
                      <span className="ml-2 text-xs text-[#858D80]">{pct}% of goal</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular font-semibold text-[#A3B18A]">
                        {(rec.steps ?? 0).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDateSwitch(rec.date)}
                        className="text-xs text-[#858D80] hover:text-[#E5E8DF] cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TacticalCard>
      </div>
    </div>
  );
};
