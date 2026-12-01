import React, { useRef, useState } from 'react';
import { AlertTriangle, Check, Download, RotateCcw, Upload } from 'lucide-react';
import { useAthlete } from '../../context/AthleteContext';
import {
  exportAppDataJson,
  parseAndValidateBackupJson,
} from '../../storage/athleteStorage';
import { CURRENT_SCHEMA_VERSION } from '../../storage/defaults';
import { AthleteAppData, OverallStreakRule } from '../../types/athlete';
import { WEEKDAY_SHORT, getTodayStr } from '../../utils/date';
import {
  FieldLabel,
  PrimaryButton,
  SectionHeader,
  TacticalCard,
  inputClassName,
} from '../ui/TacticalPrimitives';

export const SettingsView: React.FC = () => {
  const { data, updateSettings, importAppData, resetAllData, setActiveSection } =
    useAthlete();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<{
    data: AthleteAppData;
    summary: {
      dailyRecords: number;
      trainingSessions: number;
      mealEntries: number;
      performanceRecords: number;
      sports: number;
    };
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const handleExportJson = () => {
    const json = exportAppDataJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-athlete-backup-${getTodayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage('JSON backup downloaded.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseAndValidateBackupJson(text);
      setImportPreview(parsed);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse JSON backup.');
      setImportPreview(null);
    } finally {
      e.target.value = '';
    }
  };

  const confirmImport = (mode: 'replace' | 'merge') => {
    if (!importPreview) return;
    importAppData(importPreview.data, mode);
    setImportPreview(null);
    setStatusMessage(
      mode === 'replace'
        ? 'Backup restored (existing data replaced).'
        : 'Backup merged into existing records.'
    );
  };

  const toggleRestDay = (dayNum: number) => {
    const exists = data.settings.scheduledRestDays.includes(dayNum);
    const next = exists
      ? data.settings.scheduledRestDays.filter((d) => d !== dayNum)
      : [...data.settings.scheduledRestDays, dayNum].sort((a, b) => a - b);
    updateSettings({ scheduledRestDays: next });
  };

  const handleConfirmReset = () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    resetAllData();
    setResetConfirmText('');
    setResetModalOpen(false);
    setStatusMessage('All application data has been reset to defaults.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings & Data Control"
        subtitle={`LocalStorage schema v${CURRENT_SCHEMA_VERSION} · Indefinite continuous tracking · JSON backup & restore`}
      />

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-[#687653]/20 border border-[#8CA477] flex items-center justify-between text-sm text-[#E5E8DF]">
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 text-[#8CA477]" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Goals & Units */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TacticalCard>
          <h2 className="font-display text-xl font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Daily Targets &amp; Units
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <FieldLabel htmlFor="set-name">Athlete Name / Callsign</FieldLabel>
              <input
                id="set-name"
                type="text"
                value={data.settings.athleteName}
                onChange={(e) => updateSettings({ athleteName: e.target.value })}
                className={inputClassName}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="set-steps">Daily Step Goal</FieldLabel>
                <input
                  id="set-steps"
                  type="number"
                  min={500}
                  max={100000}
                  step={500}
                  value={data.settings.dailyStepGoal}
                  onChange={(e) =>
                    updateSettings({
                      dailyStepGoal: Math.max(500, Number(e.target.value)),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="set-cals">Daily Calorie Target (kcal)</FieldLabel>
                <input
                  id="set-cals"
                  type="number"
                  min={500}
                  max={15000}
                  step={50}
                  value={data.settings.dailyCalorieGoal}
                  onChange={(e) =>
                    updateSettings({
                      dailyCalorieGoal: Math.max(500, Number(e.target.value)),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="set-mins">Daily Active Minutes Goal</FieldLabel>
                <input
                  id="set-mins"
                  type="number"
                  min={5}
                  max={600}
                  value={data.settings.dailyActiveMinutesGoal}
                  onChange={(e) =>
                    updateSettings({
                      dailyActiveMinutesGoal: Math.max(5, Number(e.target.value)),
                    })
                  }
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="set-min-steps">Min Steps for Streak Credit</FieldLabel>
                <input
                  id="set-min-steps"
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
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#2A332A]">
              <div>
                <FieldLabel htmlFor="set-dist-unit">Distance Unit</FieldLabel>
                <select
                  id="set-dist-unit"
                  value={data.settings.units.distance}
                  onChange={(e) =>
                    updateSettings({
                      units: {
                        ...data.settings.units,
                        distance: e.target.value as 'km' | 'mi',
                      },
                    })
                  }
                  className={inputClassName}
                >
                  <option value="km">Kilometers (km)</option>
                  <option value="mi">Miles (mi)</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="set-weight-unit">Weight Unit</FieldLabel>
                <select
                  id="set-weight-unit"
                  value={data.settings.units.weight}
                  onChange={(e) =>
                    updateSettings({
                      units: {
                        ...data.settings.units,
                        weight: e.target.value as 'kg' | 'lb',
                      },
                    })
                  }
                  className={inputClassName}
                >
                  <option value="kg">Kilograms (kg)</option>
                  <option value="lb">Pounds (lb)</option>
                </select>
              </div>
            </div>
          </div>
        </TacticalCard>

        {/* Streak & Rest Configuration */}
        <TacticalCard>
          <h2 className="font-display text-xl font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
            Streak Rules &amp; Rest Days
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <FieldLabel htmlFor="set-streak-rule">Overall Streak Qualification</FieldLabel>
              <select
                id="set-streak-rule"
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
            </div>

            <div>
              <FieldLabel>Weekly Scheduled Rest Days</FieldLabel>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const active = data.settings.scheduledRestDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleRestDay(d)}
                      className={`min-h-[40px] rounded-md border text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-[#C2B28A]/25 border-[#C2B28A] text-[#C2B28A]'
                          : 'bg-[#111512] border-[#2A332A] text-[#858D80]'
                      }`}
                    >
                      {WEEKDAY_SHORT[d]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-[#858D80]">
                Rest days protect both overall and sport-specific streaks without counting as completed training.
              </p>
            </div>

            <div className="pt-3 border-t border-[#2A332A] flex items-center justify-between">
              <div className="text-xs text-[#858D80]">
                Configure per-sport training weekdays
              </div>
              <PrimaryButton
                variant="secondary"
                onClick={() => setActiveSection('sports')}
              >
                Open Sport Schedules
              </PrimaryButton>
            </div>
          </div>
        </TacticalCard>
      </div>

      {/* JSON Backup, Restore, and Reset */}
      <TacticalCard>
        <h2 className="font-display text-xl font-semibold text-[#E5E8DF] pb-3 border-b border-[#2A332A]">
          Local Data Backup, Restore &amp; Reset
        </h2>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-md bg-[#1B211C] border border-[#2A332A] flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#E5E8DF]">Export JSON Backup</h3>
              <p className="text-xs text-[#858D80] mt-1">
                Download all daily records, training sessions, meals, performance tests, and settings.
              </p>
              <p className="text-[11px] font-mono-tabular text-[#A3B18A] mt-2">
                {Object.keys(data.dailyRecords).length} days · {data.trainingSessions.length}{' '}
                sessions · {data.mealEntries.length} meals
              </p>
            </div>
            <PrimaryButton onClick={handleExportJson}>
              <Download className="w-4 h-4" />
              <span>Export JSON</span>
            </PrimaryButton>
          </div>

          <div className="p-4 rounded-md bg-[#1B211C] border border-[#2A332A] flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#E5E8DF]">Import JSON Backup</h3>
              <p className="text-xs text-[#858D80] mt-1">
                Restore from a previously exported PROJECT ATHLETE JSON file with schema validation.
              </p>
              {importError && <p className="text-xs text-[#B96D63] mt-2">{importError}</p>}
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <PrimaryButton
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
              >
                <Upload className="w-4 h-4" />
                <span>Select JSON File</span>
              </PrimaryButton>
            </div>
          </div>

          <div className="p-4 rounded-md bg-[#1B211C] border border-[#B96D63]/40 flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#E5E8DF]">Reset All Data</h3>
              <p className="text-xs text-[#858D80] mt-1">
                Permanently clear all local logs and restore factory defaults. Export a backup first.
              </p>
            </div>
            <PrimaryButton variant="danger" onClick={() => setResetModalOpen(true)}>
              <RotateCcw className="w-4 h-4" />
              <span>Reset All Data</span>
            </PrimaryButton>
          </div>
        </div>

        {/* Import Preview Confirmation */}
        {importPreview && (
          <div className="mt-4 p-4 rounded-lg bg-[#111512] border border-[#8CA477] space-y-3">
            <h3 className="text-sm font-semibold text-[#E5E8DF]">
              Validated Backup Ready to Import
            </h3>
            <p className="text-xs text-[#858D80] font-mono-tabular">
              Daily records: {importPreview.summary.dailyRecords} · Training sessions:{' '}
              {importPreview.summary.trainingSessions} · Meals:{' '}
              {importPreview.summary.mealEntries} · Assessments:{' '}
              {importPreview.summary.performanceRecords} · Sports: {importPreview.summary.sports}
            </p>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton onClick={() => confirmImport('replace')}>
                Replace Existing Data
              </PrimaryButton>
              <PrimaryButton variant="secondary" onClick={() => confirmImport('merge')}>
                Merge with Existing Data
              </PrimaryButton>
              <PrimaryButton
                variant="secondary"
                onClick={() => setImportPreview(null)}
              >
                Cancel
              </PrimaryButton>
            </div>
          </div>
        )}
      </TacticalCard>

      {/* Destructive Reset Confirmation Modal */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setResetModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#1B211C] border border-[#B96D63] rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-[#B96D63] shrink-0" />
              <div>
                <h3 className="font-display text-xl font-bold text-[#E5E8DF]">
                  Confirm Full Data Reset
                </h3>
                <p className="text-xs text-[#858D80] mt-1 leading-relaxed">
                  This deletes all local daily check-ins, training sessions, meals, streaks, and
                  performance records. Type <strong className="text-[#E5E8DF]">RESET</strong> below
                  to confirm.
                </p>
              </div>
            </div>

            <input
              type="text"
              placeholder="Type RESET to confirm"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              className={inputClassName}
            />

            <div className="flex justify-end gap-2">
              <PrimaryButton
                variant="secondary"
                onClick={() => {
                  setResetConfirmText('');
                  setResetModalOpen(false);
                }}
              >
                Cancel
              </PrimaryButton>
              <PrimaryButton
                variant="danger"
                disabled={resetConfirmText.trim().toUpperCase() !== 'RESET'}
                onClick={handleConfirmReset}
              >
                Erase All Data
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
