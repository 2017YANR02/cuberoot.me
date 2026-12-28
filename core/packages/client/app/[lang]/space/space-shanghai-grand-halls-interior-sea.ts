import * as THREE from 'three';
import type { HallKit } from './space-shanghai-grand-halls-interior-kit';

// Original seascape for the roughly 175 m² installation. Layered fields
// of colour, broken reflections and dry brush marks are made entirely in
// metres. They do not depend on a bitmap, URL or a view-dependent shader.
export function seascape(k: HallKit) {
  const { m, add } = k;
  const ink = [m.cobalt, m.ocean, m.sky, m.cloud, m.apricot, m.ember, m.tea];
  const planes = ink.map(() => [] as number[]);
  const half = 9.354, bottom = .766, h = 9.346, horizon = 3.32;
  const sun = -3.91;
  let state = 152303;
  const rand = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
  const wave = (x: number, a: number) =>
    .54 * Math.sin(1.3 * x + a) + .25 * Math.sin(3.7 * x + a * 2) + .21 * Math.cos(.58 * x - a * 4);
  const spot = (v: number) => Math.exp(-v * v);
  const lift = (x: number) => spot((x - sun) * .183);
  function ribbon(colour: number, layer: number, x1: number, x2: number, count: number,
    lo: (x: number, f: number) => number, hi: (x: number, f: number) => number) {
    const values = planes[colour], z = -10.117 + .0024 * layer;
    let a = x1, ay = bottom + lo(x1, 0), by = bottom + hi(x1, 0);
    for (let j = 1; j <= count; ++j) {
      const t = j / count, b = x1 + (x2 - x1) * t;
      const nextY = bottom + lo(b, t), top = bottom + hi(b, t);
      values.push(a, ay, z, b, nextY, z, a, by, z, a, by, z, b, nextY, z, b, top, z);
      a = b; ay = nextY; by = top;
    }
  }
  // Each pair of adjacent bands samples the same boundaries. Horizontal
  // layer offsets are reserved for brush marks so the ground has no seams.
  const fields: [number, (x: number) => number][] = [
    [0, () => 0],
    [1, x => .51 + .21 * wave(x, .52)],
    [0, x => .89 + .11 * wave(x, 2.92)],
    [1, x => 1.16 + .13 * wave(x, .07)],
    [2, x => 1.86 + .12 * wave(x, .56)],
    [1, x => 2.45 + .056 * wave(x, .73)],
    [3, x => 2.69 + .048 * wave(x, .11)],
    [1, x => 3.06 + .027 * wave(x, .33)],
    [5, () => horizon],
    [4, x => 3.48 + .23 * lift(x) + .066 * wave(x, .13)],
    [3, x => 3.97 + .73 * lift(x) + .18 * wave(x, 1.28)],
    [2, x => 4.61 + 1.21 * lift(x) + .17 * wave(x, 1.32)],
    [1, x => 5.75 + .64 * lift(x) + .24 * wave(x, .79)],
    [2, x => 7.67 + .3 * wave(x, .15)],
    [1, x => 8.58 + .26 * wave(x, 1.13)],
    [2, x => 9.02 + .11 * wave(x, 2.02)],
    [0, () => h],
  ];
  for (let i = 1; i < fields.length; ++i)
    ribbon(fields[i - 1][0], 0, -half, half, 46, fields[i - 1][1], fields[i][1]);

  function stroke(index: number, layer: number, x: number, y: number, width: number, thickness: number,
    slope: number, bends = 2) {
    const left = Math.max(-half, x - width * .5), right = Math.min(half, x + width * .5);
    if (right < left + .02) return;
    const bend = rand() * thickness * .53;
    const edge = (f: number) => (.19 + .78 * Math.sin(f * Math.PI)) * thickness;
    const line = (f: number) => y + slope * (f - .5) + bend * Math.sin(f * Math.PI);
    if (y - thickness - Math.abs(slope) < .001 || y + thickness + Math.abs(slope) > h - .001) return;
    ribbon(index, layer, left, right, bends,
      (_, f) => line(f) - .48 * edge(f), (_, f) => line(f) + .52 * edge(f));
  }
  // Non-overlapping knife strokes at each depth. Long cool stratus above
  // the horizon gives way to short, increasingly broad ripples at the foot.
  for (let pass = 0; pass < 3; ++pass) {
    const pitch = .302 - .034 * pass;
    for (let row = 0; row < 21; ++row) {
      const y = horizon + .164 + row * pitch + .062 * pass;
      for (let x = -half - 1; x < half;) {
        const width = .52 + rand() * (pass === 2 ? 1.63 : 3.41), mid = x + width * .5;
        const delta = y - horizon - lift(mid) * 1.398;
        const hue = delta < .32 ? (rand() < .31 ? 5 : 4) : delta < 1.56 ?
          (rand() > .49 ? 3 : 2) : delta < 2.99 ? (rand() < .36 ? 0 : 1) : rand() < .34 ? 3 : 2;
        if (rand() < .63) stroke(hue, 1 + pass, mid, y + (rand() - .5) * .048,
          width, .028 + rand() * .145, (rand() - .5) * .093, 3);
        x += width + .068 + rand() * .317;
      }
    }
  }
  for (let i = 0; i < 11; ++i) {
    const y = horizon + .045 + .064 * i;
    stroke(i % 3 === 0 ? 5 : 4, 5, sun + (rand() - .5) * .764, y,
      1.43 + (10 - i) * .119 + .377 * rand(), .043, .018, 6);
  }
  stroke(6, 6, sun + .104, horizon + .059, .904, .085, -.009, 7);
  for (let pass = 0; pass < 2; ++pass) for (let j = 0; j < 38; ++j) {
    const y = horizon - .024 - .082 * j - .042 * pass;
    const perspective = 1 - y / horizon;
    for (let x = -half - .61; x < half;) {
      const w = .121 + (.58 + .747 * perspective) * rand(), mid = x + w / 2;
      const reflected = spot((mid - sun - .403 * wave(y, 2)) / (1.13 + 3.87 * perspective));
      const dry = rand(), warm = rand() < .068 + .68 * reflected;
      const hue = warm ? (dry < .17 ? 5 : dry < .93 ? 4 : 6) : dry < .39 ? 2 : dry < .71 ? 3 : dry < .85 ? 1 : 0;
      if (rand() < .74) stroke(hue, 7 + pass, mid, y, w,
        .008 + rand() * (.031 + .036 * perspective), .016 * (rand() - .5));
      x += w + .041 + .162 * rand();
    }
  }
  for (const [i, positions] of planes.entries()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
    geo.computeVertexNormals();
    add(ink[i], geo);
  }
}
