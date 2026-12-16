import { SIDES, type Side } from '../types.ts';
import type { Homes } from '../motion-types.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import * as THREE from '../three/build/three.core.js';
import { decodeHandModel, createHandGeometry, unpackModelBytes } from '../assets/hand_model.ts';
import { decodeNaturalMotion, withNaturalMotion, handoffFraction } from '../natural_motion.ts';
import { productMath } from '../product_math.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url));
const bytes = (b: Uint8Array) => Uint8Array.from(b).buffer;
const raw = read('assets/hand_model.bin.gz');
const model = decodeHandModel(bytes(gunzipSync(raw)));
const motion = decodeNaturalMotion(bytes(gunzipSync(read('assets/natural_motion.bin.gz'))));
const rig = read('product/dist/skeleton.json');
const homes: Homes = JSON.parse(read('product/dist/homes.json').toString());
const base = { at: (hand: Side) => ({ pose: homes[hand + '__F'].pose }) };

test('static hosts may send raw gzip or transparently decompressed assets', async () => {
  const plain = bytes(gunzipSync(raw));
  assert.deepEqual(await unpackModelBytes(bytes(raw)), plain);
  assert.equal(await unpackModelBytes(plain), plain);
  assert.throws(() => decodeHandModel(plain.slice(0, -2)));
  const badCount = plain.slice(0);
  new DataView(badCount).setUint32(16, 0, true);
  assert.throws(() => decodeHandModel(badCount));
  assert.equal(model.skeleton_sha256, createHash('sha256').update(rig).digest('hex'));
});

test('one shared mesh, normalized influences and a smaller combined payload', () => {
  const geo = createHandGeometry(THREE, model);
  assert.ok(geo.getAttribute('position').count < 11714);
  assert.ok(geo.index && geo.index.count / 3 < 22512);
  for (const attr of Object.values(geo.attributes)) {
    assert.equal(attr.count, model.lookup.length);
    assert.ok(attr.array.every(Number.isFinite));
  }
  for (let i = 0; i < model.weights.length; i += 4) {
    assert.equal(
      model.weights.slice(i, i + 4).reduce((s, w) => s + w, 0),
      255
    );
  }
  const total = raw.length + read('assets/natural_motion.bin.gz').length + read('assets/hand_skin.webp').length;
  assert.ok(total < 500_000, `combined mesh + texture + motion is ${total} bytes`);
  geo.dispose();
});

test('welded skin is closed across UV seams and each fingertip has a separate nail', () => {
  const { skinCount, lookup, indices, bones } = model;
  const geo = createHandGeometry(THREE, model);
  const flags = geo.getAttribute('nail').array;
  const edges = new Map<number, number[]>(),
    nails = new Set<number>();
  for (let i = 0; i < indices.length; i += 3) {
    const tri = [indices[i], indices[i + 1], indices[i + 2]];
    const isNail = flags[tri[0]];
    for (let k = 0; k < 3; k++) {
      const a = lookup[tri[k]],
        b = lookup[tri[(k + 1) % 3]];
      assert.notEqual(a, b);
      assert.equal(Number(a >= skinCount), isNail);
      if (isNail) {
        nails.add(bones[4 * a]);
      } else {
        const edge = Math.min(a, b) * skinCount + Math.max(a, b);
        const pair = edges.get(edge) ?? [0, 0];
        pair[a < b ? 0 : 1]++;
        edges.set(edge, pair);
      }
    }
  }
  assert.ok(edges.size > 0);
  for (const [forward, backward] of edges.values()) {
    assert.equal(forward, 1);
    assert.equal(backward, 1);
  }
  assert.deepEqual(nails, new Set([3, 8, 13, 18, 23]));
  geo.dispose();
});

