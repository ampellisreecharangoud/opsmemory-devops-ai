import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  analyseIncident,
  compareWithAndWithoutMemory,
  IncidentStore,
  injectSnapshot,
  InputError,
  resolveIncident,
  SAMPLE_CAUSE,
  SAMPLE_FIRST,
  SAMPLE_FIX,
  SAMPLE_SECOND,
  searchMemory,
} from './opsmemory.ts';
import { redactIncidentFields, redactSensitiveText } from './redaction.ts';
import { generateIncidentMarkdownReport } from './report-export.ts';
import { DEMO_SCENARIOS } from './scenarios.ts';

function makeTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'opsmemory-test-'));
}

test('secret redaction masks private keys, DB URLs, Bearer tokens, API keys, and emails', () => {
  const dirty = [
    'DB=postgresql://admin:Sup3rSecretPass@db.internal:5432/prod',
    'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig',
    'api_key=sk-test1234567890abcdef12345678',
    'Contact oncall@example.com',
  ].join('\n');

  const res = redactSensitiveText(dirty);
  assert.ok(res.summary.count >= 4);
  assert.ok(!res.text.includes('Sup3rSecretPass'));
  assert.ok(!res.text.includes('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'));
  assert.ok(!res.text.includes('sk-test1234567890abcdef12345678'));
  assert.ok(!res.text.includes('oncall@example.com'));

  const fieldRes = redactIncidentFields({
    title: 'DB error',
    incident: 'Failed connecting to postgres://root:hunter2@10.0.0.5/app',
    symptoms: '',
    errorLogs: 'password=MySecretPassword123',
    deploymentInfo: '',
  });
  assert.ok(fieldRes.summary.count >= 2);
  assert.ok(!fieldRes.fields.incident.includes('hunter2'));
  assert.ok(!fieldRes.fields.errorLogs.includes('MySecretPassword123'));
});

test('offline workflow: Scenario 1 -> Scenario 2 recalls verified fix & warns on failed attempt', async () => {
  const s1 = DEMO_SCENARIOS[0];
  const s2 = DEMO_SCENARIOS[1];

  const inc1 = await analyseIncident('', s1.incident, [], { bank: 'demo' });
  assert.equal(inc1.analysis.supportingEvidence.length, 0);
  assert.equal(inc1.analysis.mode, 'offline-rehearsal');

  await resolveIncident('', inc1, {
    cause: s1.suggestedOutcome!.cause,
    fix: s1.suggestedOutcome!.fix,
    failedAttempts: s1.suggestedOutcome!.failedAttempts,
    verificationResult: s1.suggestedOutcome!.verificationResult,
    lessonsLearned: s1.suggestedOutcome!.lessonsLearned,
    outcome: 'resolved',
  });
  assert.equal(inc1.outcome, 'resolved');
  assert.equal(inc1.memoryRetained, true);

  const inc2 = await analyseIncident('', s2.incident, [inc1], { bank: 'demo' });
  assert.ok(inc2.analysis.supportingEvidence.length >= 1);
  assert.equal(inc2.analysis.supportingEvidence[0].relatedIncidentId, inc1.id);
  assert.ok(
    inc2.analysis.suggestedSteps.some(
      (st) => st.status === 'verified-past-procedure' && st.referenceIncidentId === inc1.id
    )
  );
  assert.ok(inc2.analysis.unsuccessfulApproachesToAvoid.length >= 1);
});

test('Scenario 3 post-deployment timeout detects trigger differences vs Scenario 1 load timeout', async () => {
  const s1 = DEMO_SCENARIOS[0];
  const s3 = DEMO_SCENARIOS[2];

  const inc1 = await analyseIncident('', s1.incident, [], { bank: 'demo' });
  await resolveIncident('', inc1, {
    cause: s1.suggestedOutcome!.cause,
    fix: s1.suggestedOutcome!.fix,
    outcome: 'resolved',
  });

  const inc3 = await analyseIncident('', s3.incident, [inc1], { bank: 'demo' });
  assert.ok(inc3.analysis.supportingEvidence.length >= 1);
  assert.ok(inc3.analysis.triggerDifferences.length >= 1);
  assert.ok(
    inc3.analysis.triggerDifferences.some((d) => /deployment|startup|sustained/i.test(d))
  );
});

test('Scenario 5 unrelated Auth 401 incident does not falsely recall checkout DB incidents', async () => {
  const s1 = DEMO_SCENARIOS[0];
  const s5 = DEMO_SCENARIOS[4];

  const inc1 = await analyseIncident('', s1.incident, [], { bank: 'demo' });
  await resolveIncident('', inc1, {
    cause: s1.suggestedOutcome!.cause,
    fix: s1.suggestedOutcome!.fix,
    outcome: 'resolved',
  });

  const inc5 = await analyseIncident('', s5.incident, [inc1], { bank: 'demo' });
  assert.equal(inc5.analysis.supportingEvidence.length, 0);
});

