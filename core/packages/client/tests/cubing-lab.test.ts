import { describe, expect, it } from 'vitest';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import type { AlgFile } from '@cuberoot/shared/alg';
import { alignedSolution } from '@/app/[lang]/cubing-lab/peek/solution';
import { recognizePllExact } from '@cuberoot/shared/timer/reconstruct/cfop-recognize';
import oll from '@cuberoot/shared/data/oll.json';
import { type FaceChar, type MoveId } from '@/lib/daily-cube-engine';
import { OLL_SET, PLL_SET } from '@/lib/recognize-sets';
import { parsePastedScrambles } from '@/lib/scramble-lines';
import { inputTurns } from '@/app/[lang]/cubing-lab/repair/turn-input';
import { candidateStates, narrowStates, parseTurns, progressStates, repairTurns, searchProgressStates, verifiedShortcut, type Observation } from '@/app/[lang]/cubing-lab/repair/repair-engine';
import { closestPair, compareSticker, drillForCases, faces, frontRightSlots, matching, names, positions, possible, recommend, remember, review, sideRelation, validConfusions, withoutClue, type Position } from '@/app/[lang]/cubing-lab/peek/positions';
import { question, sharedClues } from '@/app/[lang]/cubing-lab/peek/judgment';
import { calibration, firstTurn, headStarts, laneClock, outcome, planRace, recordFinish, teamMargin, teamStreak, type Round } from '@/app/[lang]/cubing-lab/duel/race';
import { raceCues } from '@/app/[lang]/cubing-lab/duel/cues';
import { libraryPracticeLink, libraryPracticeText, phrase, practiceTextFromLink, recallMoves, toText } from '@/lib/echo-phrase';
import { checkRecall, compareTaps, fromTaps, miss, pauseCuts, previousSheets, rehearsal, score, singleSheet, switchSheet, turnFraction, validSheet } from '@/app/[lang]/cubing-lab/echo/phrase';
import { recordedRhythm } from '@/app/[lang]/cubing-lab/echo/recordedRhythm';
import { addMakeup, analyse, cancelMakeup, checkAttempt, consistency, missingOrder, previousMatch, quickTime, retest, saveResult, sideAt, timeInput, validMatch, type Match } from '@/app/[lang]/cubing-lab/compare/match';
import { practiceScramble } from '@/app/[lang]/cubing-lab/practiceScramble';

