import React, { useMemo, useState } from 'react';
import { Award, BarChart3, Plus, Trash2, TrendingUp } from 'lucide-react';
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
import { PerformanceCategory } from '../../types/athlete';
import { formatShortDate, getTodayStr } from '../../utils/date';
import {
  EmptyState,
  FieldLabel,
  PrimaryButton,
  SectionHeader,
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

const CATEGORIES: { id: 'all' | PerformanceCategory; label: string }[] = [
  { id: 'all', label: 'All Tests' },
  { id: 'strength', label: 'Strength' },
  { id: 'running', label: 'Running' },
  { id: 'boxing', label: 'Boxing' },
  { id: 'judo', label: 'Judo' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'endurance', label: 'Endurance' },
  { id: 'custom', label: 'Custom' },
];

export const PerformanceAnalyticsView: React.FC = () => {
  const { data, addPerformanceTest, addPerformanceRecord, deletePerformanceRecord } =
    useAthlete();

  const todayStr = getTodayStr();
  const [selectedCategory, setSelectedCategory] = useState<'all' | PerformanceCategory>('all');
  const [selectedTestId, setSelectedTestId] = useState<string>(
    data.performanceTests[0]?.id ?? 'test-pushups'
  );

  // Log Record Form
  const [recordDate, setRecordDate] = useState(todayStr);
  const [recordValue, setRecordValue] = useState('');
  const [recordNotes, setRecordNotes] = useState('');
  const [recordError, setRecordError] = useState<string | null>(null);

  // New Custom Test Modal/Form
  const [showNewTestForm, setShowNewTestForm] = useState(false);
  const [testName, setTestName] = useState('');
  const [testCategory, setTestCategory] = useState<PerformanceCategory>('custom');
  const [testUnit, setTestUnit] = useState('reps');
  const [testHigherBetter, setTestHigherBetter] = useState(true);
  const [testDesc, setTestDesc] = useState('');

  const filteredTests = useMemo(
    () =>
      data.performanceTests.filter((t) =>
        selectedCategory === 'all' ? true : t.category === selectedCategory
      ),
    [data.performanceTests, selectedCategory]
  );

  const activeTest =
    data.performanceTests.find((t) => t.id === selectedTestId) ??
    filteredTests[0] ??
    data.performanceTests[0];

  const recordsForActiveTest = useMemo(() => {
    if (!activeTest) return [];
    return data.performanceRecords
      .filter((r) => r.testId === activeTest.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [data.performanceRecords, activeTest]);

  const activeTestSummary = useMemo(() => {
    if (!activeTest || recordsForActiveTest.length === 0) {
      return { latest: null, best: null, delta: null };
    }
    const latest = recordsForActiveTest[recordsForActiveTest.length - 1];
    const previous =
      recordsForActiveTest.length > 1
        ? recordsForActiveTest[recordsForActiveTest.length - 2]
        : null;
    const best = recordsForActiveTest.reduce((acc, r) =>
      activeTest.higherIsBetter
        ? r.value > acc.value
          ? r
          : acc
        : r.value < acc.value
          ? r
          : acc
    );
    const delta = previous ? Number((latest.value - previous.value).toFixed(2)) : null;
    return { latest, best, delta };
  }, [activeTest, recordsForActiveTest]);

  const chartData = useMemo(
    () =>
      recordsForActiveTest.map((r) => ({
        date: r.date,
        label: formatShortDate(r.date),
        value: r.value,
      })),
    [recordsForActiveTest]
  );

  // Derived Session Insights (strictly unit-separated: Gym PRs & Running PRs from Training Log)
  const gymLiftPrs = useMemo(() => {
    const map = new Map<string, { weight: number; reps: number; date: string }>();
    for (const s of data.trainingSessions) {
      if (s.details.kind === 'gym') {
        for (const ex of s.details.data.exercises) {
          const name = ex.exerciseName.trim();
          if (!name) continue;
          const prev = map.get(name);
          if (!prev || ex.weightKg > prev.weight) {
            map.set(name, { weight: ex.weightKg, reps: ex.reps, date: s.date });
          }
        }
      }
    }
    return Array.from(map.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 8);
  }, [data.trainingSessions]);

  const runningSummary = useMemo(() => {
    const runs = data.trainingSessions.filter((s) => s.details.kind === 'running');
    let totalDist = 0;
    let longestRun = 0;
    for (const r of runs) {
      if (r.details.kind === 'running') {
        totalDist += r.details.data.distanceKm;
        if (r.details.data.distanceKm > longestRun) longestRun = r.details.data.distanceKm;
      }
    }
    return { count: runs.length, totalDist: Number(totalDist.toFixed(1)), longestRun };
  }, [data.trainingSessions]);

  const judoSummary = useMemo(() => {
    const judoSessions = data.trainingSessions.filter((s) => s.sportId === 'judo');
    let totalUchikomi = 0;
    let totalRandori = 0;
    for (const s of judoSessions) {
      if (s.details.kind === 'judo') {
        totalUchikomi += s.details.data.uchikomiCount;
        totalRandori += s.details.data.randoriRounds;
      }
    }
    return { count: judoSessions.length, totalUchikomi, totalRandori };
  }, [data.trainingSessions]);

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTest) return;
    if (!recordDate || recordDate > todayStr) {
      setRecordError('Assessment date cannot be in the future.');
      return;
    }
    const num = Number(recordValue);
    if (recordValue.trim() === '' || !Number.isFinite(num)) {
      setRecordError('Enter a valid numeric measurement.');
      return;
    }
    addPerformanceRecord({
      testId: activeTest.id,
      date: recordDate,
      value: num,
      notes: recordNotes.trim(),
    });
    setRecordValue('');
    setRecordNotes('');
    setRecordError(null);
  };

  const handleCreateCustomTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName.trim() || !testUnit.trim()) return;
    const created = addPerformanceTest({
      name: testName.trim(),
      category: testCategory,
      unit: testUnit.trim(),
      higherIsBetter: testHigherBetter,
      description: testDesc.trim(),
    });
    setSelectedTestId(created.id);
    setSelectedCategory(testCategory);
    setTestName('');
    setTestDesc('');
    setShowNewTestForm(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Performance Analytics"
        subtitle="Standardized athletic benchmarks and historical comparisons in true units"
        action={
          <PrimaryButton onClick={() => setShowNewTestForm((v) => !v)}>
            <Plus className="w-4 h-4" />
            <span>Custom Test</span>
          </PrimaryButton>
        }
      />

      {showNewTestForm && (
        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Create Custom Performance Test
          </h2>
          <form onSubmit={handleCreateCustomTest} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="ct-name">Test Name</FieldLabel>
                <input
                  id="ct-name"
                  type="text"
                  required
                  placeholder="e.g. 2km Row Time, Weighted Dip 1RM"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel htmlFor="ct-cat">Category</FieldLabel>
                <select
                  id="ct-cat"
                  value={testCategory}
                  onChange={(e) => setTestCategory(e.target.value as PerformanceCategory)}
                  className={inputClassName}
                >
                  <option value="strength">Strength</option>
                  <option value="running">Running</option>
                  <option value="boxing">Boxing</option>
                  <option value="judo">Judo</option>
                  <option value="mobility">Mobility</option>
                  <option value="endurance">Endurance</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="ct-unit">Unit</FieldLabel>
                <input
                  id="ct-unit"
                  type="text"
                  required
                  placeholder="reps, kg, sec, min, /10"
                  value={testUnit}
                  onChange={(e) => setTestUnit(e.target.value)}
                  className={inputClassName}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <FieldLabel htmlFor="ct-desc">Protocol Description</FieldLabel>
                <input
                  id="ct-desc"
                  type="text"
                  placeholder="Standardization rules for repeatable testing..."
                  value={testDesc}
                  onChange={(e) => setTestDesc(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <label className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-md bg-[#111512] border border-[#2F3A2F] cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={testHigherBetter}
                  onChange={(e) => setTestHigherBetter(e.target.checked)}
                  className="w-4 h-4 accent-[#687653]"
                />
                <span>Higher value is better (uncheck for timed sprints/runs)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <PrimaryButton
                type="button"
                variant="secondary"
                onClick={() => setShowNewTestForm(false)}
              >
                Cancel
              </PrimaryButton>
              <PrimaryButton type="submit">Create Test</PrimaryButton>
            </div>
          </form>
        </TacticalCard>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#1B211C] border border-[#2A332A] p-1.5 rounded-lg">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setSelectedCategory(cat.id);
              const first = data.performanceTests.find((t) =>
                cat.id === 'all' ? true : t.category === cat.id
              );
              if (first) setSelectedTestId(first.id);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedCategory === cat.id
                ? 'bg-[#687653] text-[#E5E8DF]'
                : 'text-[#858D80] hover:text-[#E5E8DF]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Test Selector + Progression Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Test Selector & Log Assessment */}
        <div className="space-y-4">
          <TacticalCard>
            <FieldLabel htmlFor="select-perf-test">Select Benchmark Test</FieldLabel>
            <select
              id="select-perf-test"
              value={activeTest?.id ?? ''}
              onChange={(e) => setSelectedTestId(e.target.value)}
              className={inputClassName}
            >
              {filteredTests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.unit})
                </option>
              ))}
            </select>
            {activeTest?.description && (
              <p className="mt-2 text-xs text-[#858D80] leading-relaxed">
                {activeTest.description}
              </p>
            )}
          </TacticalCard>

          {activeTest && (
            <TacticalCard>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
                Record Assessment
              </h2>
              {recordError && <p className="mt-2 text-xs text-[#B96D63]">{recordError}</p>}
              <form onSubmit={handleAddRecord} className="mt-3 space-y-3">
                <div>
                  <FieldLabel htmlFor="prec-date">Date</FieldLabel>
                  <input
                    id="prec-date"
                    type="date"
                    max={todayStr}
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="prec-val">
                    Measured Result ({activeTest.unit})
                  </FieldLabel>
                  <input
                    id="prec-val"
                    type="number"
                    step="any"
                    required
                    placeholder={`Enter value in ${activeTest.unit}`}
                    value={recordValue}
                    onChange={(e) => setRecordValue(e.target.value)}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="prec-notes">Context / Notes</FieldLabel>
                  <input
                    id="prec-notes"
                    type="text"
                    placeholder="Conditions, cues, equipment..."
                    value={recordNotes}
                    onChange={(e) => setRecordNotes(e.target.value)}
                    className={inputClassName}
                  />
                </div>
                <PrimaryButton type="submit" className="w-full">
                  Log Result
                </PrimaryButton>
              </form>
            </TacticalCard>
          )}
        </div>

        {/* Right: Progression Chart & Historical Comparison */}
        <TacticalCard className="lg:col-span-2 space-y-5">
          {activeTest && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#2A332A]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#E5E8DF]">
                    {activeTest.name}
                  </h2>
                  <p className="text-xs text-[#858D80]">
                    Category: {activeTest.category} · Unit: {activeTest.unit} ·{' '}
                    {activeTest.higherIsBetter ? 'Higher is better' : 'Lower is better'}
                  </p>
                </div>

                {activeTestSummary.latest && (
                  <div className="flex items-center gap-4 text-xs font-mono-tabular">
                    <div>
                      <span className="text-[#858D80] block">Latest</span>
                      <span className="text-sm font-semibold text-[#E5E8DF]">
                        {activeTestSummary.latest.value} {activeTest.unit}
                      </span>
                    </div>
                    {activeTestSummary.best && (
                      <div>
                        <span className="text-[#858D80] block">Personal Best</span>
                        <span className="text-sm font-semibold text-[#8CA477]">
                          {activeTestSummary.best.value} {activeTest.unit}
                        </span>
                      </div>
                    )}
                    {activeTestSummary.delta !== null && (
                      <div>
                        <span className="text-[#858D80] block">vs Prev</span>
                        <span className="text-sm font-semibold text-[#C2B28A]">
                          {activeTestSummary.delta > 0 ? `+${activeTestSummary.delta}` : activeTestSummary.delta}{' '}
                          {activeTest.unit}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {chartData.length === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title={`No measurements for ${activeTest.name}`}
                  description="Record your first baseline test on the left to start tracking progression over time."
                />
              ) : (
                <>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="label" stroke="#858D80" fontSize={11} tickLine={false} />
                        <YAxis stroke="#858D80" fontSize={11} tickLine={false} />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(val: unknown) => [`${val} ${activeTest.unit}`, activeTest.name]}
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          stroke="#A3B18A"
                          strokeWidth={2}
                          dot={{ fill: '#A3B18A', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Historical Comparison Table */}
                  <div className="pt-3 border-t border-[#2A332A]">
                    <h3 className="text-xs font-semibold text-[#A3B18A] mb-2">
                      Historical Records ({recordsForActiveTest.length})
                    </h3>
                    <div className="divide-y divide-[#2A332A] max-h-52 overflow-y-auto">
                      {[...recordsForActiveTest].reverse().map((r) => (
                        <div
                          key={r.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono-tabular text-[#E5E8DF]">{r.date}</span>
                            {r.notes && (
                              <span className="ml-2 text-[#858D80] truncate">{r.notes}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono-tabular font-semibold text-[#A3B18A]">
                              {r.value} {activeTest.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => deletePerformanceRecord(r.id)}
                              className="text-[#B96D63] hover:underline cursor-pointer"
                              aria-label="Delete assessment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </TacticalCard>
      </div>

      {/* Discipline-Specific Session Aggregates (Never combined into arbitrary scores) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TacticalCard>
          <div className="flex items-center justify-between pb-2 border-b border-[#2A332A]">
            <h3 className="font-display text-lg font-semibold text-[#E5E8DF]">
              Gym Top Loads
            </h3>
            <Award className="w-4 h-4 text-[#C2B28A]" />
          </div>
          {gymLiftPrs.length === 0 ? (
            <p className="mt-3 text-xs text-[#858D80]">
              No gym exercises logged in Training Log yet.
            </p>
          ) : (
            <div className="mt-2 divide-y divide-[#2A332A]">
              {gymLiftPrs.map((lift) => (
                <div
                  key={lift.name}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#E5E8DF] truncate">{lift.name}</span>
                  <span className="font-mono-tabular text-[#C2B28A] shrink-0">
                    {lift.weight} {data.settings.units.weight} × {lift.reps} ({lift.date})
                  </span>
                </div>
              ))}
            </div>
          )}
        </TacticalCard>

        <TacticalCard>
          <div className="flex items-center justify-between pb-2 border-b border-[#2A332A]">
            <h3 className="font-display text-lg font-semibold text-[#E5E8DF]">
              Running Volume &amp; PR
            </h3>
            <TrendingUp className="w-4 h-4 text-[#A3B18A]" />
          </div>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#858D80]">Logged Runs</dt>
              <dd className="font-mono-tabular text-[#E5E8DF]">{runningSummary.count}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#858D80]">Cumulative Distance</dt>
              <dd className="font-mono-tabular text-[#E5E8DF]">
                {runningSummary.totalDist} {data.settings.units.distance}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#858D80]">Longest Single Run</dt>
              <dd className="font-mono-tabular text-[#8CA477]">
                {runningSummary.longestRun} {data.settings.units.distance}
              </dd>
            </div>
          </dl>
        </TacticalCard>

        <TacticalCard>
          <div className="flex items-center justify-between pb-2 border-b border-[#2A332A]">
            <h3 className="font-display text-lg font-semibold text-[#E5E8DF]">
              Judo Technical Volume
            </h3>
            <BarChart3 className="w-4 h-4 text-[#8CA477]" />
          </div>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#858D80]">Judo Sessions</dt>
              <dd className="font-mono-tabular text-[#E5E8DF]">{judoSummary.count}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#858D80]">Total Uchikomi Reps</dt>
              <dd className="font-mono-tabular text-[#E5E8DF]">
                {judoSummary.totalUchikomi.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#858D80]">Total Randori Rounds</dt>
              <dd className="font-mono-tabular text-[#8CA477]">{judoSummary.totalRandori}</dd>
            </div>
          </dl>
        </TacticalCard>
      </div>
    </div>
  );
};
