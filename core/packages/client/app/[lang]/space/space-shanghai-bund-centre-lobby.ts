import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { insignia } from './space-shanghai-bund-centre-arrival';
import { floor, pi, signs, south, type Kit } from './space-shanghai-bund-centre-kit';
import type { Vec3 } from './space-state';

const portal = 5.8, wallZ = 12.56;

// BCI shows two different stained glass trees. Build a continuous mosaic
// clipped to a circular opening with a narrow, rectangular trunk light.
function colouredWindow(k: Kit, f: Face, spring: boolean) {
  const { m, rect, roundel, sheet } = k;
  const colours = spring ? [m.jade, m.azure, m.leaf, m.bud, m.jade, m.lamp, m.gold]
    : [m.amber, m.lamp, m.bronze, m.gold, m.amber, m.white, m.azure];
  const y = 5.052, r = 2.716;
  rect(m.white, f, 0, floor + 4, -.251, 7.89, 8.016, .503);
  roundel(m.gold, f, 0, y, .011, r + .112, .071);
  roundel(m.lamp, f, 0, y, .069, r + .025, .061);
  rect(m.gold, f, 0, 1.623, .057, 1.401, 2.77, .126);
  for (let j = 0; j < 6; j++) {
    sheet(colours[j], f, -.61, .61, .33 + j * .382, .712 + j * .382, .128);
  }
  const pitch = pi / 16;
  const part = (i: number, row: number, v: number): Vec3 => {
    const a = i * pitch + (row % 2) * .097 + .042 * Math.sin(i * pitch * 9 + row * 7.307);
    const d = r * (row + (row && row !== 9 ? .301 * Math.sin(i * pitch * 7 + row * 3.713) : 0)) / 9;
    return f(d * Math.cos(a), y + d * Math.sin(a), v);
  };
  const color = (i: number) => colours[Math.floor(Math.abs(173.471 * Math.sin(i * 19.239 + .12))) % colours.length];
  for (let j = 0; j < 9; j++) {
    for (let i = 0; i < 32; i++) {
      const id = i + j * 32;
      const a = part(i, j, .145), b = part(i, j + 1, .145), c = part(i + 1, j + 1, .145);
      color(id).triangle(a, b, c);
      if (j) color(id + 435).triangle(a, c, part(i + 1, j, .145));
    }
  }
  for (const s of signs) {
    m.bronze.chain([f(s * .24, .392, .195), f(-s * .114, 1.51, .195), f(s * .239, 2.39, .195),
      f(s * .184, 3.037, .195), f(s * .65, 4.25, .195)], .135);
    for (let i = 0; i < 6; i++) {
      const start = f(.421 * s, 3.628, .178);
      const a = .371 * i - .65;
      m.bronze.chain([start, f(s * (.66 + i * .09), 4.461 + .203 * i, .177),
        f(s * 2.336 * Math.cos(a), y + 2.316 * Math.sin(a), .173)], .048);
    }
  }
  for (const u of [-1.251, 0, 1.251]) {
    const h = Math.sqrt(r * r - u * u);
    m.steel.strut(f(u, y - h, .213), f(u, y + h, .213), .032);
    m.steel.strut(f(-h, y + u, .213), f(h, y + u, .213), .029);
  }
}

