import { steadyForward } from './steady.mjs';
import { staged } from './staged.mjs';
import { twoCentres as openPair } from './two-centres.mjs';
import { makeOLL, bottomLayerComplete } from './oll-set.mjs';
import { locations } from './locations.mjs';
import { assert, fs, path } from './reader-host.mjs';
import { advance, cube, G } from './turns.mjs';

// Three landmarks can be read directly from a legal 4x4 state. Clock time,
// puzzle orientation, primary colour and the actual turns are not specified.
const wings = new Map();
for (const [i, { center }] of cube.slots.entries()) {
  const edge = center.map((x) => (Math.abs(x) > 1 ? Math.sign(x) : 0));
  if (edge.filter(Boolean).length !== 2) continue;
  const key = edge.join(',');
  if (!wings.has(key)) wings.set(key, []);
  wings.get(key).push(i);
}
assert.equal(wings.size, 12);
for (const [a, b, c, d] of wings.values()) {
  assert.equal(a >> 4, b >> 4);
  assert.equal(c >> 4, d >> 4);
  assert.notEqual(a >> 4, c >> 4);
}
const schemes = G.map(({ to }) => {
  const colors = [];
  for (let j = 0; j < 6; j++) colors[to[j * 16] >> 4] = j;
  return colors;
});
function progress(s, primary) {
  const centers = Array.from({ length: 6 }, (_, f) => {
    const b = 16 * f;
    return [6, 9, 10].every((i) => s[b + i] === s[b + 5]) ? s[b + 5] : -1;
  });
  let main = -1,
    aligned = -1;
  for (let f = 0; f < 6; f++) {
    const color = centers[f];
    if (color < 0 || (primary >= 0 && color !== primary)) continue;
    if (centers[(f + 3) % 6] !== (color + 3) % 6) continue;
    const arms = [];
    for (const [a, b, c, d] of wings.values()) {
      if (s[a] !== s[b] || s[c] !== s[d]) continue;
      if (a >> 4 === f && s[a] === color) arms.push([c >> 4, s[c]]);
      if (c >> 4 === f && s[c] === color) arms.push([a >> 4, s[a]]);
    }
    for (const colors of schemes) {
      if (colors[f] !== color) continue;
      const count = arms.filter(([face, side]) => colors[face] === side).length;
      if (count > aligned) {
        aligned = count;
        main = color;
      }
    }
  }
  const complete = schemes.some((scheme) => scheme.every((x, j) => x === centers[j]));
  let pairs = 0;
  for (const [a, b, c, d] of wings.values()) if (s[a] === s[b] && s[c] === s[d]) pairs++;
  return { main, aligned, complete, pairs };
}

// All four upper corners and edges are oriented, and every sticker
// outside the last layer agrees with the centre on its own face.
function lastLayer(s) {
  return [0, 1, 2, 3, 4, 5].find((f) => {
    const [a, b, c] = cube.slots[16 * f].center.map((x) => (Math.abs(x) > 1.5 ? Math.sign(x) : 0));
    return cube.slots.every(
      ({ center: [x, y, z] }, i) =>
        (i >> 4 !== f && a * x + b * y + c * z > 1) || s[i] === s[(i >> 4) * 16 + 5],
    );
  });
}

export function findStage(lines, initial, target, primary = -1) {
  let state = initial,
    last = -1;
  const count = target === 'pll' || target === 'oll' ? 6 : 8;
  const recent = [];
  for (const [j, line] of lines.entries()) {
    const row = line.split(/\s+/);
    const i = Number(row[0]);
    if (j) assert.equal(i, last + 1);
    last = i;
    if (row[2] !== '-') state = advance(state, row[2]);
    assert.equal(row.at(-1), state.join(''));
    const status = progress(state, primary);
    const { main, aligned, complete, pairs } = status;
    let ready = main >= 0;
    switch (target) {
      case 'first':
        ready &&= aligned >= 1;
        break;
      case 'three':
        ready &&= aligned >= 3;
        break;
      case 'centres':
        ready &&= complete;
        break;
      case 'cross':
        ready &&= aligned >= 4 && complete;
        break;
      case 'seven':
        ready &&= aligned >= 4 && complete && pairs >= 7;
        break;
      case 'nine':
        ready &&= aligned >= 4 && complete && pairs >= 9;
        break;
      case 'reduced':
        ready &&= aligned >= 4 && complete && pairs === 12;
        break;
      case 'ten':
        ready &&= aligned >= 4 && complete && pairs >= 10;
        break;
      case 'oll':
        ready &&= complete && pairs === 12 && bottomLayerComplete(state) !== -1;
        break;
      case 'pll':
        ready &&= complete && pairs === 12 && lastLayer(state) !== undefined;
        break;
      default:
        throw Error('Unknown 4x4 landmark');
    }
    if (!ready || (recent.length && recent[0].main !== main)) recent.length = 0;
    if (!ready) continue;
    recent.push({ main, fit: Number(row[3]), mass: Number(row[4]) });
    if (recent.length > count) recent.shift();
    if (
      recent.length < count ||
      recent.reduce((a, v) => a + v.fit, 0) < count * 0.75 ||
      recent.reduce((a, v) => a + v.mass, 0) < count * 7
    )
      continue;
    return { j, i, state, ...status, anchor: [row[0], ...row.slice(9)].join(' ') };
  }
}

