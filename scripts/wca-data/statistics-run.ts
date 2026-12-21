import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { check, REPO } from './common.ts';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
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

// Bound each read independently of the publication deadline and keep the
// shared publication lease heartbeat running during recovery.
const execute = promisify(execFile);
function interrupted(error: unknown) {
  if (/Service Unavailable|Bad Gateway|Gateway Timeout|Internal Server Error|Too Many Requests|connection refused|network is unreachable|no such host|broken pipe/i.test(String(error))) return true;
  return /\bEOF\b|timed? ?out|timeout|connection reset|TLS handshake|could not resolve|unable to access|HTTP (429|5\d\d)|ECONNRESET|ETIMEDOUT|EAI_AGAIN|unexpected end of JSON/i.test(String(error))
    || Boolean((error as { killed?: boolean })?.killed);
}

/** The dispatch may already have reached GitHub even if the response was lost.
 * Never retry the write. Resolve the original request through workflow history. */
export async function dispatchPublication(request: string, submit: () => Promise<string>): Promise<Dispatch> {
  try {
    const output = await submit();
    return { request, runId: /\/actions\/runs\/(\d+)/.exec(output)?.[1] };
  } catch (error) {
    if (!interrupted(error)) throw error;
    console.warn(`[统计警告] 未收到 GitHub 的提交回执，正在按原请求 ${request} 查询发布记录，不会重复提交。`);
    return { request, awaitingAcknowledgment: true };
  }
}

export function submitPublication(request: string, candidate: string) {
  return dispatchPublication(request, async () => {
    const { stdout } = await execute('gh', ['workflow', 'run', 'wca_data_release.yml', '--repo', REPO,
      '--ref', 'main', '-f', `candidate=${candidate}`, '-f', `request=${request}`], { timeout: 30_000 });
    return stdout;
  });
}

async function readRuns(args: string[]) {
  const { stdout } = await execute('gh', args, { timeout: 30_000, maxBuffer: 2 * 1024 * 1024 });
  return JSON.parse(stdout);
}

async function lookup({ request, runId }: Dispatch): Promise<Run | undefined> {
  const fields = 'displayTitle,status,conclusion,url';
  const title = 'WCA data ' + request;
  if (runId) return readRuns(['run', 'view', runId, '--repo', REPO, '--json', fields]);
  const created = Number(request.split('-')[1]);
  const range = [created - 3600000, created + 3600000].map(ms => new Date(ms).toISOString()).join('..');
  return (await readRuns(['run', 'list', '--repo', REPO, '--workflow', 'wca_data_release.yml', '--created', range,
    '--limit', '1000', '--json', fields])).find((r: Run) => r.displayTitle === title);
}

type Query = (receipt: Dispatch) => Run | undefined | Promise<Run | undefined>;
export async function waitForPublication(receipt: Dispatch, query: Query = lookup, pause = () => sleep(15000)): Promise<Run> {
  check(/^stats-\d{13}-\d+$/.test(receipt.request) && (receipt.runId === undefined || /^\d+$/.test(receipt.runId)), 'Invalid statistics dispatch receipt');
  const deadline = Date.now() + 60 * 60_000;
  let titleRetries = 0;
  while (Date.now() < deadline) {
    try {
      const found = await query(receipt);
      // A queued or running workflow may have a provisional title for its
      // entire lifetime. Only a completed result needs identity verification.
      if (found?.status === 'completed' && found.conclusion) {
        if (found.displayTitle === 'WCA data ' + receipt.request) return found;
        if (!receipt.runId || titleRetries >= 8)
          throw Error(`Statistics publication title mismatch: ${receipt.request} run ${receipt.runId ?? 'unknown'}`);
        if (titleRetries++ === 0)
          console.warn(`[统计警告] GitHub 发布任务 ${receipt.runId} 的标题与本次请求暂不一致。每 15 秒重新核对同一任务，最多 8 次，不会重复提交。`);
      }
      // A crash may precede dispatch. Only a successful history lookup after the
      // visibility window may release an unacknowledged intent for a fresh retry.
      if (!found && receipt.awaitingAcknowledgment && Date.now() - Number(receipt.request.split('-')[1]) > 10 * 60_000)
        return { displayTitle: receipt.request, status: 'unconfirmed', conclusion: 'not found', url: '' };
    } catch (error) {
      const notVisible = receipt.runId && /HTTP 404/i.test(String(error)) && Date.now() - Number(receipt.request.split('-')[1]) < 600_000;
      if (!interrupted(error) && !notVisible) throw error;
      console.warn(`[统计警告] 暂时无法查询 GitHub 发布状态，15 秒后继续核对原请求 ${receipt.request}，不会重复提交。`);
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
