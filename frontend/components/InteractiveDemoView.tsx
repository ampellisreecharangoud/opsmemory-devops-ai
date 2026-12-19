import React, { useState } from 'react';
import {
  CheckCircle2,
  GitCompare,
  Loader2,
  Play,
  RotateCcw,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import type { BankScope, DemoScenario, Incident } from '../../lib/types.ts';

interface InteractiveDemoViewProps {
  bank: BankScope;
  demoIncidents: Incident[];
  scenarios: DemoScenario[];
  focusedScenarioId: string | null;
  hindsightConfigured: boolean;
  onSwitchToDemoBank: () => void;
  onIncidentCreated: (records: Incident[], created: Incident) => void;
  onIncidentUpdated: (records: Incident[], updated: Incident) => void;
  onDemoReset: () => Promise<void>;
  onInspectIncident: (incidentId: string) => void;
  onCompareIncident: (incidentId: string) => void;
}

export const InteractiveDemoView: React.FC<InteractiveDemoViewProps> = ({
  bank,
  demoIncidents,
  scenarios,
  focusedScenarioId,
  hindsightConfigured,
  onSwitchToDemoBank,
  onIncidentCreated,
  onIncidentUpdated,
  onDemoReset,
  onInspectIncident,
  onCompareIncident,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const [confirmChecks, setConfirmChecks] = useState<Record<string, boolean>>({});

  // Match stored demo incidents back to each scenario by title
  const findScenarioIncident = (scenario: DemoScenario): Incident | undefined => {
    return [...demoIncidents]
      .reverse()
      .find((inc) => inc.title === scenario.incident.title);
  };

  const handleAnalyseScenario = async (scenario: DemoScenario) => {
    setBusyId(`analyse-${scenario.id}`);
    setError('');
    setStatusBanner('');
    try {
      if (bank !== 'demo') onSwitchToDemoBank();
      const res = await api.createIncident('demo', {
        ...scenario.incident,
        occurredAt: new Date().toISOString(),
        allowDuplicate: true,
      });
      onIncidentCreated(res.records, res.incident);
      setStatusBanner(
        `Scenario ${scenario.stepNumber} analysed (${res.incident.id}): recalled ${res.incident.analysis.supportingEvidence.length} historical memory item(s), flagged ${res.incident.analysis.triggerDifferences.length} trigger difference(s), and ${res.incident.analysis.unsuccessfulApproachesToAvoid.length} failed-approach warning(s).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run scenario.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRetainSuggestedOutcome = async (
    scenario: DemoScenario,
    existing: Incident
  ) => {
    if (!scenario.suggestedOutcome) return;
    if (!confirmChecks[scenario.id]) {
      setError(
        `Check the human confirmation box for Scenario ${scenario.stepNumber} before retaining to operational memory.`
      );
      return;
    }
    setBusyId(`outcome-${scenario.id}`);
    setError('');
    setStatusBanner('');
    try {
      const res = await api.recordOutcome('demo', existing.id, {
        cause: scenario.suggestedOutcome.cause,
        fix: scenario.suggestedOutcome.fix,
        failedAttempts: scenario.suggestedOutcome.failedAttempts,
        verificationResult: scenario.suggestedOutcome.verificationResult,
        lessonsLearned: scenario.suggestedOutcome.lessonsLearned,
        outcome: scenario.suggestedOutcome.outcome,
        aiFeedback: 'helpful',
        confirm: true,
      });
      onIncidentUpdated(res.records, res.incident);
      setStatusBanner(
        `Confirmed outcome retained for ${res.incident.id} (${res.incident.outcome}). Now run the next scenario to watch Hindsight apply this memory.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record confirmed outcome.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setError('');
    setStatusBanner('');
    try {
      await api.resetDemoBank();
      setConfirmChecks({});
      await onDemoReset();
      setStatusBanner(
        'Isolated Demo bank cleared. You can now walk through Scenarios 1 → 5 from a fresh baseline.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset demo bank.');
    } finally {
      setResetting(false);
    }
  };

  const completedSteps = scenarios.filter((sc) => Boolean(findScenarioIncident(sc))).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cyan-400">
            Hackathon Guided Walkthrough · Isolated Demo Bank ·{' '}
            {hindsightConfigured ? 'Hindsight Cloud Active' : 'Offline Rehearsal Mode'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Interactive Learning Curve Demo
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Run Scenarios 1 through 5 in order to demonstrate real operational learning: first-time
            triage, recurring memory recall with failed-fix warnings, post-deployment trigger
            differences, OOM diagnostics, and unrelated-incident precision.
          </p>
        </div>

        <button
          type="button"
          disabled={resetting}
          onClick={() => void handleReset()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-red-400/60 text-slate-200 hover:text-red-200 text-sm font-medium whitespace-nowrap self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className={`w-4 h-4 ${resetting ? 'animate-spin' : ''}`} aria-hidden="true" />
          Reset Demo Bank
        </button>
      </div>

      {/* Progress & Active Bank Notice */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-white">
            Demo Progress:{' '}
            <span className="font-mono text-cyan-300 tabular-nums">
              {completedSteps} / {scenarios.length}
            </span>{' '}
            scenarios executed in isolated Demo bank
          </p>
          <p className="text-xs text-slate-400">
            All demo actions write exclusively to the isolated <span className="font-mono">demo</span>{' '}
            bank so your main Workspace stays clean.
          </p>
        </div>
        {bank !== 'demo' && (
          <button
            type="button"
            onClick={onSwitchToDemoBank}
            className="px-3.5 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 text-cyan-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            Switch Dashboard View to Demo Bank
          </button>
        )}
      </div>

      {statusBanner && (
        <div
          role="status"
          className="rounded-xl border border-cyan-500/40 bg-cyan-950/20 p-4 text-sm text-cyan-200"
        >
          {statusBanner}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/25 p-4 text-sm text-red-200 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* 5 Guided Scenario Cards */}
      <div className="space-y-4">
        {scenarios.map((scenario) => {
          const existing = findScenarioIncident(scenario);
          const isFocused = focusedScenarioId === scenario.id;
          const isAnalysing = busyId === `analyse-${scenario.id}`;
          const isSaving = busyId === `outcome-${scenario.id}`;

          return (
            <section
              key={scenario.id}
              className={`rounded-xl border p-5 space-y-4 ${
                isFocused
                  ? 'border-cyan-400/70 bg-[#0D1830]'
                  : 'border-slate-800 bg-[#0B1120]'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
                    <span className="text-cyan-400 font-semibold">
                      Scenario 0{scenario.stepNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{scenario.badge}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {scenario.incident.service} / {scenario.incident.environment} ·{' '}
                      {scenario.incident.severity}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-white">{scenario.title}</h2>
                  <p className="text-sm text-slate-300">{scenario.goal}</p>
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-300">What to watch:</strong> {scenario.whatToWatch}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void handleAnalyseScenario(scenario)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {isAnalysing ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    )}
                    {existing ? 'Re-Run Analysis' : '1. Analyse Scenario'}
                  </button>

                  {existing && (
                    <>
                      <button
                        type="button"
                        onClick={() => onCompareIncident(existing.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                        Before / After
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectIncident(existing.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Inspect {existing.id}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Live Result Summary for Executed Scenario */}
              {existing && (
                <div className="rounded-lg border border-slate-800 bg-[#080E1E] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-slate-300">
                      Latest Run: <strong className="text-white">{existing.id}</strong> · Recalled{' '}
                      <strong className="text-cyan-300 tabular-nums">
                        {existing.analysis.supportingEvidence.length}
                      </strong>{' '}
                      evidence item(s) · Trigger diffs:{' '}
                      <strong className="text-amber-300 tabular-nums">
                        {existing.analysis.triggerDifferences.length}
                      </strong>{' '}
                      · Failed warnings:{' '}
                      <strong className="text-red-300 tabular-nums">
                        {existing.analysis.unsuccessfulApproachesToAvoid.length}
                      </strong>
                    </span>
                    <span
                      className={
                        existing.record ? 'text-emerald-400 font-semibold' : 'text-amber-300'
                      }
                    >
                      {existing.record
                        ? `Retained (${existing.outcome})`
                        : 'Open — Awaiting Human Confirmation'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {existing.analysis.summary}
                  </p>

                  {/* Human-in-the-Loop Outcome Retention Step */}
                  {!existing.record && scenario.suggestedOutcome && (
                    <div className="pt-3 border-t border-slate-800/90 space-y-2.5">
                      <p className="font-mono text-xs text-cyan-300">
                        Step 2 — Confirm & Retain Ground-Truth Outcome for {existing.id}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
                        <p>
                          <strong className="text-slate-200">Verified Cause:</strong>{' '}
                          {scenario.suggestedOutcome.cause}
                        </p>
                        <p>
                          <strong className="text-slate-200">Verified Fix:</strong>{' '}
                          {scenario.suggestedOutcome.fix}
                        </p>
                        {scenario.suggestedOutcome.failedAttempts && (
                          <p className="md:col-span-2 text-red-200">
                            <strong className="text-red-300">Failed Attempt to Remember:</strong>{' '}
                            {scenario.suggestedOutcome.failedAttempts}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(confirmChecks[scenario.id])}
                            onChange={(e) =>
                              setConfirmChecks((prev) => ({
                                ...prev,
                                [scenario.id]: e.target.checked,
                              }))
                            }
                            className="accent-blue-500"
                          />
                          <span>
                            I confirm this verified outcome and approve retaining it in memory.
                          </span>
                        </label>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => void handleRetainSuggestedOutcome(scenario, existing)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          {isSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          2. Confirm & Retain Outcome
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
