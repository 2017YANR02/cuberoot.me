import { assert } from './reader-host.mjs';
import { advance, cube, G } from './turns.mjs';
const solved = new Set(G.map((g) => advance(cube.solved, g.token).join('')));
export function verifyPath(lines, initial, frames, reverse = false) {
  let state = initial;
  let turns = 0,
    previous = -1,
    hold = 0,
    seen = 0,
    visible = 0;
  let fit = 0,
    mass = 0,
    n = 0;
  for (const line of lines) {
    const row = line.trim().split(/\s+/);
    assert.equal(row.length, 23);
    const i = Number(row[0]);
    assert(Number.isInteger(i) && i >= 0 && i < frames);
    if (previous >= 0) assert.equal(i, previous + (reverse ? -1 : 1));
    else assert.equal(row[2], '-');
    previous = i;
    if (row[2] !== '-') {
      state = advance(state, row[2]);
      turns++;
    }
    assert.equal(+row[7], turns);
    assert.equal(state.join(''), row[22]);
    const [quality, support] = row.slice(3, 5).map(Number);
    assert(Number.isFinite(quality) && Number.isFinite(support));
    if (support > 0) {
      fit += quality;
      mass += support;
      n++;
    }
    if (!solved.has(row[22])) {
      hold = visible = seen = 0;
    } else {
      hold++;
      visible = quality >= 0.75 && support >= 8 ? visible + 1 : 0;
      seen = Math.max(seen, visible);
    }
  }
  // An isolated solved frame or a solved patch on the desk must not
  // terminate an otherwise invalid track.
  return {
    turns,
    frames: lines.length,
    last: previous,
    hold,
    seen,
    fit: n ? fit / n : 0,
    mass: n ? mass / n : 0,
    solved: previous === frames - 1 && turns > 0 && hold >= 6 && seen >= 6,
  };
}
