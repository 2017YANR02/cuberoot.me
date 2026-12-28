import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, onFace, panel, removeCollinearCaps,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const wings = [-1, 1];
export const bays = [-6.28, -2.49, 0, 2.49, 6.28];
export const piers = [-8.52, -4.14, 4.14, 8.52];
export const groundJoints = [.45, .723, 1.271, 1.519, 2.039, 2.291, 2.806, 3.039, 3.556, 3.814, 4.279, 4.551, 5.173, 5.435];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Mat = THREE.Material;
export type House = ReturnType<typeof yangtzeKit>;

export const rect = (x: number, width: number, lo: number, hi: number): Plan =>
  [[x - width / 2, lo], [x + width / 2, lo], [x + width / 2, hi], [x - width / 2, hi]];
export const oval = (x: number, y: number, a: number, b = a, n = 16): Plan =>
  range(n).map(i => [x + a * Math.cos(2 * Math.PI * i / n), y + b * Math.sin(2 * Math.PI * i / n)]);
export function arc(x: number, y: number, r: number, angle = Math.PI / 2, steps = 20): Plan {
  return range(steps + 1).map(i => {
    const t = angle * (2 * i / steps - 1);
    return [x + r * Math.sin(t), y + r * Math.cos(t)];
  });
}
export function arch(x: number, sill: number, spring: number, r: number): Plan {
  return [[x - r, sill], ...arc(x, spring, r), [x + r, sill]];
}