// Both search orders use identical projections. The bars profile constrains
// the side centres during pairing. The level profile instead prefers a cross
// held down when the image supports that pose, then handles OLL parity.
const quick = [0.65, 1.5, 1.2, 0.72, 0.02, 1.2];
const opening = [1.1, 1.8, 1, 0.6, 0.01, 1.5];
const cross = [1.1, 1.8, 1, 0.72, 0.02, 3];
const last = ['pll', 'pll', 'tint', 1, 255, 28, 0, [1.1, 1.8, 1, 0, 0, 0]];
const orders = {
  // Magnified moving view. Only legal, sufficiently supported state
  // landmarks can start another stage. Limits are search budgets.
  steady: [
    ['first-centre', null, 'steady', 1, 240, 29, 0, [0.65, 1.5, 1.2, 0.6, 0.01, 1.5], 310],
    ['lock', 'three', 'steady', 1, 240, 26, 0, cross, 420],
    ['free', 'centres', 'steady', 1, 255, 28, 0, [0.65, 1.5, 1.2, 0.72, 0.02, 3], 310],
    ['free', 'seven', 'steady', 1, 255, 28, 0, quick],
    ['oll', 'oll', 'steady', 1, 255, 28, 0, [0.65, 1.5, 1.2, 0, 0, 0]],
    ['pll', 'pll', 'steady', 1, 255, 28, 0, last[7]],
  ],
  interrupted: [
    ['loose', null, 'conservative', 1 / 2, 230, 29, 0, [1.45, 1.8, 1.4, 0.42, 0.012, 1.3]],
    ['cross', 'first', 'conservative', 1 / 2, 200, 26, 2, cross],
    ['free', 'cross', 'conservative', 1, 255, 28, 0, quick],
    ['width', 'seven', 'focused', 1, 255, 28, 0, [0.65, 1.5, 1.2, 0, 0, 0]],
    ['outer', 'reduced', 'focused', 1, 255, 28, 1, quick],
  ],
  focused: [
    ['focused', 'first', 'focused', 1 / 2, 200, 26, 2, cross],
    ['level', 'cross', 'focused', 1, 255, 28, 0, quick],
    ['bars', 'seven', 'focused', 2 / 9, 255, 28, 0, quick],
    ['free', 'ten', 'focused', 1, 255, 28, 0, quick],
    ['pll', 'pll', 'focused', 1, 255, 28, 0, [1.1, 1.8, 1, 0, 0, 0]],
  ],
  bars: [
    ['pickup', null, 'conservative', 1 / 3, 180, 26, 2, opening],
    ['cross', 'first', 'conservative', 1 / 2, 200, 26, 2, cross],
    ['paired', 'cross', 'components', 1 / 3, 255, 28, 0, quick],
    ['bars', 'seven', 'tint', 1 / 3, 255, 28, 0, quick],
    ['free', 'ten', 'tint', 1, 255, 28, 0, quick],
    last,
  ],
  level: [
    ['centers', null, 'components', 1 / 2, 200, 26, 2, opening],
    ['lock', 'three', 'components', 1 / 4, 240, 26, 0, cross],
    ['level', 'cross', 'tint', 1, 255, 28, 0, quick],
    ['oll', 'oll', 'tint', 1, 255, 28, 0, [0.65, 1.5, 1.2, 0, 0, 0]],
    last,
  ],
};
export async function route({
  root,
  dir,
  initial,
  images,
  track,
  note,
  catalog,
  profile,
  twoCentres,
  occlusion,
  steady,
  sustained = false,
}) {
  const loc = steady
    ? locations(steady.root, 'follow', steady.follow, path.join(dir, 'steady.loc'))
    : locations(root, 'context', images.context, path.join(dir, 'camera.loc'));
  const frames = images.context.frames;
  const choices = orders[profile];
  assert(Array.isArray(choices), 'Unknown route');
  // A staged route can reach a valid state landmark and then lose the next
  // landmark because the hands hide the centre pattern for a few frames. In
  // that case keep the verified prefix and run one generic continuation from
  // its last measured state instead of discarding the whole path. The
  // continuation is bounded by the remaining frames and uses the same image
  // evidence, so it is a reusable recovery for partial routes rather than a
  // clip-specific action list.
  const continueTail = async (candidate, reason) => {
    if (!candidate?.lines?.length) return candidate;
    const row = candidate.lines.at(-1).trim().split(/\s+/);
    const start = Number(row[0]);
    if (!Number.isInteger(start) || start >= frames - 1) return candidate;
    const key = `${candidate.key}-tail`;
    const file = path.join(dir, key + '.anchor');
    fs.writeFileSync(file, [row[0], ...row.slice(9)].join(' ') + '\n');
    const limit = frames - start;
    const config = [
      'yau-guided',
      300,
      limit,
      28,
      0,
      1.1,
      1.8,
      1,
      0.4,
      0,
      1.5,
      0.01,
      1.5,
      -1,
      0,
      loc,
      'free',
      '-',
    ];
    note('tail-resume', { key, reason, from: start, limit });
    const tail = await track({
      key,
      view: steady ? 'steady' : 'focused',
      config,
      prefix: candidate.lines,
      file,
      generated: steady?.generated,
    });
    if (tail?.lines?.length > candidate.lines.length) return tail;
    return candidate;
  };
  let current,
    main = -1;
  if (profile === 'focused') {
    current = await twoCentres({ root, dir, initial, images, track, note });
    if (!current || current.solved) return current;
  }
  for (const [pass, target, view, budget, beam, cameras, only, costs, cap] of choices) {
    const key = profile + '-' + (steady ? (target ?? pass) : pass);
    let file = steady?.file,
      prefix,
      limit = Math.min(cap ?? frames, Math.ceil(frames * budget));
    let primary = -1,
      minimum = 0,
      list = '-';
    if (target) {
      if (!current) return;
      const stage = findStage(current.lines, initial, target, main);
      if (!stage) {
        const resumed = sustained ? undefined : await continueTail(current, `missing-${target}`);
        if (resumed?.solved) return resumed;
        if (resumed?.lines?.length > current.lines.length) current = resumed;
        note('missing', { target, after: current.key });
        return current;
      }
      const { i, j, anchor, aligned, complete, pairs } = stage;
      main = stage.main;
      if (occlusion) limit = Math.min(limit, occlusion.first - i);
      if (limit < 2) return current;
      if (pass === 'width') {
        if (findStage(current.lines, initial, 'reduced', main)) continue;
        const end = findStage(current.lines, initial, 'nine', main);
        if (!end || end.j <= j) return current;
        list = path.join(dir, key + '.choices');
        const choice = widthOptions(stage, end, current.lines, list);
        note('width-choices', { from: i, to: end.i, ...choice });
        if (!choice.count) return current;
        limit = Math.min(limit, end.i - i + 42);
      } else if (pass === 'pll') list = catalog;
      else if (pass === 'oll') {
        if (lastLayer(stage.state) !== undefined) continue;
        list = path.join(dir, key + '.choices');
        const count = makeOLL(stage.state, catalog, list);
        note('oll-choices', { count });
        if (!count) return current;
      } else {
        primary = main;
        minimum = aligned;
      }
      prefix = current.lines.slice(0, j + 1);
      file = path.join(dir, key + '.anchor');
      fs.writeFileSync(file, anchor + '\n');
      note('resume', { target, key, i, main, aligned, complete, pairs });
    }
    const [base, rapid, angle, gain, persist, bonus] = costs;
    const config = [
      'yau-guided',
      beam,
      limit,
      cameras,
      only,
      base,
      rapid,
      angle,
      0.4,
      0,
      gain,
      persist,
      bonus,
      primary,
      minimum,
      loc,
      pass,
      list,
    ];
    current = await track({ key, view, config, prefix, file, generated: steady?.generated });
    if (current?.solved) return current;
  }
  return current;
}

