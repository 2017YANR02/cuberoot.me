import { describe, expect, it } from 'vitest';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { landingGripMarks, parseNxnItems } from '@/app/[lang]/sim/nxnPlayItems';
import { planCoaxialPlayback, upperCornerPair } from '@/app/[lang]/sim/coaxialPlayback';
import { withFormulaLessons } from '@/app/[lang]/sim/grips/techniqueLessons';

import { Vector3 } from 'three';
import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import { pairGripAllows } from '@/app/[lang]/sim/engine/hands/pairedLayerMotion';

const axes = ['RML', 'UED', 'FSB'];
const signed = (faces: string) => [...faces].flatMap(f => ['', "'", '2', "2'"].map(s => f + s));

describe('three-layer coaxial playback', () => {
  it('reads each landing hand once and keeps later grip changes in order', () => {
    const items = parseNxnItems("x'· ↓(R U' R' D)");
    expect(landingGripMarks(items, 1)).toEqual([
      { kind: 'grip', side: 'L', grip: 'home' }, { kind: 'grip', side: 'R', grip: 'down' },
    ]);
    expect(landingGripMarks(items, 3)).toEqual([]);
    const repeated = parseNxnItems("y2 ↑|↓ ↑↑R");
    expect(landingGripMarks(repeated, 1)).toEqual(repeated.slice(1, 3));
  });

  it('looks ahead to a separate ordinary R U across formula groups', () => {
    const items = parseNxnItems("S' (R U R') U");
    const last = items.at(-1)!;
    if (last.kind === 'move') last.annotation = { contact: 'nail' };
    expect(upperCornerPair(items, 1, planCoaxialPlayback(items))).toBe(true);
    const left = parseNxnItems("(L' U' L F) (L' U' L U)");
    for (const i of [0, 4]) expect(upperCornerPair(left, i, planCoaxialPlayback(left))).toBe(true);
    const receiver = items[2];
    if (receiver.kind === 'move') receiver.annotation = { contact: 'nail' };
    expect(upperCornerPair(items, 1, planCoaxialPlayback(items))).toBe(false);
    for (const [alg, index] of [['R R U', 1], ['R U U', 0], ["R U D'", 0], ["L' U", 0], ["R U'", 0], ["L' U' D", 0]] as const) {
      const grouped = parseNxnItems(alg);
      expect(upperCornerPair(grouped, index, planCoaxialPlayback(grouped)), alg).toBe(false);
    }
  });

  it('preserves every signed layer path in ordered coaxial pairs and three-distinct-layer permutations', () => {
    const cube = new Cube(3);
    try {
      const original = cube.serializePictureFacelets();
      let checked = 0;
      function check(tokens: string[]) {
        const items = parseNxnItems(tokens.join(' '));
        const plan = planCoaxialPlayback(items);
        const input = items.flatMap(it => it.kind === 'move' ? [it.action] : []);
        // The rendering engine is the independent oracle, including centre-sticker rotations.
        for (let i = 0; i < input.length; i++) {
          const stroke = plan.starts.get(i);
          if (!stroke) { cube.twister.twist(input[i], true, true); continue; }
          const parts = input.slice(i, stroke.end).flatMap(a => cube.table.convert(a));
          const actual = cube.table.convert(stroke.action);
          for (const r of actual) {
            const from = parts.filter(p => p.group === r.group);
            expect(from.every(p => Math.sign(p.twist) === Math.sign(r.twist))).toBe(true);
            expect(from.reduce((n,p) => n + p.twist, 0)).toBe(r.twist);
          }
          expect(plan.ends.get(stroke.end)).toBe(stroke);
          cube.twister.twist(stroke.action, true, true);
          i = stroke.end - 1;
        }
        for (const action of input.reverse()) {
          action.reverse = !action.reverse;
          cube.twister.twist(action, true, true);
        }
        expect(cube.serializePictureFacelets(), tokens.join(' ')).toEqual(original);
        checked++;
      }
      for (const axis of axes) {
        const turns = signed(axis);
        for (const a of turns) for (const b of turns) {
          check([a, b]);
          if (a[0] !== b[0]) for (const c of turns) if (c[0] !== a[0] && c[0] !== b[0]) check([a,b,c]);
        }
      }
      expect(checked).toBe(1584);
    } finally { cube.dispose(); }
  });

  it('preserves both written arcs for independent fingers in either order', () => {
    for (const family of ['UD', 'FB', 'FS'] as const) {
      for (const first of signed(family[0])) for (const second of signed(family[1])) {
        for (const tokens of [[first, second], [second, first]]) {
          const pair = planCoaxialPlayback(parseNxnItems(tokens.join(' '))).fingerPairs.get(0);
          expect(pair?.family).toBe(family);
          expect(pair?.moves.map(a => a.value)).toEqual(tokens);
        }
      }
      for (const L of ['home','up','down','half'] as const) for (const R of ['home','up','down','half'] as const)
        expect(pairGripAllows(family, { L, R })).toBe(family === 'FB'
          ? ['up','down'].includes(L) && ['up','down'].includes(R) : L === 'home' && R === 'home');
    }
    for (const alg of ["U D'p", 'U ↑D', 'F[R2:@C] S', 'U F', 'f S', 'U U'])
      expect(planCoaxialPlayback(parseNxnItems(alg)).fingerPairs.size, alg).toBe(0);
  });

  it('measures each sticker in its own rotating layer frame', () => {
    const slabs = new TurningSlabs();
    const axis = new Vector3(0, 0, 1);
    const angles = [0, -Math.PI / 5, Math.PI / 4];
    slabs.set({axis: 'z', layers: [1, 2], angle: 0}, 3,
      angles.map(angle => ({sin: Math.sin(angle), cos: Math.cos(angle)})));
    for (const [layer, z] of [-64, 0, 64].entries()) {
      const sticker = new Vector3(96, 0, z);
      const point = sticker.clone().applyAxisAngle(axis, -angles[layer]);
      expect(slabs.distanceToPairedStickerSq(point, sticker)).toBeCloseTo(0);
      expect(slabs.cubeletDepth(point)).toBeCloseTo(0);
      if (angles[layer]) expect(slabs.distanceToPairedStickerSq(sticker, sticker)).toBeGreaterThan(1);
    }
  });

  it('keeps incompatible arcs and written marks separate, and partitions overlapping matches once', () => {
    const plan = (alg: string) => planCoaxialPlayback(withFormulaLessons(3, parseNxnItems(alg)));
    for (const alg of ["U U'", "F S'", 'R L', "R2 M2", 'M M', "R ↑M'", "F[R2:@C] S", 'U F'])
      expect(plan(alg).starts.size, alg).toBe(0);
    for (const alg of ["R M'","M' R","R' M","M R'"]) expect(plan(alg).starts.get(0)?.action.sign).toBe('r');
    expect(plan("F S B'").starts.get(0)?.action.value).toBe('z');
    expect(plan('F S B').starts.get(0)?.action.value).toBe('f');
    expect(plan('R L M').starts.get(1)?.action.value).toBe('l');
    expect(plan('U U U').starts.size).toBe(1);
    for (const alg of ["D'p U","D'p U2","Dp U'","Dp U2'","U D'p","U2 D'p","U' Dp","U2' Dp"])
      expect(plan(alg).pushes.has(0), alg).toBe(true);
    expect(plan("D'p U E'").starts.size).toBe(0);
    // An underline normalized for animation still protects the library's original step.
    const raw = parseNxnItems("U2' E2");
    const written = raw.map((it,i) => it.kind === 'move' && i === 0 ? { ...it, annotation: { contact: 'nail' as const } } : it);
    expect(planCoaxialPlayback(raw,written).starts.size).toBe(0);
    const [a,b] = parseNxnItems('F S');
    if (b.kind === 'move') expect(planCoaxialPlayback([a,{...b,annotation:{contact:'nail'}}]).starts.size).toBe(0);
  });
});
