// This pass only receives pixels, tracking boxes, the computed starting
// state and its camera anchor. The caller independently replays the result.
import { assert, catalog, fs, path, run, sha } from './reader-host.mjs';
import { context } from './capture-host.mjs';
import { fromFinish } from './cover.mjs';
import { fuse } from './fuse.mjs';
import { forward } from './route.mjs';
import { verifyPath } from './path-proof.mjs';
export { verifyPath } from './path-proof.mjs';

export async function guidedForward({
  root,
  dir,
  video,
  python,
  images,
  initial,
  seed,
  executable,
  shape,
  note,
  frameTimes,
}) {
  const { frames, w, h } = images.context;
  if (frames < 38 || frames > 2400 || !images.selection.crop) return;
  const nearOnly = !seed || Math.abs(w - h) > 1 || Math.min(w, h) / images.context.typical >= 7;
  const work = fs.mkdtempSync(path.join(dir, 'guided-'));
  const cache = new Map();
  const shared = path.join(root, 'context.bin');
  const selection = path.join(root, 'selection.json');
  const boxes = path.join(root, 'boxes.json');
  const anchor = path.join(work, 'start.anchor');
  if (seed) fs.copyFileSync(seed, anchor);
  fs.copyFileSync(shape, path.join(work, 'shape.txt'));
  const start = performance.now();
  const log = (name, details = {}) =>
    note('guided-' + name, {
      work: path.basename(work),
      ms: Math.round(performance.now() - start),
      ...details,
    });
  const prepare = async (view) => {
    if (cache.has(view)) return cache.get(view);
    assert(['conservative', 'components', 'tint', 'focused', 'warm'].includes(view));
    const file = path.join(work, view + '.bin');
    const result = await context({ video, python, view, selection, shared, boxes, file,
      filtered: view === 'conservative' ? undefined : await prepare('conservative') });
    assert.equal(result.frames, frames);
    assert.equal(result.w, w);
    assert.equal(result.h, h);
    assert.equal(result.pixels, images.context.pixels);
    assert.equal(result.inputHash, images.context.hash);
    fs.writeFileSync(path.join(work, view + '.json'), JSON.stringify(result, null, 2));
    cache.set(view, file);
    log('features', { view, hash: result.hash, changed: result.changed });
    return file;
  };
  const track = async ({ key, view, config, prefix, file, generated: custom }) => {
    const [mode, beam, limit, cameras, style, ...costs] = config;
    const generated = custom ?? (await prepare(view));
    const dest = path.join(work, key);
    const args = [
      mode,
      shape,
      generated,
      beam,
      limit,
      cameras,
      style,
      'forward',
      dest,
      ...costs.slice(0, 8),
      file ?? anchor,
      ...costs.slice(8),
    ].map(String);
    try {
      await run(executable, args);
    } catch (error) {
      if (
        !/Lost the puzzle|No admissible frame transition|No matching last-layer|No matching OLL/.test(
          error.stderr ?? '',
        )
      )
        throw error;
      log('lost', { key, message: error.stderr.trim() });
      return;
    }
    let lines = fs
      .readFileSync(dest + '.dat', 'utf8')
      .trim()
      .split('\n');
    if (prefix) {
      const before = prefix.at(-1).split(/\s+/);
      const next = lines.shift().split(/\s+/);
      assert.equal(before[0], next[0]);
      assert.equal(before.at(-1), next.at(-1));
      assert.equal(next[2], '-');
      lines = prefix.concat(
        lines.map((line) => {
          const row = line.split(/\s+/);
          for (const col of [6, 7]) row[col] = String(+row[col] + +before[col]);
          return row.join(' ');
        }),
      );
      fs.writeFileSync(dest + '.dat', lines.join('\n') + '\n');
    }
    const summary = verifyPath(lines, initial, frames);
    const digest = sha(fs.readFileSync(dest + '.dat'));
    fs.writeFileSync(dest + '.json', JSON.stringify({ key, view, config, summary, digest }, null, 2));
    log('track', { key, view, summary, digest });
    return { key, view, lines, solved: summary.solved };
  };
  try {
    const proposal = await forward({
      root,
      dir: work,
      images,
      initial,
      track,
      note: log,
      catalog,
      prepare,
      python,
      video,
      nearOnly,
    });
    if (!proposal) return;
    const { key, lines, solved, occlusion } = proposal;
    if (proposal.steadyBoxes)
      fs.writeFileSync(path.join(dir, key + '-boxes.json'), JSON.stringify(proposal.steadyBoxes));
    const result = { key, view: 'context', reverse: false, lines, solved, occlusion };
    if (proposal.steady) {
      const { work, clip, follow } = proposal.steady;
      const boxes = JSON.stringify(clip);
      result.view = 'follow';
      result.steady = { key, hash: follow.hash, boxes: sha(boxes) };
      result.evidenceRoot = work;
      fs.writeFileSync(path.join(dir, key + '-boxes.json'), boxes);
    }
    if (occlusion && !solved) {
      result.inverse = await fromFinish({
        root,
        work,
        shape,
        mask: await prepare('warm'),
        frames,
        occlusion,
        frameTimes,
        log,
        verifyPath,
        connect: (inverse) => Boolean(fuse(initial, [result, inverse]).best),
      });
    }
    if (solved) {
      const last = lines
        .slice()
        .reverse()
        .find((line) => {
          const row = line.split(/\s+/);
          return row[22] === lines.at(-1).split(/\s+/)[22] && +row[3] >= 0.75 && +row[4] >= 8;
        });
      if (last) {
        const row = last.split(/\s+/);
        result.finish = 'visible solved interval best ' + row[0] + ' fit ' + row[3] + ' mass ' + row[4];
      }
    }
    for (const candidate of [result, result.inverse].filter(Boolean)) {
      const { key, view, reverse, finish, lines } = candidate;
      assert(/^[a-z][a-z0-9-]*$/.test(key));
      const raw = lines.join('\n') + '\n';
      fs.writeFileSync(path.join(dir, key + '.dat'), raw);
      fs.writeFileSync(
        path.join(dir, key + '.json'),
        JSON.stringify({ key, view, reverse, finish, digest: sha(raw), steady: candidate.steady }, null, 2),
      );
    }
    log('result', { key, solved, inverse: result.inverse?.key, occlusion });
    return result;
  } catch (error) {
    const reason = error.stderr ?? error.message ?? '';
    if (
      !/No module named '(?:cv2|numpy)'|Expected a square crop|Invalid clip geometry|Expected regular input files/.test(
        reason,
      )
    )
      throw error;
    log('unavailable', { reason: reason.trim().split('\n').at(-1) });
    return;
  } finally {
    // These are disposable derivatives of immutable inputs. Keep all
    // observations supplied by the caller, logs and the accepted dat.
    for (const view of ['conservative', 'components', 'tint', 'focused', 'warm']) {
      fs.rmSync(path.join(work, view + '.bin'), { force: true });
    }
  }
}