// The far wing may stay hidden for a sequence of outer turns. A wrong
// layer width can then survive until the next pairing landmark. Check
// every two width changes in that interval, and send all viable paths
// back through the image beam. Never change colours or skip actions.
function widthOptions(from, to, lines, path) {
  const moves = cube.turns.filter((t) => !t.setupOnly && !t.rotation);
  const ids = new Map(moves.map((t, j) => [t.token, j + 1]));
  const names = lines
    .slice(from.j + 1, to.j + 1)
    .map((l) => l.split(/\s+/)[2])
    .filter((t) => t !== '-');
  if (names.length > 70) return { count: 0, reason: 'unbounded' };
  const swap = (t) =>
    !/^[URFDLB]w?(?:2|')?$/.test(t) ? null : t.includes('w') ? t.replace('w', '') : t[0] + 'w' + t.slice(1);
  const options = [];
  let checked = 0;
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++) {
      const a = swap(names[i]),
        b = swap(names[j]);
      if (!a || !b) continue;
      checked++;
      const candidate = names.slice();
      candidate[i] = a;
      candidate[j] = b;
      const state = advance(from.state, candidate.join(' '));
      const stats = progress(state, from.main);
      if (!stats.complete || stats.pairs !== 12 || stats.aligned !== 4) continue;
      options.push(
        candidate
          .map((t) => {
            const id = ids.get(t);
            assert(id > 0);
            return id;
          })
          .join(' '),
      );
    }
  fs.writeFileSync(path, options.join('\n') + '\n');
  return { count: options.length, checked };
}