test('failed troubleshooting resolution is never recommended as a verified fix', async () => {
  const s1 = DEMO_SCENARIOS[0];
  const incFailed = await analyseIncident('', s1.incident, [], { bank: 'workspace' });
  await resolveIncident('', incFailed, {
    cause: 'Guessed connection pool ceiling too low',
    fix: 'Restarted checkout pods without fixing leak',
    outcome: 'failed',
  });

  const incFollowUp = await analyseIncident('', DEMO_SCENARIOS[1].incident, [incFailed], {
    bank: 'workspace',
  });

  assert.equal(
    incFollowUp.analysis.suggestedSteps.some(
      (st) => st.status === 'verified-past-procedure' && st.referenceIncidentId === incFailed.id
    ),
    false
  );
  assert.ok(
    incFollowUp.analysis.unsuccessfulApproachesToAvoid.some((a) => a.incidentId === incFailed.id)
  );
});

test('Before vs After memory comparison proves measurable difference when memory exists', async () => {
  const s1 = DEMO_SCENARIOS[0];
  const s2 = DEMO_SCENARIOS[1];

  const inc1 = await analyseIncident('', s1.incident, [], { bank: 'demo' });
  await resolveIncident('', inc1, {
    cause: s1.suggestedOutcome!.cause,
    fix: s1.suggestedOutcome!.fix,
    failedAttempts: s1.suggestedOutcome!.failedAttempts,
    outcome: 'resolved',
  });

  const cmp = await compareWithAndWithoutMemory('', s2.incident, [inc1], [], { bank: 'demo' });
  assert.equal(cmp.withoutMemory.usedMemory, false);
  assert.equal(cmp.withoutMemory.supportingEvidence.length, 0);
  assert.equal(cmp.withMemory.usedMemory, true);
  assert.ok(cmp.withMemory.supportingEvidence.length >= 1);
  assert.ok(cmp.highlights.additionalEvidenceCount >= 1);
  assert.ok(cmp.highlights.referencedIncidentIds.includes(inc1.id));
  assert.ok(cmp.highlights.verifiedFixesSurfaced >= 1);
});

