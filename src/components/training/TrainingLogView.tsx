import React, { useEffect, useMemo, useState } from 'react';
import {
  Dumbbell,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAthlete } from '../../context/AthleteContext';
import {
  BoxingDetails,
  GeneralDetails,
  GymExerciseEntry,
  JudoDetails,
  KickboxingDetails,
  MobilityDetails,
  RunningDetails,
  SessionDetails,
  SportTemplateType,
  TrainingSession,
} from '../../types/athlete';
import { formatMinutesAsHours, formatReadableDate, getTodayStr } from '../../utils/date';
import {
  EmptyState,
  FieldLabel,
  PrimaryButton,
  SectionHeader,
  TacticalCard,
  inputClassName,
} from '../ui/TacticalPrimitives';

function createDefaultDetails(template: SportTemplateType): SessionDetails {
  switch (template) {
    case 'boxing':
      return {
        kind: 'boxing',
        data: {
          rounds: 8,
          roundDurationMin: 3,
          restDurationSec: 60,
          trainingType: 'Bag & Pad Work',
          technicalNotes: '',
        },
      };
    case 'kickboxing':
      return {
        kind: 'kickboxing',
        data: {
          rounds: 6,
          kickingDrills: '',
          technique: '',
          notes: '',
        },
      };
    case 'judo':
      return {
        kind: 'judo',
        data: {
          technicalPractice: '',
          uchikomiCount: 100,
          nageKomiCount: 20,
          randoriRounds: 4,
          notes: '',
        },
      };
    case 'running':
      return {
        kind: 'running',
        data: {
          distanceKm: 5,
          averagePace: '5:00',
          runningType: 'Aerobic Base',
        },
      };
    case 'gym':
      return {
        kind: 'gym',
        data: {
          exercises: [
            {
              id: `ex_${Date.now().toString(36)}`,
              exerciseName: 'Barbell Back Squat',
              sets: 4,
              reps: 6,
              weightKg: 80,
              restSeconds: 120,
              notes: '',
            },
          ],
        },
      };
    case 'mobility':
      return {
        kind: 'mobility',
        data: {
          bodyArea: 'Hips & Shoulders',
          exercises: ['90/90 Hip Switches', 'Thoracic Openers'],
          notes: '',
        },
      };
    default:
      return {
        kind: 'general',
        data: {
          focusArea: '',
          intensity: 'Moderate',
        },
      };
  }
}

