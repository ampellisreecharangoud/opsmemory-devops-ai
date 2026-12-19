import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  GitCompare,
  Loader2,
  ShieldAlert,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  BankScope,
  DemoScenario,
  Incident,
  InvestigationAnalysis,
  MemoryComparison,
  SeverityLevel,
} from '../../lib/types.ts';

interface MemoryImpactViewProps {
  bank: BankScope;
  incidents: Incident[];
  scenarios: DemoScenario[];
  initialIncidentId: string | null;
  hindsightConfigured: boolean;
  onNavigateToDemo: () => void;
}

const AnalysisColumn: React.FC<{
  title: string;
  subtitle: string;
  accent: 'muted' | 'cyan';
  analysis: InvestigationAnalysis;
}> = ({ title, subtitle, accent, analysis }) => {
  const borderClass =
    accent === 'cyan' ? 'border-cyan-500/40 bg-[#0C162C]' : 'border-slate-800 bg-[#0B1120]';

  return (
    <section className={`rounded-xl border p-5 space-y-5 ${borderClass}`}>
      <div className="border-b border-slate-800/90 pb-4">
        <p
          className={`font-mono text-xs ${
            accent === 'cyan' ? 'text-cyan-300' : 'text-slate-400'
          }`}
        >
          {subtitle}
        </p>
        <h2 className="font-display text-lg font-bold text-white mt-1">{title}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
          <span className="tabular-nums">
            Evidence recalled: <strong className="text-white">{analysis.supportingEvidence.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            Diagnostic checks: <strong className="text-white">{analysis.diagnosticChecks.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            Failed warnings:{' '}
            <strong className={analysis.unsuccessfulApproachesToAvoid.length > 0 ? 'text-red-300' : 'text-white'}>
              {analysis.unsuccessfulApproachesToAvoid.length}
            </strong>
          </span>
        </div>
      </div>

      {/* Summary */}
      <p className="text-sm text-slate-300 leading-relaxed">{analysis.summary}</p>

      {/* Trigger Differences */}
      {analysis.triggerDifferences.length > 0 && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-950/20 p-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Trigger Differences Flagged</span>
          </div>
          <ul className="space-y-1 text-xs text-amber-100/90 list-disc pl-4">
            {analysis.triggerDifferences.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Unsuccessful Approaches to Avoid */}
      {analysis.unsuccessfulApproachesToAvoid.length > 0 && (
        <div className="rounded-lg border border-red-500/35 bg-red-950/20 p-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-300">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Failed Approaches Flagged</span>
          </div>
          <ul className="space-y-1 text-xs text-red-100/90">
            {analysis.unsuccessfulApproachesToAvoid.map((item, i) => (
              <li key={i}>
                <span className="font-mono text-red-300">{item.incidentId}:</span> {item.attempt} —{' '}
                <span className="text-slate-400">{item.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Supporting Historical Evidence */}
      <div className="space-y-2">
        <h3 className="font-mono text-xs text-slate-400">
          Historical Evidence Referenced ({analysis.supportingEvidence.length})
        </h3>
        {analysis.supportingEvidence.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            None — stateless analysis has zero access to prior incident outcomes.
          </p>
        ) : (
          <div className="space-y-2">
            {analysis.supportingEvidence.map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border border-slate-800 bg-[#080E1E] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2 font-mono">
                  <span className="text-cyan-300">
                    {ev.relatedIncidentId || ev.source}
                  </span>
                  <span className={ev.isFailedAttempt ? 'text-red-400' : 'text-emerald-400'}>
                    {ev.isFailedAttempt ? 'Failed Attempt' : ev.outcome || 'Memory'}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">{ev.text}</p>
                <p className="text-slate-500 font-mono">{ev.relevanceReason}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Possible Root Causes */}
      <div className="space-y-2">
        <h3 className="font-mono text-xs text-slate-400">Possible Root Causes</h3>
        <div className="space-y-2">
          {analysis.possibleRootCauses.map((rc, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-800 bg-[#080E1E] p-3 space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">{rc.hypothesis}</span>
                <span
                  className={`font-mono text-[11px] ${
                    rc.basis === 'confirmed-history' ? 'text-cyan-400' : 'text-violet-300'
                  }`}
                >
                  {rc.basis === 'confirmed-history' ? 'Confirmed History' : 'AI Hypothesis'}
                </span>
              </div>
              <p className="text-xs text-slate-400">{rc.reasoning}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Diagnostic Checks */}
      <div className="space-y-2">
        <h3 className="font-mono text-xs text-slate-400">Recommended Diagnostic Checks</h3>
        <ul className="space-y-2">
          {analysis.diagnosticChecks.map((chk, idx) => (
            <li
              key={idx}
              className="rounded-lg border border-slate-800 bg-[#080E1E] p-3 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-100">{chk.question}</span>
                {chk.basedOn && (
                  <span className="font-mono text-cyan-400">From {chk.basedOn}</span>
                )}
              </div>
              <p className="text-slate-400">Test: {chk.observableTest}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Suggested Steps */}
      <div className="space-y-2">
        <h3 className="font-mono text-xs text-slate-400">Suggested Resolution Steps</h3>
        <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-300">
          {analysis.suggestedSteps.map((st, idx) => (
            <li key={idx}>
              <span>{st.step}</span>{' '}
              <span
                className={`font-mono ${
                  st.status === 'verified-past-procedure' ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                [
                {st.status === 'verified-past-procedure'
                  ? `Verified Past Procedure${st.referenceIncidentId ? ` · ${st.referenceIncidentId}` : ''}`
                  : 'Unverified Suggestion'}
                ]
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* Matched Approved Runbooks */}
      {analysis.matchedRunbookIds.length > 0 && (
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/15 p-3 text-xs text-cyan-200 flex items-center gap-2">
          <BookOpen className="w-4 h-4 shrink-0 text-cyan-400" aria-hidden="true" />
          <span>
            Matched {analysis.matchedRunbookIds.length} human-approved runbook(s):{' '}
            <strong className="font-mono">{analysis.matchedRunbookIds.join(', ')}</strong>
          </span>
        </div>
      )}
    </section>
  );
};

export const MemoryImpactView: React.FC<MemoryImpactViewProps> = ({
  bank,
  incidents,
  scenarios,
  initialIncidentId,
  hindsightConfigured,
  onNavigateToDemo,
}) => {
  const [sourceMode, setSourceMode] = useState<'incident' | 'scenario' | 'custom'>(
    initialIncidentId ? 'incident' : incidents.length > 0 ? 'incident' : 'scenario'
  );
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    initialIncidentId || incidents[incidents.length - 1]?.id || ''
  );
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    scenarios[1]?.id || scenarios[0]?.id || ''
  );

  // Custom fields
  const [title, setTitle] = useState('Recurring Checkout 503 under flash-sale traffic');
  const [service, setService] = useState('checkout-service');
  const [environment, setEnvironment] = useState('staging');
  const [severity, setSeverity] = useState<SeverityLevel>('P1');
  const [incidentText, setIncidentText] = useState(
    'Checkout API returns HTTP 503 with database connection timeout errors under sustained load. No code deployment in the past 48 hours.'
  );
  const [symptoms, setSymptoms] = useState(
    'HTTP 503 Service Unavailable, DB pool exhausted, p99 latency > 28s'
  );
  const [errorLogs, setErrorLogs] = useState(
    'ERROR [checkout-service] HikariPool-1 - Connection is not available, request timed out after 30000ms.'
  );
  const [deploymentInfo, setDeploymentInfo] = useState('No recent deployment');

  const [comparison, setComparison] = useState<MemoryComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialIncidentId) {
      setSourceMode('incident');
      setSelectedIncidentId(initialIncidentId);
    }
  }, [initialIncidentId]);

  const runComparison = async (overrideIncidentId?: string) => {
    setLoading(true);
    setError('');
    try {
      let res: MemoryComparison;
      if (overrideIncidentId || sourceMode === 'incident') {
        const id = overrideIncidentId || selectedIncidentId;
        if (!id) {
          setError('Select a stored incident first, or switch to a Demo Scenario.');
          setLoading(false);
          return;
        }
        res = await api.compareMemory(bank, { incidentId: id });
      } else if (sourceMode === 'scenario') {
        const sc = scenarios.find((s) => s.id === selectedScenarioId) ?? scenarios[0];
        if (!sc) {
          setError('No demo scenario selected.');
          setLoading(false);
          return;
        }
        res = await api.compareMemory(bank, sc.incident);
      } else {
        if (!title.trim() || !incidentText.trim()) {
          setError('Provide a title and incident description for custom comparison.');
          setLoading(false);
          return;
        }
        res = await api.compareMemory(bank, {
          title: title.trim(),
          service: service.trim() || 'unknown-service',
          environment: environment.trim() || 'staging',
          severity,
          incident: incidentText.trim(),
          symptoms: symptoms.trim(),
          errorLogs: errorLogs.trim(),
          deploymentInfo: deploymentInfo.trim(),
        });
      }
      setComparison(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialIncidentId) {
      void runComparison(initialIncidentId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialIncidentId, bank]);

  const retainedCount = incidents.filter((i) => i.memoryRetained || Boolean(i.record)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cyan-400">
            Before vs. After Operational Memory Proof ·{' '}
            {hindsightConfigured ? 'Hindsight Cloud Active' : 'Offline Rehearsal Mode'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Memory Impact Comparison
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Execute the exact same incident through a stateless baseline (without memory) and
            through Hindsight persistent memory side by side.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateToDemo}
          className="px-4 py-2 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-sm font-medium whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          Open Interactive Demo →
        </button>
      </div>

      {/* Empty Memory Guidance */}
      {retainedCount === 0 && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-4 text-sm text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            This bank currently has <strong>0 retained incident resolutions</strong>. Both panels
            will look identical until at least one incident outcome is confirmed and retained.
          </span>
          <button
            type="button"
            onClick={onNavigateToDemo}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap cursor-pointer"
          >
            Seed via Interactive Demo →
          </button>
        </div>
      )}

      {/* Selector Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['incident', 'scenario', 'custom'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={sourceMode === m}
              onClick={() => setSourceMode(m)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                sourceMode === m
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {m === 'incident'
                ? `Stored Incident (${incidents.length})`
                : m === 'scenario'
                  ? 'Synthetic Scenario'
                  : 'Custom Incident'}
            </button>
          ))}
        </div>

        {sourceMode === 'incident' && (
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label htmlFor="cmp-incident" className="block text-xs text-slate-400 mb-1.5">
                Select Stored Incident to Compare
              </label>
              <select
                id="cmp-incident"
                value={selectedIncidentId}
                onChange={(e) => setSelectedIncidentId(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2.5 text-sm text-white"
              >
                {incidents.length === 0 ? (
                  <option value="">No incidents in this bank yet</option>
                ) : (
                  [...incidents].reverse().map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.id} · {inc.severity} · {inc.service} — {inc.title}
                    </option>
                  ))
                )}
              </select>
            </div>
            <button
              type="button"
              disabled={loading || incidents.length === 0}
              onClick={() => void runComparison()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <GitCompare className="w-4 h-4" aria-hidden="true" />
              )}
              Run Side-by-Side Comparison
            </button>
          </div>
        )}

        {sourceMode === 'scenario' && (
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label htmlFor="cmp-scenario" className="block text-xs text-slate-400 mb-1.5">
                Select Synthetic Scenario to Evaluate Against Current Memory Bank
              </label>
              <select
                id="cmp-scenario"
                value={selectedScenarioId}
                onChange={(e) => setSelectedScenarioId(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2.5 text-sm text-white"
              >
                {scenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    Scenario {sc.stepNumber}: {sc.title} ({sc.incident.service})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void runComparison()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <GitCompare className="w-4 h-4" aria-hidden="true" />
              )}
              Run Side-by-Side Comparison
            </button>
          </div>
        )}

        {sourceMode === 'custom' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Incident title"
                className="md:col-span-2 rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={service}
                onChange={(e) => setService(e.target.value)}
                placeholder="Service name"
                className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm font-mono text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                placeholder="Environment"
                className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              >
                <option value="P1">P1 – Critical</option>
                <option value="P2">P2 – High</option>
                <option value="P3">P3 – Medium</option>
                <option value="P4">P4 – Low</option>
              </select>
              <input
                type="text"
                value={deploymentInfo}
                onChange={(e) => setDeploymentInfo(e.target.value)}
                placeholder="Recent deployment info"
                className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <textarea
              rows={2}
              value={incidentText}
              onChange={(e) => setIncidentText(e.target.value)}
              placeholder="Incident description"
              className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Observed symptoms"
                className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={errorLogs}
                onChange={(e) => setErrorLogs(e.target.value)}
                placeholder="Error logs"
                className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={() => void runComparison()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
                Run Side-by-Side Comparison
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
      </div>

      {/* Measured Delta Highlights */}
      {comparison && (
        <>
          <div className="rounded-xl border border-cyan-500/35 bg-[#0A1428] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs text-cyan-300">
                  Measured Difference · Real Backend Execution
                </p>
                <h2 className="font-display text-lg font-bold text-white mt-0.5">
                  {comparison.incidentInput.title}
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-400">
                {comparison.incidentInput.service} / {comparison.incidentInput.environment} ·{' '}
                {comparison.incidentInput.severity}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                {
                  label: 'Recalled Evidence',
                  value: String(comparison.highlights.additionalEvidenceCount),
                },
                {
                  label: 'Referenced IDs',
                  value: String(comparison.highlights.referencedIncidentIds.length),
                },
                {
                  label: 'Verified Fixes',
                  value: String(comparison.highlights.verifiedFixesSurfaced),
                },
                {
                  label: 'Failed Warnings',
                  value: String(comparison.highlights.failedApproachesFlagged),
                },
                {
                  label: 'Trigger Diffs',
                  value: String(comparison.highlights.triggerDifferencesDetected),
                },
                {
                  label: 'Approved Runbooks',
                  value: String(comparison.highlights.matchedApprovedRunbooks),
                },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg border border-slate-800 bg-[#050814] p-3"
                >
                  <p className="text-[11px] text-slate-400">{m.label}</p>
                  <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            <ul className="space-y-1.5 text-sm text-slate-200 list-disc pl-5">
              {comparison.highlights.summaryPoints.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </div>

          {/* Side-by-Side Comparison Panels */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            <AnalysisColumn
              title="LEFT PANEL — Without Historical Memory"
              subtitle="Stateless First-Principles Baseline (No Hindsight Recall)"
              accent="muted"
              analysis={comparison.withoutMemory}
            />
            <AnalysisColumn
              title="RIGHT PANEL — With Hindsight Memory"
              subtitle={`Memory-Guided Investigation · ${comparison.withMemory.modeLabel}`}
              accent="cyan"
              analysis={comparison.withMemory}
            />
          </div>
        </>
      )}
    </div>
  );
};
