import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import type { Vec3 } from './space-state';

export const directions = [-1, 1];
export const grade = .225;
export const axisPitch = 5.07;
export const sideBay = 10.27;
export const eastOrder = 6.65;
export const roofY = 32.2;
export const signSill = 25.39;
export const crownSill = 28.94;
export const sideSill = 8.76;
export type Mat = THREE.Material;
export type Kit = ReturnType<typeof bankKit>;
export type FaceKit = ReturnType<typeof elevation>;

export function bankKit(lots: Lot, material: MaterialFactory, font: Font) {
  // One continuous river elevation. The node between corners 2 and 4 is the
  // centre of the entrance, not the north end of a half-width building.
  const way = 177993356;
  const points = lots.get('way/' + way)!.points;
  const south = points[2], north = points[4];
  const origin = between(south, north, .5);
  const half = length(south, north) / 2;
  const { g, finish, group, outline } = block('Yokohama Specie Bank', origin, lots, material);
  const azimuth = Math.atan2(north[1] - south[1], north[0] - south[0]);
  const face = localFace(0, 0, azimuth);
  const plan = outline(way);
  plan.splice(3, 1);
  const coat = (name: string, color: number, metal: number, rough: number, light: number,
    role: Parameters<typeof heritageFinish>[1]) => heritageFinish(finish(name, color, metal, rough, light), role);
  const m = {
    stone: coat('light jointed granite', 0xc9c1b3, .029, .82, .077, 'ashlar'),
    rough: coat('bush hammered base', 0xbeb7ad, .033, .89, .039, 'granite'),
    carved: coat('cut mouldings', 0xdacfb9, .035, .77, .109, 'trim'),
    ash: coat('weathered shadow courses', 0x9c9489, .036, .83, .048, 'trim'),
    shaft: coat('smooth Ionic drums', 0xd3c7b2, .035, .72, .096, 'column'),
    returnWall: coat('court masonry', 0xb7b1a5, .026, .85, .031, 'ashlar'),
    vault: finish('recesses', 0x3d3934, .045, .88, .035),
    alloy: coat('cast bronze ornament', 0x594e42, .48, .48, .056, 'bronze'),
    iron: coat('graphite joinery', 0x2a2929, .49, .45, .032, 'bronze'),
    edge: coat('rubbed bronze highlights', 0x83735f, .52, .37, .058, 'bronze'),
    reveal: finish('deep bronze backplates', 0x211f1e, .36, .49, .021),
    glass: [
      coat('shadow panes', 0x22272a, .127, .37, .018, 'window'),
      coat('sky panes', 0x50616b, .187, .291, .064, 'window'),
      coat('pale drawn blinds', 0x777975, .113, .354, .085, 'window'),
      coat('lit offices', 0x625b50, .149, .337, .37, 'window'),
    ],
    inner: coat('inner door glass', 0x302923, .19, .404, .252, 'display'),
    teak: coat('teak door frames', 0x574135, .081, .496, .041, 'wood'),
    brass: finish('brass house number', 0xd2a253, .533, .417, .22),
    white: finish('ivory inlays', 0xf0ead8, .191, .474, .32),
    green: finish('exchange plaque enamel', 0x346556, .155, .446, .14),
    // Dark, face-lit channel letters read white at night. Their red T-shaped
    // strokes and underline have a separate enamel and illumination strength.
    sign: finish('channel letters', 0x363941, .253, .387, 27.4),
    red: finish('red channel emblem', 0xb51b28, .244, .382, 2.13),
    lamp: finish('opal globe lamps', 0xffedc9, .031, .28, 2.98),
    light: finish('concealed warm strips', 0xe4ce9f, .081, .445, 1.46),
    roof: coat('metal roof decks', 0x747978, .244, .698, .034, 'slate'),
  };
  return { g, group, finish, font, half, plan, face, m, ...elevation(g, face) };
}

// A single coordinate system for the six elevations and the projecting
// oriels. U goes to the viewer's right, positive depth comes out of the wall.
export function elevation(g: CityGeometry, f: Face) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], m);
  const span = (x: number, w: number, bottom: number, top: number, back: number, face: number, m: Mat) =>
    box(x, (bottom + top) / 2, (back + face) / 2, w, top - bottom, face - back, m);
  const bar = (a: Vec3, b: Vec3, r: number, m: Mat) => g.beam(f(...a), f(...b), r, m);
  // Planar raised wire. Expand the centreline into a continuous ribbon at
  // each bend rather than making a stack of overlapping cuboids.
  const wire = (path: Plan, z: number, gauge: number, depth: number, m: Mat) => {
    const edge = (sign: number) => path.map(([x,y],i):Point => {
      const p=path[Math.max(i-1,0)], q=path[Math.min(i+1,path.length-1)];
      const scale=sign*gauge*.5/length(p,q);
      return [x+(q[1]-p[1])*scale,y-(q[0]-p[0])*scale];
    });
    carve([...edge(1),...edge(-1).reverse()],z,depth,m);
  };
  const geom = (geometry: THREE.BufferGeometry, m: Mat) => onFace(g, f, geometry, m);
  const shape = (points: Plan) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const relief = (path: THREE.Shape, z: number, depth: number, m: Mat) => {
    const geo = new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: false, curveSegments: 5 });
    geom(geo.translate(0, 0, z), m);
  };
  const carve = (points: Plan, z: number, depth: number, m: Mat) => relief(shape(points), z, depth, m);
  const pane = (x: number, y: number, z: number, w: number, h: number, m: Mat) =>
    geom(new THREE.PlaneGeometry(w, h).translate(x, y, z), m);
  const pointGeo = (geo: THREE.BufferGeometry, x: number, y: number, z: number, m: Mat) => {
    const a = f(0, 0), b = f(1, 0);
    g.add(geo.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])), m, f(x, y, z));
  };
  const medal = (x: number, y: number, z: number, rx: number, ry: number, depth: number, m: Mat, n = 16) =>
    pointGeo(new THREE.CylinderGeometry(1, 1, depth, n).rotateX(Math.PI / 2).scale(rx, ry, 1), x, y, z, m);
  const bead = (x: number, y: number, z: number, rx: number, ry: number, rz: number, m: Mat, n = 10) =>
    pointGeo(new THREE.SphereGeometry(1, n, Math.max(4, n / 2)).scale(rx, ry, rz), x, y, z, m);
  const ring = (x: number, y: number, z: number, rx: number, ry: number, thick: number, depth: number,
    m: Mat, n = 20) => {
    const loop = (r: number) => Array.from({ length: n }, (_, i): Point => {
      const a = 2 * Math.PI * i / n;
      return [x + Math.cos(a) * (rx - r), y + Math.sin(a) * (ry - r)];
    });
    const path = shape(loop(0));
    path.holes.push(shape(loop(thick).reverse()));
    relief(path, z, depth, m);
  };
  const lathe = (x: number, z: number, profile: Plan, m: Mat, n = 24) => {
    const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n);
    g.add(geo, m, f(x, 0, z));
  };
  const rim = (x: number, y: number, z: number, w: number, h: number, thick: number, depth: number, m: Mat) => {
    const loop = (d: number) => shape([
      [x - w / 2 + d, y - h / 2 + d], [x + w / 2 - d, y - h / 2 + d],
      [x + w / 2 - d, y + h / 2 - d], [x - w / 2 + d, y + h / 2 - d],
    ]);
    const path = loop(0);
    path.holes.push(loop(thick));
    relief(path, z, depth, m);
  };
  return { f, box, span, bar, wire, carve, relief, pane, pointGeo, medal, bead, ring, lathe, rim };
}
