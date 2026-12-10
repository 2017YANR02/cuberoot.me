import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { check, REPO } from './common.ts';
import { gh } from './github.ts';
import { BASELINE } from './snapshot.ts';

type Dispatch = { request: string; runId?: string; awaitingAcknowledgment?: boolean };
type Run = { displayTitle: string; status: string; conclusion: string; url: string };
const pendingFile = (target: string) => join(target, BASELINE + '.scramble-run.json');

export function recordDispatch(target: string, receipt: Dispatch, acknowledge = false) {
  const file = pendingFile(target);
  if (acknowledge) check(JSON.parse(readFileSync(file, 'utf8')).request === receipt.request, 'Dispatch receipt changed');
  else check(!existsSync(file), 'A previous scramble publication still needs to be observed');
  writeFileSync(file + '.next', JSON.stringify(receipt), { flush: true });
  renameSync(file + '.next', file);
}

function lookup({ request, runId }: Dispatch): Run | undefined {
  const fields = 'displayTitle,status,conclusion,url';
  const title = 'WCA data ' + request;
  if (runId) {
    const found = JSON.parse(gh(['run', 'view', runId, '--repo', REPO, '--json', fields]));
    check(found.displayTitle === title, 'Unexpected statistics publication run');
    return found;
  }
  const created = Number(request.split('-')[1]);
  const range = [created - 3600000, created + 3600000].map(ms => new Date(ms).toISOString()).join('..');
  return JSON.parse(gh(['run', 'list', '--repo', REPO, '--workflow', 'wca_data_release.yml', '--created', range,
    '--limit', '1000', '--json', fields])).find((r: Run) => r.displayTitle === title);
}

export async function waitForPublication(receipt: Dispatch, query = lookup, pause = () => sleep(15000)): Promise<Run> {
  check(/^stats-\d{13}-\d+$/.test(receipt.request) && (receipt.runId === undefined || /^\d+$/.test(receipt.runId)), 'Invalid statistics dispatch receipt');
  const deadline = Date.now() + 60 * 60_000;
  while (Date.now() < deadline) {
    try {
      const found = query(receipt);
      if (found?.status === 'completed') return found;
      // A crash may precede dispatch. Only a successful history lookup after the
      // visibility window may release an unacknowledged intent for a fresh retry.
      if (!found && receipt.awaitingAcknowledgment && Date.now() - Number(receipt.request.split('-')[1]) > 10 * 60_000)
        return { displayTitle: receipt.request, status: 'unconfirmed', conclusion: 'not found', url: '' };
    } catch (error) {
      if (!/\bEOF\b|timed? ?out|timeout|connection reset|TLS handshake|could not resolve|unable to access|HTTP (429|5\d\d)/i.test(String(error))) throw error;
      console.warn('GitHub status unavailable; waiting for the same publication:', receipt.request);
    }
    await pause();
  }
  throw Error('GitHub has not confirmed statistics publication: ' + receipt.request);
}

export function clearDispatch(target: string) { rmSync(pendingFile(target), { force: true }); }

export async function resumeScramblePublication(target: string) {
  if (!existsSync(pendingFile(target))) return;
  const receipt = JSON.parse(readFileSync(pendingFile(target), 'utf8'));
  const result = await waitForPublication(receipt);
  console.log('Previous statistics publication:', result.conclusion, result.url);
  // The daily pipeline reconciles the finalized server inventory next, even after a failed attempt.
  clearDispatch(target);
}