describe('Scramble Rescue', () => {
  it('can separate disputed taps without correcting the player or suggesting moves', () => {
    const target = "D2 L U' B2 D R' U F2 B' D2 R U'".split(' ') as MoveId[];
    const all = candidateStates(target);
    const answers: Observation[] = [
      { index: 26, face: 'R' }, { index: 6, face: 'R' },
      { index: 17, face: 'F' }, { index: 1, face: 'L' },
    ];
    const conflict = narrowStates(all, answers);
    expect(conflict.remaining).toHaveLength(0);
    expect(new Set(conflict.recheck)).toEqual(new Set([1, 26]));
    const index = conflict.check;
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index % 9).not.toBe(4);
    expect(answers.some(a => a.index === index)).toBe(false);
    const possible = all.filter(c => answers.filter(a => c.state[a.index] !== a.face).length === 1);
    expect(possible.length).toBeGreaterThan(conflict.recheck.length);
    for (const { state } of possible) {
      const result = narrowStates(all, [...answers, { index, face: state[index] as FaceChar }]);
      expect(result.remaining).toHaveLength(0);
      expect(result.recheck).toEqual([answers.find(a => state[a.index] !== a.face)!.index]);
      expect(result.check).toBe(-1);
    }
    expect(answers.map(a => a.face)).toEqual(['R', 'R', 'F', 'L']);
  });

  it('checks a new sticker against one-tap alternatives without silently changing an answer', async () => {
    const target = "D2 L U' B2 D R' U F2 B' D2 R U'".split(' ') as MoveId[];
    const actual = applyScramble(3, "D2 L U' B2 D R' U F' B' D2 R U'");
    const face = (index: number) => actual['URFDLB'[Math.floor(index / 9)] as FaceChar][index % 9] as FaceChar;
    for (const expanded of [false, true]) {
      const answers: Observation[] = (expanded ? [17, 0, 6] : [26, 25, 8, 0, 2]).map(index => ({ index, face: face(index) }));
      const misread = expanded ? 2 : 0;
      answers[misread].face = 'U';
      const check = async () => expanded ? searchProgressStates(target, answers)
        : narrowStates(candidateStates(target), answers);
      const extra = (await check()).check;
      expect(extra).toBeGreaterThanOrEqual(0);
      expect(answers.some(a => a.index === extra)).toBe(false);
      answers.push({ index: extra, face: face(extra) });
      const conflict = await check();
      expect(conflict.recheck).toContain(answers[misread].index);
      expect(conflict.recheck).toContain(extra);
      if (expanded) {
        // No single additional color separates all suspected taps here.
        expect(conflict.check).toBe(-1);
      } else {
        expect(conflict.check).toBeGreaterThanOrEqual(0);
        answers.push({ index: conflict.check, face: face(conflict.check) });
        expect((await check()).recheck).toEqual([answers[misread].index]);
      }
      expect(answers[misread].face).toBe('U');
      answers[misread].face = face(answers[misread].index);
      const corrected = await check();
      expect(corrected.recheck).toEqual([]);
      const remaining = 'remaining' in corrected ? corrected.remaining : corrected.candidates;
      expect(remaining.some(c => c.state === [...'URFDLB'].map(f => actual[f as FaceChar].join('')).join(''))).toBe(true);
    }
  });

  it('checks every possible stop for one error and preserves previously selected stickers', async () => {
    const target: MoveId[] = ['U', 'D', "F'", 'B2', 'R'];
    const states = new Set(target.flatMap((_, i) => candidateStates(target.slice(0, i)).map(c => c.state)));
    candidateStates(target).forEach(c => states.add(c.state));
    const result = await searchProgressStates(target, []);
    expect(result.partial).toBe(false);
    expect(new Set(result.candidates.map(c => c.state))).toEqual(states);
    const expected = applyScramble(3, target.join(' '));
    for (const c of result.candidates) {
      expect(applyScramble(3, [...c.actual, ...repairTurns(c.actual, target)].join(' '))).toEqual(expected);
    }
    const answers: Observation[] = [{ index: 0, face: 'U' }, { index: 7, face: 'R' }];
    const filtered = await searchProgressStates(target, answers);
    expect(filtered.candidates).toEqual(narrowStates(result.candidates, answers).remaining);
    expect(filtered.candidates.length).toBeGreaterThan(0);
  });

  it('uses a sample for a broad search but can still find a late mistake in a 64-move scramble', async () => {
    const target = ("D2 L U' B2 D R' U F2 B' D2 R U' L2 F2 L' D ".repeat(4).trim().split(' ')) as MoveId[];
    const start = await searchProgressStates(target, []);
    expect(start.partial).toBe(true);
    expect(start.recheck).toEqual([]);
    expect(start.check).toBe(-1);
    expect(narrowStates(start.candidates, []).index).toBeGreaterThanOrEqual(0);
    const controller = new AbortController();
    controller.abort();
    expect((await searchProgressStates(target, [], controller.signal)).partial).toBe(true);
    const late = candidateStates(target).find(c => c.edit?.at === 62 && c.edit.kind === 'swap')!;
    expect(start.candidates.some(c => c.state === late.state)).toBe(false);
    const clues = [...late.state].map((face, index) => ({ index, face: face as FaceChar }));
    const complete = await searchProgressStates(target, clues);
    expect(complete.partial).toBe(false);
    expect(complete.candidates.map(c => c.state)).toEqual([late.state]);
    const fix = repairTurns(complete.candidates[0].actual, target);
    expect(applyScramble(3, [...late.actual, ...fix].join(' '))).toEqual(applyScramble(3, target.join(' ')));
  });

  it('recovers an unknown stopping point including repeated, empty and complete prefixes', () => {
    const target: MoveId[] = ['U', 'R', "R'", 'F', 'L2'];
    const states = progressStates(target);
    expect(states.map(c => c.actual.length).sort((a, b) => a - b)).toEqual([0, 2, 3, 4, 5]);
    const expected = applyScramble(3, target.join(' '));
    for (const c of states) {
      const answers: Observation[] = [];
      let result = narrowStates(states, answers);
      while (result.index >= 0) {
        const { index, remaining } = result;
        answers.push({ index, face: c.state[index] as FaceChar });
        result = narrowStates(states, answers);
        expect(result.remaining.length).toBeLessThan(remaining.length);
      }
      expect(result.remaining).toEqual([c]);
      const suffix = target.slice(c.actual.length);
      expect(applyScramble(3, [...c.actual, ...suffix].join(' '))).toEqual(expected);
      if (c.actual.length === 3) expect(applyScramble(3, ['U', ...suffix].join(' '))).toEqual(expected);
    }
  });

  it('disambiguates each reachable state and replays the correction through a different cube model', () => {
    const target: MoveId[] = ['U', 'D', "F'", 'B2', 'R', "U'", 'L'];
    const choices = candidateStates(target.slice(0, 5));
    expect(new Set(choices.map(c => c.state)).size).toBe(choices.length);
    expect(new Set(choices.map(c => c.edit?.kind))).toEqual(new Set([undefined, 'replace', 'extra', 'skip', 'swap']));
    const expected = applyScramble(3, target.join(' '));
    for (const c of choices) {
      const answers: Observation[] = [];
      let narrowed = narrowStates(choices, answers);
      while (narrowed.index >= 0) {
        const { index, remaining } = narrowed;
        answers.push({ index, face: c.state[index] as FaceChar });
        narrowed = narrowStates(remaining, answers);
        expect(narrowed.remaining.length).toBeLessThan(remaining.length);
      }
      expect(narrowed.remaining).toEqual([c]);
      expect(applyScramble(3, [...c.actual, ...repairTurns(c.actual, target)].join(' '))).toEqual(expected);
    }
  });
  it('accepts equivalent moves without inventing repairs, rejects unsupported input', () => {
    expect(repairTurns(['U', 'D'], ['D', 'U'])).toEqual([]);
    expect(parseTurns("R2' U")).toEqual(['R2', 'U']);
    expect(parseTurns("\uff32\u2019 \uff352")).toEqual(["R'", 'U2']);
    expect(parseTurns("R 错 U")).toBe('invalid');
    expect(parseTurns("R'' U")).toBe('invalid');
    expect(parseTurns('R z U')).toBe('invalid');
    expect(parseTurns('U '.repeat(65))).toBe('long');
  });

  it('does not silently turn a pasted practice sheet into a single scramble', () => {
    const sheet = "8. R U2\r\n\r\n 9) L' F\n10、D B2\n11: X";
    expect(parsePastedScrambles(sheet)).toEqual(['R U2', "L' F", 'D B2', 'X']);
    expect(inputTurns(sheet).parsed).toBeNull();
    expect(inputTurns(sheet, 1).parsed).toEqual(["L'", 'F']);
    expect(inputTurns(sheet, 3).parsed).toBe('invalid');
    expect(inputTurns(sheet, 'join').parsed).toBeNull();
    expect(inputTurns(" 9) U' F2'\n").parsed).toEqual(["U'", 'F2']);
    expect(inputTurns("U R\nD F").parsed).toBeNull();
    expect(inputTurns("U R\nD F", 'join').parsed).toEqual(['U', 'R', 'D', 'F']);
    expect(inputTurns("U R\nD F", 0).parsed).toEqual(['U', 'R']);
    expect(inputTurns("R ".repeat(33) + '\n' + "F ".repeat(32), 'join').parsed).toBe('long');
  });
  it('offers only a shorter sequence verified from the actual state, never the bare target', () => {
    const target = "D2 L U' B2 D R' U F2 B' D2 R U' L2 F2 L' D R' B L U2".split(' ') as MoveId[];
    const actual = [...target];
    actual[0] = 'R';
    const shorter = "F2 L2 B D2 U2 R2 B' R2 F D2 F2 U2 L' F' L' D2 B2 D' F D";
    expect(repairTurns(actual, target)).toHaveLength(40);
    expect(verifiedShortcut(actual, target, shorter)).toHaveLength(20);
    expect(applyScramble(3, [...actual, shorter].join(' '))).toEqual(applyScramble(3, target.join(' ')));
    for (const invalid of [target.join(' '), shorter.slice(2), null, 'Error 8', repairTurns(actual, target).join(' ')]) {
      expect(verifiedShortcut(actual, target, invalid)).toBeNull();
    }
  });
});

it('preserves the viewed PLL angle and the preferred library execution in Echo, including a V with a rotated finish', () => {
  const db: AlgFile = {
    puzzle: '3x3', set: 'pll', source: '', scrapedAt: '',
    cases: [
      { id: 1, name: 'V', setup: '', subgroup: '', sticker: { kind: 'raw', tag: '', attrs: {} },
        algs: [[{ alg: "R' U R' d' R' F' R2 U' R' U R' F R F U y2" }]] },
      { id: 2, name: 'J', setup: '', subgroup: 'Adj', sticker: { kind: 'raw', tag: '', attrs: {} },
        algs: [[{ alg: "R U R' F' R U R' U' R' F R2 U' R' U'" },
          { altId: 'other', alg: "U (R U R2' F' R) (U R U' R') (F R U' R') U U'" }]] },
    ],
  };
  for (const position of positions.filter(p => p.name === 'V' || p.name === 'Jb')) {
    const reference = alignedSolution(position, db, {})!;
    const selected = alignedSolution(position, db, { 'Adj|J::0': 'id:other' })!;
    if (position.name === 'Jb') expect(selected.text).not.toBe(reference.text);
    for (const { text } of [selected, reference]) {
      const { setup } = rehearsal(phrase(practiceTextFromLink(text))!, 0);
      expect(applyScramble(3, setup)).toEqual(applyScramble(3, position.setup));
    }
  }
  expect(alignedSolution(positions.find(p => p.name === 'T')!, db, {})).toBeNull();
});

