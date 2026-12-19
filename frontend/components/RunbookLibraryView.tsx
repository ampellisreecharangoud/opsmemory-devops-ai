import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Plus, Trash2, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { BankScope, Runbook } from '../../lib/types.ts';

interface RunbookLibraryViewProps {
  bank: BankScope;
  runbooks: Runbook[];
  onUpdated: (runbooks: Runbook[], changed?: Runbook) => void;
  onSelectIncident: (incidentId: string) => void;
}

export const RunbookLibraryView: React.FC<RunbookLibraryViewProps> = ({
  bank,
  runbooks,
  onUpdated,
  onSelectIncident,
}) => {
  const [filter, setFilter] = useState<'all' | 'approved' | 'draft'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(runbooks[0]?.id ?? null);
  const [showCreate, setShowCreate] = useState(false);
  const [approverName, setApproverName] = useState('On-Call SRE');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Create form state
  const [title, setTitle] = useState('');
  const [services, setServices] = useState('checkout-service');
  const [symptoms, setSymptoms] = useState('HTTP 503, DB connection timeout');
  const [prerequisites, setPrerequisites] = useState(
    'Read-only DB metrics access, deployment audit access, and staging rollback permissions.'
  );
  const [diagnosticSteps, setDiagnosticSteps] = useState(
    'Compare active DB connections against pool ceiling\nInspect recent deployment commits before restarting'
  );
  const [resolutionProcedure, setResolutionProcedure] = useState(
    'Verify root cause via telemetry\nApply minimal reversible mitigation and monitor p99 latency'
  );
  const [verificationChecklist, setVerificationChecklist] = useState(
    'HTTP 5xx rate returns to 0%\nConnection pool utilization remains below 70%'
  );
  const [rollbackConsiderations, setRollbackConsiderations] = useState(
    'Revert config or image tag immediately if error rate increases after applying the change.'
  );

  const visible = useMemo(() => {
    return runbooks.filter((rb) => filter === 'all' || rb.status === filter);
  }, [runbooks, filter]);

  const current = visible.find((rb) => rb.id === selectedId) ?? visible[0] ?? null;

  const handleApprove = async (rb: Runbook) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.approveRunbook(bank, rb.id, approverName.trim() || 'SRE Reviewer');
      onUpdated(res.runbooks, res.runbook);
      setMessage(
        `Runbook "${res.runbook.title}" approved by ${res.runbook.approvedBy}. It will now be recommended in matching investigations.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to approve runbook.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (rb: Runbook) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.deleteRunbook(bank, rb.id);
      onUpdated(res.runbooks);
      setSelectedId(res.runbooks[0]?.id ?? null);
      setMessage(`Deleted runbook ${rb.id}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete runbook.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Runbook title is required.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const splitLines = (v: string) =>
        v
          .split(/\n/)
          .map((s) => s.trim())
          .filter(Boolean);
      const splitCsv = (v: string) =>
        v
          .split(/,|\n/)
          .map((s) => s.trim())
          .filter(Boolean);

      const res = await api.createRunbook(bank, {
        title: title.trim(),
        services: splitCsv(services),
        symptoms: splitCsv(symptoms),
        prerequisites: prerequisites.trim(),
        diagnosticSteps: splitLines(diagnosticSteps),
        resolutionProcedure: splitLines(resolutionProcedure),
        verificationChecklist: splitLines(verificationChecklist),
        rollbackConsiderations: rollbackConsiderations.trim(),
        relatedIncidentIds: [],
      });
      onUpdated(res.runbooks, res.runbook);
      setSelectedId(res.runbook.id);
      setShowCreate(false);
      setTitle('');
      setMessage(
        `Created draft runbook ${res.runbook.id}. Review and approve it to enable recommendations.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create runbook.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cyan-400">
            Human-Reviewed Operational Procedures · Draft vs. Approved Gate
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Runbook Library
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            AI-drafted runbooks remain in <strong>Draft</strong> status until explicitly approved by
            an engineer. Only <strong>Approved</strong> runbooks are recommended during incident
            investigations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {showCreate ? 'Close Form' : 'New Draft Runbook'}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-slate-800 w-fit">
        {(['all', 'approved', 'draft'] as const).map((f) => {
          const count =
            f === 'all' ? runbooks.length : runbooks.filter((r) => r.status === f).length;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap cursor-pointer ${
                filter === f ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {f} · <span className="tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {message && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5 text-sm text-emerald-200"
        >
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/25 p-3.5 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {/* New Runbook Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-blue-500/40 bg-[#0B1120] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-white">
            Create Draft Runbook
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="rb-title" className="block text-xs text-slate-300 mb-1">
                Runbook Title *
              </label>
              <input
                id="rb-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Mitigate Checkout DB Connection Pool Exhaustion"
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="rb-services" className="block text-xs text-slate-300 mb-1">
                Affected Services (comma-separated)
              </label>
              <input
                id="rb-services"
                value={services}
                onChange={(e) => setServices(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label htmlFor="rb-symptoms" className="block text-xs text-slate-300 mb-1">
                Triggering Symptoms (comma-separated)
              </label>
              <input
                id="rb-symptoms"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="rb-prereq" className="block text-xs text-slate-300 mb-1">
                Prerequisites
              </label>
              <input
                id="rb-prereq"
                value={prerequisites}
                onChange={(e) => setPrerequisites(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="rb-diag" className="block text-xs text-slate-300 mb-1">
                Diagnostic Steps (one per line)
              </label>
              <textarea
                id="rb-diag"
                rows={3}
                value={diagnosticSteps}
                onChange={(e) => setDiagnosticSteps(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="rb-res" className="block text-xs text-slate-300 mb-1">
                Resolution Procedure (one per line)
              </label>
              <textarea
                id="rb-res"
                rows={3}
                value={resolutionProcedure}
                onChange={(e) => setResolutionProcedure(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="rb-verify" className="block text-xs text-slate-300 mb-1">
                Verification Checklist (one per line)
              </label>
              <textarea
                id="rb-verify"
                rows={2}
                value={verificationChecklist}
                onChange={(e) => setVerificationChecklist(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="rb-rollback" className="block text-xs text-slate-300 mb-1">
                Rollback Considerations
              </label>
              <textarea
                id="rb-rollback"
                rows={2}
                value={rollbackConsiderations}
                onChange={(e) => setRollbackConsiderations(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              Save as Draft
            </button>
          </div>
        </form>
      )}

      {/* Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-2.5">
          {visible.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 text-sm text-slate-400">
              No runbooks in this view yet. Draft one from a resolved incident in Incident History or
              click &ldquo;New Draft Runbook&rdquo;.
            </div>
          ) : (
            visible.map((rb) => {
              const active = current?.id === rb.id;
              return (
                <button
                  key={rb.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(rb.id)}
                  className={`w-full text-left rounded-xl border p-4 cursor-pointer ${
                    active
                      ? 'border-blue-500/70 bg-[#0F1B33]'
                      : 'border-slate-800 bg-[#0B1120] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-slate-400">{rb.id}</span>
                    <span
                      className={
                        rb.status === 'approved'
                          ? 'text-emerald-400 font-semibold'
                          : 'text-amber-300 font-semibold'
                      }
                    >
                      {rb.status === 'approved' ? 'Approved' : 'Draft (Review Required)'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white mt-2">{rb.title}</p>
                  <p className="font-mono text-xs text-slate-500 mt-1.5">
                    {rb.services.join(', ')}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <article className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-5">
          {!current ? (
            <div className="py-10 text-center text-slate-400">
              <BookOpen className="w-7 h-7 text-slate-600 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm">Select a runbook to inspect or approve its procedure.</p>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-800 pb-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-slate-400">
                    {current.id} · Source:{' '}
                    {current.createdBy === 'ai-draft' ? 'AI Draft from Incident' : 'Engineer Authored'}
                  </span>
                  <span
                    className={
                      current.status === 'approved'
                        ? 'text-emerald-400 font-semibold'
                        : 'text-amber-300 font-semibold'
                    }
                  >
                    {current.status === 'approved'
                      ? `Approved by ${current.approvedBy}`
                      : 'Draft — Not Recommended Until Approved'}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-white">{current.title}</h2>
                <p className="font-mono text-xs text-cyan-300">
                  Services: {current.services.join(', ')}
                </p>
              </div>

              {/* Human Approval Gate */}
              {current.status === 'draft' && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Human Approval Required</span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Review all diagnostic, resolution, and rollback steps below before approving.
                    </p>
                    <input
                      type="text"
                      aria-label="Approver name"
                      value={approverName}
                      onChange={(e) => setApproverName(e.target.value)}
                      placeholder="Reviewer name"
                      className="w-full sm:w-64 rounded-lg bg-[#050814] border border-slate-700 px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleApprove(current)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Approve Runbook
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#080E1E] p-4">
                  <h3 className="font-mono text-xs text-slate-400 mb-2">Matching Symptoms</h3>
                  <ul className="list-disc pl-4 space-y-1 text-sm text-slate-200">
                    {current.symptoms.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#080E1E] p-4">
                  <h3 className="font-mono text-xs text-slate-400 mb-2">Prerequisites</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{current.prerequisites}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-sm font-semibold text-white mb-2">
                    Diagnostic Steps
                  </h3>
                  <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-300">
                    {current.diagnosticSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h3 className="font-display text-sm font-semibold text-white mb-2">
                    Resolution Procedure
                  </h3>
                  <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-200">
                    {current.resolutionProcedure.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h3 className="font-display text-sm font-semibold text-white mb-2">
                    Verification Checklist
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-emerald-200/90">
                    {current.verificationChecklist.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#080E1E] p-4">
                  <h3 className="font-mono text-xs text-amber-300 mb-1.5">
                    Rollback Considerations
                  </h3>
                  <p className="text-sm text-slate-300">{current.rollbackConsiderations}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
                  <span>Related incidents:</span>
                  {current.relatedIncidentIds.length === 0 ? (
                    <span>None linked</span>
                  ) : (
                    current.relatedIncidentIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectIncident(id)}
                        className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                      >
                        {id} ↗
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(current)}
                  className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete Runbook
                </button>
              </div>
            </>
          )}
        </article>
      </div>
    </div>
  );
};
