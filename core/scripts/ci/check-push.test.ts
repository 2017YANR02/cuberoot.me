import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPushCheckPlan, discoverStaticGuardTests } from './check-push.mts';

test('discoverStaticGuardTests finds static guards and excludes architecture-boundary-guard', () => {
  const guards = discoverStaticGuardTests();
  assert.ok(guards.includes('tests/no-raw-checkbox.test.ts'));
  assert.ok(guards.includes('tests/css-no-bare-interactive-descendant.test.ts'));
  assert.ok(guards.includes('tests/dev-catalog-sync.test.ts'));
  assert.ok(guards.includes('tests/dev-schema-api-drift.test.ts'));
  assert.ok(guards.includes('tests/account_delete.test.ts'));
  assert.ok(!guards.includes('tests/architecture-boundary-guard.test.ts'));
});

test('buildPushCheckPlan selects client typecheck, guards, and related tests for client edits', () => {
  const plan = buildPushCheckPlan(
    ['core/packages/client/components/AuthPanel.tsx'],
    [],
    {},
    ['tests/no-raw-checkbox.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.deepEqual(ids, ['client-typecheck', 'client-guards', 'client-related']);
  assert.equal(plan.notes.length, 0);
});

test('buildPushCheckPlan selects server checks and guards for API edits', () => {
  const plan = buildPushCheckPlan(
    ['core/apps/api/src/index.ts'],
    [],
    {},
    ['tests/dev-schema-api-drift.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.deepEqual(ids, ['server-typecheck', 'client-guards', 'server-related']);
});

test('buildPushCheckPlan adds boundaries and knip note when a new script is added', () => {
  const plan = buildPushCheckPlan(
    ['core/scripts/ci/check-push.ts'],
    ['core/scripts/ci/check-push.ts'],
    {},
    ['tests/workflow-path-contract.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.deepEqual(ids, ['client-guards', 'ci-scripts-tests', 'boundaries']);
  assert.ok(plan.notes.some((n) => n.includes('core/knip.json')));
});

test('buildPushCheckPlan skips checks for pure docs changes', () => {
  const plan = buildPushCheckPlan(['docs/contributing/development.md'], [], {}, ['tests/no-raw-checkbox.test.ts']);
  assert.deepEqual(plan.tasks, []);
});

test('buildPushCheckPlan reminds about shared build when shared/src changes', () => {
  const plan = buildPushCheckPlan(
    ['core/packages/shared/src/platform.ts'],
    [],
    {},
    ['tests/no-raw-checkbox.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.ok(ids.includes('client-typecheck'));
  assert.ok(ids.includes('server-typecheck'));
  assert.ok(plan.notes.some((n) => n.includes('@cuberoot/shared build')));
});