it('labels the sticker patterns used by the public PLL library', () => {
  // Reference F/R/B/L top rows relative to the centers, from the public
  // /v1/alg/sets/3x3/pll setups (2026-12-21). Independent of pll.json.
  const cases = {
    Aa: 'FFBLRFRBRBLL', Ab: 'BRBLBFRLLFFR', E: 'LFRBRFRBLFLB', F: 'FBRBRFRFBLLL',
    Ga: 'BRLFLFRBBLFR', Gb: 'RLRBFLFBBLRF', Gc: 'RLBLFRBBLFRF', Gd: 'LRLFLRBBFRFB',
    H: 'BFBLRLFBFRLR', Ja: 'LLFRRRBBLFFB', Jb: 'FRRBFFRBBLLL', Na: 'RLLFBBLRRBFF',
    Nb: 'FFBLLRBBFRRL', Ra: 'FLFRRBLBRBFL', Rb: 'FRFRFBLBRBLL', T: 'FFRBLFRBBLRL',
    Ua: 'FRFRBRBFBLLL', Ub: 'RFRBBBLRLFLF', V: 'LLRBRFRFLFBB', Y: 'BLFRRLFBBLFR', Z: 'BRBLFLFLFRBR',
  };
  const labels = new Map(positions.map(p => [p.stickers.join(''), p.name]));
  for (const [name, stickers] of Object.entries(cases)) expect(labels.get(stickers), name).toBe(name);
  for (const p of positions) expect(recognizePllExact(applyScramble(3, p.setup))?.case).toBe(p.name);
});

it('solves the pictured question for every OLL and PLL training angle', () => {
  for (const set of [OLL_SET, PLL_SET]) {
    for (const key of set.allKeys()) {
      const [name, rotation] = key.split('/');
      for (const dTurn of set.turnOptions) {
        const question = { name, rotation, dTurn, crossColor: 'w', colorShift: 1 };
        const setup = set.image(question, true).setup;
        const answer = set.solution(name, question);
        const result = applyScramble(3, setup + ' ' + answer);
        expect(Object.values(result).every(face => new Set(face).size === 1), key + ' ' + dTurn).toBe(true);
      }
    }
  }
});

it('shows the closest front and right view for each chosen PLL pair, in either order', () => {
  function differences(a: Position, b: Position) {
    const changed = a.stickers.map((face, index) => face !== b.stickers[index]);
    return [changed.slice(0, 6).filter(Boolean).length, changed.filter(Boolean).length];
  }
  const counts = [0, 0, 0, 0, 0];
  for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) {
    const { target, other } = closestPair(a, b);
    expect([target.name, other.name]).toEqual([a, b]);
    expect(closestPair(b, a)).toEqual({ target: other, other: target });
    const views = positions.filter(p => p.name === a).flatMap(left =>
      positions.filter(p => p.name === b).map(right => differences(left, right)));
    const best = views.sort(([x, xt], [y, yt]) => x - y || xt - yt)[0];
    expect(differences(target, other)).toEqual(best);
    counts[best[0]]++;
    for (const slot of frontRightSlots) {
      const clue = compareSticker(target, other, slot, frontRightSlots);
      if (!clue) continue;
      expect(clue.outcomes).toHaveLength(3);
      for (const outcome of clue.outcomes) {
        const allowed = positions.filter(p => (p.name === a || p.name === b)
          && sideRelation(p.stickers[slot], p.stickers[clue.j]) === outcome.relation);
        expect(new Set(outcome.cases)).toEqual(new Set(allowed.map(p => p.name)));
        if (outcome.cases.length !== 2) continue;
        const proof = sharedClues(target, other, slot, clue.j, outcome.relation, frontRightSlots)!;
        const clues = [slot, clue.j];
        const fits = allowed.filter(p => clues.every(i => p.stickers[i] === proof.example.stickers[i]));
        expect(proof.extra.every(i => frontRightSlots.includes(i) && !clues.includes(i))).toBe(true);
        for (const [name, patterns] of [[a, proof.left], [b, proof.right]] as const) {
          const actual = fits.filter(p => p.name === name).map(p => proof.extra.map(i => p.stickers[i]).join(''));
          expect(patterns.length).toBeGreaterThan(0);
          expect(new Set(patterns.map(row => row.join('')))).toEqual(new Set(actual));
        }
        expect(proof.left.every(x => proof.right.every(y => x.join('') !== y.join('')))).toBe(true);
      }
    }
  }
  expect(counts).toEqual([0, 104, 84, 19, 3]);
  const { target, other } = closestPair('Ua', 'Ub');
  const example = compareSticker(target, other, 1, frontRightSlots)!;
  expect(example.j).toBe(3);
  expect(sharedClues(target, other, 1, 3, 'adjacent', frontRightSlots)).toMatchObject({
    example: other, extra: [4], left: [['B']], right: [['L']],
  });
  expect(example.outcomes).toEqual([
    { relation: 'same', cases: ['Ua'] }, { relation: 'opposite', cases: ['Ub'] },
    { relation: 'adjacent', cases: ['Ua', 'Ub'] },
  ]);
});

it('carries the recognition angle across color choices, even if its name sorts last', () => {
  const originals = new Set<string>();
  for (const key of PLL_SET.allKeys()) {
    const [name, rotation] = key.split('/');
    const rival = name === 'T' ? 'Jb' : 'T';
    for (const dTurn of PLL_SET.turnOptions) {
      const { original, target, other } = drillForCases([rival, name].sort().join('-'), key + '/' + dTurn)!;
      const instance = { name, rotation, dTurn, colorShift: 2, crossColor: 'r' };
      const state = applyScramble(3, PLL_SET.image(instance, true).setup);
      const pattern = faces.flatMap(face => state[face].slice(0, 3).map(color =>
        faces.find(side => state[side][4] === color)));
      expect(original!.target.stickers).toEqual(pattern);
      expect(original!.other.name).toBe(rival);
      expect([target, other]).not.toContain(original!.target);
      expect([target, other]).not.toContain(original!.other);
      originals.add(pattern.join(''));
    }
  }
  expect(originals.size).toBe(284);
  for (const bad of ['T/d/d', 'Jb/y/z', 'Ga/y/d', 'T//d/', 'T']) {
    expect(drillForCases('Jb-T', bad)?.original).toBeUndefined();
  }
});

it('distinguishes a color clue in two examples from one that excludes a case at any angle', () => {
  const { target, other } = drillForCases('Jb-T', "Jb/y'/d'")!.original!;
  expect(frontRightSlots.filter(i => target.stickers[i] !== other.stickers[i])).toEqual([4]);
  const ref = compareSticker(target, other, 4, frontRightSlots)!;
  expect(ref).toMatchObject({ left: 'same', right: 'opposite', onlyLeft: false, onlyRight: true });
  const relations = (name: string) => positions.filter(p => p.name === name)
    .map(p => sideRelation(p.stickers[ref.j], p.stickers[4]));
  expect(relations('Jb')).not.toContain('opposite');
  expect(relations('T')).toContain('same');
  expect(compareSticker(target, other, 0, frontRightSlots)).toBeUndefined();
  expect(compareSticker(target, other, 7, frontRightSlots)).toBeUndefined();
  expect(validConfusions([...remember([], target, other), ...remember([], other, target)])).toBe(false);
});

