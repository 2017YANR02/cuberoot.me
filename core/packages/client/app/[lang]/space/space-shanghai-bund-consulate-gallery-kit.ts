import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { both, gallery, pi, workshop, type Frame, type Paint } from './space-shanghai-bund-consulate-hall-kit';

export { both, gallery, pi, type Frame, type Paint };
export type Exhibit = ReturnType<typeof collection>;
export type Palette = Exhibit['m'];

export function collection(lots: Lot, material: MaterialFactory, font: Font) {
  // The cases and all of their contents are a separate, removable installation.
  // The hall supplies the floor, room lighting, stairs, landings and tall windows.
  const site = workshop(lots, material, 'Waitanyuan One porcelain exhibition');
  const { paint } = site;
  const m = {
    ...site.m,
    ink: paint('indigo exhibition plinths', 'silk', 0x193850, .73),
    celadon: paint('celadon panels', 'silk', 0x8faea4, .76),
    silk: paint('pearl display cloth', 'silk', 0xe9dfcd, .77),
    paper: paint('rag paper', 'paper', 0xf7e9cc, .655),
    cobalt: paint('cobalt glaze', 'plaster', 0x123b85, .208),
    relief: paint('unglazed biscuit', 'plaster', 0xfff5dc, .673),
    rose: paint('rose enamel', 'plaster', 0xca6678, .327),
    terra: paint('terracotta slip', 'plaster', 0xb15d38, .617),
    jade: paint('turquoise glaze', 'plaster', 0x43a59a, .231),
    wine: paint('aubergine hanging', 'silk', 0x5b344c, .79),
  };
  m.relief.side = THREE.DoubleSide;
  m.wine.side = THREE.DoubleSide;
  return { room: site.main.at(0, gallery, 0), m, font, finish: site.complete };
}

export function bent(f: Frame, material: Paint, points: Vec3[], radius: number, segments = 8, sides = 5) {
  const curve = new THREE.CatmullRomCurve3(points.map(v => new THREE.Vector3(...v)));
  f.shape(material, new THREE.TubeGeometry(curve, segments, radius, sides, false));
}

export function stamp(f: Frame, mat: Paint, w: number, h: number, n = 12, tilt = 0) {
  f.shape(mat, new THREE.CircleGeometry(1, n).scale(w, h, 1).rotateZ(tilt));
}

// One-sided gold leaf on a solid rail. The supplied sign-font contains all
// characters used by the label set. Shapes are centred by their ink bounds.
export function inscription(f: Frame, font: Font, mat: Paint, text: string, size: number) {
  const geo = new THREE.ShapeGeometry(font.generateShapes(text, size), 3);
  // Some contours include a collinear point along a straight stroke. Remove
  // zero-width ears in the flat letter plane, before the room's baked yaw
  // would round them to different float positions in the two galleries.
  const p = geo.getAttribute('position'), indices = geo.getIndex()!.array;
  const faces: number[] = [];
  for (let k = 0; k < indices.length; k += 3) {
    const i = indices[k], j = indices[k + 1], l = indices[k + 2];
    const ax = p.getX(j) - p.getX(i), ay = p.getY(j) - p.getY(i);
    const bx = p.getX(l) - p.getX(i), by = p.getY(l) - p.getY(i);
    const edge = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by), Math.hypot(ax - bx, ay - by));
    if (Math.abs(ax * by - ay * bx) > edge * .000009) faces.push(i, j, l);
  }
  geo.setIndex(faces);
  geo.computeBoundingBox();
  const center = geo.boundingBox!.getCenter(new THREE.Vector3());
  f.shape(mat, geo.translate(-center.x, -center.y, 0));
}

type Cabinet = {
  width: number, depth: number, bottom: number, top: number, label: string,
  fabric: Paint, quiet?: boolean, tiers?: number,
};

export function casework(f: Frame, { m, font }: Exhibit, cfg: Cabinet) {
  const { width: w, depth: d, bottom: y, top, fabric, label, quiet } = cfg;
  const h = top - y, course = (mat: Paint, mid: number, height: number, offset: number) =>
    f.box(mat, 0, mid, 0, w + offset, height, d + offset);
  course(m.inlay, .046, .092, -.138);
  course(fabric, (y + .014) / 2, y - .164, -.028);
  course(m.brass, .128, .024, -.021);
  course(m.dark, y - .067, .038, .031);
  course(m.gilding, y - .041, .015, .048);
  course(m.silk, y - .017, .034, .016);
  const turns = cfg.tiers ?? 1;
  for (const sign of both) {
    const long = f.at(0, 0, sign * d / 2, sign < 0 ? pi : 0);
    const end = f.at(sign * w / 2, 0, 0, -sign * pi / 2);
    long.face(m.glass, 0, y + h / 2, 0, w, h);
    end.face(m.glass, 0, y + h / 2, 0, d, h);
    for (const t of both) {
      f.box(m.brass, sign * (w - .012) / 2, y + h / 2, t * (d - .012) / 2, .014, h, .014);
    }
    // Bookshelves are deliberately avoided. Fine stepped cut-lines replace
    // the gaps in the upholstered face, aligned to the display modules.
    for (let i = 1; i < turns; i++) {
      long.box(m.brass, w * (i / turns - .5), (y + .032) / 2, -.012, .007, y - .251, .009);
    }
    if (sign === 1 || !quiet) {
      long.box(m.ink, 0, y - .193, 0, .751, .157, .038);
      long.box(m.gilding, 0, y - .275, .013, .737, .007, .027);
      inscription(long.at(0, y - .194, .0203), font, m.gilding, label, .046);
    }
  }
  course(m.ink, top + .034, .068, .036);
  course(m.brass, top + .071, .011, .046);
  course(fabric, top + .109, .067, .019);
  for (const s of both) {
    const offset = s * (d / 2 - .103);
    f.box(m.brass, 0, top - .011, offset, w - .134, .023, .062);
    f.box(m.lamp, 0, top - .022, offset, w - .172, .009, .034);
    for (let i = 0; i < turns; ++i) f.glow(w * ((i + .5) / turns - .5), top - .129, offset);
  }
  const spans = Math.max(1, Math.ceil(w / d));
  for (let i = 0; i < spans; i++) f.at(w * ((i + .5) / spans - .5), 0, 0).shade(.62 * d);
  return f.at(0, y, 0);
}

export function podium(f: Frame, m: Palette, radius: number, height: number, finish = m.celadon) {
  const disc = (mat: Paint, r: number, base: number, h: number) =>
    f.shape(mat, new THREE.CylinderGeometry(r, r, h, 20), 0, base + h / 2, 0);
  disc(m.brass, radius - .007, 0, .013);
  disc(finish, radius, .012, height - .023);
  disc(m.silk, radius + .003, height - .012, .012);
  return f.at(0, height, 0);
}