function archScreen(k: Kit) {
  const { g, m, box } = k;
  const opening = 1.275, spring = 3.274;
  const shape = new THREE.Shape();
  shape.moveTo(-13.88, 0);
  for (const s of signs) {
    const x = s * portal;
    shape.lineTo(x - opening, 0);
    shape.lineTo(x - opening, spring);
    shape.absarc(x, spring, opening, pi, 0, true);
    shape.lineTo(x + opening, 0);
  }
  shape.lineTo(13.88, 0);
  shape.lineTo(13.88, 8.039);
  shape.lineTo(-13.88, 8.039);
  shape.closePath();
  g.add(new THREE.ExtrudeGeometry(shape, { depth: .525, bevelEnabled: false, curveSegments: 9 }),
    m.white.material, [0, floor - .04, wallZ - .525]);
  for (const s of signs) {
    const x = s * portal;
    const ring = new THREE.RingGeometry(opening - .016, opening + .212, 18, 1, 0, pi);
    g.add(ring, m.linen.material, [x, floor - .04 + spring, wallZ + .047]);
    for (const dir of signs) box(m.linen, x + dir * (opening + .098), 1.829, wallZ + .038, .225, 3.277, .136);
    for (let j = 1; j <= 7; j++) {
      const y = floor + .994 * j;
      const edge = y < spring + .1 ? opening + .214
        : y < spring + opening + .22 ? Math.sqrt((opening + .23) ** 2 - (y - spring - floor) ** 2) : 0;
      m.linen.strut([x + s * edge, y, wallZ + .007], [s * 13.85, y, wallZ + .007], .013);
      m.linen.strut([s * 2.65, y, wallZ + .008], [x - s * edge, y, wallZ + .008], .012);
    }
    box(m.linen, s * 2.578, 4.21, wallZ + .045, .071, 8.012, .087);
    box(m.marble, s * 9.86, 4.21, wallZ + .062, 4.987, 7.979, .124);
  }
  insignia(k, south, 0, 2.203, wallZ + .032, 3.119);
  // Rolled ends of the white stone seat below the lettering.
  box(m.linen, 0, .435, wallZ + .498, 4.183, .38, .697);
  box(m.white, 0, .735, wallZ + .495, 4.346, .348, .871);
  for (const s of signs) {
    g.add(new THREE.CylinderGeometry(.171, .171, .872, 12).rotateX(pi / 2), m.white.material, [s * 2.168, .734, wallZ + .495]);
  }
}

function liftHall(k: Kit, x: number) {
  const { m, box } = k;
  const width = 1.612;
  box(m.marble, x, 4.223, -3.715, width * 2 + .37, 8.048, .34);
  box(m.lamp, x, 2.14, -3.537, 1.641, 3.81, .053);
  for (const s of signs) {
    box(m.bronze, x + .839 * s, 2.143, -3.489, .053, 3.831, .068);
    box(m.gold, x + .378 * s, 2.144, -3.49, .029, 3.82, .046);
  }
  for (let i = 1; i < 5; i++) box(m.gold, x, floor + .77 * i, -3.488, 1.651, .031, .053);
  // Repeated luminous barrel vaults spring from the lift jambs. Sweep
  // the reveal once per bay, leaving the passages open along the axis.
  for (let j = 0; j < 5; j++) {
    const z = 12.024 - j * 3.89;
    for (let i = 0; i < 12; i++) {
      const p = (a: number, d: number, r: number): Vec3 => [x + Math.cos(a * pi / 12) * r,
        3.144 + r * Math.sin(a * pi / 12), z + d];
      if (j < 4) {
        m.white.quad(p(i, 0, width), p(i + 1, 0, width), p(i + 1, -3.89, width), p(i, -3.89, width));
        m.lamp.quad(p(i, -1.841, width - .011), p(i + 1, -1.841, width - .011),
          p(i + 1, -2.056, width - .011), p(i, -2.056, width - .011));
      }
      m.lamp.quad(p(i, .026, width), p(i + 1, .026, width), p(i + 1, .026, width - .13), p(i, .026, width - .13));
      m.gold.quad(p(i, .02, width - .13), p(i + 1, .02, width - .13), p(i + 1, .02, width - .231), p(i, .02, width - .231));
      m.linen.quad(p(i, .02, width - .231), p(i + 1, .02, width - .231),
        p(i + 1, -.176, width - .231), p(i, -.176, width - .231));
    }
    for (const s of signs) {
      const u = x + s * width;
      box(m.linen, u, 1.691, z, .342, 2.999, .39);
      box(m.gold, u, 3.149, z, .48, .143, .5);
      if (j === 4) continue;
      const c = z - 1.954;
      box(m.marble, u + s * .222, 1.737, c, .444, 3.121, 3.861);
      if (x > 0 && s > 0 && j === 3) {
        box(m.bronze, u - .063, 1.824, c, .141, 1.871, 1.329);
        for (let row = 0; row < 7; row++) {
          const y = 2.456 - .22 * row;
          box(m.gold, u - .145, y, c + .103, .025, .067, .724);
          box(m.lamp, u - .147, y, c - .421, .033, .071, .103);
        }
        continue;
      }
      box(m.bronze, u - s * .06, 1.47, c, .137, 2.627, 2.131);
      for (const side of signs) box(m.gold, u - s * .149, 1.438, c + side * .454, .055, 2.44, .896);
      box(m.black, u - s * .111, 2.932, c, .08, .138, .412);
      box(m.warm, u - s * .162, 2.94, c, .034, .07, .157);
      box(m.bronze, u - s * .065, 1.471, c + 1.311, .086, .404, .157);
      box(m.lamp, u - s * .127, 1.487, c + 1.311, .045, .036, .05);
    }
    box(m.black, x, floor + .012, z, width * 2, .023, .242);
    for (const s of signs) box(m.bronze, x, floor + .014, z + s * .165, width * 2, .027, .048);
  }
}

