import * as THREE from 'three';
import { between, localFace, panel, planPoint, ribbon, roundedPlan, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { escalator } from './space-shanghai-magnolia-mall-atrium';
import { closed, fillet, pillar, rail, shift, shopGlass, skin, xyz, type Mall } from './space-shanghai-magnolia-mall-kit';
import { LG1, LG2, local, trace, westVoid } from './space-shanghai-magnolia-mall-plan';
import type { Outlines } from './space-shanghai-magnolia-mall-facades';
import type { Vec3 } from './space-state';

const plaza = .18;

// East Daming Road, Lushun Road and East Changzhi Road, ending exactly at
// the shared southwest and northwest paving seams of the W hotel.
export function apronOutline({ eastStreet, westStreet, northWalk, gallery }: Outlines): Plan {
  return [
    ...westStreet,
    ...([[-693.2, 337.6], [-642, 424], [-564, 383], [-483, 336], [-411, 290], [-378, 264],
      [-380, 239], [-431, 125], [-514, 157], [-567, 176.2], [-652, 215]] as Plan).map(local),
    ...gallery.slice(13), ...northWalk.slice(1),
    local([-531.7, 195]), ...eastStreet, local([-508.2, 277.7]), local([-529.7, 268.9]), local([-554.8, 264]),
  ];
}

function lowerGallery(s: Mall) {
  const { g, m } = s;
  // The secondary opening exposes LG2 under the curved cafe counter.
  const curve = trace([
    [-581, 294.4], [-579, 292.7], [-573.3, 297.6], [-566.5, 299.6],
    [-558.4, 299.6], [-556, 302], [-555.6, 308.7], [-559, 311.1],
    [-567.7, 307.2], [-575, 303.1], [-580.1, 298.6],
  ], 3).map(local);
  const landing = localFace(...local([-555.68, 306.17]), .278);
  const oculus = [...curve.slice(19), ...curve.slice(0, 16), planPoint(landing, 0, -1.922)];
  oculus.unshift(planPoint(landing, 0, 1.922));
  const shell = trace([
    [-594, 290], [-581, 282], [-564, 285], [-548, 283], [-530, 292], [-529, 315],
    [-540, 326], [-562, 322], [-578, 314],
  ], 3).map(local);
  g.extrude({ points: shell, holes: [westVoid] }, -1.16, .226, m.porcelain);
  g.extrude({ points: shell, holes: [oculus] }, LG1 - .996, .996, m.floor);
  g.extrude({ points: shell }, LG2 - .24, .24, m.marble);
  rail(s, shift(oculus, .093), LG1);
  for (const lane of [-.96, .96]) {
    escalator(s, LG2, LG1, (u, y, d = 0) => landing(u - 13.2, y, d + lane));
  }
  const back = closed(shell.slice().reverse());
  shopGlass(g, back, LG2, .21, m.boutique, 0, 2);
  fillet(g, back, LG1 - 1.39, LG1 - 1.1, -.056, .3, m.amber);
  const rim = westVoid.slice().reverse();
  fillet(g, rim, -1.16, plaza + .031, -.301, .024, m.aluminium, true);
  skin(g, rim, -1.026, -.954, m.amber, .033);
  for (const i of [5, 9, 13, 17, 21, 25, 29, 34, 38, 42, 45, 49, 55]) {
    const p = shift(closed(westVoid), .684)[i];
    pillar(g, p, LG2, -1.14, .877, m.porcelain);
    for (const y of [LG2, LG1]) pillar(g, p, y, y + .177, .9, m.bronze);
  }
  const lowerLip = oculus.slice().reverse();
  skin(g, lowerLip, LG1 - .952, LG1 - .079, m.porcelain, .02);
  skin(g, lowerLip, LG1 - .91, LG1 - .827, m.amber, .034);
  // Vertical fins lining the dark return under the eastern lip.
  const finWall = shift(westVoid, .079).slice(40, 57).reverse();
  skin(g, finWall, LG1, -.692, m.basalt);
  for (const p of finWall) g.beam(xyz(p, LG1), xyz(p, -.85), .131, m.steel);
  // The glass around the plaza terminates on the two ends of the stair.
  rail(s, shift(westVoid, .135), plaza);
}

function steps({ g, m }: Mall) {
  const [x0, z] = local([-536, 309.63]);
  const run = 10.94, width = 9, count = 30;
  const at = (i: number, d: number, offset = 0): Vec3 => [
    x0 - i * run / count, plaza + i * (LG1 - plaza) / count + offset, z + d,
  ];
  // One folded flight with continuous strip lights
  // under the nosings. Both side cheeks close the space under the steps.
  const flight = (d: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i <= count; i++) {
      const p = at(i, d);
      if (i > 0) out.push([p[0], at(i - 1, d)[1], p[2]]);
      out.push(p);
    }
    return out;
  };
  ribbon(g, flight(width / 2), flight(-width / 2), m.stone);
  skin(g, [[x0, z - width / 2 - .205], [x0, z + width / 2 + .205]], LG1, plaza, m.aluminium);
  for (let i = 1; i <= count; i++) {
    const [x, y] = at(i, 0), d = width / 2 - .037;
    skin(g, [[x - .012, z + d], [x - .012, z - d]], y + .122, y + .159, m.amber);
  }
  for (const sign of [-1, 1]) {
    const d = sign * width / 2;
    // The cheek rises only a stone's thickness past the stair pitch.
    // A horizontal extrusion here would hide the landing from the plaza.
    const edge = (side: number) => [at(0, side, .206), at(count, side, .206)];
    const foot = (p: Vec3[]): Vec3[] => p.map(([x, , z]) => [x, LG1 - .006, z]);
    const a = edge(d), b = edge(d + sign * .205);
    const lowA = foot(a), lowB = foot(b);
    for (const [u, v] of [[a, lowA], [lowB, b], [b, a], [[a[1], b[1]], [lowA[1], lowB[1]]]]) {
      if (sign === 1) ribbon(g, u, v, m.aluminium);
      else ribbon(g, v, u, m.aluminium);
    }
    const line = edge(d + sign * .102);
    const top = [at(0, d + sign * .102, 1.208), at(count, d + sign * .102, 1.208)];
    ribbon(g, line, top, m.clear);
    g.beam(top[0], top[1], .081, m.steel);
    g.beam(line[0], line[1], .085, m.steel);
    for (const i of [0, 1]) g.beam(line[i], top[i], .088, m.steel);
    const p = westVoid[sign === 1 ? 0 : westVoid.length - 1];
    g.beam(top[0], xyz(p, plaza + 1.106), .077, m.steel);
  }
  for (const d of [-1.57, 1.57]) {
    g.beam(at(0, d, .997), at(count, d, .997), .071, m.steel, .071, true);
    for (let j = 0; j <= count; j += 5) g.beam(at(j, d), at(j, d, .997), .064, m.steel);
  }
}

