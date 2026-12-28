import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { endFace, firstBay, flank, lobbyFloor, pi, pitch, sides, type IndigoKit } from './space-shanghai-south-indigo-kit';

// The OSM rectangle is the tower alone. The lower annex projects towards
// Shiliupu, staying inside the diagonal pavement of Zhongshan East 2nd Rd.
export function indigoArrival(k: IndigoKit) {
  const { g, m, box, slab, rect, pane, rod, drum, emblem, sign } = k;
  const floor = lobbyFloor;
  const drive: Plan = [
    [-54, -16.5], [-43, -18.3], [-24, -17.5], [21.7, -14.7], [22.4, 17.6],
    [-18, 16.1], [-42, 13.87], [-54, 11.3],
  ];
  slab(m.paving, drive, -.045, floor + .024);
  // The closed service wing starts behind the lobby and lifts.
  box(m.dark, 2.335, 4.815, 0, 32.23, 9.35, 23.28);
  box(m.buff, -11.01, 7.13, -.625, 59.96, 4.67, 25.87);
  box(m.stone, -2.87, 9.374, -.17, 43.24, .27, 25.29);
  function podiumWindows(face: Face, width: number, count: number, y: number, height: number, id: number) {
    pane(m.blue, face, 0, y, 0, width, height, id, 1, count);
    for (let i = 0; i <= count; i++)
      rect(m.dark, face, (i / count - .5) * width, y, .022, .082, height + .052, .135);
    for (const s of sides) rect(m.steel, face, 0, y + s * height / 2, .016, width + .084, .105, .214);
  }
  for (const dir of sides) {
    const depth = dir < 0 ? 13.56 : 12.31;
    const lower = flank(dir, 2.63, depth - .22);
    podiumWindows(lower, 32.58, 16, 2.51, 3.87, dir > 0 ? 16 : 38);
    rect(m.stone, lower, 0, .37, -.184, 32.55, .45, .66);
    rect(m.dark, lower, 0, 4.609, -.26, 32.62, .366, .814);
    podiumWindows(flank(dir, -2.36, depth + .037), 42.49, 21, 7.063, 3.74, dir > 0 ? 59 : 84);
    box(m.stone, 18.62, 2.486, dir * (depth - .67), .72, 4.688, 1.47);
    box(m.buff, -14.23, 2.49, dir * (depth - .64), .858, 4.688, 1.387);
    box(m.dark, -11.125, 4.758, dir * (depth + .01), 59.94, .23, .247);
  }
  podiumWindows(localFace(18.983, -.633, -pi / 2), 25.3, 13, 7.062, 3.744, 106);
  podiumWindows(localFace(18.622, -.628, -pi / 2), 23.69, 12, 2.494, 3.86, 120);
  box(m.stone, 18.658, .385, -.63, .54, .47, 24.17);
  box(m.stone, 18.694, 4.575, -.62, .544, .526, 24.12);

  // Three steps in plan across the glass box above the porte cochere.
  const upper = firstBay + 4 * pitch;
  const n = -28.4;
  const glassPlan: Plan = [
    [n, -11.36], [-18.26, -11.36], [-18.26, 11.36], [n, 11.36],
    [n, 4.44], [n - 1.076, 4.44], [n - 1.076, -4.44], [n, -4.44],
  ];
  for (let i = 0; i < glassPlan.length; i++) {
    if (i === 1) continue;
    const a = glassPlan[i], b = glassPlan[(i + 1) % glassPlan.length];
    const span = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const face = localFace((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], a[0] - b[0]));
    const bays = Math.max(1, Math.round(span / 1.87));
    const split = 9.49 + (upper - 9.49) / 3;
    pane(m.gallery, face, 0, (split + 9.37) / 2, -.019, span, split - 9.37, 135 + 8 * i, 0, bays);
    pane(m.blue, face, 0, (upper + split) / 2, -.019, span, upper - split, 135 + 8 * i, 1, bays, 2);
    for (let j = 0; j < bays; j++) {
      rect(m.steel, face, span * (j / bays - .5), (upper + 10.48) / 2, .019, .082, upper - 8.32, .121);
    }
    for (let j = 0; j <= 3; j++) {
      const y = 9.49 + j * (upper - 9.49) / 3;
      rect(m.dark, face, 0, y, .025, span + .053, i % 2 ? .242 : .231, .166);
      pane(m.blueLamp, face, 0, y + .054, .134, span - .013, .124);
    }
    pane(m.clear, face, 0, upper + .575, .048, span, 1.05);
    rect(m.dark, face, 0, upper + 1.09, .031, span, i % 2 ? .07 : .062, .136);
  }
  slab(m.steel, glassPlan, upper - .168, .199);
  box(m.stone, -18.171, firstBay + pitch * 2, 0, .418, pitch * 4 + .025, 24.529);
  for (const dir of sides) {
    box(m.buff, -31.35, 2.51, dir < 0 ? -13.09 : 11.81, 19.253, 4.588, .91);
    box(m.dark, -31.31, 4.542, dir < 0 ? -13.555 : 12.301, 19.42, .079, .1);
    box(m.buff, -18.188, 2.52, dir < 0 ? -13.08 : 11.80, 7.41, 4.6, .933);
  }

  // Suspended canopy. The outside row of ties carries the laminated outer
  // lip. The two columns and slate sign are beside the open path.
  box(m.buff, -38.27, 7.177, -.62, 5.845, 4.795, 26.126);
  box(m.dark, -39.535, 4.718, -.631, 3.565, .203, 26.165);
  box(m.stone, -38.11, 2.478, -9, 5.882, 4.535, 8.183);
  box(m.brick, -37.38, 2.409, 8.09, .731, 4.415, 7.854);
  for (const z of [-3.945, 5.95, 11.199]) {
    box(m.buff, -40.348, 2.381, z, .931, 4.653, .964);
    box(m.dark, -40.35, .407, z, 1.001, .391, 1.031);
  }
  box(m.dark, -42.13, 4.512, -.531, 2.244, .172, 25.125);
  box(m.trim, -42.051, 4.429, -.545, 2.157, .087, 24.941);
  g.add(new THREE.PlaneGeometry(1.965, 25.08).rotateX(-pi / 2), m.clear, [-44.217, 4.544, -.531]);
  box(m.steel, -45.246, 4.56, -.532, .135, .222, 25.337);
  box(m.blueLamp, -45.318, 4.564, -.54, .039, .071, 25.193);
  for (const s of sides) box(m.steel, -44.223, 4.526, -.531 + s * 12.541, 1.989, .175, .113);
  for (let i = 0; i <= 9; i++) {
    const z = -12.244 + i * 2.59;
    rod(m.steel, [-41.13, 7.895, z], [-44.799, 4.602, z], .067, true);
    box(m.steel, -44.214, 4.526, z, 2.035, .173, .089);
    box(m.dark, -42.12, 4.377, z, 2.135, .035, .046);
    if (i < 9) {
      drum(m.dark, -42.67, 4.217, z + 1.275, .088, .382);
      drum(m.lamp, -42.67, 4.02, z + 1.275, .063, .021);
    }
  }
  for (const y of [4.786, 9.536]) box(m.trim, -41.207, y, -.642, .146, .113, 26.16);
  const front = endFace(-1, 40.636);
  rect(m.dark, front, 0, 10.629, -.14, 24.078, 2.249, 1.206);
  for (let j = 0; j < 12; j++) rect(m.steel, front, 0, 9.721 + j * .165, .461, 23.95, .047, .093);
  for (let i = 0; i <= 16; i++) rect(m.buff, front, (i - 8) * 1.483, 10.639, .489, .078, 2.123, .117);
  rect(m.dark, front, 7.247, 10.713, .565, 7.36, 2.198, .124);
  emblem(front, 4.718, 10.841, .652, 1.69);
  sign(front, 'hotel', [6.504, 11.354, .634], 2.391, .513);
  sign(front, 'INDIGO', [7.949, 10.682, .64], 5.237, .704);
  sign(front, '上海外滩英迪格酒店', [8.16, 9.99, .641], 4.814, .308);
  const street = endFace(-1, 37.763);
  emblem(street, 6.85, 2.198, .044, 1.25);
  sign(street, 'hotel', [8.171, 2.535, .035], 1.68, .388);
  sign(street, 'INDIGO', [9.057, 2.052, .034], 3.394, .472);
  sign(endFace(-1, 41.072), '585', [-8.31, 2.608, .025], 1.38, .54, m.gold);

  for (const [i, z] of [-9.4, -7, -4.6].entries()) {
    drum(m.steel, -37.26, 13.303, z, .038, 7.581, .069, 8);
    drum(m.gold, -37.26, 17.114, z, .062, .071);
    const edge: Plan = [];
    for (let j = 0; j <= 10; j++) edge.push([-37.26 + .164 * j, z + .088 * Math.sin(j * .91 + i)]);
    const other: Plan = edge.slice().reverse().map(([x, v]) => [x, v + .016]);
    slab([m.linen, m.vermilion, m.jade][i], [...edge, ...other], 15.792, 1.022);
  }
  // Parasols at the edge of the lower roof, behind the flagpoles.
  for (const [x, z] of [[-33.82, -11.379], [-30.56, -11.385], [-31.421, 8.841]]) {
    drum(m.dark, x, 9.532, z, .228, .151, .316, 8);
    drum(m.steel, x, 10.916, z, .031, 2.693, .037, 8);
    drum(m.oak, x, 10.254, z, .623, .067, .628, 10);
    drum(m.linen, x, 11.932, z, .12, .588, 1.503, 8);
    drum(m.linen, x, 12.216, z, .062, .146, .419, 8);
  }

  // Two planted islands leave the turning area under the canopy clear.
  for (const [x, z, w, d] of [[-47.23, -10.18, 5.66, 5.4], [-43.13, 9.46, 5.85, 4.415], [-30, -15.27, 14, 2]]) {
    box(m.buff, x, .374, z, w, .326, d);
    box(m.dark, x, .505, z, w - .245, .121, d - .22);
    for (let i = 0; i < 17; i++) {
      const a = x + Math.sin(i * 2.48) * (w / 2 - .84);
      const b = z + Math.cos(i * 4.31) * (d / 2 - .794);
      const h = (.489 + .317 * (1 + Math.sin(i * 7.66))) * (z > 0 ? .6 : 1);
      const bush = new THREE.DodecahedronGeometry(1).scale(.764, h, .722).rotateY(i);
      g.add(bush, i % 4 === 2 ? m.fern : m.green, [a, .541 + h * .57, b]);
    }
  }
}