it('keeps a pair from the recognition trainer and ignores an invalid or identical pair', () => {
  for (const pair of ['Aa-T', 'Jb-Na', 'Ga-Gd', 'H-Z']) {
    const { target, other } = drillForCases(pair)!;
    expect([target.name, other.name].sort()).toEqual(pair.split('-').sort());
    expect(target.stickers).not.toEqual(other.stickers);
  }
  const solo = drillForCases('Ub')!;
  expect([solo.target.name, solo.other.name]).toContain('Ub');
  expect(solo.target.name).not.toBe(solo.other.name);
  for (const bad of ['T-T', 'Aa-', 'R-X', 'T-Y-H', '1', '']) expect(drillForCases(bad)).toBeNull();
});

it('identifies every PLL without a skip and offers a distinct counterexample', () => {
  expect(positions).toHaveLength(284);
  expect(possible(positions).size).toBe(21);
  const lengths = [0, 0];
  for (const target of positions) {
    const shown: number[] = [];
    let states = positions;
    while (possible(states).size > 1 && shown.length < 5) {
      shown.push(recommend(states, shown).i);
      states = matching(target, shown);
    }
    expect([...possible(states)]).toEqual([target.name]);
    const { proof, near } = review(target, shown, target.name);
    lengths[proof.length - 4]++;
    expect([...possible(matching(target, proof))]).toEqual([target.name]);
    const pair = remember([], target, near.p);
    expect(validConfusions(pair)).toBe(true);
    expect(remember(pair, near.p, target)).toHaveLength(1);
  }
  expect(lengths).toEqual([200, 84]);
});

it('offers all three judgments for each PLL pair in both views and proves them against every compatible angle', () => {
  const names = [...possible(positions)];
  for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) {
    for (const frontRight of [false, true]) for (const answer of [a, b, 'both'] as const) {
      const q = question(a, b, frontRight, answer);
      const fits = (shown: number[]) => matching(q.prompt, shown).filter(p => q.pair.includes(p.name));
      if (frontRight) expect([...q.shown, q.at].every(i => frontRightSlots.includes(i))).toBe(true);
      expect(possible(fits(q.shown))).toEqual(new Set(answer === 'both' ? [a, b] : [answer]));
      const rest = q.shown.filter(i => i !== q.at);
      for (const [side, name] of q.pair.entries()) {
        const compatible = fits(rest).filter(p => p.name === name);
        expect(compatible).toContain(q.examples[side]);
        expect(new Set(q.colors[side])).toEqual(new Set(compatible.map(p => p.stickers[q.at])));
      }
      if (answer === 'both') {
        expect(q.shown).not.toContain(q.at);
        expect(q.colors[0].some(c => q.colors[1].includes(c))).toBe(false);
      } else {
        expect(q.shown).toContain(q.at);
        for (const missing of q.shown) expect(possible(fits(q.shown.filter(i => i !== missing))).size).toBe(2);
      }
    }
  }
});

it('uses an angle consistent with the clues when another PLL still fits', () => {
  const h = positions.find(p => p.name === 'H')!;
  const other = positions.find(p => p.name === 'Z' && p.stickers[1] !== h.stickers[1])!;
  expect(possible(matching(h, [1])).has('Z')).toBe(true);
  const { near } = review(h, [1], 'Z', other);
  expect(near.p.name).toBe('Z');
  expect(near.seen).toBe(0);
  expect(near.changes).not.toContain(1);
});

it('uses all angles of just the rival in a two-case drill and explains why each sticker matters', () => {
  for (const target of positions.filter(p => p.name === 'H' || p.name === 'Z')) {
    const rival = positions.find(p => p.name === (target.name === 'H' ? 'Z' : 'H'))!;
    const { proof, extra } = review(target, [0, 1], target.name, rival, frontRightSlots);
    expect(proof).toEqual([0, 1]);
    expect(extra).toEqual([]);
    for (const i of proof) {
      const { names, colors } = withoutClue(target, proof, i, rival);
      expect(names).toEqual([rival.name]);
      expect(colors.length).toBeGreaterThan(0);
      expect(colors).not.toContain(target.stickers[i]);
    }
  }
});

it('never needs a hidden face for PLL clues, suggested reveals or counterexamples in two-side mode', () => {
  const lengths = [0, 0];
  for (const target of positions) {
    expect(matching(target, frontRightSlots)).toEqual([target]);
    const shown: number[] = [];
    let states = positions;
    while (possible(states).size > 1 && shown.length < 5) {
      const { i } = recommend(states, shown, frontRightSlots);
      expect(frontRightSlots).toContain(i);
      shown.push(i);
      states = matching(target, shown);
    }
    expect([...possible(states)]).toEqual([target.name]);
    const { proof, near } = review(target, shown, target.name, undefined, frontRightSlots);
    expect(near.changes.length).toBeGreaterThan(0);
    expect([...proof, ...near.changes].every(i => frontRightSlots.includes(i))).toBe(true);
    expect([...possible(matching(target, proof))]).toEqual([target.name]);
    // F3 and R1 belong to the same corner. A player who revealed both
    // still needs new evidence, with no hidden-face clues in the feedback.
    const seen = [2, 3];
    const { extra } = review(target, seen, target.name, undefined, frontRightSlots);
    expect(extra.every(i => !seen.includes(i) && frontRightSlots.includes(i))).toBe(true);
    expect([...possible(matching(target, [...seen, ...extra]))]).toEqual([target.name]);
    for (const i of extra) {
      expect(possible(matching(target, [...seen, ...extra.filter(j => j !== i)])).size).toBeGreaterThan(1);
    }
    const drill = review(target, seen, target.name, near.p, frontRightSlots);
    for (const i of drill.proof) {
      const rival = withoutClue(target, drill.proof, i, near.p);
      expect(rival.names).toEqual([near.p.name]);
      expect(rival.colors).not.toContain(target.stickers[i]);
    }
    const two = matching(target, [...seen, ...drill.extra]).filter(p => p.name === near.p.name);
    expect(two).toHaveLength(0);
    lengths[proof.length - 4]++;
  }
  expect(lengths).toEqual([44, 240]);
});

it('gives each player 15 seconds of inspection, including ties and head starts over 15 seconds', () => {
  const race = planRace(0, 2000, 1500, true);
  for (const lane of [0, 1] as const) {
    const reveal = lane === 0 ? 3000 : 8000;
    expect(laneClock(race, lane, reveal - 1).phase).toBe('covered');
    expect(laneClock(race, lane, reveal)).toEqual({ phase: 'inspect', ms: 15000 });
    expect(recordFinish(race, lane, reveal + 14999, [null, null])).toBeNull();
    expect(laneClock(race, lane, reveal + 15000)).toEqual({ phase: 'go', ms: 0 });
  }
  expect(raceCues(race).at).toBe(3000);
  expect(raceCues(race).cues.map(cue => cue.ms)).toEqual([0, 5000, 15000, 20000]);
  expect(raceCues(planRace(0, 1500, 1500, true)).cues.map(cue => cue.ms)).toEqual([0, 15000]);
  expect(raceCues(planRace(0, 1500, 1501, false)).cues.map(cue => cue.ms)).toEqual([0, 10]);
  expect(laneClock(planRace(0, 3000, 1000, true), 1, 18000).phase).toBe('covered');
  // At a 15 s offset the first start and second reveal overlap. Identify
  // each player by pitch even when the types of the two notes differ.
  for (const times of [[3000, 1500], [1500, 3000]]) {
    const { cues } = raceCues(planRace(0, times[0], times[1], true));
    expect(cues.map(cue => cue.ms)).toEqual([0, 15000, 15000, 30000]);
    const [aReveal, aStart, bReveal, bStart] = cues.map(cue => cue.tone)
      .sort((a, b) => a.freq - b.freq);
    expect(aStart.freq).toBeLessThan(bReveal.freq);
    expect(aStart.ms).toBeLessThan(aReveal.ms);
    expect(bStart.ms).toBeLessThan(bReveal.ms);
    expect(cues[0].tone).toBe(times[0] > times[1] ? aReveal : bReveal);
    expect(cues[3].tone).toBe(times[0] > times[1] ? bStart : aStart);
  }
});

