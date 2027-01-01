import { at, both, bracket, frame, rail, right, windowStrip, type JcKit } from './space-shanghai-banks31-laobaidu-jingcheng-kit';
import { jingcheng } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { windowBay } from './space-shanghai-banks31-laobaidu-windows';
import type { Face, Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// Nos. 1 and 2 on Zhangjiabang Road. The register for no. 1 records 28 storeys.
// https://www.gpai.net/sf/itemArchives.do?Web_Item_ID=21931&v=1
// https://img1.soufunimg.com/viewimage/agents/2009_09/09/sh/project/1252487182832_000/800x600.jpg
const { south, link } = jingcheng;
const { ring, height } = south;
const first = 3.887, pitch = (height - first) / 27;
const centre = (ring[3][0] + ring[4][0]) / 2, front = ring[3][1], back = ring[0][1];
const water = at(centre, front), land = at(centre, back, Math.PI);
const vent = 10.496, half = 1.302, inside = 3.384;
const outline: Plan = [...ring.slice(0, 4), ...both.flatMap(s => {
  const l = centre + s * vent - half, r = l + 2 * half;
  return [[l, front], [l, front - inside], [r, front - inside], [r, front]] as Plan;
}), ...ring.slice(4)];

function bow(k: JcKit, y: number, i: number) {
  const { charcoal, paint, pane } = k;
  const w = 5.734;
  const depth = (x: number) => .314 + 1.111 * (1 - (x / w) ** 2);
  const arc: Face = (x, h, d = 0) => water(x, h, d + depth(x));
  for (let j = 0; j < 8; j++) {
    const a = w * (j / 4 - 1), b = a + w / 4;
    sheet(paint, arc, y, y + .384, a, b, 0);
    paint.quad(arc(a, y), water(a, y, -.036), water(b, y, -.036), arc(b, y));
    paint.quad(arc(a, y + .384), arc(b, y + .384), water(b, y + .384), water(a, y + .384));
    sheet(pane, arc, y + .381, y + pitch + .005, a, b, -.063, i * 12 + j, 0, i * 12 + j + 1, 1);
    sheet(charcoal, arc, y + .406, y + pitch, a - .038, a + .038, .057);
    sheet(charcoal, arc, y + pitch - .426, y + pitch - .367, a, b, .038);
    rail(k, arc, (a + b) / 2, y + .386, .152, b - a, i < 5 ? 7 : 4, j > 0);
    const shade = Math.sin(11.239 * i + 8.361 * j);
    if (shade > .448) {
      const low = y + 1.783 - .891 * shade;
      sheet(shade > .957 ? k.ivory : k.aluminium, arc, low, y + pitch - .397, a + .083, b - .084, -.018);
      sheet(k.stone, arc, low, low + .046, a + .064, b - .064, .013);
    }
  }
  for (const s of both) {
    const x = w * s;
    const a = .184 + s * .168, b = .184 - s * .168;
    charcoal.quad(water(x, y, a), water(x, y, b), water(x, y + pitch, b), water(x, y + pitch, a));
  }
}

// The side bays sit outside the masonry and carry the air conditioners.
// A few folding laundry racks are extended on the low residential floors.
function rack(k: JcKit, f: Face, u: number, y: number, phase: number) {
  const { aluminium, stone, ivory, trim } = k;
  for (const s of both) {
    const x = u + s * 1.319;
    aluminium.strut(f(x, y + 1.447, .521), f(x, y + 1.451, 1.443), .031);
    aluminium.strut(f(x, y + .897, .542), f(x, y + 1.444, 1.285), .034);
  }
  aluminium.strut(f(u - 1.363, y + 1.445, 1.395), f(u + 1.363, y + 1.445, 1.395), .038);
  for (let i = 0; i < 4; i++) {
    const v = y + 1.454, a = u + (i - 1.5) * .641;
    const h = .637 + .168 * Math.sin(i + phase), d = 1.421 + .029 * Math.cos(3 * phase + i);
    const cloth = [ivory, trim, stone, ivory][(phase + i) % 4];
    cloth.quad(f(a - .229, v - h, d), f(a + .247, v - h * .919, d), f(a + .214, v, 1.426), f(a - .214, v, 1.426));
  }
}

function southernBays(k: JcKit, y: number, i: number) {
  const { box, paint, trim, charcoal, stone } = k;
  bow(k, y, i);
  for (const s of both) {
    const u = vent * s;
    const bay = s * 16.548;
    const phase = i * 11 + 7 + s;
    if (i % 2) box(trim, water, u, y - .116, -inside / 2, 2 * half + .048, .211, inside + .091);
    // The north end of each ventilation slot is shaded, with a narrow
    // stack of bathroom windows behind alternate concrete ties.
    sheet(stone, water, y, y + pitch, u - half, u + half, .017 - inside);
    windowStrip(k, water, u, y + 1.149, .933, 1.101, 1, phase, .056 - inside);
    for (const x of [s * 8.072, s * 12.963, s * 20.273])
      windowStrip(k, water, x, y + .959, 1.172, 1.453, 1, phase + x);
    box(paint, water, bay, y, .333, 4.617, .229, .774);
    windowStrip(k, water, bay, y + .213, 4.527, 2.511, 4, phase, .563);
    rail(k, water, bay, y + .23, .704, 4.511, i < 7 ? 16 : 7);
    if (i === (s < 0 ? 4 : 2) || i === 7 + s) rack(k, water, bay, y, i);
    for (const t of both) {
      const x = bay + 2.239 * t;
      const l = .289 + .268 * t, r = .289 - .268 * t;
      charcoal.quad(water(x, y + .226, l), water(x, y + .226, r),
        water(x, y + 2.745, r), water(x, y + 2.745, l));
      if ((i + t + s) % 5 !== 1) bracket(k, water, x + .386 * t, y + .223, .014, i + t);
    }
    if (i % 6 !== 1) bracket(k, water, s * 6.384, y + .214, .064, phase);
    if (i % 2 === 0) {
      for (const [l, r] of [[5.733, vent - half], [vent + half, 21.357]]) {
        sheet(trim, water, y, y + .312, s > 0 ? l : -r, s > 0 ? r : -l, .024);
      }
    }
  }
}

function rear(k: JcKit, y: number, i: number) {
  const { box, paint, charcoal } = k;
  if (y > link.height - pitch) {
    windowStrip(k, land, 0, y + .916, 12.408, 1.673, 10, 13 * i);
    sheet(charcoal, land, y + .884, y + 1.001, -6.367, 6.367, .137);
  }
  for (const s of both) {
    if (s < 0 && y < link.height - pitch) continue;
    const seed = 23 * i + 3 - s, x = 17.482 * s;
    for (const u of [7.762, 10.183, 12.386, 21.475]) {
      windowStrip(k, land, s * u, y + .932, 1.192, 1.529, 1, seed + u);
    }
    box(paint, land, x, y, .428, 4.671, .211, .942);
    windowStrip(k, land, x, y + .217, 4.563, pitch - .291, 4, seed, .694);
    rail(k, land, x, y + .221, .855, 4.576, i < 5 ? 10 : 4);
    for (const t of both) {
      const u = x + t * 2.256;
      const edge = (v: number, d: number) => land(u, v, d);
      charcoal.quad(edge(y + .21, .357 + .34 * t), edge(y + .21, .357 - .34 * t),
        edge(y + pitch, .357 - .34 * t), edge(y + pitch, .357 + .34 * t));
      if ((i + t) % 4) bracket(k, land, x + t * 2.793, y + .152, .041, i + t);
    }
  }
}

// The back half projects beyond the southeast and southwest corners.
// Wrap the dark metal balconies around each three-metre step.
function flanks(k: JcKit, y: number, i: number) {
  const { paint, trim, box, charcoal } = k;
  for (const s of both) {
    const [u, v] = s < 0 ? ring[1] : ring[6];
    const inner = s < 0 ? ring[2][0] : ring[5][0];
    const f = at(u, v, s * right), side = at(inner, v, s * right);
    const turn = at((u + inner) / 2, v);
    const n = i * 17 + 3 + s;
    const length = Math.abs(inner - u);
    if (i % 2 === 0) {
      const x = -(front - v) / 2 * s;
      sheet(trim, side, y, y + .32, x - Math.abs(x), x + Math.abs(x), .029);
      sheet(trim, f, y, y + .32, Math.min(0, (v - back) * s), Math.max(0, (v - back) * s), .029);
    }
    windowStrip(k, side, -s * 2.841, y + .923, .892, 1.453, 1, n);
    if (s < 0 || i >= 4) windowStrip(k, f, s * 8.166, y + .828, 1.52, 1.642, 2, n + 2);
    windowStrip(k, f, s * 5.345, y + .863, 1.466, 1.613, 2, n + 1);
    if ((i + s) % 3 === 0) bracket(k, f, s * 4.825, y + .116, .042, n);
    box(paint, f, s * 1.512, y, .258, 4.412, .222, .647);
    box(paint, turn, .229 * s, y, .297, length + .582, .218, .662);
    windowStrip(k, f, s * 1.553, y + .221, 4.141, pitch - .295, 4, n, .457);
    windowStrip(k, turn, .212 * s, y + .217, length + .443, pitch - .253, 3, n, .486);
    rail(k, f, s * 1.527, y + .219, .564, 4.253, i < 5 ? 13 : 7);
    rail(k, turn, .248 * s, y + .222, .619, length + .522, i < 5 ? 12 : 6);
    if (i === 2 || i === 6 + s) rack(k, f, s * 1.539, y, i);
    sheet(charcoal, f, y + .183, y + pitch, -s * .481 - .074, -s * .481 + .074, .541);
  }
}

function ground(k: JcKit) {
  const { box, stone, charcoal, trim, ivory, aluminium, lamp } = k;
  k.slab(stone, ring, -.382, first);
  for (const s of both) {
    for (let j = 0; j < 4; j++) {
      const x = s * (2.591 + j * 5.184);
      windowBay(k, water, x, .789, j === 2 ? 1.717 : 3.247, 2.144, 3, 7 + s * j, charcoal, true);
      for (let h = 0; h < 2; h++) box(charcoal, water, x, .719 + h * .289, .102, 3.717, .041, .147);
    }
    const [x, v] = s < 0 ? ring[1] : ring[6], side = at(x, v, s * right);
    for (const u of [1.523, 4.897]) windowBay(k, side, s * u, .677, 2.713, 2.36, 3, 8 + u, charcoal);
    const door = 11.43 + s * 5.27;
    windowBay(k, land, door, .163, 3.723, 2.881, 4, 7 + s, charcoal, true);
    box(trim, land, door, 3.108, 1.042, 4.997, .416, 2.337);
    box(ivory, land, door, 3.48, 1.051, 5.119, .096, 2.417);
    for (const t of both) {
      box(lamp, land, door + 1.623 * t, 3.038, 1.071, .164, .086, 1.533);
      box(aluminium, land, door + t * .17, .961, .227, .053, .817, .062);
    }
  }
  for (const x of [2.417, 21.399]) windowBay(k, land, x, .821, 2.848, 2.025, 3, x + 2, charcoal, true);
  const side = at(ring[2][0], ring[2][1] + 4.21, -right);
  windowBay(k, side, 0, 1.063, 2.146, 1.691, 3, 6, charcoal);
}

function parapets(k: JcKit) {
  const { box, trim, ivory, paint, stone, aluminium, charcoal } = k;
  k.slab(trim, ring, height, height + .847);
  k.slab(stone, ring, height + .847, height + .923);
  const y = height + .914;
  for (const s of both) {
    const x = centre + 10.724 * s;
    box(paint, frame, x, y, 25.336, 6.476, 3.226, 6.122);
    box(ivory, frame, x, y + 3.213, 25.336, 6.924, .181, 6.584);
    const f = at(x, 28.396);
    for (const t of both) {
      box(charcoal, f, 1.544 * t, y + .729, .046, 1.758, 1.779, .124);
      for (let j = 0; j < 10; j++) box(aluminium, f, 1.544 * t, y + .76 + j * .171, .114, 1.776, .074, .081);
    }
    box(trim, frame, x + s * 11.148, y - .337, 24.512, 5.783, .413, 11.742);
    box(ivory, frame, x + s * 11.148, y + .069, 24.512, 5.973, .137, 11.944);
    box(charcoal, frame, x + s * 10.857, y + .201, 24.513, 2.636, .336, 4.322);
    const corner = at(x + s * 11.427, 24.493, s * right);
    for (const b of [-4.189, 0, 4.189])
      box(paint, corner, b, y - 1.211, 2.824, .144, 1.88, 1.977);
    for (const v of [2.198, 2.973, 3.732])
      box(ivory, corner, 0, y + .521, v, 10.916, .203, .219);
    for (let j = 0; j < 8; j++)
      box(aluminium, frame, x + s * 10.857, y + .533, 22.751 + j * .498, 2.657, .122, .209);
    box(ivory, water, s * 16.609, height + .486, .391, 6.377, .341, 1.09);
    box(charcoal, frame, x, y + .037, 32.267, 3.723, .787, 2.747);
    box(aluminium, frame, x, y + .819, 32.267, 3.984, .141, 2.928);
    rail(k, land, s * 9.549, y, .033, 18.949, 16);
  }
  for (let j = 0; j < 6; j++) box(ivory, frame, centre, y, 23.57 + j * .684, 12.71, .379, .187);
  box(charcoal, frame, centre, y, 25.453, 12.883, .088, 4.529);
  box(ivory, water, 0, height + .61, .627, 13.782, .434, 1.997);
}

export function southSlab(k: JcKit) {
  ground(k);
  k.slab(k.paint, outline, first - .017, height);
  for (let i = 1; i <= 27; i++) {
    const y = first + pitch * (i - 1);
    southernBays(k, y, i);
    rear(k, y, i);
    flanks(k, y, i);
  }
  parapets(k);
}
