import React, { useMemo, useState } from 'react';
import { ShieldCheck, Sparkles, AlertTriangle, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import type { BankScope, DemoScenario, Incident, SeverityLevel } from '../../lib/types.ts';

interface NewIncidentViewProps {
  bank: BankScope;
  scenarios: DemoScenario[];
  hindsightConfigured: boolean;
  onCreated: (records: Incident[], created: Incident) => void;
}

const PROGRESS_STAGES = [
  'Validating inputs & redacting sensitive credentials...',
  'Querying persistent memory (RECALL) & approved runbooks...',
  'Synthesizing hypotheses, trigger differences & diagnostic checks (REFLECT)...',
];

function detectClientSecrets(text: string): string[] {
  const found: string[] = [];
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) found.push('Private key');
  if (/(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s/]+:[^@\s]+@/i.test(text)) {
    found.push('Database URL credentials');
  }
  if (/\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]{12,}/i.test(text)) found.push('Bearer token');
  if (/\b(sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z\-_]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/.test(text)) {
    found.push('API key');
  }
  if (/\b(password|secret|api[_-]?key)\s*[=:]\s*[^\s'",;}{]{4,}/i.test(text)) {
    found.push('Secret assignment');
  }
  return found;
}

export const NewIncidentView: React.FC<NewIncidentViewProps> = ({
  bank,
  scenarios,
  hindsightConfigured,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [service, setService] = useState('checkout-service');
  const [environment, setEnvironment] = useState('staging');
  const [severity, setSeverity] = useState<SeverityLevel>('P1');
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [incident, setIncident] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [errorLogs, setErrorLogs] = useState('');
  const [deploymentInfo, setDeploymentInfo] = useState('');

  const [busy, setBusy] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState('');

  const detectedSecrets = useMemo(
    () => detectClientSecrets([title, incident, symptoms, errorLogs, deploymentInfo].join('\n')),
    [title, incident, symptoms, errorLogs, deploymentInfo]
  );

  const loadSample = (scenario: DemoScenario) => {
    setTitle(scenario.incident.title);
    setService(scenario.incident.service);
    setEnvironment(scenario.incident.environment);
    setSeverity(scenario.incident.severity);
    setIncident(scenario.incident.incident);
    setSymptoms(scenario.incident.symptoms);
    setErrorLogs(scenario.incident.errorLogs);
    setDeploymentInfo(scenario.incident.deploymentInfo);
    setOccurredAt(new Date().toISOString().slice(0, 16));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !service.trim() || !incident.trim()) {
      setError('Incident title, service name, and incident description are required.');
      return;
    }

    setBusy(true);
    setError('');
    setStageIndex(0);

    const t1 = window.setTimeout(() => setStageIndex(1), 220);
    const t2 = window.setTimeout(() => setStageIndex(2), 520);

    try {
      const result = await api.createIncident(bank, {
        title: title.trim(),
        service: service.trim(),
        environment: environment.trim(),
        severity,
        incident: incident.trim(),
        symptoms: symptoms.trim(),
        errorLogs: errorLogs.trim(),
        deploymentInfo: deploymentInfo.trim(),
        occurredAt: occurredAt ? new Date(occurredAt).toISOString() : new Date().toISOString(),
      });
      onCreated(result.records, result.incident);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyse incident.');
    } finally {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <p className="font-mono text-xs text-slate-400">
          Report & Investigate ·{' '}
          {hindsightConfigured ? 'Hindsight Cloud Recall Active' : 'Offline Rehearsal Mode'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
          Report New Incident
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Submit synthetic operational details. Secrets, API keys, and DB connection strings are
          automatically redacted on the server before querying external services.
        </p>
      </div>

      {/* Realistic Sample Incident Quick-Fill */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-mono text-cyan-300">
            Load Realistic Synthetic Sample Incident
          </span>
          <span className="text-xs text-slate-500">Click any scenario to populate fields</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {scenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => loadSample(sc)}
              className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 bg-slate-900/70 hover:bg-slate-800 text-xs text-slate-200 whitespace-nowrap cursor-pointer"
            >
              {sc.stepNumber}. {sc.title}
            </button>
          ))}
        </div>
      </div>

      {detectedSecrets.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 flex items-start gap-3 text-sm text-amber-200"
        >
          <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">Sensitive patterns detected — automatic redaction active</p>
            <p className="text-xs text-amber-200/80 mt-0.5">
              Detected: {detectedSecrets.join(', ')}. The backend will scrub these before storing or
              calling Hindsight.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="inc-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Incident Title *
            </label>
            <input
              id="inc-title"
              type="text"
              required
              maxLength={240}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Checkout HTTP 503 and DB connection timeouts under sustained traffic"
              className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div>
            <label htmlFor="inc-service" className="block text-xs font-medium text-slate-300 mb-1.5">
              Service Name *
            </label>
            <input
              id="inc-service"
              type="text"
              required
              maxLength={120}
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="checkout-service"
              className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inc-env" className="block text-xs font-medium text-slate-300 mb-1.5">
                Environment *
              </label>
              <select
                id="inc-env"
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2.5 text-sm text-white"
              >
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="qa">QA</option>
                <option value="development">Development</option>
              </select>
            </div>

            <div>
              <label htmlFor="inc-severity" className="block text-xs font-medium text-slate-300 mb-1.5">
                Severity *
              </label>
              <select
                id="inc-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3 py-2.5 text-sm text-white"
              >
                <option value="P1">P1 – Critical</option>
                <option value="P2">P2 – High</option>
                <option value="P3">P3 – Medium</option>
                <option value="P4">P4 – Low</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="inc-time" className="block text-xs font-medium text-slate-300 mb-1.5">
              Date and Time
            </label>
            <input
              id="inc-time"
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-sm font-mono text-white"
            />
          </div>

          <div>
            <label htmlFor="inc-deploy" className="block text-xs font-medium text-slate-300 mb-1.5">
              Recent Deployment Information
            </label>
            <input
              id="inc-deploy"
              type="text"
              maxLength={1000}
              value={deploymentInfo}
              onChange={(e) => setDeploymentInfo(e.target.value)}
              placeholder="e.g., v2.15.1 deployed 2 minutes ago; Terraform updated DB host config"
              className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="inc-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
            Incident Description *
          </label>
          <textarea
            id="inc-desc"
            required
            rows={4}
            maxLength={4000}
            value={incident}
            onChange={(e) => setIncident(e.target.value)}
            placeholder="Describe what failed, when it started, traffic conditions, and blast radius..."
            className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
          />
        </div>

        <div>
          <label htmlFor="inc-symptoms" className="block text-xs font-medium text-slate-300 mb-1.5">
            Observed Symptoms (comma or newline separated)
          </label>
          <textarea
            id="inc-symptoms"
            rows={2}
            maxLength={2000}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="HTTP 503 Service Unavailable, p99 latency > 30s, active DB pool connections 50/50"
            className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
          />
        </div>

        <div>
          <label htmlFor="inc-logs" className="block text-xs font-medium text-slate-300 mb-1.5">
            Error Logs (auto-redacted before transmission)
          </label>
          <textarea
            id="inc-logs"
            rows={4}
            maxLength={4000}
            value={errorLogs}
            onChange={(e) => setErrorLogs(e.target.value)}
            placeholder="Paste sanitized error logs or stack traces..."
            className="w-full rounded-lg bg-[#050814] border border-slate-700 px-3.5 py-2.5 text-xs font-mono text-slate-200 placeholder:text-slate-500"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/40 bg-red-950/30 p-3.5 flex items-center gap-2.5 text-sm text-red-200"
          >
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {busy && (
          <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/20 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-cyan-200">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{PROGRESS_STAGES[stageIndex]}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {PROGRESS_STAGES.map((label, i) => (
                <div
                  key={label}
                  className={`h-1 rounded-full ${
                    i <= stageIndex ? 'bg-cyan-400' : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <span className="text-xs font-mono text-slate-400">
            Human verification is always required before recording resolutions or executing changes.
          </span>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {busy ? 'Analysing Incident...' : 'Analyse Incident'}
          </button>
        </div>
      </form>
    </div>
  );
};