function lobbies(s: Mall) {
  const { g, m } = s;
  const bed = (outline: Plan, height: number) => {
    const edge = trace(outline, 3).map(local);
    g.extrude({ points: edge }, plaza, height, m.basalt);
    skin(g, closed(edge), plaza + .052, plaza + .103, m.amber, .013);
    g.extrude({ points: shift(closed(edge), -.196).slice(0, -1) }, plaza + height - .016, .251, m.leaf);
    for (let i = 0; i < edge.length; i += 3) {
      const p = between(edge[i], edge[(i + 3) % edge.length], .5);
      g.add(new THREE.IcosahedronGeometry(.47).scale(1.51, .76, 1.24),
        i % 2 ? m.hedge : m.leaf, xyz(p, plaza + height + .217));
    }
  };
  bed([[-540.2, 285.7], [-536, 283.2], [-517.7, 288.6], [-516.5, 291.3], [-522.2, 291.8], [-538, 289.1]], .354);
  bed([[-545.2, 325.9], [-544, 321], [-537, 319.6], [-525, 318.2], [-521.3, 321.2],
    [-524.3, 324.9], [-536.8, 325.3]], .413);
  bed([[-497.2, 319.5], [-493.8, 309.4], [-485.3, 300.3], [-481.9, 301.7],
    [-484.3, 312.3], [-491.1, 319.6]], .41);
  // Low granite seats and steel safety posts at the main threshold.
  for (const [x, z] of [[-506, 282], [-478.2, 286.2]]) {
    const f = localFace(...local([x, z]), .214);
    const slab = roundedPlan(f, 3.775, .65, 4.3, 16);
    g.extrude({ points: slab }, plaza, .432, m.stone);
    for (let k = -2; k <= 2; k++) panel(g, f, [5.99, .059, .183], [0, .636, k * .221], m.wood);
  }
  for (const [x, z] of [[-507.9, 279.4], [-505.3, 279.95], [-502.7, 280.5], [-500.1, 281.1],
    [-485.2, 284.3], [-482.6, 284.8], [-480, 285.4], [-477.4, 285.9]]) {
    const p = local([x, z]);
    g.add(new THREE.CylinderGeometry(.138, .15, .855, 10), m.steel, xyz(p, plaza + .428));
    pillar(g, p, .873, .95, .298, m.amber);
  }
}

export function forecourt(s: Mall, p: Outlines) {
  const { g, m } = s;
  const points = apronOutline(p);
  const surface = new THREE.ShapeGeometry(shanghaiShape({ points, holes: [westVoid] })).rotateX(-Math.PI / 2);
  const { position, uv } = surface.attributes;
  for (let k = 0; k < position.count; k++) uv.setXY(k, position.getX(k) / 11, position.getZ(k) / 7.3);
  g.add(surface, m.pavers, [0, plaza, 0]);
  const curb = points.slice(p.westStreet.length - 1, p.westStreet.length + 11);
  skin(g, curb.slice().reverse(), -.423, plaza, m.stone);
  lowerGallery(s);
  steps(s);
  lobbies(s);
}
