/** Four-layer convenience entry. Reference transcripts stay separate from automatic results. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { runReview } from '../review-local.mts';

const { values: args } = parseArgs({
  options: {
    video: { type: 'string' },
    out: { type: 'string' },
    id: { type: 'string' },
    selection: { type: 'string' },
    start: { type: 'string' },
    end: { type: 'string' },
    scramble: { type: 'string' },
    view: { type: 'string', default: 'follow' },
    reference: { type: 'string' },
    help: { type: 'boolean' },
  },
});
const { id, selection, out, video: file, scramble, start, end } = args;
if (args.help || !id || !selection || !out || !file || !scramble || !start || !end) {
  console.log(
    'Use --video MOVIE --out DIR --id ID --selection review.json --start START --end END --scramble MOVES [--reference transcript.json]',
  );
  if (!args.help) process.exitCode = 2;
} else {
  if (args.view !== 'follow') throw Error('Only --view follow is supported');
  const folder = join(out, 'given-follow');
  const result = await runReview({
    file,
    out: folder,
    id,
    selection,
    input: { order: 4, start: Number(start), end: Number(end), scramble },
  });
  const save = (name: string, data: unknown) =>
    writeFileSync(join(folder, name + '.json'), JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600 });
  save('playback', result);
  if (args.reference && result.status === 'failed' && result.frames > 1) {
    const ref = JSON.parse(readFileSync(args.reference, 'utf8'));
    const { referenceReplay } = await import('./reference.mjs');
    save(
      'reference',
      referenceReplay({
        scramble: ref.scramble ?? scramble,
        solution: ref.normalizedSolution ?? ref.solution,
        frames: result.frames,
        fps: (result.frames - 1) / (Number(end) - Number(start)),
        sourceUrl: ref.source?.videoUrl ?? ref.sourceUrl,
        referenceUrl: ref.provider?.url ?? ref.referenceUrl,
        title: ref.provider?.title ?? ref.title,
      }),
    );
  }
}