it('times one shared cube without waiting out the handicap or accepting the wrong key', () => {
  const first = planRace(0, 1000, 3000, false, 0);
  const second = planRace(20000, 1000, 3000, false, 1);
  expect(first.delay).toEqual([2000, 0]);
  expect(laneClock(first, 0, 3000).phase).toBe('go');
  expect(recordFinish(first, 1, 12100, [null, null])).toBeNull();
  expect(recordFinish(first, 0, 12100, [null, null])).toEqual([910, null]);
  expect(recordFinish(second, 1, 52100, [910, null])).toEqual([910, 2910]);
  const r: Round = { ...first, times: [910, 2910], first: 0, dnf: [false, false] };
  expect(outcome(r)).toEqual({ winner: null, margin: 0 });
  expect(teamMargin(r)).toBe(90);
  expect(firstTurn([r, { ...r, first: undefined }])).toBe(1);
  expect(firstTurn([r, { ...r, first: 1 }])).toBe(0);
  for (const who of [0, 1] as const) {
    const cues = raceCues(planRace(0, 1000, 1000, true, who));
    expect(cues.cues.map(note => note.ms)).toEqual([0, 15000]);
  }
});

it('keeps individual and team results independent, ignores early taps and recalibrates valid rounds only', () => {
  const race = { at: 3000, target: 2000, delay: headStarts(2000, 1500) };
  const r: Round = { ...race, times: [1900, 1400], dnf: [false, false] };
  expect(recordFinish(race, 1, 7999, [null, null])).toBeNull();
  expect(recordFinish(race, 0, 3200, [null, null])).toBeNull();
  expect(recordFinish(race, 1, 8999, [null, null])).toBeNull();
  expect(recordFinish(race, 1, 9000, [null, null])).toEqual([null, 100]);
  expect(recordFinish(race, 1, 22000, [1900, null])).toEqual([1900, 1400]);
  expect(recordFinish(race, 1, 23000, [1900, 1400])).toBeNull();
  expect(outcome(r)).toEqual({ winner: null, margin: 0 });
  expect(teamMargin(r)).toBe(100);
  const dnf: Round = { ...r, dnf: [true, false] };
  expect(outcome(dnf).winner).toBe(1);
  expect(teamMargin(dnf)).toBeNull();
  expect(teamStreak([r, dnf, r, r])).toBe(2);
  expect(teamStreak([r, { ...r, times: [2000, 1300] }])).toBe(0);
  expect(calibration([r, dnf, r])).toBeNull();
  expect(calibration([r, dnf, r, { ...r, times: [55000, 55000] }])).toEqual({ count: 3, a: 1900, b: 1400 });
});

it('balances both orders when calibrating one cube and never borrows a round from another mode', () => {
  const ab: Round = { first: 0, delay: [0, 0], target: 2000, times: [2000, 1800], dnf: [false, false] };
  const ba: Round = { ...ab, first: 1, times: [1800, 2000] };
  const simultaneous: Round = { ...ab, first: undefined, times: [1234, 1567] };
  const dnf: Round = { ...ba, dnf: [true, false] };
  const mixed = [ba, ab, simultaneous, dnf, ba, ab, simultaneous, ba, simultaneous];
  expect(calibration([ab, ba, ab], true)).toEqual({ count: 3, a: 1900, b: 1900 });
  expect(calibration([ab, dnf, ab, dnf, ab], true)).toBeNull();
  expect(calibration([ab, ba, ab])).toBeNull();
  expect(calibration(mixed, true)).toEqual({ count: 5, a: 1900, b: 1900 });
  expect(calibration(mixed)).toEqual({ count: 3, a: 1234, b: 1567 });
  expect(calibration([ab, ba, { ...ab, times: [1999, 1798] }], true)).toEqual({ count: 3, a: 1900, b: 1900 });
});

it('checks the influence of each valid pair without changing the later solve order', () => {
  const match: Match = {
    first: 'A', names: { A: '', B: '' }, scrambles: Array.from({ length: 4 }, practiceScramble),
    results: [10000, 15000, 12000, 10000, 11000, 10000, 12000, 10000],
  };
  expect(analyse(match).sensitivity).toEqual({ leader: 'A', changed: 1, pair: 1, without: null });
  expect(analyse({ ...match, first: 'B' }).sensitivity).toEqual({ leader: 'B', changed: 1, pair: 1, without: null });
  expect(analyse({ ...match, scrambles: [...match.scrambles, 'a', 'b'] }).sensitivity).toBeNull();
  expect(analyse({ ...match, results: ['DNF', ...match.results.slice(1)] }).sensitivity).toBeNull();
  expect(analyse({ ...match, results: [10000,11000,12000,10000,14000,10000,12000,10000] }).sensitivity)
    .toEqual({ leader: null, changed: 1, pair: 3, without: 'A' });
});