// Pinwheel glass installations beside the arches. A tapered fold in
// each strand catches light from the cove at a different depth.
function glassFlower(k: Kit, f: Face, x: number, y: number, size: number) {
  const { m } = k;
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4, curl = .29 * Math.cos(i * .737);
    const deep = i % 4, length = .917 - deep * .138 + .112 * Math.sin(i * .828);
    const ray = (u: number, d: number, side = 0) => {
      const t = a + u * curl;
      return f(x + size * (Math.cos(t) * u * length - Math.sin(t) * side),
        y + size * (Math.sin(t) * u * length + Math.cos(t) * side), d * size);
    };
    const mat = [m.gold, m.warm, m.gold, m.amber][(i * 3) % 4];
    const out = .12 + .122 * deep;
    const base = ray(.01, -.021), ridge = ray(.614, out + .166), tip = ray(1, out + .339);
    for (const s of signs) {
      const wing = ray(.487, out + .106, s * .087);
      if (s > 0) mat.triangle(base, ridge, wing);
      else mat.triangle(base, wing, ridge);
      if (s > 0) mat.triangle(ridge, tip, wing);
      else mat.triangle(ridge, wing, tip);
    }
  }
}

function gallery(k: Kit) {
  const { m, box, sign, plant } = k;
  const front = localFace(0, wallZ + .127, 0);
  for (const s of signs) {
    for (const [u, h, r] of [[10.345, 5.94, .809], [10.892, 3.412, .721]]) {
      glassFlower(k, front, s * u, h, r);
    }
    box(m.linen, s * 10.801, .391, wallZ + .532, 3.464, .306, .679);
    box(m.white, s * 10.801, .766, wallZ + .526, 3.65, .45, .842);
    box(m.bronze, s * 7.882, 1.928, wallZ + .14, .561, .704, .052);
    for (let i = 0; i < 4; i++) box(m.gold, s * 7.882, 2.087 - i * .121, wallZ + .17, .382, .027, .014);
    plant(s * 7.831, floor + .016, wallZ + .782, 1.181);
    plant(s * 8.523, floor + .016, wallZ + .558, .823);
    plant(20.891, floor, 21.553 + s * 3.631, 1.444);
  }
  const x = -19.164;
  // Wayfinding faces the approaching walker. The arrow appears only
  // after the turn to the hotel has come into view.
  box(m.bronze, x, 4.851, 10.418, 4.306, .77, .142);
  sign(m.lamp, south, 'THE WESTIN', [x, 4.865, 10.504], 3.432, .389);
  box(m.warm, x, 4.514, 10.494, 4.114, .038, .04);
  box(m.bronze, x, 2.146, 4.799, 1.921, .714, .116);
  m.lamp.strut([x - .549, 2.147, 4.876], [x + .574, 2.147, 4.876], .082);
  for (const s of signs) {
    m.lamp.strut([x - .58, 2.147, 4.876], [x - .334, 2.147 + .226 * s, 4.876], .082);
    box(m.gold, x + s * 2.145, floor + .004, 15.927, .087, .008, 11.238);
  }
  for (const wall of [-23.23, -15.42]) {
    plant(wall, floor, 11.493, 1.504);
    glassFlower(k, localFace(wall, 10.401, 0), 0, 3.282, .818);
  }
  box(m.black, -24.853, .375, 17.983, .699, .342, 5.716);
  box(m.linen, -24.858, .719, 17.983, .859, .373, 5.877);
  for (let i = 0; i < 5; i++) {
    const z = 11.944 + i * 2.867;
    box(m.lamp, -19.407, floor + 7.965, z, 6.358, .093, .131);
    box(m.gold, -25.307, 4.146, z, .061, 8, .099);
  }
}

