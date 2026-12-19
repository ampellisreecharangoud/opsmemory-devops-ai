# OpsMemory AI — REST API Reference

Base URL (local): `http://localhost:3000`  
All endpoints accept and return `application/json` (except Markdown report export). Mutating endpoints are protected by a sliding-window rate limiter (`90 requests / minute / IP`).

## Bank Scope Parameter

Most endpoints accept `bank: "workspace" | "demo"` (query parameter for `GET`/`DELETE`, JSON body field for `POST`/`PATCH`) to isolate hackathon demo runs from workspace data. Defaults to `"workspace"`.

---

## System & Connectivity

### `GET /api/health`
Returns server health, active Hindsight mode (`hindsight-cloud` or `offline-rehearsal`), configured endpoint, bank IDs, and Groq status. Never returns API keys.

### `POST /api/hindsight/test`
Tests live Hindsight Cloud connectivity with a lightweight `memories/recall` query against the selected bank. Returns honest status if `HINDSIGHT_API_KEY` is unset.

---

## Incidents & Outcomes

### `GET /api/incidents?bank=workspace|demo`
Lists all stored incidents in the specified bank.

### `POST /api/incidents`
Creates and analyses a new incident (redaction → Hindsight RECALL + REFLECT → runbook matching).
- **Body**: `{ bank?, title, service, environment, severity: "P1"|"P2"|"P3"|"P4", incident, symptoms?, errorLogs?, deploymentInfo?, occurredAt?, allowDuplicate? }`
- **Response (`201`)**: `{ records, incident, id }`
- **Errors**: `400` validation or recent duplicate within 2 minutes; `429` rate limit; `502` upstream Hindsight HTTP error.

### `POST /api/incidents/:id/outcome`
Records a human-verified outcome and retains it in Hindsight (`RETAIN`).
- **Body**: `{ bank?, cause, fix, outcome: "resolved"|"partial"|"failed"|"investigating", failedAttempts?, verificationResult?, lessonsLearned?, aiFeedback?, aiFeedbackNote?, confirm: true }`
- **Response (`200`)**: `{ records, incident, id }`

### `POST /api/incidents/:id/retry-retain`
Retries retaining a locally saved confirmed outcome in Hindsight Cloud when a previous write failed.

### `GET /api/incidents/:id/report.md?bank=workspace|demo`
Downloads a structured Markdown post-incident report clearly separating `[Human-Confirmed]` facts from `[AI-Generated — Verify Before Acting]` analysis.

---

## Memory Impact & Explorer

### `POST /api/compare`
Runs the **same incident** through both a stateless baseline (`useMemory: false`) and Hindsight persistent memory (`useMemory: true`).
- **Body**: `{ bank?, incidentId }` **or** `{ bank?, title, service, environment, severity, incident, symptoms?, errorLogs?, deploymentInfo? }`
- **Response (`200`)**: `MemoryComparison` (`withoutMemory`, `withMemory`, `highlights`, `redaction`).

### `GET /api/memories?bank=workspace|demo&q=...&service=...`
Returns searchable operational memories and the computed relationship graph (`nodes`: incidents, services, root causes, resolutions; `edges`).

---

## Runbook Library

### `GET /api/runbooks?bank=workspace|demo`
Lists all draft and approved runbooks in the specified bank.

### `POST /api/runbooks`
Creates a new `draft` runbook.

### `POST /api/runbooks/draft-from-incident/:id`
Generates a `draft` runbook from a resolved incident. Rejects `failed` incidents (`400`).

### `PATCH /api/runbooks/:id/approve`
Approves a draft runbook (`{ bank?, approvedBy }`). Only `approved` runbooks are recommended during incident investigations.

### `DELETE /api/runbooks/:id?bank=workspace|demo`
Deletes a runbook by ID.

---

## Analytics & Interactive Demo

### `GET /api/analytics?bank=workspace|demo`
Returns real stored metrics (`totalIncidents`, `activeIncidents`, `resolvedIncidents`, `recurringIncidents`, `averageResolutionMinutes`, `verifiedMemoryAssistedResolutions`, severity distribution, trends, affected services, recent activity).

### `GET /api/demo/scenarios`
Returns the 5 synthetic HackwithHyderabad 4.0 evaluation scenarios.

### `POST /api/demo/reset`
Clears all incidents and runbooks in the isolated `demo` bank without affecting `workspace`.