describe('Algorithm Echo', () => {
  it('reopens the last five exercises from a single sheet without nesting or exposing a broken entry', () => {
    const drill = (first: string) => ({ ...phrase(first + " U | F'")!, gaps: [160, 510], hidden: [0], orientation: '' });
    const first = drill('R');
    const second = drill('B');
    const start = switchSheet(null, first);
    expect(previousSheets(start)).toEqual([]);
    const back = switchSheet(switchSheet(start, second), first);
    expect(singleSheet(back)).toEqual(first);
    expect(previousSheets(back)).toEqual([second]);
    expect(back.recent?.[0]).not.toHaveProperty('recent');
    expect(previousSheets({ ...back, recent: [first, second, second, { ...first, moves: ['R U', "F'"] }] })).toEqual([second]);
    expect(validSheet({ ...first, moves: ['R U', "F'"], gaps: [150], cuts: [0] })).toBe(false);
    const last = ['L', 'F', 'D', 'M'].reduce((p, f) => switchSheet(p, drill(f)), back);
    expect(previousSheets(last).map(item => item.moves[0])).toEqual(['D', 'F', 'L', 'R']);
    expect(previousSheets(singleSheet(last))).toEqual([]);
  });

  it('borrows only adjacent intervals from the last matching run, allowing another grip and split half turns', async () => {
    const target = phrase("R U R' U R U2' R'")!.moves;
    const turns = "L D L' D L D D L'".split(' ');
    const solve = (ts: number, times: number[], penalty = 'ok') => ({
      id: String(ts), ts, penalty, event: 'oll', timeMs: 10000, scramble: 'F', comment: 'private',
      moves: turns.map((m, i) => ({ m, ts: times[i] })),
    });
    const even = turns.map((_, i) => 100 * i);
    const read = () => JSON.stringify({ version: 2, byEvent: { oll: [
      solve(2, [1000, 1070, 4300, 4510, 4910, 5110, 5170, 5330]),
      solve(1, even), solve(3, even, 'DNF'), solve(4, even, 'DNS'),
      { ...solve(5, even), reconOk: false },
    ] } });
    expect(await recordedRhythm(target, read)).toEqual({ gaps: [90, 3000, 210, 400, 200, 220], clipped: 2 });
    expect(await recordedRhythm(target, () => null)).toBe('empty');
    expect(await recordedRhythm(target, () => '{')).toBe('unavailable');
    expect(await recordedRhythm(target, () => { throw Error(); })).toBe('unavailable');
    expect(await recordedRhythm(phrase('r U R U')!.moves, () => { throw Error(); })).toBe('unsupported');
  });

  it('never creates rhythm matches by cancelling, reordering, crossing a rotation or interpolating timestamps', async () => {
    const target = phrase("R U R' U'")!.moves;
    const lookup = (path: string, times?: number[]) => recordedRhythm(target, () => JSON.stringify({
      version: 2, byEvent: { '333': [{ id: 'local', ts: 400, penalty: 'ok', event: '333', timeMs: 1500, scramble: 'B',
        moves: path.split(' ').map((m, i) => ({ m, ts: times?.[i] ?? 100 * i })) }] },
    }));
    for (const path of ["R F F' U R' U'", "R U U U' R' U'", "R U y R' U'", "R U R U'", "R R' R U R' U'"]) {
      expect(await lookup(path)).toBe('missing');
    }
    for (const times of [[0, 100, 95, 300], [0, 120, 120, 300], [0, 200, 300, 1600]]) {
      expect(await lookup(target.join(' '), times)).toBe('missing');
    }
    expect(await lookup(target.join(' '), [0, 200, 510, 1500.0001]))
      .toEqual({ gaps: [200, 310, 990], clipped: 0 });
    expect(await lookup(target.join(' '), [0, 200, 510, 1500.01])).toBe('missing');
    expect(await lookup("R U R' U' R U R' U'", [0, 100, 200, 300, 510, 620, 850, 1100]))
      .toEqual({ gaps: [110, 230, 250], clipped: 0 });
  });

  it('splits at clear pauses and distinguishes a change in overall speed from one late tap', () => {
    expect(pauseCuts([260, 615, 253, 230, 700, 250])).toEqual([0, 2, 5]);
    expect(pauseCuts([250, 500, 680, 251, 235, 240])).toEqual([0, 3]);
    expect(pauseCuts([311, 310, 312, 294, 290])).toBeNull();
    expect(pauseCuts([650, 255, 250, 249, 720])).toBeNull();
    const sheet = { ...phrase('R F U L B')!, gaps: [200, 500, 210, 200], hidden: [] };
    expect(compareTaps(sheet, [0,400,1400,1820,2220], 1).tempo).toBe(0.5);
    expect(compareTaps(sheet, [0,220,770,1001,1221], 1).tempo).toBeCloseTo(1 / 1.1);
    expect(compareTaps(sheet, [0,400,1400,1820,2220], 0.5).mean).toBe(0);
    expect(compareTaps(sheet, [0,200,1300,1510,1710], 1)).toEqual({ worst: 1, delta: 600, mean: 150 });
  });

  it('imports only moves and preserves library grouping', () => {
    const text = libraryPracticeText("↑R (U R' U')2 F' // personal note");
    expect(text).toBe("R | U R' U' U R' U' | F'");
    expect(practiceTextFromLink(text!)).toBe(text);
    expect(libraryPracticeText("R U [R, U] F")).toBeNull();
    expect(libraryPracticeText("3Rw U")).toBeNull();
    expect(practiceTextFromLink("R U // private")).toBe('');
    expect(practiceTextFromLink("(R U)999999")).toBe('');
  });

  it('keeps the library grip at every chunk even with a wide turn, a final adjustment or a triple turn', () => {
    const cases = [
      ["R' U R' d' R' F' R2 U' R' U R' F R F U'", "(R' U R' d') (R' F' R2 U' R' U) (R' F R F) U y2"],
      ["R2' U S' U2 S U R2'", "U M2 U M U2 M' U M2 U'"],
      ["R3' U' x'", "x U R3"],
    ];
    for (const { value } of CUBE_ORIENTATIONS) {
      for (const [setup, alg] of cases) {
        const link = new URL(libraryPracticeLink(alg, setup, value)!, 'https://cuberoot.me');
        const orientation = link.searchParams.get('orientation')!;
        const sheet = { ...phrase(practiceTextFromLink(link.searchParams.get('alg')!))!, orientation };
        for (const [group, start] of sheet.cuts.entries()) {
          const practice = rehearsal(sheet, group);
          const expected = applyScramble(3, [value, setup, ...sheet.moves.slice(0, start)].join(' '));
          expect(applyScramble(3, practice.grip + ' ' + practice.setup)).toEqual(expected);
        }
      }
    }
  });

  it('can start a real cube at any OLL chunk and solve it with the remaining moves', () => {
    const solved = applyScramble(3, '');
    for (const { alg } of Object.values(oll)) {
      const sheet = phrase(alg)!;
      for (let i = 0; i < sheet.cuts.length; i++) {
        const { setup, remaining, oll: picture } = rehearsal(sheet, i);
        expect(!!picture).toBe(i === 0);
        expect(remaining).toEqual(sheet.moves.slice(sheet.cuts[i]));
        expect(applyScramble(3, [setup, ...remaining].join(' '))).toEqual(solved);
      }
    }
  });
  it('recognizes an alternative OLL by state, preserving the top color across a finishing rotation', () => {
    const alternate = phrase("f (R U R' U')2 f' x")!;
    for (const { value: orientation } of CUBE_ORIENTATIONS) {
      const one = rehearsal({ ...alternate, orientation }, 0);
      expect(one.oll?.grip).toBe(orientation);
      expect(applyScramble(3, one.oll!.grip + ' ' + one.oll!.setup)).toEqual(applyScramble(3, one.grip + ' ' + one.setup));
      expect(applyScramble(3, one.oll!.setup).U[4]).toBe('U');
    }
    expect(rehearsal(phrase("R U' R' U")!, 0).oll).toBeNull();
    expect(rehearsal(phrase("R U | x")!, 1).startsSolved).toBe(true);
  });
  it('isolates the last F2L slot in the initial grip, never a partial chunk or multiple open slots', () => {
    for (const [slot, alg] of [
      ['FR', "U R U' R'"], ['FL', "F' L F L' y'"], ['BL', "U L U' L' y2"], ['BR', "U f R' f' y"],
    ]) {
      const drill = rehearsal({ ...phrase(alg)!, orientation: "z2 y'" }, 0);
      expect(drill.pair?.slot).toBe(slot);
      expect(applyScramble(3, drill.pair!.grip + ' ' + drill.pair!.setup))
        .toEqual(applyScramble(3, drill.grip + ' ' + drill.setup));
    }
    expect(rehearsal(phrase("L U L' | U R U' R'")!, 1).pair).toBeNull();
    expect(rehearsal(phrase("L U L' U R U' R'")!, 0).pair).toBeNull();
  });
  it('separates verbatim recall from equivalent solutions and keeps the original goal across rotations', () => {
    const sune = "R U R' U R U2 R'";
    const h = "M2 U M2 U2 M2 U M2";
    for (const { value: orientation } of CUBE_ORIENTATIONS) {
      const check = (ref: string, answer: string) =>
        checkRecall({ ...phrase(ref)!, orientation }, phrase(answer)!.moves);
      expect(check(sune, sune.replace('U2', "U2'"))).toEqual({ at: -1, kind: 'exact' });
      expect(check(sune, sune.replace('U2', 'U U'))).toEqual({ at: 5, kind: 'solved' });
      expect(check(sune, sune + ' x')).toEqual({ at: 7, kind: 'rotated' });
      expect(check(sune + ' x', "U' R' U2' R U R' U R z")).toMatchObject({ at: 0, kind: 'oll' });
      expect(check("U R U' R'", "R' F R F' x")).toMatchObject({ kind: 'f2l' });
      expect(check("U R U' R'", "R' F R F' D x")).toMatchObject({ kind: 'incomplete' });
      expect(check(sune, sune + ' D')).toMatchObject({ kind: 'incomplete' });
      expect(check(h, h + " U' x")).toEqual({ at: 7, kind: 'auf', turn: 'U' });
    }
  });
  it('checks just the selected suffix in its own frame and reports positions within the whole sequence', () => {
    expect(phrase('x')).toBeNull();
    expect(recallMoves('x')).toEqual(['x']);
    expect(recallMoves('R | ')).toBeNull();
    expect(checkRecall(phrase('R R')!, recallMoves('R2')!)).toEqual({ at: 0, kind: 'solved' });
    const ref = phrase("x R M' d' | R2 F | x")!;
    for (const { value: orientation } of CUBE_ORIENTATIONS) {
      const sheet = { ...ref, orientation };
      expect(checkRecall(sheet, ['x'], 2)).toEqual({ at: -1, kind: 'exact' });
      expect(checkRecall(sheet, ["x'"], 2)).toEqual({ at: 6, kind: 'rotated' });
      expect(checkRecall(sheet, ['R', 'R', 'F', 'x'], 1)).toEqual({ at: 4, kind: 'solved' });
      expect(checkRecall(sheet, ['R2', 'F', "U'", 'x'], 1)).toEqual({ at: 6, kind: 'auf', turn: 'U' });
      expect(checkRecall(sheet, ['R2', 'D'], 1)).toEqual({ at: 5, kind: 'incomplete' });
    }
    // A section of a longer algorithm requires the full finish, even if
    // the same moves on their own would be a valid last-slot drill.
    expect(checkRecall(phrase("L U L' | U R U' R'")!, recallMoves("R' F R F'")!, 1)).toMatchObject({ kind: 'incomplete' });
  });
  it('round-trips all OLL presets, rejects malformed or unbounded repetition', () => {
    for (const alg of Object.values(oll)) {
      const parsed = phrase(alg.alg)!;
      expect(phrase(toText(parsed))).toEqual(parsed);
    }
    for (const input of ["(R U)90000", "((U)2)2", 'R U |', 'R hello', 'U '.repeat(49), '(R U', 'R2 R0']) {
      expect(phrase(input)).toBeNull();
    }
    expect(miss(["R2'", 'Rw'], ['R2', 'r'])).toBe(-1);
  });
  it('resumes the move guide on the next beat and holds completed turns through long pauses', () => {
    const sheet = { ...phrase("R U | R' U' M2")!, gaps: [220, 330, 1420, 220], hidden: [] };
    const { events, duration } = score(sheet, .5, null, 2);
    expect(events.map(e => [e.index, e.ms, e.until])).toEqual([
      [2, 0, 2840], [3, 2840, 3280], [4, 3280, 4240],
    ]);
    expect(duration).toBe(4240);
    expect(turnFraction(events[0], 480, .5)).toBe(.5);
    expect(turnFraction(events[0], 1200, .5)).toBe(1);
    expect(turnFraction(events[1], 2830, .5)).toBe(0);
    expect(turnFraction(events[1], 3060, .5)).toBe(.5);
    expect(turnFraction(events[1], 3280, .5)).toBe(1);
  });
  it('hides audio clues, preserves transition timing and isolates a missed beat', () => {
    const sheet = { ...phrase("R U | F' R2 | B L")!, gaps: fromTaps([0, 300, 800, 950, 1450, 1700]), hidden: [1] };
    expect(validSheet(sheet)).toBe(true);
    expect(validSheet({ ...sheet, orientation: '' })).toBe(true);
    expect(validSheet({ ...sheet, orientation: 'D' })).toBe(false);
    const slow = score(sheet, 0.5, 1);
    expect(slow.events[4].pass).toBe(2);
    expect(slow.events[4].ms - slow.events[3].until).toBe(650);
    expect(slow.events[4].ms - slow.events[3].ms).toBeGreaterThan(960);
    expect(slow.duration).toBe(slow.events.at(-1)!.until);
    const { events } = score(sheet, 1, 1);
    expect(events.map(e => e.index)).toEqual(Array(3).fill([1,2,3,4]).flat());
    expect(events[1].tone.freq).toBe(events[2].tone.freq);
    expect(events.slice(0, 4).map(e => e.ms)).toEqual([0, 500, 650, 1150]);
    expect(compareTaps(sheet, [999,1299,1999,2149,2649,2899], 1)).toEqual({ worst: 1, delta: 200, mean: 40 });
  });
});

