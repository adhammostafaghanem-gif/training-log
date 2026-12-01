import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Plus,
  Utensils,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAthlete } from '../../context/AthleteContext';
import { computeDashboardMetrics } from '../../utils/analytics';
import { formatMinutesAsHours, formatReadableDate } from '../../utils/date';
import { calculateOverallStreak } from '../../utils/streaks';
import {
  EmptyState,
  PrimaryButton,
  SectionHeader,
  StatTile,
  TacticalCard,
} from '../ui/TacticalPrimitives';

const TOOLTIP_STYLE = {
  backgroundColor: '#1B211C',
  border: '1px solid #344034',
  borderRadius: '6px',
  color: '#E5E8DF',
  fontSize: '12px',
};

export const DashboardView: React.FC = () => {
  const { data, setActiveSection, setSelectedDate, requestOpenSessionModal } = useAthlete();

  const metrics = useMemo(() => computeDashboardMetrics(data), [data]);
  const overallStreak = useMemo(() => calculateOverallStreak(data), [data]);

  const hasAnySessions = data.trainingSessions.length > 0;
  const hasAnySteps = metrics.dailyStepsChartData.some((d) => d.steps > 0);
  const hasAnyCalories = metrics.dailyCaloriesChartData.some((d) => d.calories > 0);
  const hasAnyConsistency = metrics.consistencyChartData.some((d) => d.active > 0 || d.rest > 0);

  const openLogSession = () => {
    setActiveSection('training');
    requestOpenSessionModal(true);
  };

  const openTodayCheckin = () => {
    setSelectedDate(metrics.todayStr);
    setActiveSection('daily');
  };

  const shoulderPain = metrics.todayRecord?.shoulderPain ?? 0;
  const fatigue = metrics.todayRecord?.fatigueLevel ?? 0;

  const recoveryLabel = !metrics.todayRecord
    ? 'No Record Today'
    : metrics.todayRecord.isRestDay
      ? 'Rest Day'
      : metrics.todayRecord.recoveryStatus === 'optimal'
        ? 'Optimal'
        : metrics.todayRecord.recoveryStatus === 'fatigued'
          ? 'Fatigued'
          : metrics.todayRecord.recoveryStatus === 'injured'
            ? 'Injured'
            : 'Moderate';

  const recoveryTone =
    shoulderPain >= 5 || metrics.todayRecord?.recoveryStatus === 'injured'
      ? 'danger'
      : fatigue >= 7 || metrics.todayRecord?.recoveryStatus === 'fatigued'
        ? 'warning'
        : metrics.todayRecord?.recoveryStatus === 'optimal'
          ? 'success'
          : 'sand';

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Command Center"
        subtitle={`${formatReadableDate(metrics.todayStr)} · Overview derived strictly from recorded logs`}
        action={
          <div className="flex items-center gap-2">
            <PrimaryButton variant="secondary" onClick={openTodayCheckin}>
              <CalendarCheck className="w-4 h-4" />
              <span>Daily Check-in</span>
            </PrimaryButton>
            <PrimaryButton onClick={openLogSession}>
              <Plus className="w-4 h-4" />
              <span>Log Session</span>
            </PrimaryButton>
          </div>
        }
      />

      {/* Pain / Fatigue Advisory */}
      {(shoulderPain >= 4 || fatigue >= 8) && (
        <div className="bg-[#B96D63]/15 border border-[#B96D63]/50 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B96D63] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#E5E8DF]">
                Recovery Caution Active
              </h2>
              <p className="text-xs text-[#E5E8DF]/80 mt-0.5">
                {shoulderPain >= 4
                  ? `Shoulder pain reported at ${shoulderPain}/10 today. Avoid overhead loading or heavy sparring; prioritize mobility, rest, or medical assessment.`
                  : `High fatigue logged (${fatigue}/10). Consider scaling intensity or taking a scheduled rest day.`}
              </p>
            </div>
          </div>
          <PrimaryButton variant="secondary" onClick={() => setActiveSection('recovery')}>
            Review Recovery
          </PrimaryButton>
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="Current Overall Streak"
          value={`${overallStreak.currentStreak}d`}
          detail={`Longest streak: ${overallStreak.longestStreak} days`}
          tone={overallStreak.currentStreak > 0 ? 'success' : 'default'}
          icon={Flame}
        />
        <StatTile
          label="Total Training Volume"
          value={formatMinutesAsHours(metrics.totalTrainingMinutes)}
          detail={`${metrics.totalSessions} total session${metrics.totalSessions === 1 ? '' : 's'}`}
          icon={Clock}
        />
        <StatTile
          label="Today Steps"
          value={
            metrics.todaySteps !== null ? metrics.todaySteps.toLocaleString() : '—'
          }
          detail={`Goal: ${data.settings.dailyStepGoal.toLocaleString()} steps`}
          tone={
            metrics.todaySteps !== null && metrics.todaySteps >= data.settings.dailyStepGoal
              ? 'success'
              : 'default'
          }
          icon={Footprints}
        />
        <StatTile
          label="Today Calories"
          value={
            metrics.todayCalories !== null
              ? `${metrics.todayCalories.toLocaleString()} kcal`
              : '—'
          }
          detail={
            metrics.todayCaloriesSource === 'meals'
              ? `Target: ${data.settings.dailyCalorieGoal.toLocaleString()} kcal (from meals)`
              : metrics.todayCaloriesSource === 'manual'
                ? `Target: ${data.settings.dailyCalorieGoal.toLocaleString()} kcal (manual)`
                : `Target: ${data.settings.dailyCalorieGoal.toLocaleString()} kcal`
          }
          tone="sand"
          icon={Utensils}
        />
      </div>

      {/* Today's Operations + Weekly Summary + Recovery */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Scheduled & Completed Activities */}
        <TacticalCard className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2A332A]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Today&apos;s Scheduled Activities
              </h2>
              <p className="text-xs text-[#858D80]">
                {metrics.todaySessionsCount} session{metrics.todaySessionsCount === 1 ? '' : 's'} logged today ·{' '}
                {formatMinutesAsHours(metrics.todayTrainingMinutes)} trained
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('sports')}
              className="text-xs text-[#A3B18A] hover:underline cursor-pointer whitespace-nowrap"
            >
              Manage Schedules
            </button>
          </div>

          {metrics.todayScheduledSports.length === 0 ? (
            <div className="py-6 text-sm text-[#858D80]">
              No sports scheduled for today&apos;s weekday. You can still log an unscheduled session or mark today as a rest day.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {metrics.todayScheduledSports.map((sp) => (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-[#1B211C] border border-[#2A332A]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: sp.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-[#E5E8DF] truncate">{sp.name}</span>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      sp.completed ? 'text-[#8CA477]' : 'text-[#858D80]'
                    }`}
                  >
                    {sp.completed ? 'Completed' : 'Scheduled'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Quick Habit Status Strip */}
          <div className="mt-4 pt-3 border-t border-[#2A332A] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#858D80]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  metrics.todayRecord?.mobilityCompleted ? 'text-[#8CA477]' : 'text-[#858D80]'
                }`}
              />
              Mobility: {metrics.todayRecord?.mobilityCompleted ? 'Done' : 'Pending'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  metrics.todayRecord?.breathingCompleted ? 'text-[#8CA477]' : 'text-[#858D80]'
                }`}
              />
              Breathing: {metrics.todayRecord?.breathingCompleted ? 'Done' : 'Pending'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <HeartPulse className="w-3.5 h-3.5 text-[#A3B18A]" />
              Sleep:{' '}
              {metrics.todayRecord?.sleepDuration !== null &&
              metrics.todayRecord?.sleepDuration !== undefined
                ? `${metrics.todayRecord.sleepDuration}h`
                : 'Not logged'}
            </span>
          </div>
        </TacticalCard>

        {/* Weekly Summary & Recovery Card */}
        <TacticalCard className="flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#2A332A]">
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                7-Day Summary
              </h2>
              <Activity className="w-4 h-4 text-[#A3B18A]" aria-hidden="true" />
            </div>

            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#858D80]">Weekly Duration</dt>
                <dd className="font-mono-tabular font-semibold text-[#E5E8DF]">
                  {formatMinutesAsHours(metrics.weeklyMinutes)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#858D80]">Weekly Sessions</dt>
                <dd className="font-mono-tabular font-semibold text-[#E5E8DF]">
                  {metrics.weeklySessions}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#858D80]">Active Days (7d)</dt>
                <dd className="font-mono-tabular font-semibold text-[#E5E8DF]">
                  {metrics.weeklyActiveDays} / 7
                </dd>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#2A332A]">
                <dt className="text-[#858D80]">Recovery Status</dt>
                <dd
                  className={`font-medium ${
                    recoveryTone === 'danger'
                      ? 'text-[#B96D63]'
                      : recoveryTone === 'warning'
                        ? 'text-[#C2A36B]'
                        : recoveryTone === 'success'
                          ? 'text-[#8CA477]'
                          : 'text-[#C2B28A]'
                  }`}
                >
                  {recoveryLabel}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={openTodayCheckin}
            className="w-full min-h-[40px] px-3 py-2 rounded-md bg-[#1B211C] hover:bg-[#273127] border border-[#344034] text-xs font-medium text-[#E5E8DF] transition-colors cursor-pointer"
          >
            Update Today&apos;s Recovery &amp; Metrics
          </button>
        </TacticalCard>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Weekly Training Duration */}
        <TacticalCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Weekly Training Duration
              </h2>
              <p className="text-xs text-[#858D80]">Minutes trained per day (last 7 days)</p>
            </div>
            <span className="font-mono-tabular text-xs text-[#A3B18A]">
              {metrics.weeklyMinutes} min total
            </span>
          </div>
          {!hasAnySessions ? (
            <EmptyState
              icon={Dumbbell}
              title="No training sessions yet"
              description="Log your first boxing, judo, running, or strength session to populate duration analytics."
              actionLabel="Log First Session"
              onAction={openLogSession}
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.weeklyChartData}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} unit="m" />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown) => [`${value} min`, 'Duration']}
                  />
                  <Bar dataKey="minutes" fill="#687653" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>

        {/* 2. Monthly Activity Frequency */}
        <TacticalCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Monthly Activity Frequency
              </h2>
              <p className="text-xs text-[#858D80]">Sessions logged per 7-day block (28 days)</p>
            </div>
          </div>
          {!hasAnySessions ? (
            <EmptyState
              icon={Activity}
              title="No monthly frequency data"
              description="Training frequency across 4-week rolling blocks appears automatically as you record sessions."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.monthlyFrequencyData}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="weekLabel" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown) => [`${value} sessions`, 'Sessions']}
                  />
                  <Bar dataKey="sessions" fill="#A3B18A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>

        {/* 3. Daily Steps */}
        <TacticalCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Daily Steps (14 Days)
              </h2>
              <p className="text-xs text-[#858D80]">
                Target: {data.settings.dailyStepGoal.toLocaleString()} steps/day
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('steps')}
              className="text-xs text-[#A3B18A] hover:underline cursor-pointer"
            >
              Steps Tracker
            </button>
          </div>
          {!hasAnySteps ? (
            <EmptyState
              icon={Footprints}
              title="No step entries recorded"
              description="Enter your daily step count manually to track movement volume and goal completion."
              actionLabel="Enter Steps"
              onAction={() => setActiveSection('steps')}
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.dailyStepsChartData}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown) => [
                      Number(value).toLocaleString(),
                      'Steps',
                    ]}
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

        {/* 4. Daily Calories */}
        <TacticalCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Daily Calories (14 Days)
              </h2>
              <p className="text-xs text-[#858D80]">
                Target: {data.settings.dailyCalorieGoal.toLocaleString()} kcal/day
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('nutrition')}
              className="text-xs text-[#A3B18A] hover:underline cursor-pointer"
            >
              Nutrition Log
            </button>
          </div>
          {!hasAnyCalories ? (
            <EmptyState
              icon={Utensils}
              title="No calorie entries recorded"
              description="Log meals manually in Nutrition Tracker to monitor daily intake against your target."
              actionLabel="Log Meals"
              onAction={() => setActiveSection('nutrition')}
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.dailyCaloriesChartData}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown) => [
                      `${Number(value).toLocaleString()} kcal`,
                      'Intake',
                    ]}
                  />
                  <ReferenceLine
                    y={data.settings.dailyCalorieGoal}
                    stroke="#C2A36B"
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="calories" fill="#C2B28A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>

        {/* 5. Sport Distribution */}
        <TacticalCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Training Distribution by Sport
              </h2>
              <p className="text-xs text-[#858D80]">Cumulative hours across all recorded sessions</p>
            </div>
          </div>
          {metrics.sportDistributionData.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="No sport breakdown yet"
              description="Once you log training sessions, your time allocation across disciplines will display here."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.sportDistributionData}
                      dataKey="minutes"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      stroke="#202920"
                      strokeWidth={2}
                    >
                      {metrics.sportDistributionData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(value: unknown) => [
                        formatMinutesAsHours(Number(value)),
                        'Duration',
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {metrics.sportDistributionData.slice(0, 6).map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1 border-b border-[#2A332A] last:border-b-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[#E5E8DF] truncate">{item.name}</span>
                    </div>
                    <span className="font-mono-tabular text-[#858D80] shrink-0">
                      {item.sessions}x · {formatMinutesAsHours(item.minutes)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TacticalCard>

        {/* 6. Training Consistency */}
        <TacticalCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Training Consistency (14 Days)
              </h2>
              <p className="text-xs text-[#858D80]">
                Active goal met vs scheduled rest days
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('streaks')}
              className="text-xs text-[#A3B18A] hover:underline cursor-pointer"
            >
              Full Calendar
            </button>
          </div>
          {!hasAnyConsistency ? (
            <EmptyState
              icon={Flame}
              title="No consistency history yet"
              description="Complete daily check-ins or training sessions to track your adherence pattern."
              actionLabel="Open Streaks"
              onAction={() => setActiveSection('streaks')}
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.consistencyChartData}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                  <YAxis hide domain={[0, 1]} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown, name: unknown) => [
                      Number(value) === 1 ? 'Yes' : 'No',
                      name === 'active' ? 'Goal Met' : 'Rest Day',
                    ]}
                  />
                  <Bar dataKey="active" stackId="a" fill="#8CA477" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="rest" stackId="a" fill="#C2B28A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>
      </div>
    </div>
  );
};
