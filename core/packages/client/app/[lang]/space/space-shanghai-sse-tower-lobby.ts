import * as THREE from 'three';
import { east, level, north, pi, sides, south, west, type Exchange } from './space-shanghai-sse-tower-kit';

const floor = level[0];

export function exchangeLobby(k: Exchange) {
  const { g, m, box, pane, rect, sign, drum } = k;
  // Two recessed galleries sit above the low central lobby. Tall glazing
  // at the outer edge leaves the escalators visible across the drop-off.
  box(m.white, 0, 9.062, 4.07, 61.61, .264, 29.62);
  box(m.stone, 0, 12.997, 4.866, 61.59, 7.805, 25.76);
  for (const d of sides) {
    const f = d < 0 ? east : west;
    const depth = 14.8 + 4.07 * d;
    for (const y of [9.113, 13.103]) {
      pane(m.band, f, 0, y + 1.984, depth - .353, 61.54, 3.97, 34, 1, d * 47, 3 + +(y > 10));
      rect(m.strut, f, 0, y, depth, 61.64, .46, .754);
      rect(m.trim, f, 0, y + .317, depth + .096, 61.64, .164, .463);
      rect(m.light, f, 0, y - .238, depth + .173, 61.34, .045, .156);
    }
    for (let j = -8; j <= 8; j++) rect(m.strut, f, 3.615 * j, 13.108, depth - .143, .145, 8.043, .553);
    for (const x of [-21, -10.5, 0, 10.5, 21]) drum(m.white, x, 8.764, d < 0 ? -12.11 : 23.74, .392, 16.823, .392, 16);
    // The side lobbies have a lower ceiling below the check-in balcony.
    const inside = d < 0 ? south : north;
    box(m.tile, 31.21 * d, 2.795, .177, .89, 4.837, 33.13);
    for (const u of [-10.06, -6.87, 6.87, 10.06]) {
      rect(m.dark, inside, u, 1.766, -30.712, 2.697, 2.79, .293);
      for (const s of sides) rect(m.trim, inside, u + .532 * s, 1.69, -30.53, 1.052, 2.42, .098);
      rect(m.black, inside, u, 3.304, -30.678, .571, .271, .217);
      rect(m.amber, inside, u, 3.3, -30.551, .13, .074, .073);
      rect(m.brass, inside, u + 1.404, 1.67, -30.705, .143, .443, .147);
    }
    rect(m.wood, inside, 0, 2.557, -30.587, 8.61, 4.213, .394);
    rect(m.dark, inside, 0, 2.366, -30.377, 4.112, 1.83, .158);
    sign(m.brass, inside, d < 0 ? '北塔' : '南塔', [0, 2.561, -30.256], 1.375, .54);
    sign(m.light, inside, d < 0 ? 'NORTH TOWER' : 'SOUTH TOWER', [0, 2.021, -30.256], 2.31, .175);
    for (const z of [-16.04, 16.35]) {
      box(m.stone, d * 31.069, 4.688, z, 1.056, 8.661, .61);
      box(m.light, d * 27.724, 5.063, z * .585, .439, .088, 10.082);
    }
  }

  // Polished granite with the paired dark inlays seen in the foyer.
  for (let row = -3; row <= 5; row++) for (let col = -5; col <= 5; col++) {
    const x = 4.24 * col + 2.12, z = 4.24 * row;
    for (const d of sides) g.add(new THREE.PlaneGeometry(.264, .264).rotateX(-pi / 2), m.dark,
      [x + .137 * d, floor + .006, z + .137 * d]);
  }
  for (let i = -12; i <= 12; i++) g.add(new THREE.PlaneGeometry(.011, 34.86).rotateX(-pi / 2), m.trim,
    [2.12 * i, floor + .003, 1.52]);
  for (let i = -7; i <= 8; i++) g.add(new THREE.PlaneGeometry(50.88, .011).rotateX(-pi / 2), m.trim,
    [0, floor + .004, 2.12 * i]);
  box(m.crimson, 0, floor + .013, -14.158, 22.858, .026, 1.881);
  for (const d of sides) {
    box(m.crimson, 14.96 * d, floor + .016, 2.35, 3.43, .031, 3.56);
    for (const x of [6.35, 16.66, 23.49]) {
      drum(m.white, x * d, 4.632, -3.19, .448, 8.689, .448, 18);
      drum(m.trim, x * d, .605, -3.19, .471, .238, .471, 18);
    }
  }
  // Broad honey-coloured diffuser and aluminium rails. The aisle and
  // polished columns remain clear of lights below head height.
  box(m.dark, 0, 8.821, -7.09, 47.84, .253, 6.903);
  box(m.honey, 0, 8.691, -7.09, 47.6, .129, 6.67);
  for (let i = -14; i <= 14; i++) box(m.trim, 1.646 * i, 8.582, -7.1, .073, .173, 6.687);
  for (let i = -3; i <= 3; i++) box(m.trim, 0, 8.594, -7.1 + 1.046 * i, 47.57, .118, .054);
  for (const z of [-2.155, 5.32, 12.771, 17.265]) {
    box(m.trim, 0, 8.895, z, 48.124, .124, .287);
    for (let i = -5; i <= 5; i++) box(m.light, i * 4.272, 8.801, z, 1.897, .108, .203);
  }
  for (const x of [-21, -10.5, 0, 10.5, 21]) {
    box(m.trim, x, 8.874, 7.38, .079, .131, 22.8);
    box(m.dark, x + .294, 8.837, 3.561, .231, .155, 12.673);
  }
  ritualVessel(k);
  reception(k);
}

