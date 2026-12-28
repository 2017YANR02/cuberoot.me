import * as THREE from 'three';
import { localFace, ribbon, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { corner, depth, flat, half, pair, seq, type Kit, type Mat } from './space-bund-yuanming-kit';

// The long ridge set back from the two street gables is visible in DCA's
// east elevation. At the back the clay roof meets grey standing-seam hips
// on either side of a rendered fire wall (AD China, September 2023).
const base = 16.973, ridge = 21.907, run = 9.822, middle = 6.723;

export function tiledRoofs({ g, m, section, box, post }: Kit) {
  const sheet = (pts: Vec3[], mat: Mat) => {
    const pos: number[] = [], uv: number[] = [];
    for (let j = 1; j < pts.length - 1; j++) {
      const a = pts[0], b = pts[j], c = pts[j + 1];
      const up = (b[2] - a[2]) * (c[0] - a[0]) - (c[2] - a[2]) * (b[0] - a[0]);
      for (const p of up > 0 ? [a, b, c] : [a, c, b]) {
        pos.push(...p);
        uv.push(p[0], -p[2]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    g.add(geo, mat);
  };
  const rain = (a: Vec3, b: Vec3) => g.beam(a, b, .081, m.iron, .076);
  const raised = (a: Vec3, b: Vec3) => g.beam(a, b, .035, m.zinc, .047);
  const r = middle + .057;
  for (const t of [0, -depth]) {
    sheet([[-r, base, t], [r, base, t], [r, ridge, -run], [-r, ridge, -run]], m.slate);
  }
  g.beam([-r, ridge, -run], [r, ridge, -run], .178, m.red, .178, true);
  rain([-half, base, -depth], [half, base, -depth]);
  for (const s of pair) {
    const gable = 5.735 * s, top = 20.834;
    const tip: Vec3 = [gable, top, -(top - base) * run / (ridge - base)];
    const peak: Vec3 = [gable, top, -.235];
    const frontCut = flat - Math.abs(gable);
    const verge = top - .854 * frontCut;
    for (const t of pair) {
      const edge = gable + t * frontCut;
      const foot: Vec3 = [edge, verge, -.226];
      const joint: Vec3 = [edge, verge, -(verge - base) * run / (ridge - base)];
      sheet([peak, tip, joint, foot], m.slate);
      g.beam(tip, joint, .069, m.zinc, .084);
      g.beam(joint, foot, .074, m.iron, .079);
      if (t === s) {
        // Beyond the main ridge the lower zinc hip falls away. A vertical
        // cheek under this valley closes the gap to the fire wall.
        const runIn = (Math.abs(edge) - middle + .047) / frontCut;
        const end = joint.map((value, i) => value + (tip[i] - value) * runIn) as Vec3;
        const high = s > 0 ? [end, joint] : [joint, end];
        ribbon(g, high.map(([x, , z]) => [x, base - .072, z]), high, m.lime);
      }
      const wall = localFace(edge, 0, -t * Math.PI / 2);
      section(wall, [[t * .153, base - .357], [t * .153, verge], [(.018 - joint[2]) * t, verge],
        [(.018 - joint[2]) * t, base - .357]], -.209, .214, m.lime);
    }
    g.beam(peak, tip, .161, m.terra, .161, true);
    const f = localFace(s * middle, 0, -s * Math.PI / 2);
    const flank = s * half, join = s * middle;
    const pitch = 1.55, heel = depth - (half - middle);
    const a: Vec3 = [join, base, -depth];
    const b: Vec3 = [flank, base, -depth];
    const c: Vec3 = [flank, base, -corner];
    const d: Vec3 = [s * flat, base, 0];
    const e: Vec3 = [join, base, 0];
    const back: Vec3 = [join, base + pitch, -heel];
    const front: Vec3 = [join, base + pitch, -5.971];
    sheet([a, b, back], m.zinc);
    sheet([b, c, front, back], m.zinc);
    sheet([c, d, front], m.zinc);
    sheet([d, e, front], m.zinc);
    for (const p of [c, d]) rain(p, front);
    rain(b, back);
    rain(b, c);
    const outer = half - middle;
    for (const j of seq(11)) {
      const fraction = (j + .63) / 11.6, x = join + s * outer * fraction;
      const y = base + pitch * (1 - fraction);
      raised([x, base + .007, -depth], [x, y + .007, -heel - fraction * outer]);
      const z = -depth + fraction * outer;
      raised([flank, base + .007, z], [flank - s * fraction * outer, base + pitch * fraction + .007, z]);
    }
    for (const j of seq(22)) {
      const v = -heel + (j + .37) * (heel - corner) / 22;
      const t = Math.min(1, (-v - corner) / (5.971 - corner));
      raised([flank, base + .007, v], [flank - outer * s * t, base + pitch * t + .007, v]);
    }
    // The fire walls rise above the tiles and are not chimney stacks.
    section(f, [[s * depth, base - .21], [s * depth, base + .673], [s * 13.61, 19.942],
      [s * run, 22.173], [s * 5.221, 19.674], [s * 5.221, base - .21]], -.17, .282, m.lime);
    const caps = [[depth + .048, base + .655], [13.61, 19.945], [run, 22.178], [5.174, 19.65]];
    const capLine = (dy: number) => caps.map(([v, h]): Point => [v * s, h + dy]);
    section(f, [...capLine(.086), ...capLine(-.086).reverse()], -.235, .412, m.stone);
    box(f, s * run, 20.096, .116, .524, 1.002, .048, m.iron);
    for (const i of seq(9)) box(f, s * run, 19.689 + i * .101, .147, .531, .035, .051, m.zinc);
    section(f, [[s * 6.182, 18.861], [s * 7.845, 19.281],
      [s * 7.845, 19.541], [s * 6.182, 19.121]], .103, .033, m.iron);
    for (const i of seq(4)) {
      const y = 18.893 + i * .061;
      g.beam(f(s * 6.182, y, .14), f(s * 7.845, y + .42, .14), .024, m.zinc);
    }
    post(f, s * 12.488, 18.701, .564, .147, .587, m.zinc);
    post(f, s * 12.488, 19.031, .564, .192, .091, m.iron);
  }
}
