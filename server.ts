import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getHindsightConfig, testHindsightConnection } from './lib/hindsight.ts';
import {
  IncidentStore,
  injectSnapshot,
  InputError,
  UpstreamHttpError,
} from './lib/opsmemory.ts';
import { generateIncidentMarkdownReport } from './lib/report-export.ts';
import { DEMO_SCENARIOS } from './lib/scenarios.ts';
import type { BankScope, HealthStatus } from './lib/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

function parseBank(value: unknown): BankScope {
  return value === 'demo' ? 'demo' : 'workspace';
}

// Lightweight sliding-window in-memory rate limiter (no external dependency needed)
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'local';
    const now = Date.now();
    const timestamps = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait a few seconds before sending more requests.',
      });
      return;
    }
    timestamps.push(now);
    hits.set(ip, timestamps);
    next();
  };
}

function sendError(res: Response, err: unknown) {
  if (err instanceof InputError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  if (err instanceof UpstreamHttpError) {
    res.status(502).json({
      error: `Hindsight returned HTTP ${err.statusCode}. Check key permissions, bank and credits.`,
    });
    return;
  }
  console.error('[OpsMemory API Error]', err);
  res.status(502).json({
    error: 'Update unconfirmed. Check the connection, bank and local history before retrying.',
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const cfg = getHindsightConfig();
  const store = new IncidentStore({
    key: cfg.apiKey,
    dataDir: path.resolve(__dirname, 'data'),
  });

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  const readLimiter = createRateLimiter(240, 60_000);
  const writeLimiter = createRateLimiter(60, 60_000);

  const buildHealth = (): HealthStatus => {
    const currentCfg = getHindsightConfig();
    const hindsightConfigured = Boolean(currentCfg.apiKey);
    return {
      status: 'ok',
      mode: hindsightConfigured ? 'hindsight-cloud' : 'offline-rehearsal',
      modeLabel: store.mode,
      hindsightConfigured,
      hindsightBaseUrl: currentCfg.baseUrl,
      workspaceBankId: currentCfg.workspaceBankId,
      demoBankId: currentCfg.demoBankId,
      groqConfigured: Boolean((process.env.GROQ_API_KEY ?? '').trim()),
      databaseEngine: process.env.DATABASE_URL ? 'PostgreSQL + Firestore Sync' : 'Local Persistent Store + Firestore Sync',
      persistenceReady: true,
    };
  };

  app.get('/health', (_req: Request, res: Response) => {
    res.json(buildHealth());
  });

  app.get('/api/health', readLimiter, (_req: Request, res: Response) => {
    res.json(buildHealth());
  });

  app.post('/api/hindsight/test', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank);
      const status = await testHindsightConnection(undefined, bank);
      res.json(status);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/snapshot', readLimiter, (req: Request, res: Response) => {
    const bank = parseBank(req.query.bank);
    res.json({
      bank,
      mode: store.mode,
      records: store.getRecords(bank),
      runbooks: store.getRunbooks(bank),
    });
  });

  // Incident endpoints
  app.get('/api/incidents', readLimiter, (req: Request, res: Response) => {
    const bank = parseBank(req.query.bank);
    res.json({ bank, mode: store.mode, records: store.getRecords(bank) });
  });

  app.post('/api/incidents', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const result = await store.createIncident(bank, req.body);
      res.status(201).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/incidents/:id/outcome', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const result = await store.recordOutcome(bank, String(req.params.id), req.body);
      res.status(200).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/incidents/:id/retry-retain', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const result = await store.retryRetainMemory(bank, String(req.params.id));
      res.status(200).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/incidents/:id/report.md', readLimiter, (req: Request, res: Response) => {
    const bank = parseBank(req.query.bank);
    const incident = store.getRecords(bank).find((r) => r.id === String(req.params.id));
    if (!incident) {
      res.status(404).json({ error: 'Incident not found.' });
      return;
    }
    const md = generateIncidentMarkdownReport(incident);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${incident.id}-report.md"`);
    res.send(md);
  });

  // Before & After Memory Comparison endpoint
  app.post('/api/compare', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const comparison = await store.compareIncident(bank, req.body);
      res.status(200).json(comparison);
    } catch (err) {
      sendError(res, err);
    }
  });

  // Memory Explorer endpoint
  app.get('/api/memories', readLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.query.bank);
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const service = typeof req.query.service === 'string' ? req.query.service : 'all';
      const data = await store.getMemories(bank, q, service);
      res.json(data);
    } catch (err) {
      sendError(res, err);
    }
  });

  // Runbook endpoints
  app.get('/api/runbooks', readLimiter, (req: Request, res: Response) => {
    const bank = parseBank(req.query.bank);
    res.json({ bank, runbooks: store.getRunbooks(bank) });
  });

  app.post('/api/runbooks', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const result = await store.createRunbook(bank, req.body);
      res.status(201).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/runbooks/draft-from-incident/:id', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const result = await store.draftRunbookFromIncident(bank, String(req.params.id));
      res.status(201).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/runbooks/:id/approve', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.body?.bank ?? req.query.bank);
      const approver = typeof req.body?.approvedBy === 'string' ? req.body.approvedBy : undefined;
      const result = await store.approveRunbook(bank, String(req.params.id), approver);
      res.status(200).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.delete('/api/runbooks/:id', writeLimiter, async (req: Request, res: Response) => {
    try {
      const bank = parseBank(req.query.bank);
      const result = await store.deleteRunbook(bank, String(req.params.id));
      res.status(200).json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  // Analytics endpoint
  app.get('/api/analytics', readLimiter, (req: Request, res: Response) => {
    const bank = parseBank(req.query.bank);
    res.json(store.getAnalytics(bank));
  });

  // Hackathon Interactive Demo endpoints
  app.get('/api/demo/scenarios', readLimiter, (_req: Request, res: Response) => {
    res.json({ scenarios: DEMO_SCENARIOS });
  });

  app.post('/api/demo/reset', writeLimiter, async (_req: Request, res: Response) => {
    try {
      const result = await store.resetDemoBank();
      res.json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  // Backward-compatible original endpoints
  const handleLegacy = async (req: Request, res: Response) => {
    try {
      const result = await store.update(req.path, req.body);
      res.status(200).json(result);
    } catch (err) {
      sendError(res, err);
    }
  };
  app.post('/analyse', writeLimiter, handleLegacy);
  app.post('/outcome', writeLimiter, handleLegacy);

  // Handle oversized/malformed JSON payloads cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'status' in err) {
      const status = Number((err as { status: number }).status);
      if (status === 413) {
        res.status(413).json({ error: 'Check the submission size.' });
        return;
      }
      if (status === 400) {
        res.status(400).json({ error: 'Invalid submission.' });
        return;
      }
    }
    next(err);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(__dirname, 'vite.config.ts'),
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.get('/', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const indexPath = path.resolve(__dirname, 'frontend', 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const page = injectSnapshot(transformed, store.getRecords('workspace'), store.mode, true);
        res.status(200).type('text/html; charset=utf-8').send(page);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.get('/', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      const template = fs.readFileSync(indexPath, 'utf-8');
      const page = injectSnapshot(template, store.getRecords('workspace'), store.mode, true);
      res.status(200).type('text/html; charset=utf-8').send(page);
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`OpsMemory AI (${store.mode}) listening on http://${HOST}:${PORT}`);
  });
}

startServer();
