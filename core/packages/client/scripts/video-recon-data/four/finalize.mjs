import { assert, fs, path, write } from './reader-host.mjs';
import { alternateNotation } from './notation.mjs';
import { resolveTiming } from './timing.mjs';

// Use the source presentation clock and verify the same 96 distinct stickers
// on both hosts. The caller owns its timing and storage metadata.
export async function finalize(selectedProposal, { root, viewMode, executable, media, images, metadata, tic }) {
  const offset = media.offset;
  const time = (t, i) => media.frameTimes?.[i] ?? +(t + offset).toFixed(6);
  if (media.frameTimes) assert.equal(media.frameTimes.length, images.context.frames);
  // Store public timestamps in the original movie's time base. The frame
  // caches and raw paths retain the normalized local time for diagnostics.
  if ((offset || media.frameTimes) && selectedProposal.items) {
    for (const entry of selectedProposal.items) {
      entry.at = time(entry.at, entry.i);
      if (entry.from != null) entry.from = time(entry.from, entry.fromIndex);
    }
    if (selectedProposal.example) selectedProposal.example.at = time(selectedProposal.example.at, selectedProposal.example.i);
  }
  if (selectedProposal.status === 'candidate') {
    const dir = path.join(root, selectedProposal.mode + '-' + viewMode);
    const shape = path.join(root, 'shape.txt');
    const { evidence } = images;
    const options = { best: selectedProposal, root: evidence?.root ?? root, dir, executable, shape, frameTimes: media.frameTimes };
    try {
      const timing = await resolveTiming(options);
      if (timing) Object.assign(selectedProposal, timing);
      const compact = await alternateNotation(options);
      if (compact) selectedProposal.compact = compact;
      if (evidence) metadata = { ...metadata, follow: evidence.steady.hash, steady: evidence.steady };
    } finally {
      if (evidence) fs.rmSync(path.join(evidence.root, 'follow.bin'), { force: true });
    }
  }
  const result = { ...selectedProposal, metadata: { ...metadata, elapsedMs: performance.now() - tic } };
  const output = path.join(root, selectedProposal.mode + '-' + viewMode, 'result.json');
  write(output, result);
  return { result, output };
}
