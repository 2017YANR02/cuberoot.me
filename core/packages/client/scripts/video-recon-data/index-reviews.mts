/** Re-index an exported local set without giving the recognizer the answers.
 * Run in core/packages/client with node --import tsx scripts/video-recon-data/index-reviews.mts BUNDLE.
 * A receipt is bound to one site reconstruction. Rerunning this import is idempotent. */
import { automationFetch } from '@cuberoot/shared/site-automation';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyVideoRun, type VideoRunSource } from '@cuberoot/shared/recon-video-run';
import { orientFourReplay } from '../../lib/video-recon/multi/four-grip';
import type { MultiResult } from '../../lib/video-recon/multi/types';
import { recognitionReceipt } from '../../lib/video-recon/run-receipt';
import { writeLocalVideoRun } from '../../lib/recon-video-runs.server';
import { compareFourRun } from '../../lib/video-recon/compare-four-run';
import { apiUrl } from '../../lib/api-base';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../../..');
export function receiptId(seed: string) {
  return createHash('sha256').update(seed).digest('hex').slice(0,32).replace(
    /(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}

type Ref = VideoRunSource & { solution?: string };
interface Review {
  mode: string; n: number; reference?: number; result: MultiResult; seconds: number;
  range: { start: number; end: number }; check?: { differences: { step: number; time: number }[] };
}
type Evidence = { recordedAt: string; fps?: number; elapsedMs?: number };

async function lookup(id: number): Promise<Ref> {
  const response = await automationFetch('recon-reviews', apiUrl('/v1/recon/' + id + '?v=2'), {
    cache: 'no-store', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Cannot verify reconstruction ' + id);
  return response.json();
}

export async function indexBundle(bundle: string, getSource = lookup, evidence?: (id: number) => Evidence, archive?: string) {
  if (!/^[a-f0-9]{24}$/.test(bundle)) throw Error('Invalid bundle');
  const folder = join(root, '.local-data/video-recon/previews', bundle);
  const path = join(folder, 'review.json');
  const json = await readFile(path);
  const digest = createHash('sha256').update(json).digest('hex');
  // Older previews use the source movie for the folder id and separately seal
  // review.json in the export manifest. Check the original receipt in that case.
  if (archive) {
    const manifest = JSON.parse(await readFile(archive, 'utf8'));
    if (basename(manifest.dir) !== bundle || manifest.digest !== digest) throw Error('Archive digest mismatch');
  } else if (!digest.startsWith(bundle)) throw Error('Review digest mismatch');
  const set: { solves: Review[]; sha256: string } = JSON.parse(json.toString());
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(join(folder, 'source.mp4'))) hash.update(chunk);
  if (hash.digest('hex') !== set.sha256) throw Error('Movie digest mismatch');
  const archived = (await stat(path)).mtime.toISOString();
  for (const row of set.solves) {
    if (row.mode !== 'given' || !row.reference || row.result.event !== '444') continue;
    const solve = await getSource(row.reference);
    if (solve.id !== row.reference || Number(solve.value) !== row.seconds ||
      (solve.solveNum && solve.solveNum !== row.n)) throw Error('Incorrect attempt ' + row.reference);
    const play = orientFourReplay(row.result);
    const draft = recognitionReceipt(solve, play, row.range, receiptId(digest.slice(0, 24) + '/' + row.reference));
    if (!draft) throw Error('Ineligible evidence for ' + solve.id);
    const meta = evidence?.(solve.id);
    if (meta?.elapsedMs) draft.elapsedMs = meta.elapsedMs;
    if (solve.solution) await compareFourRun(draft, play, solve.solution, meta?.fps, row.check?.differences);
    const verified = await verifyVideoRun(draft, solve);
    if (!verified) throw Error('Invalid result for ' + solve.id);
    verified.recordedAt = meta?.recordedAt ?? archived;
    verified.preview = { bundle, attempt: row.n };
    const added = await writeLocalVideoRun(root, verified);
    console.log(solve.id, added ? 'added' : 'existing', verified.outcome, verified.steps, verified.comparison);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw Error('Provide a local review bundle id');
  await indexBundle(process.argv[2], lookup, undefined, process.argv[3]);
}

