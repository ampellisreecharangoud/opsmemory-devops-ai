import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  GitCompare,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../lib/api';
import { generateIncidentMarkdownReport } from '../../lib/report-export.ts';
import type {
  BankScope,
  Incident,
  OutcomeStatus,
  ResolvedOutcomeInput,
  Runbook,
} from '../../lib/types.ts';

interface IncidentHistoryViewProps {
  bank: BankScope;
  incidents: Incident[];
  runbooks: Runbook[];
  selectedId: string | null;
  hindsightConfigured: boolean;
  onSelectId: (id: string) => void;
  onUpdated: (records: Incident[], updated: Incident) => void;
  onRunbookDrafted: (runbooks: Runbook[], drafted: Runbook) => void;
  onOpenCompare: (incidentId: string) => void;
  onOpenNewIncident: () => void;
}

const STATUS_STYLE: Record<OutcomeStatus, string> = {
  open: 'text-amber-300',
  investigating: 'text-cyan-300',
  resolved: 'text-emerald-400',
  partial: 'text-violet-300',
  failed: 'text-red-400',
};

const SEVERITY_STYLE: Record<string, string> = {
  P1: 'text-red-400',
  P2: 'text-amber-400',
  P3: 'text-cyan-400',
  P4: 'text-slate-400',
};