function starCeiling(k: Kit) {
  const { m, slab } = k;
  const head = 8.175;
  const arc = (x: number) => 18.75 - .0229 * x * x;
  const line: Plan = Array.from({length: 33}, (_, i) => {
    const x = 13.86 * (1 - i / 16);
    return [x, arc(x)];
  });
  const curve: Plan = [[-13.86, wallZ - .1], [13.86, wallZ - .1], ...line];
  slab(m.black, curve, floor - .019, .036);
  slab(m.gold, curve, head - .255, .238);
  slab(m.sash, [[-13.85, 23.937], [13.85, 23.937], ...line], head - .021, .082);
  for (const [point, next] of line.slice(0, -1).map((p, i) => [p, line[i + 1]])) {
    m.warm.strut([point[0], head - .202, point[1]], [next[0], head - .202, next[1]], .087);
  }
  for (let j = -5; j <= 5; j++) {
    const x = j * 2.637, d = arc(x);
    m.bronze.strut([x, head - .271, wallZ], [x, head - .271, d], .127);
    for (const u of [x - .379, x + .379]) for (const z of [13.177, d - .496]) {
      m.lamp.strut([u - .087, head - .264, z], [u + .087, head - .264, z], .082);
    }
  }
  // Recessed optics are small downward-facing apertures.
  for (let i = 0; i < 273; i++) {
    const x = 13.269 * Math.sin(i * 11.941), z = 19.002 + 4.825 * ((i * .61803399) % 1);
    const w = i % 11 ? .026 : .25, y = head - .04;
    m.lamp.quad([x - w, y, z], [x + w, y, z], [x + w, y, z + .046], [x - w, y, z + .046]);
  }
}

function turnstiles(k: Kit, dir: number) {
  const { box, m, drum, sheet } = k;
  const x = dir * portal, z = 15.443;
  for (let i = 0; i < 4; i++) {
    const u = x + dir * (i - .5) * 1.178;
    box(m.steel, u, .775, z, .168, 1.083, 1.006);
    box(m.gold, u, 1.349, z, .175, .078, 1.019);
    for (const s of signs) {
      drum(m.steel, u, .777, z + s * .5, .09, 1.102, .09, 8);
      drum(m.gold, u, 1.349, z + s * .5, .094, .077, .094, 8);
      box(m.ink, u, 1.401, z + s * .322, .137, .036, .219);
      box(m.jade, u, 1.427, z + s * .322, .084, .021, .053);
    }
    if (i > 1) {
      const a = u - dir * .606;
      sheet(m.glass, south, a - .477, a + .477, .34, 1.232, z);
      box(m.gold, a, 1.236, z, .943, .032, .04);
    }
  }
  // Park one set of flaps parallel to the path into each arch.
  for (const s of signs) box(m.gold, x + s * .493, .741, z + .207, .024, .889, .378);
}

