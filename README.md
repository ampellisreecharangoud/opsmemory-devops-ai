# OpsMemory AI

**Self-Learning Incident Response and Operational Intelligence Agent**  
*Every Incident Makes Your Team Smarter.*

Built for **HackwithHyderabad 4.0 — Engineering & DevOps (Incident Response Agent)** using **Hindsight** persistent memory.

---

## What OpsMemory AI Does

Stateless incident chatbots forget every post-mortem the moment a session ends. **OpsMemory AI** pairs **Hindsight persistent operational memory** (`RECALL`, `REFLECT`, `RETAIN`) with **human-in-the-loop verification** so every resolved outage improves future investigations:

- **Report → Recall → Analyse → Resolve → Remember**: Structured incident intake with automatic secret redaction, Hindsight recall & reflection, human-verified outcome capture, and persistent memory retention.
- **Side-by-Side Memory Impact Comparison**: Run the exact same incident **Without Historical Memory** vs **With Hindsight Memory** to prove measurable operational learning.
- **Safety & Epistemic Discipline**:
  - Clearly separates **Human-Confirmed Facts** from **AI-Generated Hypotheses**.
  - Detects **Trigger / Context Differences** (e.g., post-deployment startup failure vs. sustained-load connection leak) so engineers never blindly reuse a past fix.
  - Explicitly separates **Failed Troubleshooting Attempts** and never recommends them as verified fixes.
  - Enforces a **Draft → Human-Approved Runbook Gate** (only approved runbooks are recommended).
  - Automatically redacts secrets, private keys, Bearer tokens, API keys, and DB credentials before storage or outbound API calls.
- **Interactive 5-Scenario Hackathon Demo**: Isolated `demo` bank with realistic synthetic incidents and a one-click **Reset Demo Bank** control.
- **Honest Mode Reporting**: Uses live **Hindsight Cloud** whenever `HINDSIGHT_API_KEY` is configured on the server; otherwise runs in clearly labelled **Offline Rehearsal Mode** without fabricating cloud writes or fake confidence scores.

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your server-side credentials:

```bash
cp .env.example .env
```

Key environment variables (server-side only — never expose in frontend code):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `HINDSIGHT_API_KEY` | For live cloud | *(empty -> Offline Rehearsal)* | Hindsight Cloud API key from [ui.hindsight.vectorize.io](https://ui.hindsight.vectorize.io) |
| `HINDSIGHT_BASE_URL` | No | `https://api.hindsight.ai` | Hindsight Cloud REST API base URL |
| `HINDSIGHT_BANK_ID` | No | `opsmemory-staging-demo` | Workspace memory bank ID |
| `HINDSIGHT_DEMO_BANK_ID` | No | `opsmemory-hackathon-demo` | Isolated interactive demo bank ID |
| `GROQ_API_KEY` | No | *(empty)* | Optional Groq LLM key (`openai/gpt-oss-120b` or `qwen/qwen3-32b`) |
| `GROQ_MODEL` | No | `qwen/qwen3-32b` | Groq chat completion model |
| `DATABASE_URL` | Optional | *(local JSON / Firebase)* | PostgreSQL connection string for external Postgres deployments |
| `PORT` | No | `3000` | Server port |

> **Hackathon Credits**: Register at [Hindsight Cloud](https://ui.hindsight.vectorize.io) and apply promo code **`MEMHACK1218`** in Billing for $50 in free credits.

### 3. Run Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Run Tests, Type-Check & Build

```bash
npm test
npm run lint
npm run build
```

---

## Documentation

- [System Architecture & Hindsight Integration](./docs/ARCHITECTURE.md)
- [REST API Reference](./docs/API.md)
- [Deployment Guide (Vercel + Backend + Postgres/Firebase)](./docs/DEPLOYMENT.md)
- [Hackathon Demo Script & Submission Checklist](./docs/HACKATHON_GUIDE.md)
- [Synthetic Sample Incidents Dataset](./docs/sample-incidents.json)
