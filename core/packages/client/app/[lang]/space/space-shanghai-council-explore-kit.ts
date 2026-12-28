import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { block, Plan, Point } from './space-shanghai-block';

export type Mat = THREE.Material;
export type Interior = ReturnType<typeof shopKit>;

// The original Council elevations were calibrated by the parapet. Furniture,
// new doors and floor levels use metres, not scaled facade units.
export const elevation = 24.2 / 27.549;
export const sill = .6175;
export const floor = .21 + sill * elevation;

// Fit the inner face of the actual skew west wall to the east frame. In this
// plan +X is north along Yuanmingyuan Road and -Z is into the building.
export function shopKit(site: ReturnType<typeof block>, font: Font, angle: number) {
  const k = studio(site);
  const { m, add } = k;
  m.silver = regentFinish(site.finish('Satin steel', 0xcccac6, .64, .235, .335), 'metal');
  m.shale = regentFinish(site.finish('Exposed concrete', 0xb3a995, .022, .79, .38), 'soot');
  m.smoke = regentFinish(site.finish('Honed terrazzo', 0xd6cbb8, .056, .32, .36), 'soot');
  m.wenge = regentFinish(site.finish('Blackened ash', 0x382d28, .017, .47, .29), 'walnut');
  m.walnut = regentFinish(site.finish('Cherry veneer', 0x81553c, .019, .44, .38), 'walnut');
  m.ochre = regentFinish(site.finish('Chestnut glaze', 0xcf8343, .015, .42, .36), 'solid');
  m.tea = regentFinish(site.finish('Roasted tea', 0x924728, .08, .22, .24), 'solid');
  m.olive = regentFinish(site.finish('Spring leaves', 0x809352, .015, .82, .25), 'solid');
  m.ink = regentFinish(site.finish('Steel frames', 0x282627, .28, .4, .22), 'solid');
  m.jade = regentFinish(site.finish('Celadon', 0x92af9b, .12, .22, .36), 'solid');

  const [, , c, d] = site.outline(11636796);
  const cs = Math.cos(angle), sn = Math.sin(angle);
  const inPlan = ([x, z]: Point): Point => [x * cs + z * sn, -x * sn + z * cs];
  const a = inPlan(c), b = inPlan(d);
  const beta = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const rear = (x: number, recess: number) =>
    a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) - recess / Math.cos(beta);
  const mx = (a[0] + b[0]) * .5, mz = (a[1] + b[1]) * .5;
  function courtyard(build: (station: (x: number) => number) => void) {
    k.place(mx, 0, mz, beta, () => build(x => (x - mx) / Math.cos(beta)));
  }

  // Keep fittings and mitres at 12 triangles. Only faces catching broad
  // pools of light need a sampling grid for the shared interior AO pass.
  function trim(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number,
    tilt = 0, roll = 0) {
    const part = new THREE.BoxGeometry(w, h, d);
    if (tilt) part.rotateX(tilt);
    if (roll) part.rotateZ(roll);
    add(mat, part, x, y, z);
  }
  function board(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number,
    pitch = .568) {
    const n = (v: number) => Math.ceil(v / pitch);
    add(mat, new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), x, y, z);
  }
  function discFace(mat: Mat, x: number, y: number, z: number, r: number, length: number, n = 12) {
    add(mat, new THREE.CylinderGeometry(r, r, length, n).rotateX(pi / 2), x, y, z);
  }
  function fillet(mat: Mat, x: number, y: number, z: number,
    width: number, height: number, depth: number, radius: number, n = 4) {
    const profile: Plan = [];
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      const sx = quadrant === 0 || quadrant === 3 ? 1 : -1;
      const sz = quadrant < 2 ? 1 : -1;
      for (let j = 0; j <= n; j++) {
        const a = (quadrant + j / n) * pi / 2;
        profile.push([x + sx * (width / 2 - radius) + radius * Math.cos(a),
          z + sz * (depth / 2 - radius) + radius * Math.sin(a)]);
      }
    }
    k.slab(mat, profile, y - height * .5, height);
  }
  // The raised silkscreen marks use only tested characters in sign-font.
  // Reject tiny cap slivers before converting to local, metre-scale vertices.
  function label(mat: Mat, text: string, x: number, y: number, z: number, w: number, h: number, tilt = 0) {
    const glyph = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    glyph.computeBoundingBox();
    const size = glyph.boundingBox!.getSize(new THREE.Vector3());
    glyph.center().scale(w / size.x, h / size.y, 1);
    const p = glyph.getAttribute('position'), ix = glyph.getIndex()!;
    const triangles: number[] = [];
    for (let j = 0; j < ix.count; j += 3) {
      const a = ix.getX(j), b = ix.getX(j + 1), c = ix.getX(j + 2);
      const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a))
        - (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a));
      if (Math.abs(area) > 2e-8) triangles.push(a, b, c);
    }
    glyph.setIndex(triangles);
    if (tilt) glyph.rotateX(tilt);
    add(mat, glyph, x, y, z);
  }
  // A short articulated spotlight with its actual emitting face below
  // the snoot. The whole light is static and uses the interior UV bake.
  function down(x: number, y: number, z: number, dark = true) {
    const body = dark ? m.ink : m.satin;
    k.disc(body, x, y - .035, z, .022, .076, .022, 1, 8);
    k.disc(body, x, y - .126, z, .062, .142, .062, 1, 9);
    k.disc(m.gold, x, y - .189, z, .064, .009, .064, 1, 9);
    k.disc(m.wick, x, y - .2, z, .051, .008, .051, 1, 9);
  }
  return { ...k, trim, board, fillet, discFace, rear, courtyard, label, down };
}

// Flared crockery with an inner glaze and a visible lip. A separate liquid
// surface sits below the rim so the saucer can be seen from a seated view.
export function teacup(k: Interior, x: number, y: number, z: number, body: Mat, coffee = false) {
  const { m, turn, disc, tube, ball } = k;
  disc(body, x, y + .007, z, .084, .014, .084, 1.055, 12);
  turn(body, x, y + .012, z,
    [[.029, 0], [.031, .009], [.043, .024], [.051, .061], [.047, .062], [.042, .04]], 1, 12);
  disc(coffee ? m.walnut : m.tea, x, y + .064, z, .046, .003, .046, 1, 12);
  if (coffee) {
    tube(body, [[x + .046, y + .062, z], [x + .071, y + .061, z],
      [x + .067, y + .041, z], [x + .044, y + .033, z]], .005, 6);
    for (const sign of both) ball(m.satin, x + sign * .009, y + .0658, z - .004,
      .013, .0008, .018, 6, 0, -.013 * sign);
  }
}

// Rectangular suspension with two sets of anchor bolts. Width follows its
// display case rather than a generic ceiling grid.
export function hangingRail(k: Interior, x: number, top: number, z: number, len: number, y: number) {
  const { m, disc, trim } = k;
  for (const sign of both) {
    const u = x + sign * (len * .5 - .19);
    disc(m.ink, u, top - .019, z, .055, .048);
    disc(m.ink, u, (top + y) / 2, z, .009, top - y, .009, 1, 6);
  }
  trim(m.ink, x, y, z, len, .062, .074);
  trim(m.wick, x, y - .032, z, len - .051, .012, .047);
}