it('balances both orders, excludes DNF pairs and reports no effect without both orders', () => {
  const m: Match = { names: { A: '', B: '' }, first: 'A', results: [12000, 10000, 12000, 10000],
    scrambles: [practiceScramble(), practiceScramble()] };
  expect(validMatch(m)).toBe(true);
  expect(m.results.map((_, i) => sideAt(m, i)).join('')).toBe('ABBA');
  expect(analyse(m).effect).toEqual({ gap: 0, repeat: 2000, agrees: false });
  expect(analyse({ ...m, first: 'B', results: [11000, 9000, 10000, 11000] }).effect)
    .toEqual({ gap: 1500, repeat: 500, agrees: true });
  expect(analyse({ ...m, results: ['DNF', 10000, 12000, 10000] }).effect).toBeNull();
  expect(timeInput('1:02.34')).toBe(62340);
  expect(timeInput('1234')).toBe(1234000);
  expect(quickTime('1234')).toBe(12340);
  expect(quickTime('１０２３４')).toBe(62340);
  expect(quickTime('999')).toBe(9990);
  expect(quickTime('595999')).toBe(3599990);
  for (const raw of ['0', '12', '12.34', '0:12.34', '600000', 'DNF', '-123']) expect(quickTime(raw)).toBeNull();
  for (const invalid of ['1:70', '0', '-20', '2e2', '60:01']) expect(timeInput(invalid)).toBeNull();
});