function ritualVessel({ g, m, box, drum, sign, strip }: Exchange) {
  // The bronze ding photographed between the white columns. Its three
  // cast legs, folded rim, two handles and plant border form one island.
  const z = -3.19;
  box(m.black, 0, .6, z, 2.563, .239, 2.103);
  box(m.wood, 0, .819, z, 2.353, .274, 1.874);
  box(m.brass, 0, .94, z, 2.402, .067, 1.911);
  const shape = [[.06, 1.453], [.414, 1.484], [.746, 1.625], [.847, 1.873],
    [.878, 2.24], [.927, 2.27], [.93, 2.365], [.812, 2.375],
    [.754, 1.924], [.591, 1.714], [.06, 1.622]];
  g.add(new THREE.LatheGeometry(shape.map(([r, h]) => new THREE.Vector2(r, h)), 28), m.bronze, [0, 0, z]);
  for (let j = 0; j < 3; j++) {
    const a = j * 2 * pi / 3 - pi / 2;
    const x = .614 * Math.cos(a), v = .614 * Math.sin(a);
    drum(m.bronze, x, 1.343, z + v, .166, .844, .106, 10);
    drum(m.brass, x, 1.033, z + v, .126, .072, .128, 10);
  }
  for (const d of sides) {
    box(m.bronze, d * .856, 2.818, z, .124, .104, .579);
    for (const t of sides) box(m.bronze, d * .856, 2.557, z + .226 * t, .11, .469, .129);
  }
  for (const h of [1.961, 2.198]) {
    g.add(new THREE.TorusGeometry(h < 2 ? .867 : .888, .019, 4, 26).rotateX(pi / 2), m.brass, [0, h, z]);
  }
  // Keep the cast band clear around the donor's name.
  for (let i = -10; i <= 10; i++) {
    const a = pi * i / 12;
    const diamond = new THREE.OctahedronGeometry(1).scale(.074, .086, .038).rotateY(a);
    g.add(diamond, m.brass, [.866 * Math.sin(a), 2.081, z + .866 * Math.cos(a)]);
  }
  box(m.bronze, 0, 2.075, z - .887, .691, .214, .073);
  const plaque = .933 - z;
  sign(m.brass, east, '中国', [-.15, 2.081, plaque], .277, .126);
  sign(m.brass, east, '华', [.225, 2.081, plaque], .128, .126);
  // The compact signage font lacks the third character of 中国神华.
  // Cast this small seal directly into the plaque.
  for (const [a, b, c, d] of [
    [18, 62, 33, 46], [8, 34, 47, 34], [47, 34, 8, -14], [24, 3, 24, -61], [24, 7, 47, -13],
    [59, 42, 59, -32], [126, 42, 126, -32], [92, 64, 92, -62], [59, 40, 126, 40],
    [59, 7, 126, 7], [59, -25, 126, -25],
  ]) strip(m.brass, east, a / 1000, 2.081 + b / 1000, c / 1000, 2.081 + d / 1000, plaque, .009, .004);
  for (let j = 0; j < 10; j++) {
    const a = j * pi / 5, x = 1.71 * Math.cos(a), v = z + 1.562 * Math.sin(a);
    drum(m.white, x, .712, v, .224, .46, .152, 8);
    for (let i = 0; i < 7; i++) {
      const yaw = a + i * 2 * pi / 7, tilt = .364 + (i % 3) * .366;
      const leaf = new THREE.OctahedronGeometry(1).scale(.119, .298, .052)
        .translate(0, .229, 0).rotateZ(tilt).rotateY(yaw);
      g.add(leaf, i % 3 ? m.green : m.bud, [x, .931, v]);
    }
  }
}