test('runbook approval gate: draft runbooks are not matched, approved runbooks are matched', async () => {
  const dir = makeTempDir();
  try {
    const store = new IncidentStore({ dataDir: dir, key: '' });
    const s1 = DEMO_SCENARIOS[0];
    const created = await store.createIncident('workspace', s1.incident);
    await store.recordOutcome('workspace', created.id, {
      cause: s1.suggestedOutcome!.cause,
      fix: s1.suggestedOutcome!.fix,
      outcome: 'resolved',
      confirm: true,
    });

    const drafted = await store.draftRunbookFromIncident('workspace', created.id);
    assert.equal(drafted.runbook.status, 'draft');

    const beforeApprove = await store.createIncident('workspace', DEMO_SCENARIOS[1].incident);
    assert.equal(beforeApprove.incident.analysis.matchedRunbookIds.length, 0);

    const approved = await store.approveRunbook('workspace', drafted.runbook.id, 'Priya SRE');
    assert.equal(approved.runbook.status, 'approved');
    assert.equal(approved.runbook.approvedBy, 'Priya SRE');

    const afterApprove = await store.createIncident('workspace', {
      ...DEMO_SCENARIOS[1].incident,
      allowDuplicate: true,
    });
    assert.ok(afterApprove.incident.analysis.matchedRunbookIds.includes(drafted.runbook.id));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('analytics, memory explorer graph, and markdown report reflect real stored data', async () => {
  const dir = makeTempDir();
  try {
    const store = new IncidentStore({ dataDir: dir, key: '' });
    const c1 = await store.createIncident('demo', DEMO_SCENARIOS[0].incident);
    await store.recordOutcome('demo', c1.id, {
      cause: DEMO_SCENARIOS[0].suggestedOutcome!.cause,
      fix: DEMO_SCENARIOS[0].suggestedOutcome!.fix,
      outcome: 'resolved',
      confirm: true,
    });
    const c2 = await store.createIncident('demo', DEMO_SCENARIOS[1].incident);
    await store.recordOutcome('demo', c2.id, {
      cause: DEMO_SCENARIOS[1].suggestedOutcome!.cause,
      fix: DEMO_SCENARIOS[1].suggestedOutcome!.fix,
      outcome: 'resolved',
      aiFeedback: 'helpful',
      confirm: true,
    });

    const analytics = store.getAnalytics('demo');
    assert.equal(analytics.totalIncidents, 2);
    assert.equal(analytics.resolvedIncidents, 2);
    assert.equal(analytics.recurringIncidents, 1);
    assert.equal(analytics.verifiedMemoryAssistedResolutions, 1);
    assert.equal(analytics.retainedMemoriesCount, 2);

    const explorer = await store.getMemories('demo', 'checkout', 'checkout-service');
    assert.ok(explorer.entries.length >= 2);
    assert.ok(explorer.graph.nodes.some((n) => n.type === 'incident'));
    assert.ok(explorer.graph.nodes.some((n) => n.type === 'service'));
    assert.ok(explorer.graph.edges.length >= 2);

    const md = generateIncidentMarkdownReport(c2.incident);
    assert.ok(md.includes('[Human-Confirmed]'));
    assert.ok(md.includes('[AI-Generated — Verify Before Acting]'));
    assert.ok(md.includes(c2.id));

    assert.equal(store.getRecords('workspace').length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('simulated Hindsight Cloud flow executes recall, reflect, and retain with unconfirmed write handling', async () => {
  const calls: Array<{ endpoint: string; body: Record<string, unknown> }> = [];

  const mockCloudCall = async (
    _key: string,
    endpoint: string,
    body: Record<string, unknown>
  ): Promise<Record<string, unknown>> => {
    calls.push({ endpoint, body });
    if (endpoint === 'memories/recall') {
      return {
        results: [
          {
            id: 'mem-1',
            type: 'world',
            text: `Synthetic INC-AAAAAA [VERIFIED RESOLUTION]. Service: checkout-service. Engineer-reported cause: ${SAMPLE_CAUSE} Action and verification: ${SAMPLE_FIX}`,
          },
        ],
      };
    }
    if (endpoint === 'reflect') {
      return {
        text: '1. Verify startup DB config before reusing the sustained-load pool fix.',
      };
    }
    if (endpoint === 'memories') {
      return { success: true, async: false };
    }
    return {};
  };

  const recalled = await searchMemory(
    'hsk_test_mock',
    { incident: SAMPLE_SECOND, service: 'checkout-service' },
    [],
    { cloudCall: mockCloudCall }
  );
  assert.equal(recalled.length, 1);
  assert.equal(calls[0].endpoint, 'memories/recall');

  const inc = await analyseIncident(
    'hsk_test_mock',
    { title: 'Checkout startup timeout', service: 'checkout-service', incident: SAMPLE_SECOND },
    [],
    { cloudCall: mockCloudCall }
  );
  assert.equal(inc.analysis.mode, 'hindsight-cloud');
  assert.ok(inc.advice.includes('INC-AAAAAA'));

  await resolveIncident(
    'hsk_test_mock',
    inc,
    { cause: SAMPLE_CAUSE, fix: SAMPLE_FIX, outcome: 'resolved' },
    undefined,
    undefined,
    { cloudCall: mockCloudCall }
  );
  assert.equal(inc.memoryRetained, true);

  const failingCloud = async () => ({ success: false, async: true });
  await resolveIncident(
    'hsk_test_mock',
    inc,
    { cause: SAMPLE_CAUSE, fix: SAMPLE_FIX, outcome: 'resolved' },
    undefined,
    undefined,
    { cloudCall: failingCloud, throwOnRetainFailure: false }
  );
  assert.equal(inc.memoryRetained, false);
  assert.ok(Boolean(inc.memoryError));
});

test('IncidentStore persists across reloads, enforces confirmation & duplicate guards, and supports legacy update()', async () => {
  const dir = makeTempDir();
  try {
    const store1 = new IncidentStore({ dataDir: dir, key: '' });
    const r1 = await store1.update('/analyse', { incident: SAMPLE_FIRST });
    assert.equal(r1.records.length, 1);

    await assert.rejects(
      () => store1.update('/analyse', { incident: SAMPLE_FIRST }),
      (err: unknown) => err instanceof InputError
    );

    await assert.rejects(
      () =>
        store1.update('/outcome', {
          ticket: r1.id,
          cause: SAMPLE_CAUSE,
          fix: SAMPLE_FIX,
          outcome: 'resolved',
          confirm: false,
        }),
      (err: unknown) => err instanceof InputError
    );

    await store1.update('/outcome', {
      ticket: r1.id,
      cause: SAMPLE_CAUSE,
      fix: SAMPLE_FIX,
      outcome: 'resolved',
      confirm: true,
    });

    const store2 = new IncidentStore({ dataDir: dir, key: '' });
    const reloaded = store2.getRecords('workspace');
    assert.equal(reloaded.length, 1);
    assert.equal(reloaded[0].outcome, 'resolved');

    const html = injectSnapshot(
      '<html><head></head><body><div id="root"></div></body></html>',
      [
        {
          ...reloaded[0],
          incident: 'Safe </script><script>alert(1)</script>',
        },
      ],
      'Offline'
    );
    assert.ok(!html.includes('</script><script>alert(1)'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
