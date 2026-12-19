# OpsMemory AI — HackwithHyderabad 4.0 Hackathon Guide

**Project**: OpsMemory AI — Self-Learning Incident Response and Operational Intelligence Agent  
**Tagline**: *Every Incident Makes Your Team Smarter.*  
**Category**: Engineering & DevOps — Incident Response Agent

---

## 1. 60-Second Live Demo Walkthrough

Use the **Interactive Demo** view (isolated `demo` bank — click **Reset Demo Bank** before starting):

1. **0:00–0:12 — Landing & Problem**: Show the hero (*"Resolve Incidents Faster with AI That Remembers."*) and the `Report → Recall → Analyse → Resolve → Remember` workflow. Click **Try Interactive Demo**.
2. **0:12–0:24 — Scenario 1 (Cold Start)**: Click **1. Analyse Scenario** on *Checkout 503 & DB Connection Pool Exhaustion*. Point out `0 recalled evidence` — first-time triage. Check human confirmation and click **2. Confirm & Retain Outcome** (noting the logged failed attempt: restarting pods only masked the leak).
3. **0:24–0:40 — Scenario 2 (Measurable Learning + Before/After)**: Click **1. Analyse Scenario** on *Recurring Checkout DB Timeout*. Immediately point out recalled evidence citing Scenario 1's `INC-XXXXXX`, verified fix steps, and the red **Failed Approaches Flagged** warning. Click **Before / After** to show **LEFT (Without Memory)** vs **RIGHT (With Hindsight Memory)** side by side.
4. **0:40–0:52 — Scenario 3 (Anti-Blind-Reuse Guard)**: Click **1. Analyse Scenario** on *Checkout DB Timeout on First Request After Deployment*. Highlight the amber **Trigger / Context Differences Detected** banner warning engineers not to blindly apply the sustained-load pool fix to a post-deployment startup outage.
5. **0:52–1:00 — Scenario 5 & Memory Explorer**: Run *Auth Gateway HTTP 401* to show `0` false-positive checkout recalls, then briefly open **Memory Explorer** to show the interactive Incidents → Services → Root Causes → Resolutions graph.

---

## 2. 3-Minute Presentation Script

- **Hook (0:00–0:30)**: Production outages are expensive because teams lose institutional memory across on-call rotations. Stateless AI chatbots give the same generic advice on incident #20 that they gave on incident #1—and worse, they can suggest fixes that already failed last month.
- **Solution & Hindsight Core (0:30–1:10)**: OpsMemory AI makes Hindsight persistent memory the core operational brain. Every reported incident is scrubbed of secrets, queries Hindsight `RECALL` for relevant prior outages and human-approved runbooks, runs `REFLECT` to synthesize observable diagnostic checks while flagging trigger differences and failed past fixes, and only `RETAIN`s knowledge after an engineer verifies the outcome.
- **Live Walkthrough (1:10–2:25)**: Execute the 60-second demo above (Scenarios 1 → 2 → Before/After Memory Impact → Scenario 3 Trigger Diff → Memory Explorer & Draft→Approved Runbook Library).
- **Real-World Adoption & Impact (2:25–3:00)**: Zero fabricated metrics, strict separation between human-confirmed facts and AI hypotheses, automatic credential redaction, no unsafe auto-execution, and exportable Markdown/PDF post-incident reports. Teams can adopt it immediately alongside existing ticketing and on-call workflows.

---

## 3. Judging Criteria Alignment

| Criteria | Weight | How OpsMemory AI Delivers |
| --- | --- | --- |
| **Innovation** | 30% | Trigger-difference guard (prevents blind fix reuse), failed-attempt quarantine, draft→approved runbook gate, and live Before/After Memory Impact comparison. |
| **Use of Hindsight Memory** | 25% | Real Hindsight REST `RECALL`, `REFLECT`, and `RETAIN` operations with isolated `workspace`/`demo` banks, visible evidence citations, and interactive Knowledge Graph. |
| **Technical Implementation** | 20% | Full-stack TypeScript (React 19 + Express 5), automated secret redaction, rate limiting, Retry Retain fault tolerance, Firebase security rules, Postgres schema, and automated unit tests. |
| **User Experience** | 15% | Dark navy engineering console, collapsible sidebar, 60-second guided 5-scenario demo, zero login wall for judges, print/PDF & Markdown exports. |
| **Real-World Impact** | 10% | Solves recurring P1/P2 triage bottlenecks with human-in-the-loop safety that SRE teams can actually trust. |

---

## 4. Team Submission Checklist (Action Items for Your Team)

> **Important**: Complete every item below before final hackathon submission. Items requiring external accounts or desktop software have **not** been completed automatically.

- [ ] **Hindsight Cloud Setup**: Register at `https://ui.hindsight.vectorize.io`, apply promo code `MEMHACK1218`, create API key, and set `HINDSIGHT_API_KEY` in your deployment environment.
- [ ] **Band AI Desktop (Mandatory Requirement)**: Every participant must download and use Band AI desktop (`https://www.band.ai`) as required by the HackwithHyderabad 4.0 rules.
- [ ] **GitHub Repository**: Push clean, documented code (with `.env` excluded) and verify README + `docs/` links.
- [ ] **Live Deployed URL**: Deploy backend + frontend and verify `Test Hindsight Connection` passes live.
- [ ] **Demo Video**: Record a concise walkthrough showcasing the Before/After Memory Impact and Scenarios 1–5.
- [ ] **Per-Team-Member Content Deliverables** (required for **every** team member per the official Hackathon Content Guide):
  - [ ] Published **Article** explaining the project and Hindsight memory architecture.
  - [ ] Published **Social Media Post** sharing the project and learnings.
  - [ ] Published **Video** demonstrating the agent in action.