function reception(k: Exchange) {
  const { m, box, sign, drum, g } = k;
  // The reception and waiting bays stay to the sides of the through walk.
  box(m.tile, -13.64, 4.64, 15.26, 15.22, 8.654, .586);
  box(m.wood, -13.64, 3.58, 14.898, 12.77, 4.875, .361);
  box(m.dark, -13.64, 3.664, 14.678, 10.157, 2.51, .159);
  sign(m.brass, east, '上海证券交易所', [13.64, 4.005, -14.569], 6.671, .759);
  sign(m.light, east, 'SHANGHAI STOCK EXCHANGE', [13.64, 3.164, -14.569], 6.445, .372);
  for (const d of sides) {
    box(m.brass, -13.64 + d * 5.912, 3.6, 14.683, .073, 4.876, .192);
    box(m.light, -13.64 + d * 7.03, 4.61, 14.941, .213, 8.434, .144);
  }
  box(m.wood, -13.64, .963, 11.531, 9.97, .969, 1.102);
  box(m.brass, -13.64, .714, 10.952, 9.962, .083, .086);
  box(m.white, -13.64, 1.451, 11.536, 10.149, .143, 1.23);
  for (let i = -1; i < 2; i++) {
    const x = -13.64 + 3.051 * i;
    box(m.dark, x, 1.726, 11.566, .528, .361, .066);
    box(m.trim, x, 1.569, 11.581, .191, .145, .187);
    box(m.crimson, x + .716, 1.551, 11.42, .27, .046, .371);
  }
  box(m.crimson, 14.34, .492, 12.84, 11.8, .024, 7.93);
  for (const d of sides) {
    for (const offset of [-1, 1]) {
      const x = 14.34 + 2.44 * offset, z = 12.84 + d * 1.864;
      box(m.wood, x, .664, z, 3.78, .293, 1.029);
      box(m.tile, x, 1.138, z + d * .43, 3.921, .802, .227);
      for (let j = -1; j <= 1; j++) {
        box(m.rug, x + 1.198 * j, .871, z, 1.164, .217, .828);
      }
      for (const t of sides) box(m.tile, x + t * 1.884, .968, z, .164, .53, 1.063);
      if (d > 0) drum(m.brass, x, .759, 12.84, .194, .55, .293);
      if (d > 0) drum(m.marble, x, 1.043, 12.84, .847, .092, .847, 20);
    }
    for (const [x, z] of [[12.73, -14.341], [21.7, 11.56], [7.21, 30.14]]) {
      drum(m.crimson, x * d, .857, z, .423, .753, .32);
      for (let j = 0; j < 10; j++) {
        const a = 2 * pi * j / 10;
        const leaf = new THREE.OctahedronGeometry(1).scale(.172, .687, .099)
          .rotateZ(.46 + .137 * (j % 4)).rotateY(a);
        g.add(leaf, j % 2 ? m.green : m.bud, [x * d - .327 * Math.cos(a), 1.704, z + .327 * Math.sin(a)]);
      }
    }
  }
}
