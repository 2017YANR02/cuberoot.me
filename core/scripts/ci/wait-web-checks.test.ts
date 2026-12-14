import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { assessWebCheck, selectWebRun, waitForWebChecks } from './wait-web-checks.ts';

const sha = 'a'.repeat(40);
const run = { id: 1, run_attempt: 2, head_sha: sha, head_branch: 'main', event: 'push',
  path: '.github/workflows/test.yml', status: 'in_progress' };
const passed = { name: 'Web checks', status: 'completed', conclusion: 'success' };

test('accepts only the latest Test push run for the exact main SHA', () => {
  const invalid = [
    { head_sha: 'b'.repeat(40) }, { event: 'pull_request' }, { event: 'workflow_dispatch' }, { event: 'schedule' },
    { head_branch: 'other' }, { path: '.github/workflows/other.yml' },
  ].map((change, index) => ({ ...run, id: 100 + index, ...change }));
  assert.equal(selectWebRun(invalid, sha), undefined);
  assert.equal(selectWebRun([run, { ...run, id: 2 }, ...invalid], sha)?.id, 2);
});

test('web success does not wait for unrelated jobs', () => {
  assert.equal(assessWebCheck(run, [passed, { name: 'mobile', status: 'in_progress', conclusion: null }]).state, 'success');
  assert.equal(
    assessWebCheck(run, [{ name: 'Web checks', status: 'in_progress', conclusion: 'success', completed_at: '2026-12-08T11:29:47Z' }]).state,
    'success',
  );
});

test('failure, cancelled, skipped and missing results cannot allow deployment', () => {
  for (const conclusion of ['failure', 'cancelled', 'skipped', 'neutral', null]) {
    assert.equal(assessWebCheck(run, [{ ...passed, conclusion }]).state, 'failure');
  }
  assert.equal(assessWebCheck({ ...run, status: 'completed' }, []).state, 'failure');
  assert.equal(assessWebCheck(run, [passed, passed]).state, 'failure');
  assert.equal(assessWebCheck(undefined, [passed]).state, 'wait');
  assert.equal(assessWebCheck(run, []).state, 'wait');
});

test('queries the exact workflow and current attempt, including all job pages', async () => {
  const urls: string[] = [];
  const responses = [{ workflow_runs: [run] }, { jobs: [], total_count: 0 }];
  let attempts = 0;
  await waitForWebChecks({ repository: 'owner/repo', sha, token: 'test-only', pollMs: 0,
    log: () => {}, fetch: (async (url) => {
      urls.push(String(url));
      if (responses.length) return Response.json(responses.shift());
      attempts++;
      if (attempts === 1) return Response.json({ workflow_runs: [run] });
      if (attempts === 2) return Response.json({ jobs: [{ name: 'test', status: 'completed', conclusion: 'success' }], total_count: 2 });
      return Response.json({ jobs: [passed], total_count: 2 });
    }) as typeof fetch,
  });
  assert.match(urls[0]!, /actions\/workflows\/test.yml\/runs\?head_sha=a{40}&branch=main&event=push/);
  assert.match(urls[1]!, /actions\/runs\/1\/attempts\/2\/jobs/);
  assert.match(urls.at(-1)!, /page=2$/);
});

test('fails closed on API errors and timeout', async () => {
  const common = { repository: 'owner/repo', sha, token: 'test-only', log: () => {} };
  await assert.rejects(waitForWebChecks({ ...common,
    fetch: (async () => new Response('', { status: 403 })) as typeof fetch,
  }), /HTTP 403/);
  let clock = 0;
  await assert.rejects(waitForWebChecks({ ...common, timeoutMs: 20, pollMs: 10,
    now: () => clock, sleep: async ms => { clock += ms; },
    fetch: (async () => Response.json({ workflow_runs: [] })) as typeof fetch,
  }), /Timed out.*deployment blocked/);
});

test('retries only transient reads, never a failed web result or an incomplete inventory', async () => {
  const delays: number[] = [];
  const messages: string[] = [];
  const common = { repository: 'owner/repo', sha, token: 'test-only', log: (s: string) => messages.push(s),
    sleep: async (ms: number) => { delays.push(ms); } };
  const responses = [new Response('', { status: 503 }), Response.json({ workflow_runs: [run] }),
    Response.json({ jobs: [passed], total_count: 1 })];
  await waitForWebChecks({ ...common, fetch: async () => responses.shift()! });
  assert.deepEqual(delays, [1000]);
  await assert.rejects(waitForWebChecks({ ...common, fetch: async () => { throw new TypeError('fetch failed'); } }), /fetch failed/);
  assert.deepEqual(delays, [1000, 1000, 2000]);
  const query = (jobs: unknown[], total_count: number) => waitForWebChecks({ ...common,
    fetch: async url => Response.json(String(url).includes('/jobs?') ? { jobs, total_count } : { workflow_runs: [run] }) });
  await assert.rejects(query([passed], 0), /Invalid job inventory/);
  await assert.rejects(query([{ ...passed, conclusion: 'failure' }, {
    id: 23, name: 'Client tests (2/2)', conclusion: 'failure',
    steps: [{ name: 'Test client shard', conclusion: 'failure' }],
  }], 2), /Web checks concluded failure/);
  assert.ok(messages.some(line => line.includes('Test client shard') && line.includes('/actions/runs/1/job/23')));
  assert.equal(delays.length, 3);
});

test('an incomplete page during job creation restarts from the latest attempt, never the partial success', async () => {
  for (const conclusion of ['success', 'failure']) {
    const requests: string[] = [];
    const delays: number[] = [];
    const snapshots = [
      { workflow_runs: [run] },
      { jobs: [passed], total_count: 2 },
      { jobs: [], total_count: 2 },
      { workflow_runs: [{ ...run, run_attempt: 3 }] },
      { jobs: [{ ...passed, conclusion }], total_count: 1 },
    ];
    const verify = waitForWebChecks({ repository: 'owner/repo', sha, token: 'test-only', log: () => {},
      sleep: async ms => { delays.push(ms); },
      fetch: async url => { requests.push(String(url)); return Response.json(snapshots.shift()); } });
    if (conclusion === 'success') await verify;
    else await assert.rejects(verify, /Web checks concluded failure/);
    assert.deepEqual(delays, [1000]);
    assert.match(requests[2], /attempts\/2\/jobs.*page=2$/);
    assert.match(requests[4], /attempts\/3\/jobs.*page=1$/);
  }
});

test('persistently incomplete GitHub pages never authorize deployment', async () => {
  const delays: number[] = [];
  await assert.rejects(waitForWebChecks({ repository: 'owner/repo', sha, token: 'test-only', log: () => {},
    sleep: async ms => { delays.push(ms); }, fetch: async url =>
      Response.json(String(url).includes('/jobs?') ? { jobs: [], total_count: 1 } : { workflow_runs: [run] }),
  }), /Incomplete job list/);
  assert.deepEqual(delays, [1000, 2000, 4000, 8000, 16000]);
});
