// Vercel builds only vercel-weekly. Never push to main or publish an unchecked SHA.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { waitForWebChecks } from '../../core/scripts/ci/wait-web-checks.ts';

const repo = '2017YANR02/cuberoot.me';
const branch = 'vercel-weekly';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const api = (path, ...args) => JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/' + path, ...args],
  { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }));
const head = git('rev-parse', 'HEAD');
if (process.env.GITHUB_REPOSITORY !== repo || process.env.GITHUB_REF !== 'refs/heads/main' ||
    process.env.GITHUB_SHA !== head) throw new Error('Expected the scheduled or manually selected main revision');

// Mirror vercel-ignore-build.ts using the full history, including moves and deletions.
const workflow = readFileSync('.github/workflows/deploy_next.yml', 'utf8');
const block = workflow.match(/\n  push:\n[\s\S]*?\n    paths:\n((?:      - '[^']+'\n)+)/)?.[1];
if (!block) throw new Error('Missing Deploy Next path filters');
const inputs = [...block.matchAll(/- '([^']+)'/g)].map(match => match[1])
  .filter(path => !path.startsWith('ops/') && !path.startsWith('.github/'))
  .map(path => path.replace(/\/\*\*$/, '').replace(/^!/, ':(exclude)'));
if (!inputs.includes('core/packages/client')) throw new Error('Incomplete web input list');
const changed = (a, b) => Boolean(git('diff', '--no-renames', '--name-only', a, b, '--', ...inputs));
const last = git('rev-parse', 'origin/' + branch);
git('merge-base', '--is-ancestor', last, head);
if (!changed(last, head)) {
  // Advancing a branch only requests a build. Surface a failed delivery without
  // automatically rebuilding the same SHA. Operators can use Vercel Redeploy.
  const production = api('deployments?environment=Production&per_page=30')
    .find(d => d.creator?.login === 'vercel[bot]');
  if (!production || production.sha !== last ||
      api('deployments/' + production.id + '/statuses?per_page=1')[0]?.state !== 'success') {
    throw new Error('No new web changes. Check or redeploy the existing Vercel release.');
  }
  console.log('No web changes since ' + last + '. Skipping Vercel.');
  process.exit(0);
}

// A docs-only push can follow the last tested push. Require identical web inputs.
const runs = api('actions/workflows/test.yml/runs?branch=main&event=push&per_page=100').workflow_runs;
const candidate = runs.find(run => run.path === '.github/workflows/test.yml' &&
  run.head_branch === 'main' && run.event === 'push' && /^[a-f0-9]{40}$/.test(run.head_sha) &&
  !changed(run.head_sha, head))?.head_sha;
if (!candidate) throw new Error('No main push with Web checks covers the current web inputs');
git('merge-base', '--is-ancestor', last, candidate);
git('merge-base', '--is-ancestor', candidate, head);
await waitForWebChecks({ repository: repo, sha: candidate, token: process.env.GH_TOKEN });
console.log('Vercel release candidate: ' + candidate);
if (process.env.DRY_RUN === 'true') {
  console.log('Dry run. No branch update.');
  process.exit(0);
}
if (process.env.DRY_RUN !== 'false' || !['schedule', 'workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME)) {
  throw new Error('Unexpected dispatch');
}
const ref = api('git/refs/heads/' + branch, '--method', 'PATCH', '-f', 'sha=' + candidate, '-F', 'force=false');
if (ref.object.sha !== candidate) throw new Error('Unexpected Vercel branch revision');
console.log('Requested one Vercel build. Check Vercel for delivery status.');
