// From core: NODE_OPTIONS=--no-experimental-strip-types pnpm --filter @cuberoot/client exec tsx scripts/gen-lsll-htm.mts
// Exact last-slot algorithms, free pre-AUF. One in-memory meet-in-the-middle
// search covers every pair configuration and all eight final EO masks.
import { enumerateSlotWords } from './lsll-search.mts';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { cube3x3x3 } from 'cubing/puzzles';
const require = createRequire(import.meta.url);
const { CUBING_CORNER_INDEX, CUBING_EDGE_INDEX } =
  require('../lib/lsll/cube333.ts') as typeof import('../lib/lsll/cube333');
const { allZblsCases, rawPhi, canonPhi, rotPhi, displayPhi } =
  require('../lib/lsll/class3.ts') as typeof import('../lib/lsll/class3');

const auf = ['', 'U', 'U2', "U'"];
const targets = [[0], [5, 10], [3, 6, 9, 12], [15]]; // cross, line, L, dot
const cases = allZblsCases();
const best = new Map(cases.map(c => [c.id, Array<string>(4).fill('')]));
const lengths = new Map(cases.map(c => [c.id, Array<number>(4).fill(Infinity)]));

enumerateSlotWords((s, alg, depth) => {
  const flips = s.eo.slice();
  targets.forEach((masks, goal) => {
    for (const mask of masks) {
      for (let i = 0; i < 5; i++) s.eo[i] = flips[i] ^ ((mask >> s.ep[i]) & 1);
      const raw = rawPhi(s), id = canonPhi(raw);
      const lens = lengths.get(id)!;
      if (lens[goal] < depth) continue;
      const start = displayPhi(id);
      const turn = auf.findIndex((_, u) => rotPhi(start, u) === raw);
      if (turn < 0) throw Error('Invalid AUF');
      const row = best.get(id)!;
      if (lens[goal] === depth && (turn || !row[goal].startsWith('U'))) continue;
      lens[goal] = depth;
      row[goal] = [auf[turn], alg].filter(Boolean).join(' ');
    }
  });
}, depth => {
  const missing = [...lengths.values()].flat().filter(x => !Number.isFinite(x)).length;
  console.log({ depth, missing });
  return !missing;
});

// Independent cubing.js replay: construct a representative from the cross
// solution, then check every goal on that same input and the card's AUF.
const solved = (await cube3x3x3.kpuzzle()).defaultPattern();
const { Alg } = await import('cubing/alg');
for (const c of cases) {
  const row = best.get(c.id)!;
  const start = solved.applyAlg(new Alg(row[0]).invert());
  const { CORNERS: C, EDGES: E } = start.patternData;
  const cp: number[] = CUBING_CORNER_INDEX.slice(0, 5);
  const ep: number[] = [...CUBING_EDGE_INDEX.slice(0, 4), CUBING_EDGE_INDEX[8]];
  const id = rawPhi({ cp: cp.map(i => cp.indexOf(C.pieces[i])), co: cp.map(i => C.orientation[i]),
    ep: ep.map(i => ep.indexOf(E.pieces[i])), eo: ep.map(i => E.orientation[i]) });
  if (id !== displayPhi(c.id)) throw Error('Display mismatch ' + c.code);
  row.forEach((alg, goal) => {
    const { CORNERS, EDGES } = start.applyAlg(alg).patternData;
    const mask = CUBING_EDGE_INDEX.slice(0, 4).reduce<number>((m, i, j) => m | EDGES.orientation[i] << j, 0);
    const len = alg.split(' ').filter(Boolean).length - Number(alg.startsWith('U'));
    if (len !== lengths.get(c.id)![goal] || !targets[goal].includes(mask)
      || [CORNERS, EDGES].some(o => o.pieces.some((p, i) => i >= 4 && (p !== i || o.orientation[i]))))
      throw Error('Replay mismatch ' + c.code + ' ' + alg);
  });
}
writeFileSync(new URL('../lib/lsll/slot-htm.json', import.meta.url),
  '{\n' + cases.map(c => '  "' + c.code + '": ' + JSON.stringify(best.get(c.id))).join(',\n') + '\n}\n');