test('motion residuals follow uneven key times and reset for each curve', () => {
  const header = Buffer.from(JSON.stringify({ version: 2, bones: Array(19).fill(''), counts: [4, 1] }));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(header.length);
  // X residuals 0, 10, -3, -31 and -1, with Y/Z zero. The third interval
  // uses the maximum prediction ratio of 2. The second curve starts fresh.
  const stream = Buffer.from([0, 0, 2, 0, 3, 0, 12, 0, 0, 0, 0, 20, 5, 61, 1]);
  const data = decodeNaturalMotion(bytes(Buffer.concat([size, header, stream, Buffer.alloc(25)])));
  const a = data.curve(0, 0);
  assert.deepEqual(
    [0, 5, 10, 15].map((i) => a[i]),
    [0, 2, 5, 17]
  );
  assert.deepEqual(
    [1, 6, 11, 16].map((i) => a[i]),
    [0, 10, 22, 15].map((x) => Math.fround(x / 14000))
  );
  assert.equal(data.curve(1, 0)[1], Math.fround(-1 / 14000));
});

test('all 292 grips and the demo have complete, monotone tracks for both hands', () => {
  assert.equal(Object.keys(motion.clips).length, 293);
  for (const [key, [start, end, duration, right, left]] of Object.entries(motion.clips)) {
    assert.ok(start >= 0 && end > start && end <= duration, key);
    for (const side of [right, left]) {
      assert.equal(side.length, motion.bones.length + 2);
      side.forEach((id, col) => {
        const curve = motion.curve(id, col);
        assert.equal(curve[0], 0);
        for (let j = 0; j < curve.length; j += 5) {
          assert.ok(!j || curve[j] > curve[j - 5], key);
          assert.ok(curve[j] <= 16383);
          if (col) assert.ok(Math.abs(Math.hypot(...curve.subarray(j + 1, j + 5)) - 1) < 1e-5, key);
        }
      });
    }
  }
});

test('M2 drives the ring and middle fingers of the correct mirrored hand', () => {
  const math = productMath(THREE);
  const poses: THREE.Vector3[][] = [];
  for (const hand of SIDES) {
    const key = hand + '__M2_R_RING_MIDDLE__FROM_F';
    const route = { moves: [{ key, hand, start: 0, end: 1.65, holds_before: { R: 'F', L: 'F' } }], lanes: {} };
    const player = withNaturalMotion(base, route, motion);
    assert.notEqual(player, base);
    const prefix = hand === 'R' ? 'Right' : 'Left';
    const info = math.rigInfo(JSON.parse(rig.toString()).sides[hand]);
    const samples = [0.47, 1.06, 1.65].map((t) => {
      const { root, bones } = math.forward(player.at(hand, t).pose, info);
      return ['Ring', 'Middle'].map((digit) =>
        new THREE.Vector3().setFromMatrixPosition(bones[prefix + digit + 'Tip']).applyMatrix4(root)
      );
    });
    assert.ok(samples[0][0].distanceTo(samples[1][0]) > 0.1);
    assert.ok(samples[1][1].distanceTo(samples[2][1]) > 0.1);
    poses.push(samples.flat());
  }
  const x = JSON.parse(rig.toString()).coordinate_system.center[0];
  for (let i = 0; i < poses[0].length; i++) {
    const a = poses[0][i],
      b = poses[1][i];
    assert.ok(Math.hypot(a.x + b.x - 2 * x, a.y - b.y, a.z - b.z) < 0.001);
  }
});

test('manual quarter and half turns hold exact endpoints without reversing', () => {
  for (const move of ['y', 'z2']) {
    const m = { move, holds_before: { R: 'F', L: 'F' } };
    assert.equal(handoffFraction(m, 0), 0);
    assert.equal(handoffFraction(m, 1), 1);
    for (let j = 1; j <= 120; j++) assert.ok(handoffFraction(m, j / 120) >= handoffFraction(m, (j - 1) / 120));
  }
});

test('a manual whole-cube turn waits for the non-F grips to return', () => {
  const move = { move: 'y', holds_before: { R: 'U', L: 'B_CCW' } };
  assert.equal(handoffFraction(move, 0.4), 0);
  assert.ok(handoffFraction(move, 0.75) > 0);
  assert.equal(handoffFraction(move, 1), 1);
});

test('a saved route with an unknown clip retains the scheduled player', () => {
  const route = { moves: [{ key: 'unlisted', hand: 'R' as const, start: 0, end: 1 }], lanes: {} };
  assert.equal(withNaturalMotion(base, route, motion), base);
});
