import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules enforces Eight Pillars and covers every blueprint collection', () => {
  const rules = fs.readFileSync(rulesPath, 'utf-8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8')) as {
    firestore: Record<string, unknown>;
  };

  assert.ok(rules.includes("rules_version = '2';"), 'Must declare rules_version 2');
  assert.ok(
    rules.includes('match /{document=**} {\n      allow read, write: if false;\n    }'),
    'Must start with default-deny catch-all'
  );
  assert.ok(rules.includes('request.auth.token.email_verified == true'), 'Must require verified email');
  assert.ok(rules.includes('isValidId('), 'Must validate path variable IDs');
  assert.ok(rules.includes('isValidIncident('), 'Must have Incident validation blueprint');
  assert.ok(rules.includes('isValidRunbook('), 'Must have Runbook validation blueprint');
  assert.ok(rules.includes("existing().outcome != 'resolved'"), 'Must lock terminal resolved incidents');
  assert.ok(rules.includes('affectedKeys().hasOnly('), 'Must enforce action-based update key allowlists');
  assert.ok(rules.includes('request.time'), 'Must enforce server timestamps');
  assert.ok(rules.includes('resource.data.ownerId == request.auth.uid'), 'Must enforce query-level list ownership');

  for (const collectionPath of Object.keys(blueprint.firestore)) {
    assert.ok(
      rules.includes(`match ${collectionPath}`),
      `Missing match block for blueprint collection ${collectionPath}`
    );
  }
});