export function findOcclusion(samples) {
  // An isolated weak detection in a motion blur is common. Require an
  // extended run where most frames have no measured cube location.
  let lo = -1,
    missing = 0;
  for (let i = 0; i <= samples.length; i++) {
    if (i < samples.length && samples[i][3] <= 0.15) {
      if (lo < 0) {
        lo = i;
        missing = 0;
      }
      if (samples[i][3] <= 0.01) missing++;
      continue;
    }
    if (lo >= 0 && i - lo >= 8 && missing * 3 >= 2 * (i - lo)) {
      return { first: lo, after: i, missing };
    }
    lo = -1;
  }
}

export async function forward({
  root,
  dir,
  initial,
  images,
  track,
  note,
  catalog,
  prepare,
  python,
  video,
  nearOnly,
}) {
  const { profile } = images;
  const motion = profile === 'motion';
  const args = { root, dir, initial, images, track, note, catalog, sustained: motion || profile === 'steady' };
  const closeUp = () =>
    steadyForward({ ...args, python, video }, (steady) => route({ ...args, profile: 'steady', steady }));
  if (profile === 'steady') return closeUp();
  if (motion && nearOnly) return;
  // A square overview can still be useful even when the cube occupies a
  // small fraction of it. The previous size-ratio gate skipped every static
  // route in that case and sent the clip straight into the close-up first-
  // centre pass. Keep the close-up as a fallback, while allowing the fixed
  // view to contribute staged and profile candidates first.
  const measured = JSON.parse(fs.readFileSync(path.join(root, 'boxes.json'))).measured;
  assert.equal(measured.length, images.context.frames);
  const occlusion = !motion && findOcclusion(measured);
  if (occlusion) {
    note('occlusion', occlusion);
    const prefix = await route({ ...args, profile: 'interrupted', occlusion });
    if (prefix) {
      const reduced = findStage(prefix.lines, initial, 'reduced');
      const last = Number(prefix.lines.at(-1).split(' ')[0]);
      if (reduced && last === occlusion.first - 1) {
        note('visible-reduction', { frame: reduced.i, last });
        return { ...prefix, occlusion };
      }
    }
  }
  const base = await staged({
    ...args,
    track: async (cfg, reverse, restart) => {
      const [key, , ...config] = cfg;
      assert.equal(reverse, false);
      const result = await track({ key, view: 'conservative', config, ...restart });
      if (result) return { ...result, view: 'context' };
    },
  });
  if (base?.solved) return base;
  const twoCentres = async (opts) =>
    openPair({ ...opts, conservative: await prepare('conservative'), python, video });
  let best = base;
  for (const profile of ['bars', 'level', 'focused']) {
    note('profile', { profile });
    const result = await route({ ...args, profile, twoCentres });
    if (result?.solved) return result;
    if (!best || result?.lines?.length > best.lines.length) best = result;
  }
  return motion ? best : (await closeUp()) ?? best;
}
