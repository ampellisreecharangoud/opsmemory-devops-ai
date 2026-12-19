# OpsMemory AI — Deployment Guide

OpsMemory AI is a full-stack TypeScript application (React 19 + Vite frontend served by an Express 5 backend on port `3000`).

---

## 1. Environment Variables Checklist

Set these in your backend host (Render, Railway, Fly.io, Cloud Run, or VPS). **Never** prefix secret keys with `VITE_` or commit `.env` to Git.

```bash
HINDSIGHT_API_KEY=<your-hindsight-cloud-api-key>
HINDSIGHT_BASE_URL=https://api.hindsight.ai
HINDSIGHT_BANK_ID=opsmemory-staging-demo
HINDSIGHT_DEMO_BANK_ID=opsmemory-hackathon-demo
GROQ_API_KEY=<optional-groq-api-key>
GROQ_MODEL=qwen/qwen3-32b
DATABASE_URL=<optional-postgres-connection-url>
PORT=3000
NODE_ENV=production
```

---

## 2. Production Build & Single-Service Deployment (Recommended)

The Express server (`server.ts`) serves both `/api/*` and the compiled Vite bundle from `dist/` when `NODE_ENV=production`:

```bash
npm install
npm run build
NODE_ENV=production PORT=3000 npm start
```

> Note: Node.js 22+ runs `server.ts` directly via native TypeScript support or `npx tsx server.ts`.

---

## 3. Deploying Frontend to Vercel + Dedicated Node Backend

If hosting the static SPA on Vercel (`vercel.json`):

1. Deploy the Express backend (`server.ts`) to Cloud Run, Render, or Railway with the environment variables above.
2. Update `vercel.json` and replace `https://YOUR_BACKEND_ORIGIN` with your deployed backend HTTPS URL so `/api/*` proxies cleanly to your backend without CORS issues or exposed secrets.
3. Connect the GitHub repository to Vercel (`Build Command: npm run build`, `Output Directory: dist`).

---

## 4. Database Setup Options

- **Built-in Persistent Store + Firebase Cloud Sync (Active by Default)**:
  - Works out of the box with isolated `workspace` and `demo` banks persisted on disk (`data/`), plus optional Google Sign-In syncing verified incidents and runbooks to Firebase Firestore secured by `firestore.rules`.
- **External PostgreSQL (`DATABASE_URL`)**:
  - Apply the provided schema to your PostgreSQL database:
    ```bash
    psql "$DATABASE_URL" -f db/postgres-schema.sql
    ```

---

## 5. Verification & Troubleshooting

- **Check Connectivity**: Open `Settings` in the UI and click **Test Hindsight Connection**, or `curl https://your-host/api/health`.
- **Offline Rehearsal Mode**: If `HINDSIGHT_API_KEY` is unset, the app explicitly displays `Offline Rehearsal Mode` and uses local memory simulation instead of failing silently.
- **Unconfirmed Hindsight Write**: If Hindsight Cloud returns a transient error during outcome retention, the outcome is still saved locally and a **Retry Retain** button appears on the incident detail panel.
