export type SeverityLevel = 'P1' | 'P2' | 'P3' | 'P4';

export type OutcomeStatus = 'open' | 'resolved' | 'partial' | 'failed' | 'investigating';

export type ResolvedOutcomeInput = 'resolved' | 'partial' | 'failed' | 'investigating';

export type BankScope = 'workspace' | 'demo';

export type MemoryMode = 'hindsight-cloud' | 'offline-rehearsal';

export interface EvidenceItem {
  id: string;
  source: string;
  text: string;
  relatedIncidentId?: string;
  relatedTitle?: string;
  service?: string;
  outcome?: OutcomeStatus;
  isFailedAttempt: boolean;
  relevanceReason: string;
  createdAt?: string;
}

export interface RootCauseHypothesis {
  hypothesis: string;
  basis: 'confirmed-history' | 'ai-hypothesis';
  reasoning: string;
  warning?: string;
}

export interface DiagnosticCheck {
  question: string;
  observableTest: string;
  basedOn?: string;
}

export interface SuggestedStep {
  step: string;
  status: 'unverified-suggestion' | 'verified-past-procedure';
  referenceIncidentId?: string;
}

export interface AvoidApproach {
  incidentId: string;
  attempt: string;
  reason: string;
}

export interface InvestigationAnalysis {
  mode: MemoryMode;
  modeLabel: string;
  usedMemory: boolean;
  summary: string;
  observedSymptoms: string[];
  possibleRootCauses: RootCauseHypothesis[];
  supportingEvidence: EvidenceItem[];
  triggerDifferences: string[];
  diagnosticChecks: DiagnosticCheck[];
  suggestedSteps: SuggestedStep[];
  alternativeExplanations: string[];
  unsuccessfulApproachesToAvoid: AvoidApproach[];
  preventiveRecommendations: string[];
  missingInformation: string[];
  matchedRunbookIds: string[];
  rawAdvice: string;
  llmProvider?: string;
}

export interface RedactionSummary {
  count: number;
  categories: string[];
}

export interface IncidentTimelineEntry {
  timestamp: string;
  label: string;
  actor: 'system' | 'hindsight' | 'engineer';
  detail: string;
}

export interface Incident {
  id: string;
  bank: BankScope;
  title: string;
  service: string;
  environment: string;
  severity: SeverityLevel;
  time: string;
  occurredAt: string;
  createdAt: string;
  resolvedAt?: string;
  incident: string;
  symptoms: string;
  errorLogs: string;
  deploymentInfo: string;
  evidence: string[];
  advice: string;
  analysis: InvestigationAnalysis;
  redaction: RedactionSummary;
  outcome?: OutcomeStatus;
  record?: string;
  confirmedCause?: string;
  correctiveAction?: string;
  failedAttempts?: string;
  verificationResult?: string;
  lessonsLearned?: string;
  aiFeedback?: 'helpful' | 'partially-helpful' | 'not-helpful';
  aiFeedbackNote?: string;
  memoryRetained: boolean;
  memoryRetainedAt?: string;
  memoryError?: string;
  memoryAssisted?: boolean;
  timeline: IncidentTimelineEntry[];
}

export interface Runbook {
  id: string;
  bank: BankScope;
  title: string;
  status: 'draft' | 'approved';
  services: string[];
  symptoms: string[];
  prerequisites: string;
  diagnosticSteps: string[];
  resolutionProcedure: string[];
  verificationChecklist: string[];
  rollbackConsiderations: string;
  relatedIncidentIds: string[];
  createdBy: 'ai-draft' | 'engineer';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryComparison {
  incidentInput: {
    title: string;
    service: string;
    environment: string;
    severity: SeverityLevel;
    incident: string;
    symptoms: string;
    errorLogs: string;
    deploymentInfo: string;
  };
  withoutMemory: InvestigationAnalysis;
  withMemory: InvestigationAnalysis;
  highlights: {
    additionalEvidenceCount: number;
    referencedIncidentIds: string[];
    verifiedFixesSurfaced: number;
    failedApproachesFlagged: number;
    triggerDifferencesDetected: number;
    matchedApprovedRunbooks: number;
    memorySpecificChecksCount: number;
    summaryPoints: string[];
  };
  redaction: RedactionSummary;
  generatedAt: string;
}

export interface MemoryGraphNode {
  id: string;
  label: string;
  type: 'incident' | 'service' | 'cause' | 'resolution';
  status?: string;
  meta?: string;
}

export interface MemoryGraphEdge {
  source: string;
  target: string;
  relation: string;
}

export interface MemoryExplorerData {
  mode: MemoryMode;
  modeLabel: string;
  bankId: string;
  entries: EvidenceItem[];
  services: string[];
  graph: {
    nodes: MemoryGraphNode[];
    edges: MemoryGraphEdge[];
  };
}

export interface AnalyticsSummary {
  bank: BankScope;
  mode: MemoryMode;
  totalIncidents: number;
  activeIncidents: number;
  resolvedIncidents: number;
  partialIncidents: number;
  failedIncidents: number;
  investigatingIncidents: number;
  recurringIncidents: number;
  averageResolutionMinutes: number | null;
  verifiedMemoryAssistedResolutions: number;
  retainedMemoriesCount: number;
  approvedRunbooksCount: number;
  draftRunbooksCount: number;
  severityDistribution: { severity: SeverityLevel; count: number }[];
  affectedServices: { service: string; total: number; resolved: number; recurring: number }[];
  trends: { date: string; total: number; resolved: number; memoryAssisted: number }[];
  recentActivity: {
    id: string;
    title: string;
    service: string;
    severity: SeverityLevel;
    status: OutcomeStatus;
    time: string;
    evidenceCount: number;
    memoryRetained: boolean;
  }[];
}

export interface DemoScenario {
  id: string;
  stepNumber: number;
  title: string;
  badge: string;
  goal: string;
  whatToWatch: string;
  incident: {
    title: string;
    service: string;
    environment: string;
    severity: SeverityLevel;
    incident: string;
    symptoms: string;
    errorLogs: string;
    deploymentInfo: string;
  };
  suggestedOutcome?: {
    cause: string;
    fix: string;
    failedAttempts?: string;
    verificationResult: string;
    outcome: ResolvedOutcomeInput;
    lessonsLearned: string;
  };
}

export interface HealthStatus {
  status: 'ok';
  mode: MemoryMode;
  modeLabel: string;
  hindsightConfigured: boolean;
  hindsightBaseUrl: string;
  workspaceBankId: string;
  demoBankId: string;
  groqConfigured: boolean;
  databaseEngine: string;
  persistenceReady: boolean;
}
