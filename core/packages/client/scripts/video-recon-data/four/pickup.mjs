import { assert } from './reader-host.mjs';

// Return ranked start candidates and a lazy, exact path builder. The pose
// coordinates refer to the same image as the .bin passed to pickup.
export function readPickup(text) {
  const frames = new Map();
  const candidates = [];
  let pivot = null;
  for (const line of text.trim().split(/\r?\n/)) {
    const row = line.split(/\s+/);
    assert.equal(row.length, 25, 'Invalid pickup row');
    const i = Number(row[0]), rank = Number(row[8]), parent = Number(row[23]);
    assert(Number.isInteger(i) && i >= 0 && Number.isInteger(rank) && rank >= 0);
    assert(Number.isInteger(parent) && parent >= -1 && /^[0-5]{96}$/.test(row[22]));
    const hit = {
      i, rank, parent, at: Number(row[1]), token: row[2], state: row[22],
      fit: Number(row[3]), mass: Number(row[4]), score: Number(row[6]),
      gap: -Number(row[24]), pose: row.slice(9,22).map(Number), row: row.slice(0,23),
    };
    if (!frames.has(i)) frames.set(i, new Map());
    assert(!frames.get(i).has(rank), 'Duplicate pickup node');
    frames.get(i).set(rank, hit);
    if (parent < 0) {
      assert(!pivot && rank === 0 && hit.token === '-', 'Unexpected pickup anchor');
      pivot = hit;
    } else if (rank < 50 && i < 64) {
      candidates.push(hit);
    }
  }
  assert(pivot, 'Missing pickup anchor');
  for (const nodes of frames.values())
    for (const hit of nodes.values())
      assert(hit === pivot || frames.get(hit.i + 1)?.has(hit.parent), 'Broken pickup edge');

  // Supply the original reverse .dat lines including the anchor row.
  // The resulting string[] is ready for parseTrack(key, rows, true).
  function track(hit, source) {
    const index = source.findIndex((line) => Number(line.split(' ', 1)[0]) === pivot.i);
    assert(index >= 0, 'Missing source frame');
    const origin = source[index].split(/\s+/);
    assert.equal(origin[22], pivot.state, 'Pickup state disagrees with source');
    const tail = [];
    while (hit !== pivot) {
      assert.equal(frames.get(hit.i)?.get(hit.rank), hit, 'Pickup from different run');
      const row = hit.row.slice();
      for (const col of [6, 7]) row[col] = String(Number(origin[col]) + Number(row[col]));
      tail.push(row.join(' '));
      hit = frames.get(hit.i + 1).get(hit.parent);
    }
    return source.slice(0, index + 1).concat(tail.reverse());
  }
  return { frames, candidates, pivot, track };
}
