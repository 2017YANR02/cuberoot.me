import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  return { main, aligned, complete };
}

// Start the next image pass only from an observed state. The sequence is
// replayed from the original scramble, including previously spliced steps.
export function landmark(lines, initial, stage, primary = -1) {
  let state = initial,
    last = -1;
  const window = [];
  for (const [j, line] of lines.entries()) {
    const row = line.split(/\s+/);
    if (j) assert.equal(Number(row[0]), last + 1);
    last = Number(row[0]);
    if (row[2] !== '-') state = advance(state, row[2]);
    assert.equal(row.at(-1), state.join(''));
    const { main, aligned, complete } = progress(state, primary);
    const ready = main >= 0 && (stage === 'centers' ? complete : aligned >= (stage === 'cross' ? 4 : 2));
    if (!ready || (window.length && window[0].main !== main)) window.length = 0;
    if (!ready) continue;
    window.push({ main, fit: Number(row[3]), mass: Number(row[4]) });
    if (window.length > 8) window.shift();
    if (window.length < 8) continue;
    if (window.reduce((a, x) => a + x.fit, 0) < 6 || window.reduce((a, x) => a + x.mass, 0) < 56) continue;
    return { j, i: last, main, aligned, complete, anchor: [row[0], ...row.slice(9)].join(' ') };
  }
}

function writeGuide(root, dir, images) {
  const { boxes, measured } = JSON.parse(fs.readFileSync(path.join(root, 'boxes.json'), 'utf8'));
  const { display, crop } = images.selection;
  assert.equal(boxes.length, images.context.frames);
  const sx = images.context.w / (display[0] * crop.width);
  const sy = images.context.h / (display[1] * crop.height);
  const coords = boxes.map(([x, y, side], i) => {
    const [mx, my, size] = measured[i];
    const cx = 0.7 * (x + side / 2) + 0.3 * mx;
    const cy = 0.7 * (y + side / 2) + 0.3 * my;
    const values = [(cx - display[0] * crop.x) * sx, (cy - display[1] * crop.y) * sy, size * sx];
    assert(values.every(Number.isFinite));
    return values.join(' ');
  });
  const file = path.join(dir, 'yau.loc');
  fs.writeFileSync(file, coords.join('\n') + '\n');
  return file;
}

// track() is shared with the regular forward search. Its restart handling
// retains the entire original path, including the exact splice state.
export async function staged({ root, dir, images, initial, track, note }) {
  const frames = images.context.frames;
  const guide = writeGuide(root, dir, images);
  // Search budgets cap the work before the next landmark. They do not
  // choose a frame for that landmark. Each pass can stop without a hit.
  let result = await track(
    [
      'yau-bars',
      'context',
      'yau',
      155,
      Math.ceil(frames / 2),
      25,
      0,
      0.6,
      1.1,
      0.98,
      0.4,
      0,
      0.5,
      0.01,
      1.2,
      -1,
      0,
      guide,
    ],
    false,
  );
  let primary = -1;
  for (const [stage, beam, cameras, cross] of [
    ['arms', 235, 26, 3],
    ['centers', 235, 26, 3],
    ['cross', 255, 28, 1.2],
  ]) {
    if (!result || result.view !== 'context') return;
    const found = landmark(result.lines, initial, stage, primary);
    if (!found) {
      note('yau-missing-' + stage, { after: result.key });
      return;
    }
    const { j, i, main, aligned, complete, anchor } = found;
    primary = main;
    const file = path.join(dir, 'yau-' + stage + '.anchor');
    fs.writeFileSync(file, anchor + '\n');
    note('yau-resume-' + stage, { i, main, aligned, complete });
    const limit = stage === 'cross' ? frames : Math.ceil(frames / 4);
    result = await track(
      [
        'yau-' + stage,
        'context',
        'yau',
        beam,
        limit,
        cameras,
        0,
        0.65,
        1.5,
        1.2,
        0.4,
        0,
        0.72,
        0.02,
        cross,
        main,
        aligned,
        guide,
      ],
      false,
      { file, prefix: result.lines.slice(0, j + 1) },
    );
  }
  return result;
}
