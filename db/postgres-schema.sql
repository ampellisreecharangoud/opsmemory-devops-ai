-- OpsMemory AI — PostgreSQL Schema (for external DATABASE_URL deployments)
-- Separates structured operational records from Hindsight persistent memory.

CREATE TABLE IF NOT EXISTS incidents (
  id VARCHAR(20) PRIMARY KEY,
  bank VARCHAR(20) NOT NULL DEFAULT 'workspace' CHECK (bank IN ('workspace', 'demo')),
  title VARCHAR(240) NOT NULL,
  service_name VARCHAR(120) NOT NULL,
  environment VARCHAR(60) NOT NULL,
  severity VARCHAR(4) NOT NULL CHECK (severity IN ('P1', 'P2', 'P3', 'P4')),
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  incident_description TEXT NOT NULL,
  symptoms TEXT NOT NULL DEFAULT '',
  error_logs TEXT NOT NULL DEFAULT '',
  deployment_info TEXT NOT NULL DEFAULT '',
  analysis_json JSONB NOT NULL,
  redaction_json JSONB NOT NULL DEFAULT '{"count":0,"categories":[]}',
  outcome VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (outcome IN ('open', 'resolved', 'partial', 'failed', 'investigating')),
  confirmed_cause TEXT,
  corrective_action TEXT,
  failed_attempts TEXT,
  verification_result TEXT,
  lessons_learned TEXT,
  ai_feedback VARCHAR(32),
  ai_feedback_note TEXT,
  memory_retained BOOLEAN NOT NULL DEFAULT FALSE,
  memory_retained_at TIMESTAMPTZ,
  memory_error TEXT,
  memory_assisted BOOLEAN NOT NULL DEFAULT FALSE,
  timeline_json JSONB NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_incidents_bank_created ON incidents (bank, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_service ON incidents (service_name);
CREATE INDEX IF NOT EXISTS idx_incidents_outcome ON incidents (outcome);

CREATE TABLE IF NOT EXISTS runbooks (
  id VARCHAR(20) PRIMARY KEY,
  bank VARCHAR(20) NOT NULL DEFAULT 'workspace' CHECK (bank IN ('workspace', 'demo')),
  title VARCHAR(240) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved')),
  services TEXT[] NOT NULL DEFAULT '{}',
  symptoms TEXT[] NOT NULL DEFAULT '{}',
  prerequisites TEXT NOT NULL DEFAULT '',
  diagnostic_steps JSONB NOT NULL DEFAULT '[]',
  resolution_procedure JSONB NOT NULL DEFAULT '[]',
  verification_checklist JSONB NOT NULL DEFAULT '[]',
  rollback_considerations TEXT NOT NULL DEFAULT '',
  related_incident_ids TEXT[] NOT NULL DEFAULT '{}',
  created_by VARCHAR(20) NOT NULL DEFAULT 'engineer' CHECK (created_by IN ('ai-draft', 'engineer')),
  approved_by VARCHAR(128),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_runbooks_bank_status ON runbooks (bank, status);