export const TrainingLogView: React.FC = () => {
  const {
    data,
    addTrainingSession,
    updateTrainingSession,
    deleteTrainingSession,
    addCustomExercise,
    openSessionModalRequested,
    requestOpenSessionModal,
  } = useAthlete();

  const todayStr = getTodayStr();
  const activeSports = useMemo(
    () => data.sports.filter((s) => !s.archived),
    [data.sports]
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSportId, setFilterSportId] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // Form Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [date, setDate] = useState(todayStr);
  const [sportId, setSportId] = useState(activeSports[0]?.id ?? 'boxing');
  const [sessionName, setSessionName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [rpe, setRpe] = useState(7);
  const [notes, setNotes] = useState('');
  const [details, setDetails] = useState<SessionDetails>(() =>
    createDefaultDetails(activeSports[0]?.templateType ?? 'boxing')
  );
  const [newMobilityExercise, setNewMobilityExercise] = useState('');
  const [newCustomExerciseName, setNewCustomExerciseName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNewModal = (preselectSportId?: string) => {
    const targetId = preselectSportId || activeSports[0]?.id || 'boxing';
    const sp = data.sports.find((s) => s.id === targetId);
    setEditingId(null);
    setDate(todayStr);
    setSportId(targetId);
    setSessionName('');
    setDurationMinutes(60);
    setRpe(7);
    setNotes('');
    setDetails(createDefaultDetails(sp?.templateType ?? 'general'));
    setFormError(null);
    setModalOpen(true);
  };

  useEffect(() => {
    if (openSessionModalRequested) {
      openNewModal();
      requestOpenSessionModal(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSessionModalRequested]);

  const openEditModal = (sess: TrainingSession) => {
    setEditingId(sess.id);
    setDate(sess.date);
    setSportId(sess.sportId);
    setSessionName(sess.sessionName);
    setDurationMinutes(sess.durationMinutes);
    setRpe(sess.rpe);
    setNotes(sess.notes);
    setDetails(JSON.parse(JSON.stringify(sess.details)) as SessionDetails);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSportChange = (newSportId: string) => {
    setSportId(newSportId);
    const sp = data.sports.find((s) => s.id === newSportId);
    setDetails(createDefaultDetails(sp?.templateType ?? 'general'));
  };

  const handleRunningDistanceOrDurationChange = (
    nextDist: number,
    nextDur: number,
    currDetails: RunningDetails
  ) => {
    let computedPace = currDetails.averagePace;
    if (nextDist > 0 && nextDur > 0) {
      const paceDecimal = nextDur / nextDist;
      const mins = Math.floor(paceDecimal);
      const secs = Math.round((paceDecimal - mins) * 60);
      computedPace = `${mins}:${String(secs === 60 ? 59 : secs).padStart(2, '0')}`;
    }
    setDetails({
      kind: 'running',
      data: {
        ...currDetails,
        distanceKm: nextDist,
        averagePace: computedPace,
      },
    });
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || date > todayStr) {
      setFormError('Date cannot be in the future.');
      return;
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 1440) {
      setFormError('Duration must be between 1 and 1440 minutes.');
      return;
    }
    if (!Number.isFinite(rpe) || rpe < 1 || rpe > 10) {
      setFormError('RPE must be between 1 and 10.');
      return;
    }
    const sp = data.sports.find((s) => s.id === sportId);
    const resolvedName = sessionName.trim() || `${sp?.name ?? 'Training'} Session`;

    if (details.kind === 'gym' && details.data.exercises.length === 0) {
      setFormError('Add at least one exercise to a Gym / Strength session.');
      return;
    }

    const payload = {
      date,
      sportId,
      sportName: sp?.name ?? 'Training',
      sessionName: resolvedName,
      durationMinutes: Math.round(durationMinutes),
      rpe: Math.round(rpe),
      notes: notes.trim(),
      details,
    };

    if (editingId) {
      updateTrainingSession(editingId, payload);
    } else {
      addTrainingSession(payload);
    }
    setModalOpen(false);
  };

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.trainingSessions
      .filter((s) => {
        if (filterSportId !== 'all' && s.sportId !== filterSportId) return false;
        if (filterDateFrom && s.date < filterDateFrom) return false;
        if (filterDateTo && s.date > filterDateTo) return false;
        if (q) {
          const hay = `${s.sessionName} ${s.sportName} ${s.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [data.trainingSessions, filterSportId, filterDateFrom, filterDateTo, searchQuery]);

  const totalFilteredMinutes = useMemo(
    () => filteredSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [filteredSessions]
  );

  const distanceUnit = data.settings.units.distance;
  const weightUnit = data.settings.units.weight;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Training Log"
        subtitle="Sport-specific session logging across combat, endurance, strength, and mobility"
        action={
          <PrimaryButton onClick={() => openNewModal()}>
            <Plus className="w-4 h-4" />
            <span>Add Session</span>
          </PrimaryButton>
        }
      />

      {/* Search & Filter Bar */}
      <TacticalCard>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <FieldLabel htmlFor="sess-search">Search Sessions</FieldLabel>
            <div className="relative">
              <Search className="w-4 h-4 text-[#858D80] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="sess-search"
                type="text"
                placeholder="Name, sport, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${inputClassName} pl-9`}
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="sess-filter-sport">Filter by Sport</FieldLabel>
            <select
              id="sess-filter-sport"
              value={filterSportId}
              onChange={(e) => setFilterSportId(e.target.value)}
              className={inputClassName}
            >
              <option value="all">All Sports ({data.trainingSessions.length})</option>
              {data.sports.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="sess-date-from">From Date</FieldLabel>
            <input
              id="sess-date-from"
              type="date"
              max={todayStr}
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <FieldLabel htmlFor="sess-date-to">To Date</FieldLabel>
            <input
              id="sess-date-to"
              type="date"
              max={todayStr}
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#2A332A] flex flex-wrap items-center justify-between gap-2 text-xs text-[#858D80]">
          <span>
            Showing <strong className="text-[#E5E8DF] font-mono-tabular">{filteredSessions.length}</strong>{' '}
            session{filteredSessions.length === 1 ? '' : 's'} · Total duration:{' '}
            <strong className="text-[#A3B18A] font-mono-tabular">
              {formatMinutesAsHours(totalFilteredMinutes)}
            </strong>{' '}
            ({totalFilteredMinutes} min)
          </span>
          {(searchQuery || filterSportId !== 'all' || filterDateFrom || filterDateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterSportId('all');
                setFilterDateFrom('');
                setFilterDateTo('');
              }}
              className="text-[#A3B18A] hover:underline cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      </TacticalCard>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title={
            data.trainingSessions.length === 0
              ? 'No training sessions logged yet'
              : 'No sessions match current filters'
          }
          description={
            data.trainingSessions.length === 0
              ? 'Start building your long-term athletic log by recording your first training session.'
              : 'Adjust your search query, sport filter, or date range.'
          }
          actionLabel={data.trainingSessions.length === 0 ? 'Add First Session' : undefined}
          onAction={data.trainingSessions.length === 0 ? () => openNewModal() : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((sess) => {
            const spColor =
              data.sports.find((s) => s.id === sess.sportId)?.color ?? '#A3B18A';

            return (
              <TacticalCard key={sess.id} className="hover:border-[#3E4C3E] transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#858D80]">
                      <span
                        className="w-2.5 h-2.5 rounded-xs inline-block"
                        style={{ backgroundColor: spColor }}
                      />
                      <span className="font-medium text-[#A3B18A]">{sess.sportName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{formatReadableDate(sess.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-[#E5E8DF]">
                        {sess.durationMinutes} min
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">RPE {sess.rpe}/10</span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#E5E8DF]">
                      {sess.sessionName}
                    </h3>

                    {/* Sport-Specific Summary Line */}
                    <div className="text-xs text-[#C2B28A] space-y-1">
                      {sess.details.kind === 'boxing' && (
                        <div>
                          {sess.details.data.rounds} rounds × {sess.details.data.roundDurationMin}m (rest{' '}
                          {sess.details.data.restDurationSec}s) · {sess.details.data.trainingType}
                          {sess.details.data.technicalNotes
                            ? ` · Tech: ${sess.details.data.technicalNotes}`
                            : ''}
                        </div>
                      )}
                      {sess.details.kind === 'kickboxing' && (
                        <div>
                          {sess.details.data.rounds} rounds
                          {sess.details.data.technique ? ` · Technique: ${sess.details.data.technique}` : ''}
                          {sess.details.data.kickingDrills
                            ? ` · Drills: ${sess.details.data.kickingDrills}`
                            : ''}
                        </div>
                      )}
                      {sess.details.kind === 'judo' && (
                        <div>
                          Uchikomi: {sess.details.data.uchikomiCount} · Nage-komi:{' '}
                          {sess.details.data.nageKomiCount} · Randori:{' '}
                          {sess.details.data.randoriRounds} rds
                          {sess.details.data.technicalPractice
                            ? ` · Focus: ${sess.details.data.technicalPractice}`
                            : ''}
                        </div>
                      )}
                      {sess.details.kind === 'running' && (
                        <div className="font-mono-tabular">
                          {sess.details.data.distanceKm} {distanceUnit} · Avg pace{' '}
                          {sess.details.data.averagePace}/{distanceUnit} ·{' '}
                          {sess.details.data.runningType}
                        </div>
                      )}
                      {sess.details.kind === 'gym' && (
                        <div className="space-y-0.5 text-[#E5E8DF]/85">
                          {sess.details.data.exercises.map((ex) => (
                            <div key={ex.id} className="font-mono-tabular">
                              {ex.exerciseName}: {ex.sets} × {ex.reps} @ {ex.weightKg}
                              {weightUnit} (rest {ex.restSeconds}s)
                            </div>
                          ))}
                        </div>
                      )}
                      {sess.details.kind === 'mobility' && (
                        <div>
                          Area: {sess.details.data.bodyArea}
                          {sess.details.data.exercises.length > 0
                            ? ` · ${sess.details.data.exercises.join(', ')}`
                            : ''}
                        </div>
                      )}
                      {sess.details.kind === 'general' && sess.details.data.focusArea && (
                        <div>
                          Focus: {sess.details.data.focusArea} · Intensity:{' '}
                          {sess.details.data.intensity}
                        </div>
                      )}
                    </div>

                    {sess.notes && (
                      <p className="text-xs text-[#858D80] leading-relaxed pt-1">{sess.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(sess)}
                      className="min-h-[38px] px-3 py-1.5 rounded-md bg-[#1B211C] hover:bg-[#273127] border border-[#344034] text-xs text-[#E5E8DF] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === sess.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteTrainingSession(sess.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-md bg-[#B96D63] text-[#111512] text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-md bg-[#1B211C] border border-[#344034] text-xs text-[#858D80] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(sess.id)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-md bg-[#1B211C] hover:bg-[#B96D63]/20 border border-[#344034] text-xs text-[#B96D63] inline-flex items-center gap-1 cursor-pointer"
                        aria-label={`Delete ${sess.sessionName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </TacticalCard>
            );
          })}
        </div>
      )}

      {/* Add / Edit Session Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-[#1B211C] border border-[#344034] rounded-xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#2A332A]">
              <h2 className="font-display text-xl font-bold text-[#E5E8DF]">
                {editingId ? 'Edit Training Session' : 'Log Training Session'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-[#858D80] hover:text-[#E5E8DF] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-md bg-[#B96D63]/20 border border-[#B96D63] text-xs text-[#E5E8DF]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveSession} className="space-y-4">
              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="form-date">Date</FieldLabel>
                  <input
                    id="form-date"
                    type="date"
                    required
                    max={todayStr}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="form-sport">Sport / Activity</FieldLabel>
                  <select
                    id="form-sport"
                    value={sportId}
                    onChange={(e) => handleSportChange(e.target.value)}
                    className={inputClassName}
                  >
                    {activeSports.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="form-name">Session Name</FieldLabel>
                  <input
                    id="form-name"
                    type="text"
                    placeholder="e.g. Evening Sparring Rounds / Threshold 5K / Upper Pull"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="form-dur">Duration (minutes)</FieldLabel>
                  <input
                    id="form-dur"
                    type="number"
                    required
                    min={1}
                    max={1440}
                    value={durationMinutes}
                    onChange={(e) => {
                      const nextDur = Number(e.target.value);
                      setDurationMinutes(nextDur);
                      if (details.kind === 'running') {
                        handleRunningDistanceOrDurationChange(
                          details.data.distanceKm,
                          nextDur,
                          details.data
                        );
                      }
                    }}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="form-rpe">RPE (1–10 Effort)</FieldLabel>
                  <input
                    id="form-rpe"
                    type="number"
                    required
                    min={1}
                    max={10}
                    value={rpe}
                    onChange={(e) => setRpe(Number(e.target.value))}
                    className={inputClassName}
                  />
                </div>
              </div>

              {/* Dynamic Sport-Specific Fields */}
              <div className="pt-4 border-t border-[#2A332A] space-y-4">
                <h3 className="text-xs font-semibold text-[#A3B18A] tracking-wide">
                  Sport-Specific Metrics
                </h3>

                {/* BOXING */}
                {details.kind === 'boxing' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Rounds</FieldLabel>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={details.data.rounds}
                        onChange={(e) =>
                          setDetails({
                            kind: 'boxing',
                            data: { ...(details.data as BoxingDetails), rounds: Number(e.target.value) },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Round Duration (min)</FieldLabel>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        step={0.5}
                        value={details.data.roundDurationMin}
                        onChange={(e) =>
                          setDetails({
                            kind: 'boxing',
                            data: {
                              ...(details.data as BoxingDetails),
                              roundDurationMin: Number(e.target.value),
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Rest Duration (sec)</FieldLabel>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={details.data.restDurationSec}
                        onChange={(e) =>
                          setDetails({
                            kind: 'boxing',
                            data: {
                              ...(details.data as BoxingDetails),
                              restDurationSec: Number(e.target.value),
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Training Type</FieldLabel>
                      <select
                        value={details.data.trainingType}
                        onChange={(e) =>
                          setDetails({
                            kind: 'boxing',
                            data: {
                              ...(details.data as BoxingDetails),
                              trainingType: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      >
                        <option value="Shadowboxing">Shadowboxing</option>
                        <option value="Heavy Bag">Heavy Bag</option>
                        <option value="Bag & Pad Work">Bag &amp; Pad Work</option>
                        <option value="Technical Sparring">Technical Sparring</option>
                        <option value="Full Sparring">Full Sparring</option>
                        <option value="Footwork & Defense">Footwork &amp; Defense</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel>Technical Notes</FieldLabel>
                      <input
                        type="text"
                        placeholder="Jab exit angle, head movement, guard discipline..."
                        value={details.data.technicalNotes}
                        onChange={(e) =>
                          setDetails({
                            kind: 'boxing',
                            data: {
                              ...(details.data as BoxingDetails),
                              technicalNotes: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                  </div>
                )}

                {/* KICKBOXING */}
                {details.kind === 'kickboxing' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Rounds</FieldLabel>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={details.data.rounds}
                        onChange={(e) =>
                          setDetails({
                            kind: 'kickboxing',
                            data: {
                              ...(details.data as KickboxingDetails),
                              rounds: Number(e.target.value),
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Technique Focus</FieldLabel>
                      <input
                        type="text"
                        placeholder="Low kick setups, teep timing, check-return..."
                        value={details.data.technique}
                        onChange={(e) =>
                          setDetails({
                            kind: 'kickboxing',
                            data: {
                              ...(details.data as KickboxingDetails),
                              technique: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel>Kicking Drills</FieldLabel>
                      <input
                        type="text"
                        placeholder="100 switch kicks, Dutch 3-piece to low kick..."
                        value={details.data.kickingDrills}
                        onChange={(e) =>
                          setDetails({
                            kind: 'kickboxing',
                            data: {
                              ...(details.data as KickboxingDetails),
                              kickingDrills: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                  </div>
                )}

                {/* JUDO */}
                {details.kind === 'judo' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <FieldLabel>Technical Practice</FieldLabel>
                      <input
                        type="text"
                        placeholder="e.g. Seoi-nage, O-soto-gari combinations, gripping..."
                        value={details.data.technicalPractice}
                        onChange={(e) =>
                          setDetails({
                            kind: 'judo',
                            data: {
                              ...(details.data as JudoDetails),
                              technicalPractice: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Uchikomi (reps)</FieldLabel>
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        value={details.data.uchikomiCount}
                        onChange={(e) =>
                          setDetails({
                            kind: 'judo',
                            data: {
                              ...(details.data as JudoDetails),
                              uchikomiCount: Number(e.target.value),
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Nage-komi (throws)</FieldLabel>
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        value={details.data.nageKomiCount}
                        onChange={(e) =>
                          setDetails({
                            kind: 'judo',
                            data: {
                              ...(details.data as JudoDetails),
                              nageKomiCount: Number(e.target.value),
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Randori Rounds</FieldLabel>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={details.data.randoriRounds}
                        onChange={(e) =>
                          setDetails({
                            kind: 'judo',
                            data: {
                              ...(details.data as JudoDetails),
                              randoriRounds: Number(e.target.value),
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                  </div>
                )}

                {/* RUNNING */}
                {details.kind === 'running' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <FieldLabel>Distance ({distanceUnit})</FieldLabel>
                      <input
                        type="number"
                        min={0.1}
                        max={300}
                        step={0.1}
                        value={details.data.distanceKm}
                        onChange={(e) =>
                          handleRunningDistanceOrDurationChange(
                            Number(e.target.value),
                            durationMinutes,
                            details.data
                          )
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Average Pace (min/{distanceUnit})</FieldLabel>
                      <input
                        type="text"
                        placeholder="4:55"
                        value={details.data.averagePace}
                        onChange={(e) =>
                          setDetails({
                            kind: 'running',
                            data: {
                              ...(details.data as RunningDetails),
                              averagePace: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Running Type</FieldLabel>
                      <select
                        value={details.data.runningType}
                        onChange={(e) =>
                          setDetails({
                            kind: 'running',
                            data: {
                              ...(details.data as RunningDetails),
                              runningType: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      >
                        <option value="Aerobic Base">Aerobic Base</option>
                        <option value="Tempo Run">Tempo Run</option>
                        <option value="Intervals / Track">Intervals / Track</option>
                        <option value="Long Run">Long Run</option>
                        <option value="Recovery Jog">Recovery Jog</option>
                        <option value="Hill Sprints">Hill Sprints</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* GYM / STRENGTH (Multiple exercises) */}
                {details.kind === 'gym' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#858D80]">
                        Add multiple exercises with sets, reps, weight ({weightUnit}), and rest.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextEx: GymExerciseEntry = {
                            id: `ex_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                            exerciseName: data.customExercises[0] ?? 'Barbell Back Squat',
                            sets: 3,
                            reps: 8,
                            weightKg: 60,
                            restSeconds: 90,
                            notes: '',
                          };
                          setDetails({
                            kind: 'gym',
                            data: { exercises: [...details.data.exercises, nextEx] },
                          });
                        }}
                        className="min-h-[36px] px-3 py-1 rounded-md bg-[#687653] text-xs font-medium text-[#E5E8DF] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Exercise</span>
                      </button>
                    </div>

                    {/* Quick save new custom exercise name */}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Save new custom exercise to library..."
                        value={newCustomExerciseName}
                        onChange={(e) => setNewCustomExerciseName(e.target.value)}
                        className={inputClassName}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newCustomExerciseName.trim()) {
                            addCustomExercise(newCustomExerciseName.trim());
                            setNewCustomExerciseName('');
                          }
                        }}
                        className="min-h-[42px] px-3 rounded-md bg-[#111512] border border-[#344034] text-xs text-[#A3B18A] whitespace-nowrap cursor-pointer"
                      >
                        Save Exercise
                      </button>
                    </div>

                    <div className="space-y-3">
                      {details.data.exercises.map((ex, idx) => (
                        <div
                          key={ex.id}
                          className="p-3 rounded-md bg-[#111512] border border-[#2A332A] space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono-tabular text-[#858D80]">
                              Exercise #{idx + 1}
                            </span>
                            {details.data.exercises.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDetails({
                                    kind: 'gym',
                                    data: {
                                      exercises: details.data.exercises.filter(
                                        (item) => item.id !== ex.id
                                      ),
                                    },
                                  })
                                }
                                className="text-xs text-[#B96D63] hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            <div className="col-span-2 sm:col-span-2">
                              <FieldLabel>Exercise Name</FieldLabel>
                              <input
                                list="gym-exercises-list"
                                type="text"
                                value={ex.exerciseName}
                                onChange={(e) => {
                                  const next = details.data.exercises.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, exerciseName: e.target.value }
                                      : item
                                  );
                                  setDetails({ kind: 'gym', data: { exercises: next } });
                                }}
                                className={inputClassName}
                              />
                            </div>
                            <div>
                              <FieldLabel>Sets</FieldLabel>
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={ex.sets}
                                onChange={(e) => {
                                  const next = details.data.exercises.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, sets: Number(e.target.value) }
                                      : item
                                  );
                                  setDetails({ kind: 'gym', data: { exercises: next } });
                                }}
                                className={inputClassName}
                              />
                            </div>
                            <div>
                              <FieldLabel>Reps</FieldLabel>
                              <input
                                type="number"
                                min={1}
                                max={200}
                                value={ex.reps}
                                onChange={(e) => {
                                  const next = details.data.exercises.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, reps: Number(e.target.value) }
                                      : item
                                  );
                                  setDetails({ kind: 'gym', data: { exercises: next } });
                                }}
                                className={inputClassName}
                              />
                            </div>
                            <div>
                              <FieldLabel>Weight ({weightUnit})</FieldLabel>
                              <input
                                type="number"
                                min={0}
                                max={1000}
                                step={0.5}
                                value={ex.weightKg}
                                onChange={(e) => {
                                  const next = details.data.exercises.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, weightKg: Number(e.target.value) }
                                      : item
                                  );
                                  setDetails({ kind: 'gym', data: { exercises: next } });
                                }}
                                className={inputClassName}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <FieldLabel>Rest (sec)</FieldLabel>
                              <input
                                type="number"
                                min={0}
                                max={600}
                                value={ex.restSeconds}
                                onChange={(e) => {
                                  const next = details.data.exercises.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, restSeconds: Number(e.target.value) }
                                      : item
                                  );
                                  setDetails({ kind: 'gym', data: { exercises: next } });
                                }}
                                className={inputClassName}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <FieldLabel>Exercise Notes</FieldLabel>
                              <input
                                type="text"
                                placeholder="Tempo, RIR, form cues..."
                                value={ex.notes}
                                onChange={(e) => {
                                  const next = details.data.exercises.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, notes: e.target.value }
                                      : item
                                  );
                                  setDetails({ kind: 'gym', data: { exercises: next } });
                                }}
                                className={inputClassName}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <datalist id="gym-exercises-list">
                      {data.customExercises.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  </div>
                )}

                {/* MOBILITY */}
                {details.kind === 'mobility' && (
                  <div className="space-y-3">
                    <div>
                      <FieldLabel>Body Area</FieldLabel>
                      <input
                        type="text"
                        placeholder="Shoulders, Hips, Ankles, Thoracic..."
                        value={details.data.bodyArea}
                        onChange={(e) =>
                          setDetails({
                            kind: 'mobility',
                            data: {
                              ...(details.data as MobilityDetails),
                              bodyArea: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <FieldLabel>Mobility Exercises</FieldLabel>
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          placeholder="Add mobility drill..."
                          value={newMobilityExercise}
                          onChange={(e) => setNewMobilityExercise(e.target.value)}
                          className={inputClassName}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (newMobilityExercise.trim()) {
                              setDetails({
                                kind: 'mobility',
                                data: {
                                  ...(details.data as MobilityDetails),
                                  exercises: [
                                    ...details.data.exercises,
                                    newMobilityExercise.trim(),
                                  ],
                                },
                              });
                              setNewMobilityExercise('');
                            }
                          }}
                          className="min-h-[42px] px-3 rounded-md bg-[#687653] text-xs font-medium text-[#E5E8DF] cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {details.data.exercises.map((ex, i) => (
                          <span
                            key={`${ex}-${i}`}
                            className="inline-flex items-center gap-1.5 text-xs text-[#E5E8DF] bg-[#111512] border border-[#2A332A] rounded px-2.5 py-1"
                          >
                            {ex}
                            <button
                              type="button"
                              onClick={() =>
                                setDetails({
                                  kind: 'mobility',
                                  data: {
                                    ...(details.data as MobilityDetails),
                                    exercises: details.data.exercises.filter((_, idx) => idx !== i),
                                  },
                                })
                              }
                              className="text-[#858D80] hover:text-[#B96D63] cursor-pointer"
                              aria-label={`Remove ${ex}`}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* GENERAL / CONDITIONING / BREATHING / WALKING / CUSTOM */}
                {details.kind === 'general' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Focus Area / Protocol</FieldLabel>
                      <input
                        type="text"
                        placeholder="e.g. Aerobic intervals, Nasal cadence, Active walk..."
                        value={details.data.focusArea}
                        onChange={(e) =>
                          setDetails({
                            kind: 'general',
                            data: {
                              ...(details.data as GeneralDetails),
                              focusArea: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <FieldLabel>Intensity</FieldLabel>
                      <select
                        value={details.data.intensity}
                        onChange={(e) =>
                          setDetails({
                            kind: 'general',
                            data: {
                              ...(details.data as GeneralDetails),
                              intensity: e.target.value,
                            },
                          })
                        }
                        className={inputClassName}
                      >
                        <option value="Low / Recovery">Low / Recovery</option>
                        <option value="Moderate">Moderate</option>
                        <option value="High">High</option>
                        <option value="Maximum Effort">Maximum Effort</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="form-notes">Session Notes</FieldLabel>
                <textarea
                  id="form-notes"
                  rows={3}
                  placeholder="Performance notes, adjustments, technical takeaways..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${inputClassName} min-h-[80px]`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#2A332A]">
                <PrimaryButton
                  type="button"
                  variant="secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </PrimaryButton>
                <PrimaryButton type="submit">
                  {editingId ? 'Save Changes' : 'Save Session'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
