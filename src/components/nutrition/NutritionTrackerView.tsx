import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Target, Trash2, Utensils } from 'lucide-react';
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
import { MealCategory, MealEntry } from '../../types/athlete';
import { formatShortDate, getRecentDates, getTodayStr } from '../../utils/date';
import { getDayEffectiveCalories } from '../../utils/analytics';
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

const MEAL_CATEGORIES: { value: MealCategory; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'custom', label: 'Custom Meal' },
];

export const NutritionTrackerView: React.FC = () => {
  const { data, addMealEntry, updateMealEntry, deleteMealEntry, updateSettings } =
    useAthlete();

  const todayStr = getTodayStr();
  const [activeDate, setActiveDate] = useState(todayStr);

  // Meal Form State
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [mealType, setMealType] = useState<MealCategory>('breakfast');
  const [customLabel, setCustomLabel] = useState('');
  const [mealName, setMealName] = useState('');
  const [caloriesInput, setCaloriesInput] = useState('');
  const [mealNotes, setMealNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Target edit
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(data.settings.dailyCalorieGoal));

  const mealsForDate = useMemo(
    () =>
      data.mealEntries
        .filter((m) => m.date === activeDate)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [data.mealEntries, activeDate]
  );

  const dayEnteredMealTotal = useMemo(
    () => mealsForDate.reduce((acc, m) => acc + m.calories, 0),
    [mealsForDate]
  );

  const remainingCalories = data.settings.dailyCalorieGoal - dayEnteredMealTotal;

  const stats = useMemo(() => {
    const last7 = getRecentDates(7, todayStr)
      .map((d) => getDayEffectiveCalories(d, data).total)
      .filter((v): v is number => v !== null && v > 0);
    const weeklyAvg =
      last7.length > 0
        ? Math.round(last7.reduce((a, b) => a + b, 0) / last7.length)
        : 0;

    const last30Dates = getRecentDates(30, todayStr);
    const monthlyTrend = last30Dates.map((d) => ({
      date: d,
      label: formatShortDate(d),
      calories: getDayEffectiveCalories(d, data).total ?? 0,
    }));

    const loggedDates = Array.from(
      new Set(data.mealEntries.map((m) => m.date))
    ).sort((a, b) => b.localeCompare(a));

    return { weeklyAvg, monthlyTrend, loggedDates };
  }, [data, todayStr]);

  const resetForm = () => {
    setEditingMealId(null);
    setMealType('breakfast');
    setCustomLabel('');
    setMealName('');
    setCaloriesInput('');
    setMealNotes('');
    setFormError(null);
  };

  const handleSaveMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDate || activeDate > todayStr) {
      setFormError('Date cannot be in the future.');
      return;
    }
    if (!mealName.trim()) {
      setFormError('Enter a meal description.');
      return;
    }
    const cal = Number(caloriesInput);
    if (caloriesInput.trim() === '' || !Number.isFinite(cal) || cal < 0 || cal > 15000) {
      setFormError('Enter manually measured calories between 0 and 15,000.');
      return;
    }
    if (editingMealId) {
      updateMealEntry(editingMealId, {
        date: activeDate,
        mealType,
        customLabel: mealType === 'custom' ? customLabel.trim() : undefined,
        name: mealName.trim(),
        calories: Math.round(cal),
        notes: mealNotes.trim(),
      });
    } else {
      addMealEntry({
        date: activeDate,
        mealType,
        customLabel: mealType === 'custom' ? customLabel.trim() : undefined,
        name: mealName.trim(),
        calories: Math.round(cal),
        notes: mealNotes.trim(),
      });
    }
    resetForm();
  };

  const startEditMeal = (meal: MealEntry) => {
    setEditingMealId(meal.id);
    setMealType(meal.mealType);
    setCustomLabel(meal.customLabel ?? '');
    setMealName(meal.name);
    setCaloriesInput(String(meal.calories));
    setMealNotes(meal.notes);
    setFormError(null);
  };

  const handleSaveGoal = () => {
    const val = Number(goalInput);
    if (!Number.isFinite(val) || val < 500 || val > 15000) return;
    updateSettings({ dailyCalorieGoal: Math.round(val) });
    setEditingGoal(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Nutrition Tracker"
        subtitle="Manual meal calorie logging · Calculated totals strictly derived from your entered values"
        action={
          <div className="flex items-center gap-2">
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
            {editingGoal ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={500}
                  max={15000}
                  step={50}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="w-24 min-h-[40px] px-2.5 rounded-md bg-[#1B211C] border border-[#344034] text-sm font-mono-tabular text-[#E5E8DF]"
                />
                <PrimaryButton onClick={handleSaveGoal}>Save</PrimaryButton>
              </div>
            ) : (
              <PrimaryButton variant="secondary" onClick={() => setEditingGoal(true)}>
                <Target className="w-4 h-4" />
                <span>Target: {data.settings.dailyCalorieGoal.toLocaleString()} kcal</span>
              </PrimaryButton>
            )}
          </div>
        }
      />

      {/* Calculated Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="Calculated Daily Total"
          value={`${dayEnteredMealTotal.toLocaleString()} kcal`}
          detail={`Sum of ${mealsForDate.length} entered meal${mealsForDate.length === 1 ? '' : 's'} (${activeDate})`}
          tone="sand"
          icon={Utensils}
        />
        <StatTile
          label="Remaining vs Target"
          value={`${remainingCalories >= 0 ? remainingCalories.toLocaleString() : `+${Math.abs(remainingCalories).toLocaleString()} over`} kcal`}
          detail={`Target: ${data.settings.dailyCalorieGoal.toLocaleString()} kcal`}
          tone={remainingCalories < -300 ? 'warning' : 'success'}
          icon={Target}
        />
        <StatTile
          label="7-Day Average"
          value={stats.weeklyAvg > 0 ? `${stats.weeklyAvg.toLocaleString()} kcal` : '—'}
          detail="Calculated across logged days"
        />
        <StatTile
          label="Meal Entries Logged"
          value={data.mealEntries.length}
          detail={`Across ${stats.loggedDates.length} day${stats.loggedDates.length === 1 ? '' : 's'}`}
        />
      </div>

      {/* Add / Edit Meal + Meal Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            {editingMealId ? 'Edit Meal Entry' : 'Add Meal Entry'}
          </h2>
          {formError && <p className="mt-3 text-xs text-[#B96D63]">{formError}</p>}

          <form onSubmit={handleSaveMeal} className="mt-4 space-y-3.5">
            <div>
              <FieldLabel htmlFor="meal-type">Meal Slot</FieldLabel>
              <select
                id="meal-type"
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealCategory)}
                className={inputClassName}
              >
                {MEAL_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {mealType === 'custom' && (
              <div>
                <FieldLabel htmlFor="meal-custom-label">Custom Meal Label</FieldLabel>
                <input
                  id="meal-custom-label"
                  type="text"
                  placeholder="e.g. Pre-Training, Post-Sparring"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  className={inputClassName}
                />
              </div>
            )}

            <div>
              <FieldLabel htmlFor="meal-name">Meal Description</FieldLabel>
              <input
                id="meal-name"
                type="text"
                required
                placeholder="e.g. Eggs, oats & berries"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel htmlFor="meal-cals">User-Entered Calories (kcal)</FieldLabel>
              <input
                id="meal-cals"
                type="number"
                required
                min={0}
                max={15000}
                placeholder="e.g. 620"
                value={caloriesInput}
                onChange={(e) => setCaloriesInput(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel htmlFor="meal-notes">Notes (optional)</FieldLabel>
              <input
                id="meal-notes"
                type="text"
                placeholder="Hydration, timing, macros..."
                value={mealNotes}
                onChange={(e) => setMealNotes(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              {editingMealId && (
                <PrimaryButton type="button" variant="secondary" onClick={resetForm}>
                  Cancel
                </PrimaryButton>
              )}
              <PrimaryButton type="submit" className="flex-1">
                <Plus className="w-4 h-4" />
                <span>{editingMealId ? 'Update Meal' : 'Add Meal'}</span>
              </PrimaryButton>
            </div>
          </form>
        </TacticalCard>

        <TacticalCard className="lg:col-span-2">
          <div className="flex items-center justify-between pb-3 border-b border-[#2A332A]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E5E8DF]">
                Meals for {activeDate}
              </h2>
              <p className="text-xs text-[#858D80]">
                User-entered meal calories summed into daily total ({dayEnteredMealTotal.toLocaleString()} kcal)
              </p>
            </div>
          </div>

          {mealsForDate.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Utensils}
                title={`No meals logged for ${activeDate}`}
                description="Enter your breakfast, lunch, dinner, snacks, or custom meals manually on the left."
              />
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[#2A332A]">
              {mealsForDate.map((meal) => {
                const slotTitle =
                  meal.mealType === 'custom'
                    ? meal.customLabel || 'Custom'
                    : MEAL_CATEGORIES.find((c) => c.value === meal.mealType)?.label ??
                      meal.mealType;
                return (
                  <div
                    key={meal.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#A3B18A] font-medium">
                        {slotTitle}
                        {meal.notes ? ` · ${meal.notes}` : ''}
                      </div>
                      <div className="text-sm font-medium text-[#E5E8DF] truncate">
                        {meal.name}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-tabular text-sm font-semibold text-[#C2B28A]">
                        {meal.calories.toLocaleString()} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditMeal(meal)}
                        className="min-h-[36px] min-w-[36px] rounded bg-[#1B211C] border border-[#2A332A] flex items-center justify-center text-[#858D80] hover:text-[#E5E8DF] cursor-pointer"
                        aria-label={`Edit ${meal.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMealEntry(meal.id)}
                        className="min-h-[36px] min-w-[36px] rounded bg-[#1B211C] border border-[#2A332A] flex items-center justify-center text-[#B96D63] hover:bg-[#B96D63]/15 cursor-pointer"
                        aria-label={`Delete ${meal.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TacticalCard>
      </div>

      {/* Monthly Calorie Trend + Daily History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TacticalCard className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] mb-1">
            30-Day Calorie Trend
          </h2>
          <p className="text-xs text-[#858D80] mb-4">
            Daily totals compared against {data.settings.dailyCalorieGoal.toLocaleString()} kcal target
          </p>
          {stats.monthlyTrend.every((d) => d.calories === 0) ? (
            <EmptyState
              icon={Utensils}
              title="No 30-day calorie trend yet"
              description="Log meals across multiple days to monitor your monthly caloric consistency."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyTrend}>
                  <CartesianGrid stroke="#2A332A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#858D80" fontSize={10} tickLine={false} />
                  <YAxis stroke="#858D80" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: unknown) => [
                      `${Number(val).toLocaleString()} kcal`,
                      'Calculated Total',
                    ]}
                  />
                  <ReferenceLine
                    y={data.settings.dailyCalorieGoal}
                    stroke="#C2A36B"
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="calories" fill="#C2B28A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TacticalCard>

        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Daily Nutrition History
          </h2>
          {stats.loggedDates.length === 0 ? (
            <p className="mt-4 text-xs text-[#858D80]">No nutrition history recorded yet.</p>
          ) : (
            <div className="mt-2 max-h-60 overflow-y-auto divide-y divide-[#2A332A]">
              {stats.loggedDates.map((d) => {
                const eff = getDayEffectiveCalories(d, data);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setActiveDate(d)}
                    className={`w-full py-2.5 px-2 flex items-center justify-between text-left text-sm rounded hover:bg-[#1B211C] cursor-pointer ${
                      d === activeDate ? 'bg-[#1B211C]' : ''
                    }`}
                  >
                    <div>
                      <div className="font-mono-tabular text-xs text-[#E5E8DF]">{d}</div>
                      <div className="text-[11px] text-[#858D80]">
                        {eff.mealCount} meal{eff.mealCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-[#C2B28A]">
                      {(eff.total ?? 0).toLocaleString()} kcal
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </TacticalCard>
      </div>
    </div>
  );
};