function reception(k: Kit) {
  const { g, m, box } = k;
  const x = 19.779, z = 21.533;
  const profile = (i: number, y: number, r: number): Vec3 => [x - Math.cos(pi * i / 6) * 1.221 * r,
    y, z + Math.sin(pi * i / 6) * 2.919 * r];
  for (let i = -3; i < 3; i++) {
    const t = i % 2 ? m.azure : m.white;
    t.quad(profile(i, .295, 1), profile(i + 1, .295, 1), profile(i + 1, 1.3, .901), profile(i, 1.3, .901));
    m.gold.strut(profile(i, .295, 1), profile(i, 1.3, .901), .048);
    m.bronze.strut(profile(i, .258, 1), profile(i + 1, .258, 1), .099);
  }
  g.add(new THREE.CylinderGeometry(1, 1, .076, 12).scale(1.146, 1, 2.731), m.white.material, [x, 1.326, z]);
  for (const s of signs) {
    box(m.ink, x, 1.545, z + s * 1.463, .07, .358, .584);
    box(m.steel, x, 1.392, z + s * 1.463, .204, .057, .247);
  }
  // Two counter-rotating ribbons of hanging light rods.
  for (let j = 0; j < 40; j++) {
    const a = pi * j / 20;
    const u = x + Math.cos(a), d = z + Math.sin(a) * 1.627;
    const y = 4.607 + .251 * Math.sin(3 * a);
    const bottom: Vec3 = [u, y - .216, d];
    const top: Vec3 = [x + 1.197 * Math.cos(a + .321), y + .206, z + 1.832 * Math.sin(a + .321)];
    m.lamp.strut(bottom, top, .083);
    m.warm.strut(bottom, [x + .78 * Math.cos(a - .45), 4.05 - .152 * Math.sin(3 * a), z + 1.42 * Math.sin(a - .45)], .065);
    if (j % 5 === 0) m.bronze.strut(top, [top[0], 8.231, top[2]], .022);
  }
}

export function lobby(k: Kit) {
  const { m, box } = k;
  archScreen(k);
  starCeiling(k);
  for (const s of signs) {
    colouredWindow(k, localFace(s * 13.859, 15.976, s * pi / 2), s > 0);
    liftHall(k, s * portal);
    turnstiles(k, s);
    // Service return behind the two lobbies, out of the visitor route.
    box(m.white, s * 13.691, 4.209, 3.995, .38, 8.05, 16.21);
  }
  // The covered passage turns west beyond the amber window. Its ceiling
  // and side walls line up with the hotel opening at Z = 4.75 to 9.75.
  box(m.white, 19.632, 4.211, 10.028, 11.714, 8.038, .557);
  box(m.marble, -22.071, 2.352, 4.566, 16.394, 4.612, .368);
  box(m.marble, -25.756, 2.36, 10.079, 8.988, 4.591, .658);
  box(m.white, -15.48, 2.356, 10.038, 3.198, 4.515, .576);
  box(m.white, -19.632, 6.216, 10.028, 11.714, 4.015, .557);
  for (const x of [-21.248, -17.079]) {
    box(m.gold, x, 2.209, 10.37, .143, 4.062, .155);
    box(m.lamp, x, 2.214, 10.459, .061, 3.786, .024);
  }
  box(m.linen, -22.007, 4.319, 7.247, 16.52, .218, 5.11);
  for (const x of [-15.9, -18.15, -20.4, -22.65, -24.9, -26.917, -29.15]) box(m.lamp, x, 4.184, 7.256, .084, .069, 4.399);
  box(m.marble, -25.542, 4.222, 20.004, .429, 8.04, 19.66);
  gallery(k);
  reception(k);
}
