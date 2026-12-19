import type { DemoScenario } from './types.ts';

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'scenario-1-pool-exhaustion',
    stepNumber: 1,
    title: 'Database Connection Pool Exhaustion',
    badge: 'Baseline Learning',
    goal: 'Create the first incident with an empty memory bank, then record the human-verified root cause and fix.',
    whatToWatch:
      'Because the memory bank has no prior history, OpsMemory produces general diagnostic checks. Once you confirm the outcome, Hindsight retains the structured knowledge.',
    incident: {
      title: 'Checkout HTTP 503 and DB connection timeouts under sustained traffic',
      service: 'checkout-service',
      environment: 'staging',
      severity: 'P1',
      incident:
        'The checkout service experiences HTTP 503 errors and database connection timeouts during sustained traffic after ~15 minutes of load testing.',
      symptoms: 'HTTP 503 Service Unavailable, p99 latency > 30s, active DB pool connections pinned at 50/50',
      errorLogs:
        '2026-12-19T08:14:22Z ERROR [checkout-service] PoolAcquireTimeoutError: Timeout waiting for available connection from pool (max=50, active=50, idle=0, waiting=142)\n2026-12-19T08:14:23Z WARN [api-gateway] Upstream checkout-service returned 503 after 30002ms',
      deploymentInfo: 'No deployment in the last 18 hours (release v2.14.3 running since yesterday)',
    },
    suggestedOutcome: {
      cause: 'Failed transactions were not releasing database connections in the error handler.',
      fix: 'Wrapped transaction queries in a try/finally block to release database connections on error and added pool leak alerts.',
      failedAttempts: 'Increasing max pool size from 50 to 100 only delayed exhaustion by 12 minutes without fixing the leak.',
      verificationResult: 'Repeated 30-minute sustained load test at 2x peak RPS; active pool stayed under 18/50 with zero 503 errors.',
      outcome: 'resolved',
      lessonsLearned: 'Always release DB pool clients in finally blocks and monitor active-vs-idle pool ratios under fault injection.',
    },
  },
  {
    id: 'scenario-2-recurring-timeout',
    stepNumber: 2,
    title: 'Recurring Database Timeout',
    badge: 'Memory Recall Win',
    goal: 'Submit a recurring traffic-spike timeout on checkout-service and inspect the Before vs After Memory Impact.',
    whatToWatch:
      'OpsMemory recalls Scenario 1, cites its incident ID and verified connection-cleanup resolution, warns that merely raising pool size failed previously, and recommends specific pool-leak checks.',
    incident: {
      title: 'Checkout DB connection timeouts during sudden traffic surge',
      service: 'checkout-service',
      environment: 'production',
      severity: 'P1',
      incident:
        'The checkout service experiences database connection timeouts during a sudden flash-sale traffic increase. Requests queue up and time out after 30 seconds.',
      symptoms: 'Spike in DB acquire timeouts during sudden traffic burst, rising waiting queue, intermittent HTTP 503s',
      errorLogs:
        '2026-12-19T09:41:05Z ERROR [checkout-service] PoolAcquireTimeoutError: Timed out acquiring DB connection (active=50, idle=0, waiting=89)\n2026-12-19T09:41:06Z ERROR [checkout-worker] Payment rollback threw error before client.release()',
      deploymentInfo: 'v2.15.0 deployed 4 hours ago with new promotional discount validation path',
    },
    suggestedOutcome: {
      cause: 'New promotional discount validation error path exited early before releasing the checked-out database connection.',
      fix: 'Applied the verified finally-block connection cleanup pattern from the earlier checkout incident to the new promo validator.',
      verificationResult: 'Traffic surge recovered within 4 minutes of rollout; pool utilization stabilized at 22% with zero timeouts.',
      outcome: 'resolved',
      lessonsLearned: 'Add a static lint check ensuring every pool.connect() call is paired with a finally release.',
    },
  },
  {
    id: 'scenario-3-different-root-cause',
    stepNumber: 3,
    title: 'Similar Symptoms, Different Root Cause',
    badge: 'Anti-Blind-Reuse Test',
    goal: 'Report a database timeout immediately after deployment (first request) to verify OpsMemory does not blindly assume the same cause.',
    whatToWatch:
      'OpsMemory recalls the prior checkout DB timeouts AND explicitly flags the trigger difference: immediate post-deployment first-request failure points toward configuration, connection string, or initialization issues rather than sustained-load pool leaks.',
    incident: {
      title: 'Checkout DB timeouts immediately on first request after deployment',
      service: 'checkout-service',
      environment: 'staging',
      severity: 'P2',
      incident:
        'The checkout service experiences database connection timeouts immediately after deployment on the very first health check and checkout request.',
      symptoms: 'First request after rollout times out immediately, zero successful DB queries since container start, active connections = 0',
      errorLogs:
        '2026-12-19T10:15:02Z ERROR [checkout-service] ETIMEDOUT connecting to primary DB host on startup (active=0, idle=0, failedInit=true)\n2026-12-19T10:15:05Z ERROR [readiness-probe] /readyz failed: database initialization timed out',
      deploymentInfo: 'v2.15.1 deployed 2 minutes ago; Terraform updated VPC security group and DB host config',
    },
    suggestedOutcome: {
      cause: 'Deployment v2.15.1 pointed to a new read-replica endpoint whose security group lacked ingress rules for the staging subnet.',
      fix: 'Corrected DB_HOST secret to primary cluster endpoint and added staging subnet ingress rule in Terraform.',
      verificationResult: 'Readiness probe passed on startup and first checkout request succeeded in 42ms.',
      outcome: 'resolved',
      lessonsLearned: 'Distinguish startup initialization timeouts (active=0) from traffic-driven pool exhaustion (active=max).',
    },
  },
  {
    id: 'scenario-4-memory-leak',
    stepNumber: 4,
    title: 'Application Memory Leak & OOM Restarts',
    badge: 'New Failure Pattern',
    goal: 'Investigate a distinct failure pattern (increasing heap memory and OOMKills after hours of uptime).',
    whatToWatch:
      'OpsMemory investigates heap growth, caching bounds, and OOMKill diagnostics without conflating it with database connection pool issues.',
    incident: {
      title: 'Catalog API steadily grows heap memory and OOMKills every 6 hours',
      service: 'catalog-api',
      environment: 'production',
      severity: 'P2',
      incident:
        'The catalog-api service experiences steadily increasing RSS memory consumption and repeated container OOMKill restarts after 5–6 hours of continuous operation.',
      symptoms: 'Linear RSS memory climb from 320MB to 2048MB, Kubernetes exit code 137 (OOMKilled), GC pause spikes before restart',
      errorLogs:
        '2026-12-19T11:02:18Z WARN [catalog-api] Heap usage at 91% (1864MB/2048MB); major GC freed only 14MB\n2026-12-19T11:04:01Z FATAL [kubelet] Container catalog-api terminated with reason OOMKilled (exitCode=137)',
      deploymentInfo: 'v1.9.4 deployed 2 days ago introducing in-process product thumbnail caching',
    },
    suggestedOutcome: {
      cause: 'Unbounded in-memory Map cache stored resized product payloads keyed by query string without TTL or LRU eviction.',
      fix: 'Replaced unbounded Map with a bounded LRU cache (max 500 entries, 10m TTL) and added heap growth alerting.',
      verificationResult: '24-hour soak test showed flat RSS plateau at 440MB with zero OOM restarts.',
      outcome: 'resolved',
      lessonsLearned: 'Every in-process cache must declare explicit max-entry and byte budgets.',
    },
  },
  {
    id: 'scenario-5-auth-failure',
    stepNumber: 5,
    title: 'Authentication Service HTTP 401 Spike',
    badge: 'Unrelated Incident Guard',
    goal: 'Submit an unrelated auth failure to verify OpsMemory does not force irrelevant database or memory-leak history.',
    whatToWatch:
      'OpsMemory returns zero irrelevant checkout/catalog evidence and focuses purely on JWT issuer/signing key rotation, clock skew, and recent auth config changes.',
    incident: {
      title: 'Users receiving HTTP 401 Unauthorized after auth config update',
      service: 'auth-service',
      environment: 'production',
      severity: 'P1',
      incident:
        'Users across web and mobile clients experience sudden HTTP 401 Unauthorized errors on all authenticated API calls immediately following a configuration change.',
      symptoms: '100% HTTP 401 rate on protected endpoints, valid login sessions rejected, zero DB or memory anomalies',
      errorLogs:
        '2026-12-19T11:30:11Z WARN [auth-service] JWT verification failed: invalid signature (kid=key-2026-12 not found in JWKS cache)\n2026-12-19T11:30:12Z ERROR [edge-proxy] 401 Unauthorized rate jumped from 0.2% to 98.7%',
      deploymentInfo: 'Config rollout cfg-882 applied 3 minutes ago rotating JWT signing key ID without publishing public JWKS first',
    },
    suggestedOutcome: {
      cause: 'JWT signing key was rotated before downstream verifiers refreshed the public JWKS set.',
      fix: 'Published both active and previous public keys in JWKS endpoint and triggered immediate verifier cache refresh.',
      verificationResult: 'HTTP 401 error rate dropped from 98.7% back to baseline 0.2% within 90 seconds.',
      outcome: 'resolved',
      lessonsLearned: 'Always publish new public verification keys before switching signing keys (two-phase key rotation).',
    },
  },
];