it('makes up only a missing order, preserving DNFs, cancellation and the next retest length', () => {
  const base: Match = { names: { A: 'Old', B: 'New' }, first: 'A',
    results: [12000, 10000, 'DNF', 10000], scrambles: [practiceScramble(), practiceScramble()] };
  const extra = addMakeup(base, practiceScramble);
  expect(validMatch(extra)).toBe(true);
  expect(extra.makeups).toEqual(['B']);
  expect(sideAt(extra, 4)).toBe('B');
  expect(sideAt(extra, 5)).toBe('A');
  expect(missingOrder(extra)).toBeUndefined();
  expect(checkAttempt({ source: extra, index: 4 }, { ...extra, makeups: ['A'] })).toBe('replaced');
  expect(cancelMakeup({ ...extra, results: [...extra.results, 11111], pending: 12123 })).toEqual(base);
  const complete = { ...extra, results: [...extra.results, 12000, 10000] };
  const report = analyse(complete);
  expect(report.pairs).toBe(2);
  expect(report.failed).toEqual({ A: 0, B: 1 });
  expect(report.effect).toEqual({ gap: 0, repeat: 2000, agrees: false });
  expect(addMakeup(complete, practiceScramble)).toBe(complete);
  expect(cancelMakeup(complete)).toBe(complete);
  const next = retest(complete, practiceScramble);
  expect(validMatch(next)).toBe(true);
  expect(next.previous).toEqual(complete);
  expect(next.first).toBe('B');
  expect(next.scrambles).toHaveLength(2);
  expect(next.makeups).toBeUndefined();
  expect(validMatch({ ...extra, makeups: ['C'] })).toBe(false);
  expect(validMatch({ ...extra, results: [1, 2] })).toBe(false);

  const both = addMakeup({ ...next, results: ['DNF', 12000, 'DNF', 10000] }, practiceScramble);
  expect(both.makeups).toEqual(['B']);
  const firstDone: Match = { ...both, results: [...both.results, 11000, 'DNF'] };
  const last = addMakeup(firstDone, practiceScramble);
  expect(last.makeups).toEqual(['B', 'A']);
  expect(validMatch(last)).toBe(true);
  expect(validMatch({ ...last, makeups: ['B', 'B'] })).toBe(false);
  expect(cancelMakeup(last)).toEqual(firstDone);
  const stillMissing: Match = { ...last, results: [...last.results, 9000, 10000] };
  expect(missingOrder(stillMissing)).toBeUndefined();
  expect(analyse(stillMissing).effect).toBeNull();
  expect(consistency(complete, stillMissing)).toBe('incomplete');
});

it('excludes a redundant extra pair if a DNF is corrected and preserves the log', () => {
  const match: Match = { names: { A: '', B: '' }, first: 'A',
    results: [20000, 'DNF', 21000, 20000, 20000, 24000],
    makeups: ['A'], scrambles: [practiceScramble(), practiceScramble(), practiceScramble()] };
  expect(analyse(match).effect?.agrees).toBe(true);
  const corrected = saveResult(match, 1, 17000);
  const { rows, effect, pairs, failed } = analyse(corrected);
  expect(rows[2]).toMatchObject({ first: 'A', delta: 4000, makeup: true, excluded: true });
  expect(effect).toEqual({ agrees: false, gap: -1000, repeat: 2000 });
  expect(pairs).toBe(2);
  expect(failed).toEqual({ A: 0, B: 0 });
  expect(analyse(saveResult(corrected, 1, 'DNF'))).toEqual(analyse(match));
  expect(missingOrder(corrected)).toBeUndefined();
});

it('pins a draft to one attempt across concurrent advances, rewinds and replacements', () => {
  const source: Match = { first: 'A', names: { A: '', B: '' }, scrambles: [practiceScramble(), practiceScramble()],
    results: [14500], pending: 12800 };
  const draft = { source, index: 1 };
  const advanced: Match = { ...source, results: [14500, 12800], pending: 14600 };
  expect(checkAttempt(draft, { ...source, results: [15000] })).toBe('same');
  expect(checkAttempt(draft, { ...source, pending: 15000 })).toBe('changed');
  expect(checkAttempt(draft, advanced)).toBe('changed');
  expect(checkAttempt({ source: advanced, index: 1 }, source)).toBe('changed');
  expect(checkAttempt(draft, { ...source, results: [] })).toBe('rewound');
  expect(checkAttempt(draft, null)).toBe('replaced');
  expect(checkAttempt(draft, { ...source, first: 'B' })).toBe('replaced');
  expect(checkAttempt(draft, { ...source, scrambles: [source.scrambles[0], source.scrambles[1] + ' R'] })).toBe('replaced');
});

it('keeps only one prior matchup, reverses the opening order and flags inconsistent retests', () => {
  const m: Match = { names: { A: 'A', B: 'B' }, first: 'A', results: [10000, 11000, 12000, 11000],
    scrambles: [practiceScramble(), practiceScramble()] };
  const next = retest(m, practiceScramble);
  expect(validMatch(next)).toBe(true);
  expect(validMatch({ ...next, pending: 10983 })).toBe(true);
  expect(validMatch({ ...next, pending: 3600000 })).toBe(false);
  expect(validMatch({ ...next, pending: 'DNF' })).toBe(false);
  expect(validMatch({ ...m, pending: 10983 })).toBe(false);
  expect(validMatch({ ...next, previous: { ...m, pending: 10983 } })).toBe(false);
  expect(validMatch({ ...next, first: m.first })).toBe(false);
  expect(validMatch({ ...next, previous: { ...m, results: [10000] } })).toBe(false);
  expect(next.results).toEqual([]);
  expect(next.first).toBe('B');
  expect(consistency(m, next)).toBe('incomplete');
  expect(consistency(m, { ...next, results: [11000, 10000, 10000, 11000] })).toBe('A');
  expect(consistency(m, { ...next, results: [10000, 11000, 10000, 11000] })).toBe('unclear');
  const changed: Match = { ...next, results: [10000, 11000, 12000, 11000] };
  expect(consistency(m, changed)).toBe('reversed');
  const third = retest(changed, practiceScramble);
  expect(third.previous).not.toHaveProperty('previous');
  expect(third.previous?.results).toEqual(changed.results);
  expect(validMatch(third)).toBe(true);
  expect(validMatch({ ...third, previous: undefined })).toBe(false);
  expect(validMatch({ ...third, older: third.previous })).toBe(false);
  expect(validMatch({ ...third, older: { ...third.older, older: m } })).toBe(false);
  expect(previousMatch(third)).toEqual(changed);
  const halfway = saveResult(third, 0, 13300);
  expect(previousMatch(JSON.parse(JSON.stringify(halfway)))).toEqual(changed);
  const done = [12200, 10990, 12350].reduce((state, time) => saveResult(state, state.results.length, time), halfway);
  expect(validMatch(done)).toBe(true);
  expect(done.older).toBeUndefined();
  expect(validMatch({ ...done, older: m })).toBe(false);
  expect(done.previous?.results).toEqual(changed.results);
});
