# OpsMemory AI — System Architecture

## 1. High-Level Layers

OpsMemory AI maintains strict separation across four layers so operational memory, transactional records, security redaction, and UI presentation never leak into each other:

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Frontend SPA (React 19 + Vite + Tailwind CSS v4 + Recharts)               │
│  Landing · Dashboard · New Incident · History · Memory Impact · Explorer  │
│  Runbook Library · Analytics · Interactive Demo · Settings                │
└───────────────────────────────┬───────────────────────────────────────────┘
                                │ JSON over /api/* (no secrets in browser)
┌───────────────────────────────▼───────────────────────────────────────────┐
│ Express 5 Backend (server.ts + lib/opsmemory.ts)                          │
│  • Input validation & sliding-window rate limiting                        │
│  • Automatic secret & PII redaction (lib/redaction.ts)                    │
│  • Isolated bank routing: workspace vs. demo                              │
│  • Before vs. After comparison engine & real-data analytics               │
└───────────────┬──────────────────────────────────┬────────────────────────┘
                │                                  │
┌───────────────▼────────────────────┐  ┌──────────▼────────────────────────┐
│ Hindsight Persistent Memory        │  │ Application Persistence           │
│ (lib/hindsight.ts)                 │  │  • Server file store (data/*.json)│
│  • POST /memories/recall  (RECALL) │  │  • Firebase Firestore cloud sync  │
│  • POST /reflect          (REFLECT)│  │    (owner-scoped firestore.rules) │
│  • POST /memories         (RETAIN) │  │  • External Postgres DDL          │
│  • Optional Groq reasoning         │  │    (db/postgres-schema.sql)       │
│  • Explicit Offline Rehearsal Mode │  │                                   │
└────────────────────────────────────┘  └───────────────────────────────────┘
```

## 2. How Hindsight Memory Works in OpsMemory AI

Every incident flows through the 5-stage closed loop:

1. **Report (`POST /api/incidents`)**:
   - Validates fields and runs `redactIncidentFields()` to scrub private keys, database credentials, Bearer tokens, API keys, passwords, and emails before any persistence or external API call.
2. **Recall (`POST /v1/default/banks/{bank_id}/memories/recall`)**:
   - Retrieves relevant prior incident memories from the active Hindsight bank (`workspace` or isolated `demo`).
   - Filters out unrelated services/symptoms (e.g., an `auth-gateway` HTTP 401 incident will not recall `checkout-service` database pool timeouts).
   - Matches only **Human-Approved** runbooks (`status === 'approved'`).
3. **Analyse (`POST /v1/default/banks/{bank_id}/reflect`)**:
   - Synthesizes hypotheses, observable diagnostic checks, and preventive recommendations grounded in recalled evidence.
   - Detects **trigger differences** (e.g., post-deployment startup failure vs. sustained-traffic connection leak) and inserts an explicit warning against blindly reusing the prior fix.
   - Separates **failed troubleshooting attempts** into `unsuccessfulApproachesToAvoid` and forbids promoting them into `verified-past-procedure` steps.
4. **Resolve (`POST /api/incidents/:id/outcome`)**:
   - Requires explicit human confirmation (`confirm: true`).
   - Captures confirmed root cause, corrective action, resolution status (`resolved`, `partial`, `failed`, `investigating`), failed attempts, verification result, lessons learned, and AI helpfulness feedback.
5. **Remember (`POST /v1/default/banks/{bank_id}/memories`)**:
   - Retains the redacted, human-confirmed record under the unique `INC-XXXXXX` document ID with `async: false` confirmation checking.
   - If the Hindsight Cloud write fails or returns unconfirmed, the local record is preserved and flagged with a **Retry Retain** action (`POST /api/incidents/:id/retry-retain`).

## 3. Operational Safety & Security Controls

- **Zero Secrets in Frontend**: `HINDSIGHT_API_KEY` and `GROQ_API_KEY` exist exclusively in `process.env` on the Node.js server.
- **No Auto-Execution**: OpsMemory AI never executes shell commands, restarts pods, or mutates infrastructure.
- **Human Approval Gates**: Incident outcomes require explicit engineer confirmation; AI-drafted runbooks remain `draft` until explicitly approved.
- **Firebase Security Rules**: Authenticated cloud sync enforces `request.auth.uid == resource.data.ownerId` with strict schema and field-length validation in `firestore.rules`.
