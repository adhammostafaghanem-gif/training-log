import React, { useMemo, useState } from 'react';
import { Archive, Plus, RotateCcw } from 'lucide-react';
import { useAthlete } from '../../context/AthleteContext';
import { SportCategory, SportTemplateType } from '../../types/athlete';
import { WEEKDAY_SHORT, formatMinutesAsHours } from '../../utils/date';
import { calculateSportStreak, getSessionsByDateMap } from '../../utils/streaks';
import {
  FieldLabel,
  PrimaryButton,
  SectionHeader,
  TacticalCard,
  inputClassName,
} from '../ui/TacticalPrimitives';

const COLOR_SWATCHES = [
  '#A3B18A',
  '#8CA477',
  '#C2B28A',
  '#C2A36B',
  '#687653',
  '#95A78D',
  '#B5A67E',
  '#B96D63',
];

export const SportsActivitiesView: React.FC = () => {
  const { data, addSport, updateSport, setActiveSection, requestOpenSessionModal } =
    useAthlete();

  const [showAddForm, setShowAddForm] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<SportCategory>('custom');
  const [newTemplate, setNewTemplate] = useState<SportTemplateType>('general');
  const [newScheduledDays, setNewScheduledDays] = useState<number[]>([1, 3, 5]);
  const [newColor, setNewColor] = useState('#A3B18A');
  const [newDesc, setNewDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  const sessionsByDate = useMemo(
    () => getSessionsByDateMap(data.trainingSessions),
    [data.trainingSessions]
  );

  const sportTotals = useMemo(() => {
    const map = new Map<string, { sessions: number; minutes: number }>();
    for (const s of data.trainingSessions) {
      const curr = map.get(s.sportId) ?? { sessions: 0, minutes: 0 };
      curr.sessions += 1;
      curr.minutes += s.durationMinutes;
      map.set(s.sportId, curr);
    }
    return map;
  }, [data.trainingSessions]);

  const toggleWeekday = (sportId: string, day: number, currentDays: number[]) => {
    const next = currentDays.includes(day)
      ? currentDays.filter((d) => d !== day)
      : [...currentDays, day].sort((a, b) => a - b);
    updateSport(sportId, { scheduledDays: next });
  };

  const handleCreateSport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setError('Enter a name for the sport or activity.');
      return;
    }
    addSport({
      name: newName.trim(),
      category: newCategory,
      templateType: newTemplate,
      scheduledDays: newScheduledDays,
      restDays: [...data.settings.scheduledRestDays],
      color: newColor,
      description: newDesc.trim(),
    });
    setNewName('');
    setNewDesc('');
    setError(null);
    setShowAddForm(false);
  };

  const visibleSports = data.sports.filter((s) => (showArchived ? true : !s.archived));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Sports & Activities"
        subtitle="Configure training disciplines, weekly schedules for sport streaks, or add new activities"
        action={
          <div className="flex items-center gap-2">
            <PrimaryButton
              variant="secondary"
              onClick={() => setShowArchived((v) => !v)}
            >
              <span>{showArchived ? 'Hide Archived' : 'Show Archived'}</span>
            </PrimaryButton>
            <PrimaryButton onClick={() => setShowAddForm((v) => !v)}>
              <Plus className="w-4 h-4" />
              <span>Add Sport / Activity</span>
            </PrimaryButton>
          </div>
        }
      />

      {showAddForm && (
        <TacticalCard>
          <h2 className="font-display text-lg font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Add Custom Sport or Activity
          </h2>
          {error && (
            <p className="mt-3 text-xs text-[#B96D63]">{error}</p>
          )}
          <form onSubmit={handleCreateSport} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <FieldLabel htmlFor="sp-name">Name</FieldLabel>
                <input
                  id="sp-name"
                  type="text"
                  required
                  placeholder="e.g. Wrestling, Swimming, Rucking"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="sp-cat">Category</FieldLabel>
                <select
                  id="sp-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as SportCategory)}
                  className={inputClassName}
                >
                  <option value="combat">Combat</option>
                  <option value="endurance">Endurance</option>
                  <option value="strength">Strength</option>
                  <option value="mobility">Mobility</option>
                  <option value="recovery">Recovery</option>
                  <option value="activity">Daily Activity</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="sp-tpl">Session Form Template</FieldLabel>
                <select
                  id="sp-tpl"
                  value={newTemplate}
                  onChange={(e) => setNewTemplate(e.target.value as SportTemplateType)}
                  className={inputClassName}
                >
                  <option value="general">General / Conditioning</option>
                  <option value="boxing">Combat Rounds (Boxing)</option>
                  <option value="kickboxing">Combat Striking (Kickboxing)</option>
                  <option value="judo">Grappling (Judo)</option>
                  <option value="running">Distance &amp; Pace (Running)</option>
                  <option value="gym">Sets &amp; Reps (Gym)</option>
                  <option value="mobility">Joint Mobility</option>
                </select>
              </div>
            </div>

            <div>
              <FieldLabel>Scheduled Training Days</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {WEEKDAY_SHORT.map((label, idx) => {
                  const selected = newScheduledDays.includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        setNewScheduledDays((prev) =>
                          prev.includes(idx)
                            ? prev.filter((d) => d !== idx)
                            : [...prev, idx].sort((a, b) => a - b)
                        )
                      }
                      className={`min-h-[40px] px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                        selected
                          ? 'bg-[#687653] border-[#8CA477] text-[#E5E8DF]'
                          : 'bg-[#111512] border-[#2A332A] text-[#858D80]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="sp-desc">Description (optional)</FieldLabel>
                <input
                  id="sp-desc"
                  type="text"
                  placeholder="Primary focus or equipment notes..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel>Indicator Color</FieldLabel>
                <div className="flex items-center gap-2 pt-1">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewColor(hex)}
                      className={`w-7 h-7 rounded-md cursor-pointer ${
                        newColor === hex ? 'ring-2 ring-[#E5E8DF]' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <PrimaryButton
                type="button"
                variant="secondary"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </PrimaryButton>
              <PrimaryButton type="submit">Create Activity</PrimaryButton>
            </div>
          </form>
        </TacticalCard>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleSports.map((sp) => {
          const streak = calculateSportStreak(sp, data, sessionsByDate);
          const totals = sportTotals.get(sp.id) ?? { sessions: 0, minutes: 0 };

          return (
            <TacticalCard
              key={sp.id}
              className={sp.archived ? 'opacity-60' : ''}
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2A332A]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: sp.color }}
                    />
                    <h3 className="font-display text-xl font-bold text-[#E5E8DF] truncate">
                      {sp.name}
                    </h3>
                  </div>
                  <p className="text-xs text-[#858D80] mt-1">
                    {sp.category} · {totals.sessions} sessions ·{' '}
                    {formatMinutesAsHours(totals.minutes)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!sp.archived && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('training');
                        requestOpenSessionModal(true);
                      }}
                      className="min-h-[36px] px-2.5 py-1 rounded bg-[#687653] text-xs font-medium text-[#E5E8DF] cursor-pointer"
                    >
                      Log
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateSport(sp.id, { archived: !sp.archived })}
                    className="min-h-[36px] min-w-[36px] rounded bg-[#1B211C] border border-[#344034] flex items-center justify-center text-[#858D80] hover:text-[#E5E8DF] cursor-pointer"
                    title={sp.archived ? 'Restore sport' : 'Archive sport'}
                    aria-label={sp.archived ? `Restore ${sp.name}` : `Archive ${sp.name}`}
                  >
                    {sp.archived ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {sp.description && (
                <p className="mt-3 text-xs text-[#858D80]">{sp.description}</p>
              )}

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-[#858D80] mb-2">
                  <span>Scheduled Days (missed scheduled day breaks streak)</span>
                  <span className="font-mono-tabular text-[#A3B18A]">
                    Streak: {streak.currentStreak}d (Best {streak.longestStreak}d)
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 0].map((dayNum) => {
                    const active = sp.scheduledDays.includes(dayNum);
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => toggleWeekday(sp.id, dayNum, sp.scheduledDays)}
                        className={`min-h-[36px] rounded border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#687653]/35 border-[#8CA477] text-[#E5E8DF]'
                            : 'bg-[#111512] border-[#2A332A] text-[#858D80] hover:text-[#E5E8DF]'
                        }`}
                      >
                        {WEEKDAY_SHORT[dayNum]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </TacticalCard>
          );
        })}
      </div>
    </div>
  );
};