export function yangtzeKit(lots: Lot, material: MaterialFactory, font: Font) {
  // OSM places a node part way across the frontage. Edges 2 and 3 together
  // span the two portals and three banking hall windows. The small jog at
  // the node is only 35 mm. Both side walls retain their different lengths.
  const { g, group, finish, outline } = block('Yangtze Insurance Building', [-1294.1, 1270.2], lots, material);
  const [nw, sw, se, , ne] = outline(177931019);
  const f = front(ne, se);
  const half = length(se, ne) / 2;
  const returns = [[se, sw], [sw, nw], [nw, ne]].map(([a, b]) => ({ face: front(a, b), span: length(a, b) }));
  // The Bund pavement is 21 cm above the district datum used by block().
  g.group.position.y = -.44;
  const coat = (role: Parameters<typeof heritageFinish>[1], name: string, color: number,
    metal = .034, roughness = .83, illumination = .05) =>
    heritageFinish(finish(name, color, metal, roughness, illumination), role);
  const m = {
    ashlar: coat('ashlar', 'fine ashlar', 0xd0cdc7, .024, .89, .042),
    stone: coat('granite', 'hammered granite', 0xc5c0b8, .018, .94, .038),
    trim: coat('trim', 'chisel marks', 0xd7d2c9, .028, .82, .064),
    high: coat('trim', 'raised carving', 0xe4dfd5, .038, .79, .103),
    pilaster: coat('column', 'pilasters and Ionic shafts', 0xd7cfc0, .031, .81, .094),
    shade: coat('granite', 'recessed panels', 0x9e9991, .028, .9, .032),
    lime: coat('ashlar', 'alley masonry', 0xaca79f, .017, .89, .021),
    joint: finish('shadow joints', 0x514b42, .032, .91, .026),
    iron: finish('wrought iron', 0x282a2c, .48, .423, .06),
    frame: coat('bronze', 'casement frames', 0x423e37, .32, .46, .065),
    patina: coat('bronze', 'aged bronze', 0x686759, .32, .58, .098),
    relief: coat('bronze', 'door castings', 0x9a8e72, .386, .423, .124),
    gold: finish('brass lettering', 0xe6c890, .49, .37, .35),
    zinc: coat('slate', 'zinc roof', 0x67716f, .185, .61, .042),
    lead: finish('gutters and flashings', 0x596264, .389, .49, .068),
    cladding: coat('granite', 'dormer cheeks', 0x919c9d, .191, .571, .123),
    panes: [
      coat('window', 'dark casements', 0x30404a, .18, .266, .019),
      coat('window', 'reflected river', 0x465967, .17, .292, .04),
      coat('window', 'drawn blinds', 0x748184, .105, .391, .211),
    ],
    hall: coat('display', 'banking hall', 0x293b39, .16, .28, .242),
    white: finish('channel letters', 0xf3f1e9, .18, .38, 1.87),
    green: finish('ear of wheat', 0x008c80, .038, .591, 2.14),
    light: finish('lantern glass', 0xffda9f, .06, .29, 2.05),
    leaves: finish('leaves', 0x3f603b, .04, .83, .083),
    red: finish('blossoms', 0xb13642, .028, .844, .097),
  };
  // The shared facade material reads a sconce position in metres from UV.
  // Reversing the vertical coordinate aims the recessed uplights upwards.
  type Lamp = [height: number, verticalScale: number, horizontalScale: number];
  function illuminate(geo: THREE.BufferGeometry, [height, vertical, horizontal]: Lamp) {
    const { position, normal, uv } = geo.attributes;
    for (let i = 0; i < uv.count; i++) {
      if (normal.getZ(i) > .99)
        uv.setXY(i, 256 + position.getX(i) * horizontal, 256 + (position.getY(i) - height) * vertical);
    }
  }
  function box(facade: Face, x: number, y: number, z: number, w: number, h: number, d: number,
    mat: Mat, lamp?: Lamp) {
    if (!lamp) return panel(g, facade, [w, h, d], [x, y, z], mat);
    const geo = new THREE.BoxGeometry(w, h, d).translate(0, y, 0);
    illuminate(geo, lamp);
    onFace(g, facade, geo.translate(x, 0, z), mat);
  }
  const rod = (facade: Face, a: Vec3, b: Vec3, size: number, mat: Mat, depth = size) =>
    g.beam(facade(...a), facade(...b), size, mat, depth);
  const lathe = (facade: Face, x: number, z: number, profile: Plan, mat: Mat, steps = 12) =>
    g.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), steps), mat, facade(x, 0, z));
  function slab(facade: Face, edges: Plan, back: number, out: number, mat: Mat, holes: Plan[] = [],
    miter = 0, lamp?: Lamp) {
    const v = ([x, y]: Point) => new THREE.Vector2(x, y);
    const shape = new THREE.Shape(edges.map(v));
    for (const cut of holes) shape.holes.push(new THREE.Path(cut.map(v)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: out - back, bevelEnabled: false });
    removeCollinearCaps(geo);
    if (lamp) illuminate(geo, lamp);
    if (miter) {
      const p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        if (Math.abs(x) > miter - .001 && p.getZ(i) < .001)
          p.setX(i, x - Math.sign(x) * (out - back) * 1.107);
      }
    }
    onFace(g, facade, geo.translate(0, 0, back), mat);
  }

  // Rounded ribs sit inside the stone at both edges. A curved, tapered blade
  // has a softer return than a bevel on a straight extruded silhouette.
  function carve(path: Plan, z: number, width: number, lift: number, mat: Mat, taper = false) {
    const samples = path.length > 3 ? path : [0, .2, .51, .82, 1].map((t): Point => {
      const point = (i: number) => (1 - t) ** 2 * path[0][i] +
        2 * t * (1 - t) * path[1][i] + t * t * path[2][i];
      return [point(0), point(1)];
    });
    const xyz: number[] = [], uv: number[] = [], indices: number[] = [];
    samples.forEach(([x, y], i) => {
      const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
      const t = i / (samples.length - 1);
      // A volute tightens towards its eye. Keep both edges inside its
      // local radius of curvature, including the very last section.
      const j = Math.max(1, Math.min(samples.length - 2, i));
      const p = samples[j - 1], q = samples[j], r = samples[j + 1];
      const area2 = Math.abs((p[0] - q[0]) * (r[1] - q[1]) - (p[1] - q[1]) * (r[0] - q[0]));
      const maxWidth = .626 * length(p, q) * length(q, r) * length(p, r) / Math.max(1e-9, area2);
      const scale = Math.min(taper ? .081 + .919 * Math.sin(Math.PI * t) ** .635 : 1, maxWidth / width);
      const k = scale * width / (2 * length(a, b));
      const u = k * (a[1] - b[1]), v = k * (b[0] - a[0]);
      for (let j = 0; j <= 4; j++) {
        const angle = j * Math.PI / 4, across = Math.cos(angle);
        xyz.push(...f(x + u * across, y + v * across, z + scale * lift * Math.sin(angle)));
        uv.push(t, j / 4);
        const p = i * 5 + j;
        if (i && j) indices.push(p - 6, p - 5, p - 1, p - 1, p - 5, p);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    g.add(geo, mat);
  }

  // Small, inlaid plaque text has no extrusion or bevel. Preserve the
  // advance of each glyph, including spaces in the Roman inscription.
  function inlay(text: string, x: number, y: number, out: number, w: number, h: number, mat: Mat) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w / size.x, h / size.y, 1);
    onFace(g, f, geo.translate(x, y, out), mat);
  }
  // The open coin and divided wheat ear recur in relief on the bronze
  // plaque and in illuminated channel sections above the colonnade.
  function bankSeal(x: number, y: number, back: number, r: number) {
    const rim = (scale: number): Plan => arc(x, y, scale * r, Math.PI - .318, r < .1 ? 16 : 36)
      .map(([u, v]) => [u, 2 * y - v]);
    slab(f, [...rim(1), ...rim(.769).reverse()], back, back + .34 * r, m.green);
    for (const s of wings) {
      const stem = (path: Plan) => path.map(([u, v]): Point => [x + s * r * u, y + r * v]);
      slab(f, stem([[.021, .058], [.348, .058], [.348, .955], [.193, .955], [.193, .355], [.021, .355]]),
        back + .006 * r, back + .36 * r, m.green);
      slab(f, stem([[.021, -.859], [.139, -.859], [.139, -.282], [.357, -.282], [.357, -.006], [.021, -.006]]),
        back + .014 * r, back + .365 * r, m.green);
    }
    box(f, x, y + .705 * r, back + .177 * r, .266 * r, .576 * r, .35 * r, m.green);
  }
  return { g, group, finish, font, f, half, returns, nw, sw, ne, se, m, box, rod, lathe, slab, carve, inlay, bankSeal };
}
