import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, localFace, offsetPoint, onFace, panel, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { masonry } from './space-shanghai-masonry';

export type Mat = THREE.Material;
export const signs = [-1, 1];
export const series = (n: number) => Array.from({ length: n }, (_, i) => i);

// Lester, Johnson & Morriss's 54 × 150 ft river and street elevations are
// shorter than the OSM footprint. Keep both bearings and centre the east
// façade on its surveyed street line. The north passage contains light wells.
const foot = .3048;
export const half = 27 * foot;
export const length = 150 * foot;
export const roofY = 72 * foot;
export const ridgeY = 23.266;
// The two streets meet on a slope in the survey photos. Use a common
// estimated threshold above the flat shared pavement in the Shanghai scene.
export const landing = 1.76;
export const soffit = 13.39;
export const sideDepth = -.93;
export const porch = -2.73;
export const bays = series(7).map(i => -8.19 - i * 5.285);
export const shafts = [-7.125, -2.54, 2.54, 7.125];
export const relief = (f: Face, x: number, z = 0): Face => (u, y, out = 0) => f(x + u, y, z + out);

// The clear leaves and the legacy castwork use the same hinge line.
export const riverGateWidth = 2.552;
export const riverGateDepth = -.594;
export function riverLeaf(frame: Face, sign: number): Face {
  const hinge = sign * (riverGateWidth / 2 - .063), angle = sign * 1.376;
  const c = Math.cos(angle), s = Math.sin(angle);
  return (x, y, d = 0) => frame(hinge + (x - hinge) * c - (d - riverGateDepth) * s,
    y, riverGateDepth + (x - hinge) * s + (d - riverGateDepth) * c);
}

// Follow the light wells continuously. Square-ended boxes would leave two
// coincident ledges at each of the eight turns along the passage.
export const course = (path: Plan, face: number, back: number) => ({
  points: [
    ...path.map((_, i) => offsetPoint(path, i, face)),
    ...path.map((_, i) => offsetPoint(path, i, back)).reverse(),
  ],
});

export function bankKit(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 1196704496;
  const p = lots.get('way/' + way)!.points;
  const anchor: Point = [(p[2][0] + p[3][0]) / 2, (p[2][1] + p[3][1]) / 2];
  const { g, group, finish, outline } = block('Bank of Taiwan Bund', anchor, lots, material);
  g.group.position.y = -.44;
  const [, sw, se, ne] = outline(way);
  const east = front(ne, se);
  const corner = planPoint(east, -half);
  const bearing = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
  const south = localFace(...corner, bearing);
  const angle = Math.atan2(ne[1] - se[1], ne[0] - se[0]) - bearing;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const depth = -2 * half * sin;
  const run = (z: number, out: number) => -half + (out - z * cos) / sin;
  const sideX = (z: number, out: number) => ((out - z * cos) / sin) * cos - z * sin;
  const edge = (u: number, n: number) => planPoint(south, u, -n);
  const passages: Plan = [
    edge(-5.5, depth), edge(-5.5, 13.54), edge(-15.62, 13.54), edge(-15.62, depth),
    edge(-21.73, depth), edge(-21.73, 14.53), edge(-36.68, 14.53), edge(-36.68, depth),
    edge(-length, depth), edge(-length, 0),
  ];
  // A matched corner mitre at the two unequal street angles, including
  // the offsets of each projecting course and of the recessed attic.
  const deck = (out: number, z = out, inset = .164): Plan => {
    const path = [planPoint(east, run(z, -depth), z), ...passages];
    return [
      planPoint(east, run(z, out), z), planPoint(east, run(z, -depth + inset), z),
      ...passages.slice(0, -1).map((_, i) => offsetPoint(path, i + 1, -inset)),
      edge(-length + inset, -out),
    ];
  };

  const m = {
    wall: heritageFinish(finish('light granite courses', 0xdddeda, .029, .82, .041), 'ashlar'),
    base: heritageFinish(finish('dressed granite dado', 0xbbbdbe, .041, .83, .028), 'ashlar'),
    cut: heritageFinish(finish('carved stone', 0xe4e5df, .043, .7, .062), 'trim'),
    shaft: heritageFinish(finish('granite drums', 0xd9dbda, .035, .8, .034), 'column'),
    recess: heritageFinish(finish('moulding reveals', 0x9f998f, .028, .85, .036), 'granite'),
    marble: heritageFinish(finish('marble surrounds', 0xe5d9c7, .079, .55, .078), 'granite'),
    render: masonry(finish('washed aggregate', 0xb8b6ae, .022, .87, .037)),
    transom: heritageFinish(finish('entry fanlights', 0x715036, .073, .42, .476), 'display'),
    bronze: heritageFinish(finish('cast bronze', 0x4d4339, .45, .43, .087), 'bronze'),
    patina: heritageFinish(finish('lion bronze', 0x515f64, .38, .52, .15), 'bronze'),
    steel: finish('painted window bars', 0x272a2b, .35, .44, .051),
    zinc: finish('zinc and mesh', 0x989d9e, .329, .56, .045),
    sky: heritageFinish(finish('silver casements', 0x526571, .137, .28, .018), 'window'),
    blue: heritageFinish(finish('portico glazing', 0x25343e, .104, .29, .016), 'window'),
    warm: heritageFinish(finish('hall glazing', 0x534d44, .095, .37, .27), 'window'),
    opal: finish('opal roof glass', 0xb0bebd, .16, .39, 1.68),
    gilding: heritageFinish(finish('gilded relief', 0xdfb768, .47, .33, .3), 'bronze'),
    // The charcoal sign faces read white only after the lightboxes switch on.
    ink: finish('illuminated letters', 0x46484b, .21, .35, 29.3),
    red: finish('vermilion enamel', 0xc31b24, .095, .44, 1.17),
    pearl: finish('marking enamel', 0xf5f3ec, .085, .38, 1.92),
    light: finish('warm uplighters', 0xffd296, .042, .33, 4.72),
    wood: heritageFinish(finish('terrace decking', 0x795d4b, .027, .74, .097), 'deck'),
    tile: heritageFinish(finish('terrace paving', 0xbebcb3, .047, .83, .069), 'paving'),
    turf: finish('sedum borders', 0x737e43, .02, .87, .125),
    copper: heritageFinish(finish('copper plaques', 0xcf906a, .31, .46, .18), 'bronze'),
  };

  const box = (f: Face, u: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [u, y, z], mat);
  // Small dentils and flutes bedded in a solid face need no back cap.
  const tooth = (f: Face, u: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) => {
    const block = new THREE.BoxGeometry(w, h, d);
    block.setIndex(Array.from(block.index!.array).slice(0, -6));
    onFace(g, f, block.translate(u, y, z), mat);
  };
  const cylinder = (f: Face, x: number, y: number, z: number, r: number, h: number, mat: Mat, n = 16) =>
    g.add(new THREE.CylinderGeometry(r, r, h, n), mat, f(x, y, z));
  const roundel = (f: Face, x: number, y: number, z: number, r: number, d: number, mat: Mat, n = 24) =>
    onFace(g, f, new THREE.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2).translate(x, y, z), mat);
  const section = (f: Face, profile: Point[], z: number, d: number, mat: Mat) =>
    onFace(g, f, new THREE.ExtrudeGeometry(new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y))),
      { depth: d, bevelEnabled: false }).translate(0, 0, z), mat);

  const sheet = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), mat);
  return { g, font, finish, group, m, east, south, depth, sideX, run, passages, deck, box, tooth, cylinder, roundel, section, sheet };
}
export type Bank = ReturnType<typeof bankKit>;