export const IncidentHistoryView: React.FC<IncidentHistoryViewProps> = ({
  bank,
  incidents,
  runbooks,
  selectedId,
  hindsightConfigured,
  onSelectId,
  onUpdated,
  onRunbookDrafted,
  onOpenCompare,
  onOpenNewIncident,
}) => {
  const [filter, setFilter] = useState<'all' | OutcomeStatus>('all');
  const [query, setQuery] = useState('');
  const [showOutcomeForm, setShowOutcomeForm] = useState(false);

  // Outcome form state
  const [cause, setCause] = useState('');
  const [fix, setFix] = useState('');
  const [failedAttempts, setFailedAttempts] = useState('');
  const [verificationResult, setVerificationResult] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [outcome, setOutcome] = useState<ResolvedOutcomeInput>('resolved');
  const [aiFeedback, setAiFeedback] = useState<'helpful' | 'partially-helpful' | 'not-helpful'>(
    'helpful'
  );
  const [aiFeedbackNote, setAiFeedbackNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [savingOutcome, setSavingOutcome] = useState(false);
  const [outcomeError, setOutcomeError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [retryingRetain, setRetryingRetain] = useState(false);
  const [draftingRunbook, setDraftingRunbook] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...incidents].reverse().filter((item) => {
      const status: OutcomeStatus = item.outcome || 'open';
      const matchesFilter = filter === 'all' || status === filter;
      const matchesQuery =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.incident.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [incidents, filter, query]);

  const current =
    incidents.find((i) => i.id === selectedId) ?? visible[0] ?? null;

  const matchedRunbooks = useMemo(() => {
    if (!current) return [];
    return runbooks.filter(
      (rb) => rb.status === 'approved' && current.analysis.matchedRunbookIds.includes(rb.id)
    );
  }, [current, runbooks]);

  const openOutcomeModal = () => {
    setCause('');
    setFix('');
    setFailedAttempts('');
    setVerificationResult('');
    setLessonsLearned('');
    setOutcome('resolved');
    setAiFeedback('helpful');
    setAiFeedbackNote('');
    setConfirm(false);
    setOutcomeError('');
    setShowOutcomeForm(true);
  };

  const handleSaveOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    if (!confirm) {
      setOutcomeError('Human confirmation is required before saving to memory.');
      return;
    }
    setSavingOutcome(true);
    setOutcomeError('');
    try {
      const res = await api.recordOutcome(bank, current.id, {
        cause,
        fix,
        outcome,
        failedAttempts,
        verificationResult,
        lessonsLearned,
        aiFeedback,
        aiFeedbackNote,
        confirm,
      });
      setShowOutcomeForm(false);
      onUpdated(res.records, res.incident);
      setActionMessage(
        res.incident.memoryRetained
          ? `Confirmed outcome saved and retained (${res.incident.id}).`
          : `Outcome saved locally, but Hindsight retain failed — use Retry Retain below.`
      );
    } catch (err) {
      setOutcomeError(err instanceof Error ? err.message : 'Unable to save outcome.');
    } finally {
      setSavingOutcome(false);
    }
  };

  const handleRetryRetain = async () => {
    if (!current) return;
    setRetryingRetain(true);
    setActionMessage('');
    try {
      const res = await api.retryRetain(bank, current.id);
      onUpdated(res.records, res.incident);
      setActionMessage(`Memory retained successfully for ${current.id}.`);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setRetryingRetain(false);
    }
  };

  const handleDraftRunbook = async () => {
    if (!current) return;
    setDraftingRunbook(true);
    setActionMessage('');
    try {
      const res = await api.draftRunbookFromIncident(bank, current.id);
      onRunbookDrafted(res.runbooks, res.runbook);
      setActionMessage(
        `Draft runbook "${res.runbook.title}" created (${res.runbook.id}). Review & approve it in Runbook Library before it is recommended automatically.`
      );
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Could not draft runbook.');
    } finally {
      setDraftingRunbook(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!current) return;
    const md = generateIncidentMarkdownReport(current);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${current.id}-post-incident-report.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <p className="font-mono text-xs text-slate-400">
            AI Root Cause Investigation · Human-in-the-Loop Verification
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Incident History & Investigation
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenNewIncident}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          + Report Incident
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-slate-800">
          {(['all', 'open', 'resolved', 'partial', 'failed', 'investigating'] as const).map((f) => {
            const count =
              f === 'all'
                ? incidents.length
                : incidents.filter((r) => (r.outcome || 'open') === f).length;
            if (f !== 'all' && count === 0) return null;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap cursor-pointer ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f} · <span className="tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-sm ml-auto">
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search incidents"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, service, or symptom"
            className="w-full rounded-lg bg-[#0B1120] border border-slate-800 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {actionMessage && (
        <div
          role="status"
          className="rounded-xl border border-cyan-500/40 bg-cyan-950/20 p-3.5 text-sm text-cyan-200 flex items-center justify-between gap-3 no-print"
        >
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage('')}
            className="text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Queue */}
        <nav
          aria-label="Incident queue"
          className="lg:col-span-4 space-y-2.5 max-h-[75vh] overflow-y-auto pr-1 no-print"
        >
          {visible.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 text-sm text-slate-400">
              {incidents.length === 0
                ? 'No incidents reported yet. Click "+ Report Incident" or run the Interactive Demo.'
                : 'No incidents match your current filter or search.'}
            </div>
          ) : (
            visible.map((item) => {
              const status: OutcomeStatus = item.outcome || 'open';
              const active = current?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onSelectId(item.id);
                    setShowOutcomeForm(false);
                  }}
                  className={`w-full text-left rounded-xl border p-4 cursor-pointer ${
                    active
                      ? 'border-blue-500/70 bg-[#0F1B33]'
                      : 'border-slate-800 bg-[#0B1120] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-slate-300">
                      {item.id} ·{' '}
                      <span className={SEVERITY_STYLE[item.severity]}>{item.severity}</span>
                    </span>
                    <span className={`capitalize font-medium ${STATUS_STYLE[status]}`}>
                      {status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white mt-2 line-clamp-2">{item.title}</p>
                  <div className="mt-2 flex items-center justify-between font-mono text-xs text-slate-500">
                    <span className="truncate">{item.service}</span>
                    <span className="tabular-nums shrink-0">
                      {item.analysis.supportingEvidence.length} recalled
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </nav>

        {/* Right Investigation Panel */}
        <article className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-6">
          {!current ? (
            <p className="text-sm text-slate-400">
              Select an incident from the list to inspect its root cause investigation and memory
              evidence.
            </p>
          ) : (
            <>
              {/* Incident Header */}
              <div className="space-y-3 border-b border-slate-800 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-400">
                  <span>
                    {current.id} · {current.service} / {current.environment} ·{' '}
                    <span className={SEVERITY_STYLE[current.severity]}>{current.severity}</span> ·{' '}
                    {current.time}
                  </span>
                  <span className={`capitalize font-semibold ${STATUS_STYLE[current.outcome || 'open']}`}>
                    Status: {current.outcome || 'open'}
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                  {current.title}
                </h2>

                <p className="text-sm text-slate-300 leading-relaxed">{current.incident}</p>

                {current.redaction.count > 0 && (
                  <p className="font-mono text-xs text-amber-300">
                    Privacy guard: Redacted {current.redaction.count} sensitive item(s) (
                    {current.redaction.categories.join(', ')}) before external processing.
                  </p>
                )}

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 no-print">
                  {!current.record && (
                    <button
                      type="button"
                      onClick={openOutcomeModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Record Outcome
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenCompare(current.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    <GitCompare className="w-4 h-4" aria-hidden="true" />
                    Before / After Comparison
                  </button>

                  {current.outcome !== 'failed' && (
                    <button
                      type="button"
                      disabled={draftingRunbook}
                      onClick={handleDraftRunbook}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                      {draftingRunbook ? 'Drafting...' : 'Draft Runbook'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export .md
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Print / PDF
                  </button>
                </div>
              </div>

              {/* Memory Retain Failure Retry Banner */}
              {current.record && !current.memoryRetained && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/50 bg-red-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="text-sm text-red-200">
                    <p className="font-semibold">Hindsight Memory Write Failed</p>
                    <p className="text-xs text-red-200/80 mt-0.5">
                      {current.memoryError ||
                        'This outcome is saved locally but has not been confirmed in Hindsight.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={retryingRetain}
                    onClick={handleRetryRetain}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${retryingRetain ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    {retryingRetain ? 'Retrying...' : 'Retry Retain'}
                  </button>
                </div>
              )}

              {/* Record Outcome Inline Form */}
              {showOutcomeForm && !current.record && (
                <form
                  onSubmit={handleSaveOutcome}
                  className="rounded-xl border border-blue-500/40 bg-[#081022] p-5 space-y-4 no-print"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-mono text-xs text-cyan-300">
                        Human-in-the-Loop Confirmation · {current.id}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-white">
                        Record Verified Outcome & Retain in Memory
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOutcomeForm(false)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <p className="text-xs text-slate-400">
                    {hindsightConfigured
                      ? 'Upon confirmation, this verified record will be retained in Hindsight Cloud under its unique incident ID.'
                      : 'Running in Offline Rehearsal Mode: record will persist in the local rehearsal bank (configure HINDSIGHT_API_KEY for live Hindsight Cloud).'}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label htmlFor="out-cause" className="block text-xs font-medium text-slate-300 mb-1">
                        Confirmed Root Cause *
                      </label>
                      <textarea
                        id="out-cause"
                        required
                        rows={2}
                        value={cause}
                        onChange={(e) => setCause(e.target.value)}
                        placeholder="What root cause did you verify with evidence?"
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label htmlFor="out-fix" className="block text-xs font-medium text-slate-300 mb-1">
                        Corrective Action Taken *
                      </label>
                      <textarea
                        id="out-fix"
                        required
                        rows={2}
                        value={fix}
                        onChange={(e) => setFix(e.target.value)}
                        placeholder="What fix or mitigation was applied?"
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label htmlFor="out-status" className="block text-xs font-medium text-slate-300 mb-1">
                        Resolution Status *
                      </label>
                      <select
                        id="out-status"
                        value={outcome}
                        onChange={(e) => setOutcome(e.target.value as ResolvedOutcomeInput)}
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      >
                        <option value="resolved">Resolved</option>
                        <option value="partial">Partially Resolved</option>
                        <option value="failed">Failed (Do Not Recommend as Verified Fix)</option>
                        <option value="investigating">Requires Further Investigation</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="out-feedback" className="block text-xs font-medium text-slate-300 mb-1">
                        Feedback on AI Recommendations
                      </label>
                      <select
                        id="out-feedback"
                        value={aiFeedback}
                        onChange={(e) =>
                          setAiFeedback(
                            e.target.value as 'helpful' | 'partially-helpful' | 'not-helpful'
                          )
                        }
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      >
                        <option value="helpful">Helpful — sped up investigation</option>
                        <option value="partially-helpful">Partially helpful</option>
                        <option value="not-helpful">Not helpful / missed root cause</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="out-verify" className="block text-xs font-medium text-slate-300 mb-1">
                        Verification Result
                      </label>
                      <input
                        id="out-verify"
                        type="text"
                        value={verificationResult}
                        onChange={(e) => setVerificationResult(e.target.value)}
                        placeholder="e.g., Repeat load test passed with 0 errors"
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label htmlFor="out-failed" className="block text-xs font-medium text-slate-300 mb-1">
                        Failed Troubleshooting Attempts (optional)
                      </label>
                      <input
                        id="out-failed"
                        type="text"
                        value={failedAttempts}
                        onChange={(e) => setFailedAttempts(e.target.value)}
                        placeholder="Approaches that did NOT resolve the issue"
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label htmlFor="out-lessons" className="block text-xs font-medium text-slate-300 mb-1">
                        Lessons Learned
                      </label>
                      <input
                        id="out-lessons"
                        type="text"
                        value={lessonsLearned}
                        onChange={(e) => setLessonsLearned(e.target.value)}
                        placeholder="Preventive takeaway for future incidents"
                        className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirm}
                      onChange={(e) => setConfirm(e.target.checked)}
                      className="rounded border-slate-600 accent-blue-500"
                    />
                    <span>
                      I confirm this outcome has been verified by an engineer and is ready to retain
                      in operational memory.
                    </span>
                  </label>

                  {outcomeError && (
                    <p role="alert" className="text-xs text-red-300">
                      {outcomeError}
                    </p>
                  )}

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowOutcomeForm(false)}
                      className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 text-sm cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingOutcome}
                      className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {savingOutcome ? 'Retaining...' : 'Save Confirmed Outcome'}
                    </button>
                  </div>
                </form>
              )}

              {/* Human-Confirmed Resolution Block (Distinct from AI Hypotheses!) */}
              {current.record && (
                <section className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-emerald-300">
                      Human-Confirmed Resolution Record
                    </h3>
                    <span className="font-mono text-xs text-emerald-400">
                      {current.memoryRetained ? 'Retained in Memory' : 'Pending Retain'}
                    </span>
                  </div>
                  {current.confirmedCause && (
                    <p className="text-sm text-slate-100">
                      <strong className="text-slate-300">Confirmed Root Cause:</strong>{' '}
                      {current.confirmedCause}
                    </p>
                  )}
                  {current.correctiveAction && (
                    <p className="text-sm text-slate-100">
                      <strong className="text-slate-300">Corrective Action:</strong>{' '}
                      {current.correctiveAction}
                    </p>
                  )}
                  {current.verificationResult && (
                    <p className="text-sm text-slate-200">
                      <strong className="text-slate-400">Verification:</strong>{' '}
                      {current.verificationResult}
                    </p>
                  )}
                  {current.failedAttempts && (
                    <p className="text-sm text-red-200">
                      <strong className="text-red-300">Failed Attempts Logged:</strong>{' '}
                      {current.failedAttempts}
                    </p>
                  )}
                  {current.lessonsLearned && (
                    <p className="text-sm text-slate-300">
                      <strong className="text-slate-400">Lessons Learned:</strong>{' '}
                      {current.lessonsLearned}
                    </p>
                  )}
                </section>
              )}

              {/* Trigger Differences Warning (Anti-Blind-Reuse!) */}
              {current.analysis.triggerDifferences.length > 0 && (
                <section className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 font-display text-sm font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Trigger / Context Differences Detected — Do Not Blindly Reuse Prior Fix</span>
                  </div>
                  <ul className="space-y-1.5 text-sm text-amber-100/90 list-disc pl-5">
                    {current.analysis.triggerDifferences.map((diff, idx) => (
                      <li key={idx}>{diff}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Unsuccessful Approaches to Avoid */}
              {current.analysis.unsuccessfulApproachesToAvoid.length > 0 && (
                <section className="rounded-xl border border-red-500/35 bg-red-950/15 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-red-300 font-display text-sm font-semibold">
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Previously Unsuccessful Approaches — Reconsider Before Attempting</span>
                  </div>
                  <ul className="space-y-2 text-sm text-red-100/90">
                    {current.analysis.unsuccessfulApproachesToAvoid.map((item, idx) => (
                      <li key={idx}>
                        <span className="font-mono text-xs text-red-300">{item.incidentId}:</span>{' '}
                        {item.attempt} — <span className="text-slate-400">{item.reason}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Supporting Historical Evidence */}
              <section className="rounded-xl border border-slate-800 bg-[#080E1E] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-white">
                    Supporting Historical Evidence ({current.analysis.supportingEvidence.length})
                  </h3>
                  <span className="font-mono text-xs text-slate-400">
                    {current.analysis.modeLabel}
                  </span>
                </div>

                {current.analysis.supportingEvidence.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No matching historical memories were returned during this investigation.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {current.analysis.supportingEvidence.map((ev, idx) => (
                      <details
                        key={ev.id}
                        open={idx === 0}
                        className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5"
                      >
                        <summary className="cursor-pointer text-sm font-medium text-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {ev.relatedIncidentId ? `${ev.relatedIncidentId} · ` : ''}
                            {ev.relatedTitle || ev.text.slice(0, 95)}
                          </span>
                          <span
                            className={`font-mono text-xs ${
                              ev.isFailedAttempt ? 'text-red-400' : 'text-cyan-400'
                            }`}
                          >
                            {ev.isFailedAttempt ? 'Failed Attempt' : ev.outcome || 'Memory'}
                          </span>
                        </summary>
                        <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{ev.text}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-500">
                          <span>Why relevant: {ev.relevanceReason}</span>
                          {ev.relatedIncidentId &&
                            incidents.some((r) => r.id === ev.relatedIncidentId) && (
                              <button
                                type="button"
                                onClick={() => onSelectId(ev.relatedIncidentId!)}
                                className="text-blue-400 hover:text-blue-300 cursor-pointer"
                              >
                                Inspect {ev.relatedIncidentId} ↗
                              </button>
                            )}
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </section>

              {/* Matched Approved Runbooks */}
              {matchedRunbooks.length > 0 && (
                <section className="rounded-xl border border-cyan-500/30 bg-cyan-950/15 p-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-cyan-300">
                    Recommended Human-Approved Runbooks ({matchedRunbooks.length})
                  </h3>
                  {matchedRunbooks.map((rb) => (
                    <div key={rb.id} className="space-y-1.5 text-sm">
                      <p className="font-semibold text-white">
                        {rb.title}{' '}
                        <span className="font-mono text-xs text-emerald-400">
                          ({rb.id} · Approved by {rb.approvedBy})
                        </span>
                      </p>
                      <p className="text-xs text-slate-300">
                        First resolution step: {rb.resolutionProcedure[0]}
                      </p>
                    </div>
                  ))}
                </section>
              )}

              {/* AI Root Cause Investigation Panel */}
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <h3 className="font-display text-base font-semibold text-white">
                    AI Investigation Analysis
                  </h3>
                  <span className="font-mono text-xs text-amber-300">
                    AI-Generated Hypotheses · Verify Before Acting · No Auto-Execution
                  </span>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">{current.analysis.summary}</p>

                {/* Observed Symptoms & Deployment Context */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-slate-800 bg-[#080E1E] p-4">
                    <h4 className="font-mono text-xs text-slate-400 mb-2">Observed Symptoms</h4>
                    <ul className="space-y-1 text-sm text-slate-200 list-disc pl-4">
                      {current.analysis.observedSymptoms.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#080E1E] p-4">
                    <h4 className="font-mono text-xs text-slate-400 mb-2">
                      Deployment & Log Context
                    </h4>
                    <p className="text-xs text-slate-300">
                      {current.deploymentInfo || 'No deployment details supplied.'}
                    </p>
                    {current.errorLogs && (
                      <pre className="mt-2 p-2.5 rounded bg-[#050814] border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-28">
                        {current.errorLogs}
                      </pre>
                    )}
                  </div>
                </div>

                {/* Possible Root Causes */}
                <div className="space-y-2.5">
                  <h4 className="font-display text-sm font-semibold text-white">
                    Possible Root Causes
                  </h4>
                  {current.analysis.possibleRootCauses.map((rc, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-[#080E1E] p-4 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{rc.hypothesis}</span>
                        <span
                          className={`font-mono text-xs ${
                            rc.basis === 'confirmed-history' ? 'text-cyan-400' : 'text-violet-300'
                          }`}
                        >
                          {rc.basis === 'confirmed-history'
                            ? 'Grounded in Confirmed History'
                            : 'AI Hypothesis (Unverified)'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400">{rc.reasoning}</p>
                      {rc.warning && <p className="text-xs text-amber-300">{rc.warning}</p>}
                    </div>
                  ))}
                </div>

                {/* Recommended Diagnostic Checks */}
                <div className="space-y-2.5">
                  <h4 className="font-display text-sm font-semibold text-white">
                    Recommended Diagnostic Checks
                  </h4>
                  <div className="space-y-2">
                    {current.analysis.diagnosticChecks.map((chk, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-800 bg-[#080E1E] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-white">{chk.question}</p>
                          {chk.basedOn && (
                            <span className="font-mono text-xs text-cyan-400">
                              Informed by {chk.basedOn}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5">
                          <span className="text-slate-300 font-medium">Observable test:</span>{' '}
                          {chk.observableTest}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Suggested Resolution Steps */}
                <div className="space-y-2">
                  <h4 className="font-display text-sm font-semibold text-white">
                    Suggested Resolution Steps
                  </h4>
                  <ol className="space-y-2 list-decimal pl-5 text-sm text-slate-300">
                    {current.analysis.suggestedSteps.map((st, idx) => (
                      <li key={idx}>
                        <span>{st.step}</span>{' '}
                        <span className="font-mono text-xs text-slate-500">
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

                {/* Alternative Explanations, Preventive, Missing Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
                  <div>
                    <h4 className="font-mono text-xs text-slate-400 mb-2">
                      Alternative Explanations
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {current.analysis.alternativeExplanations.map((alt, idx) => (
                        <li key={idx}>{alt}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-mono text-xs text-slate-400 mb-2">
                      Preventive Recommendations
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {current.analysis.preventiveRecommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-mono text-xs text-slate-400 mb-2">Missing Information</h4>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {current.analysis.missingInformation.map((info, idx) => (
                        <li key={idx}>{info}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Incident Timeline */}
                {current.timeline && current.timeline.length > 0 && (
                  <div className="pt-3 border-t border-slate-800">
                    <h4 className="font-mono text-xs text-slate-400 mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      Audit Timeline
                    </h4>
                    <ul className="space-y-1.5 text-xs font-mono text-slate-400">
                      {current.timeline.map((t, idx) => (
                        <li key={idx}>
                          <span className="text-slate-500">{t.timestamp.slice(11, 19)}Z</span> ·{' '}
                          <span className="text-cyan-400">{t.label}</span> — {t.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            </>
          )}
        </article>
      </div>
    </div>
  );
};
