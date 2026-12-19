import type {
  AnalyticsSummary,
  BankScope,
  DemoScenario,
  HealthStatus,
  Incident,
  MemoryComparison,
  MemoryExplorerData,
  ResolvedOutcomeInput,
  Runbook,
  SeverityLevel,
} from '../../lib/types.ts';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed (HTTP ${response.status})`;
    throw new Error(msg);
  }
  return payload as T;
}

export const api = {
  getHealth: () => requestJson<HealthStatus>('/api/health'),

  testHindsight: (bank: BankScope) =>
    requestJson<{
      ok: boolean;
      mode: string;
      bankId: string;
      message: string;
      resultCount?: number;
    }>('/api/hindsight/test', {
      method: 'POST',
      body: JSON.stringify({ bank }),
    }),

  listIncidents: (bank: BankScope) =>
    requestJson<{ bank: BankScope; mode: string; records: Incident[] }>(
      `/api/incidents?bank=${encodeURIComponent(bank)}`
    ),

  createIncident: (
    bank: BankScope,
    payload: {
      title: string;
      service: string;
      environment: string;
      severity: SeverityLevel;
      incident: string;
      symptoms: string;
      errorLogs: string;
      deploymentInfo: string;
      occurredAt?: string;
      allowDuplicate?: boolean;
    }
  ) =>
    requestJson<{ records: Incident[]; incident: Incident; id: string }>('/api/incidents', {
      method: 'POST',
      body: JSON.stringify({ ...payload, bank }),
    }),

  recordOutcome: (
    bank: BankScope,
    id: string,
    payload: {
      cause: string;
      fix: string;
      outcome: ResolvedOutcomeInput;
      failedAttempts?: string;
      verificationResult?: string;
      lessonsLearned?: string;
      aiFeedback?: 'helpful' | 'partially-helpful' | 'not-helpful';
      aiFeedbackNote?: string;
      confirm: boolean;
    }
  ) =>
    requestJson<{ records: Incident[]; incident: Incident; id: string }>(
      `/api/incidents/${encodeURIComponent(id)}/outcome`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, bank }),
      }
    ),

  retryRetain: (bank: BankScope, id: string) =>
    requestJson<{ records: Incident[]; incident: Incident }>(
      `/api/incidents/${encodeURIComponent(id)}/retry-retain`,
      {
        method: 'POST',
        body: JSON.stringify({ bank }),
      }
    ),

  compareMemory: (
    bank: BankScope,
    payload:
      | { incidentId: string }
      | {
          title: string;
          service: string;
          environment: string;
          severity: SeverityLevel;
          incident: string;
          symptoms: string;
          errorLogs: string;
          deploymentInfo: string;
        }
  ) =>
    requestJson<MemoryComparison>('/api/compare', {
      method: 'POST',
      body: JSON.stringify({ ...payload, bank }),
    }),

  getMemories: (bank: BankScope, q = '', service = 'all') =>
    requestJson<MemoryExplorerData>(
      `/api/memories?bank=${encodeURIComponent(bank)}&q=${encodeURIComponent(q)}&service=${encodeURIComponent(service)}`
    ),

  listRunbooks: (bank: BankScope) =>
    requestJson<{ bank: BankScope; runbooks: Runbook[] }>(
      `/api/runbooks?bank=${encodeURIComponent(bank)}`
    ),

  createRunbook: (
    bank: BankScope,
    payload: {
      title: string;
      services: string[];
      symptoms: string[];
      prerequisites: string;
      diagnosticSteps: string[];
      resolutionProcedure: string[];
      verificationChecklist: string[];
      rollbackConsiderations: string;
      relatedIncidentIds: string[];
    }
  ) =>
    requestJson<{ runbooks: Runbook[]; runbook: Runbook }>('/api/runbooks', {
      method: 'POST',
      body: JSON.stringify({ ...payload, bank }),
    }),

  draftRunbookFromIncident: (bank: BankScope, incidentId: string) =>
    requestJson<{ runbooks: Runbook[]; runbook: Runbook }>(
      `/api/runbooks/draft-from-incident/${encodeURIComponent(incidentId)}`,
      {
        method: 'POST',
        body: JSON.stringify({ bank }),
      }
    ),

  approveRunbook: (bank: BankScope, runbookId: string, approvedBy: string) =>
    requestJson<{ runbooks: Runbook[]; runbook: Runbook }>(
      `/api/runbooks/${encodeURIComponent(runbookId)}/approve`,
      {
        method: 'PATCH',
        body: JSON.stringify({ bank, approvedBy }),
      }
    ),

  deleteRunbook: (bank: BankScope, runbookId: string) =>
    requestJson<{ runbooks: Runbook[] }>(
      `/api/runbooks/${encodeURIComponent(runbookId)}?bank=${encodeURIComponent(bank)}`,
      { method: 'DELETE' }
    ),

  getAnalytics: (bank: BankScope) =>
    requestJson<AnalyticsSummary>(`/api/analytics?bank=${encodeURIComponent(bank)}`),

  getDemoScenarios: () =>
    requestJson<{ scenarios: DemoScenario[] }>('/api/demo/scenarios'),

  resetDemoBank: () =>
    requestJson<{ ok: true }>('/api/demo/reset', { method: 'POST', body: JSON.stringify({}) }),
};
