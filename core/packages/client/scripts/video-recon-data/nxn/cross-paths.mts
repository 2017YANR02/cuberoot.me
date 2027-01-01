import { orientedBoardKey } from '../../../lib/video-recon/multi/cube-frontier.ts';
import type { Turn } from '../../../lib/video-recon/multi/geometry.ts';
import { json, write, type Job } from './job.mts';

type Row = { frame: number; state: Uint8Array };
type Span = [first: number, last: number, board: string];
type Trial = { name: string; forward: Span[]; reverse: Span[] };

const index = 'path-index.json';

export function resetTrials(job: Job) {
  if (job.has(index)) write(job, index, '[]');
}

/** Index just the observed intervals between turns. Base64 is lossless for
 * the 0..5 colour bytes and keeps JSON from escaping every single sticker. */
function spans(path: Row[], key: (row: Row) => string): Span[] {
  const out: Span[] = [];
  const reverse = path[0].frame > path.at(-1)!.frame;
  let previous: Uint8Array | undefined;
  for (let i = 0; i < path.length; i++) {
    const row = path[reverse ? path.length - i - 1 : i];
    if (row.state !== previous) out.push([row.frame, row.frame, btoa(key(row))]);
    else out[out.length - 1][1] = row.frame;
    previous = row.state;
  }
  return out;
}

function overlap(a: Span[], b: Span[]) {
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    const x = a[i], y = b[j];
    if (x[0] <= y[1] && y[0] <= x[1] && x[2] === y[2]) return true;
    if (x[1] < y[1]) i++;
    else j++;
  }
  return false;
}

/** Only the current invocation's unsuccessful, fully read paths enter the
 * index. It is a lookup aid, never evidence. A hit must still be read from
 * its original observations, matched at the same frame and fully replayed. */
export function* previousContacts(
  job: Job, name: string, front: Row[], back: Row[], rotations: Turn[], order: number,
) {
  const eligible = (dir: string) => /^[a-z0-9_-]+$/i.test(dir) && job.has(dir + '/window.json');
  if (!eligible(name)) return;
  const key = orientedBoardKey(rotations, order);
  const forward = spans(front, key), reverse = spans(back, key);
  const trials: Trial[] = job.has(index) ? json(job, 'path-index') : [];
  const prior = trials.filter(t => t.name !== name && eligible(t.name));
  write(job, index, JSON.stringify([...prior, { name, forward, reverse }]));
  for (const trial of prior) {
    if (overlap(forward, trial.reverse) && job.has(trial.name + '/reverse.path'))
      yield { dir: trial.name, reverse: true };
    if (overlap(trial.forward, reverse) && job.has(trial.name + '/forward.path'))
      yield { dir: trial.name, reverse: false };
  }
}
