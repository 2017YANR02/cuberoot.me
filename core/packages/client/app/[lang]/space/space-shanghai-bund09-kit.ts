import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { block, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

export type Exhibition = ReturnType<typeof exhibition>;
export type Finish = THREE.Material;

// Positions use the centre of the five east bays. Positive x follows the
// windows north, negative z leads into the room. Dimensions are in metres.
export function exhibition(site: ReturnType<typeof block>, font: Font) {
  const k = studio(site);
  const { add, rod, strip } = k;
  const m = {
    ...k.m,
    granite: regentFinish(site.finish('Grey granite', 0xbbb4ab, .04, .54, .34), 'calacatta'),
    blue: regentFinish(site.finish('Prussian blue', 0x14345a, .05, .51, .37), 'solid'),
    sea: regentFinish(site.finish('Estuary blue', 0x6b9eae, .085, .43, .37), 'solid'),
    brick: regentFinish(site.finish('Brick red', 0x98573d, 0, .81, .29), 'solid'),
    clinker: regentFinish(site.finish('Burnt sienna', 0x874b37, 0, .84, .29), 'solid'),
    terracotta: regentFinish(site.finish('Terracotta', 0xb4704f, 0, .84, .31), 'solid'),
    salmon: regentFinish(site.finish('Historical gallery', 0xbc8166, .01, .67, .32), 'solid'),
    teal: regentFinish(site.finish('Hull green', 0x286a56, .055, .38, .32), 'solid'),
    vermilion: regentFinish(site.finish('Vermilion enamel', 0xb03226, .09, .38, .32), 'solid'),
    straw: regentFinish(site.finish('Golden ochre', 0xe5a646, .13, .38, .32), 'solid'),
  };
  // The light map only needs subdivisions on broad surfaces. The small
  // beads, archivolts and miniature ships retain their own silhouette.
  function trim(mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
  }
  function panel(mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number) {
    const steps = (n: number) => Math.max(1, Math.ceil(n / .51));
    add(mat, new THREE.BoxGeometry(w, h, d, steps(w), steps(h), steps(d)), x, y, z);
  }
  function outline(mat: Finish, points: Plan, z: number, w: number, d = w) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      rod(mat, [a[0], a[1], z], [b[0], b[1], z], w, d, false);
    }
  }
  function relief(mat: Finish, points: Plan, depth: number, z: number) {
    const path = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    add(mat, new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: false }), 0, 0, z);
  }
  function rail(mat: Finish, a: Vec3, b: Vec3, diameter = .009) {
    rod(mat, a, b, diameter, diameter, false);
  }
  // A flat inscription is cast into the face of the plaque. Minuscule
  // collinear cap triangles should not survive the export weld.
  function lettering(mat: Finish, text: string, x: number, y: number, z: number, w: number, h: number, tilt = 0) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    geo.center();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.scale(w / size.x, h / size.y, 1);
    const ix = geo.index!.array, p = geo.attributes.position;
    const keep: number[] = [];
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]];
      const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a))
        - (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a));
      if (Math.abs(area) > 5e-9) keep.push(a, b, c);
    }
    geo.setIndex(keep);
    if (tilt) geo.rotateX(tilt);
    add(mat, geo, x, y, z);
  }
  function arch(mat: Finish, x: number, spring: number, z: number, r: number, w: number, d: number, rise = r) {
    const arc = (t: number, rim: number, out: number): Vec3 => [
      x + (r + rim) * Math.cos(pi * t), spring + (rise + rim) * Math.sin(pi * t), z + out,
    ];
    strip(mat, 28, (t, top) => arc(t, top ? 0 : w, d));
    strip(mat, 28, (t, top) => arc(t, top ? w : 0, 0));
    strip(mat, 28, (t, top) => arc(t, w, top ? d : 0));
    strip(mat, 28, (t, top) => arc(t, 0, top ? 0 : d));
  }
  function downlight(x: number, y: number, z: number, r = .074) {
    k.disc(m.bronze, x, y + .009, z, r, .03);
    k.disc(m.glow, x, y - .009, z, r * .765, .008);
  }
  function casework(w: number, d: number, base: number, top: number, body: Finish) {
    trim(m.shale, 0, .056, 0, w - .16, .112, d - .15);
    trim(m.gold, 0, .118, 0, w - .077, .018, d - .075);
    panel(body, 0, (base + .061) / 2, 0, w - .039, base - .18, d - .04);
    trim(m.gold, 0, base - .052, 0, w, .025, d);
    trim(m.wenge, 0, base - .026, 0, w + .014, .029, d + .013);
    trim(m.washed, 0, base - .005, 0, w - .025, .012, d - .025);
    for (const s of both) {
      k.pane(0, (base + top) / 2, s * (d / 2 - .008), w - .014, top - base);
      k.place(s * (w / 2 - .007), 0, 0, s * -pi / 2, () =>
        k.pane(0, (base + top) / 2, 0, d - .017, top - base));
      for (const t of both) {
        trim(m.silver, s * (w / 2 - .006), (base + top) / 2, t * (d / 2 - .007), .009, top - base, .009);
      }
      trim(m.gold, 0, top + .008, s * (d / 2 - .008), w, .017, .017);
      trim(m.gold, s * (w / 2 - .007), top + .008, 0, .015, .017, d - .037);
    }
    k.pane(0, top + .003, 0, w - .021, d - .022, true);
  }
  return { ...k, m, trim, panel, rail, arch, relief, outline, lettering, downlight, casework };
}
