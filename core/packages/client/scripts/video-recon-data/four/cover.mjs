import { path } from './reader-host.mjs';
import { cube } from './turns.mjs';

// Start with the source picture clock. Metadata rounded to individual
// microseconds can drift slightly from an integer or broadcast clock.
// Snap only if the total discrepancy is below 1/1000 of a picture.
export function clocks(times, frames) {
  if (!times) return [1];
  const dt = times.at(-1) - times[0];
  if (times.length !== frames || dt <= 0) throw Error('Invalid picture clock');
  const fps = (frames - 1) / dt;
  const nominal = Math.round(fps);
  const regular = [nominal, (nominal * 1000) / 1001].filter((r) => Math.abs(r - fps) < 0.1);
  const exact = regular.find((r) => Math.abs(r - fps) * dt < 0.001) ?? fps;
  return [...new Set([exact, ...regular].map((r) => r / 25))];
}

// A long loss of visibility is useful only after a verified reduction.
// Try from the final visible solved cluster. Reject a suffix unless its
// actual state overlaps the independently observed prefix.
export async function fromFinish({
  root,
  work,
  shape,
  mask,
  frames,
  occlusion,
  frameTimes,
  log,
  verifyPath,
  connect,
}) {
  const { inferReverse } = await import('./reverse/index.mjs');
  const guide = path.join(work, 'camera.loc');
  const limit = (last) => {
    if (last < frames * 0.9 || last <= occlusion.after) return 0;
    const span = last - occlusion.first;
    return 1 + span + Math.floor(span * 0.1);
  };
  for (const [index, rate] of clocks(frameTimes, frames).entries()) {
    const key = 'covered-' + index;
    let finish;
    try {
      const inverse = await inferReverse({
        root,
        shape,
        mask,
        guide,
        frames,
        limit,
        rate,
        key,
        exactRate: true,
        out: work,
        four: import.meta.dirname,
        env: { EARLYDELAY: 0, SLIP: 6, FALL: 3, SIDEWIDE: 1.07 },
        log: (name, details) => {
          if (name === 'reverse-finish') finish = details.summary;
          log(name, { key, rate, ...details });
        },
      });
      if (!inverse?.finishedSolved) return;
      const summary = verifyPath(inverse.lines, cube.solved, frames, true);
      if (!summary.turns || summary.last >= occlusion.first) continue;
      const paired = connect(inverse);
      log('inverse-check', { key, rate, summary, paired });
      if (paired) return { key, view: 'context', reverse: true, lines: inverse.lines, finish };
    } catch (error) {
      if (
        !/Lost the puzzle|No admissible frame transition|No matching last-layer|No matching OLL|No stable solved anchor/.test(
          error.stderr ?? '',
        )
      )
        throw error;
      log('inverse-lost', { key, message: error.stderr.trim() });
    }
  }
}
