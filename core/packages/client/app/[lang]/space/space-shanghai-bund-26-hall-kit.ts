import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, front, localFace, removeCollinearCaps, type Lot, type Plan } from './space-shanghai-block';
import { type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';

export const pi = Math.PI;
export const sides = [-1, 1] as const;
export const storey = 5.6;
export const half = 7.64;
export const stairHead = 7.8;
export const rear = 14.14;
export type Hall = ReturnType<typeof hallKit>;
export type Frame = Hall['room'];
export type Finish = THREE.Material;

export function hallKit(lots: Lot, material: MaterialFactory, font: Font, name = 'Yangtze Hall at Bund 26') {
  const site = block(name, [-1294.1, 1270.2], lots, material);
  const { g, finish } = site;
  // Use precisely the same chord as yangtzeKit, including the short leg of
  // the frontage that the point 3 jog would otherwise omit. +Z faces the
  // river. Ground level is the top of the original 65 mm stone threshold.
  const [, , se, , ne] = site.outline(177931019);
  const face = front(ne, se);
  const coat = (role: Parameters<typeof regentFinish>[1], label: string, color: number,
    rough = .58, metal = .025, light = .32) =>
    regentFinish(finish(label, color, metal, rough, light), role);
  const m = {
    plaster: coat('solid', 'Warm lime plaster', 0xf8f1e3),
    ivory: coat('solid', 'Ivory mouldings', 0xfffaf1, .39),
    stone: coat('calacatta', 'Pearl marble', 0xe5d7c0, .37),
    onyx: coat('jade', 'Fluted green marble', 0x53746b, .29),
    oak: coat('oak', 'Parquet', 0xb28761, .43),
    walnut: coat('walnut', 'Oiled walnut', 0x72472f, .37),
    dark: coat('walnut', 'Stained mouldings', 0x402b24, .36),
    iron: coat('solid', 'Blackened iron', 0x242a2a, .37, .33, .2),
    cast: coat('metal', 'Bronzed casings', 0x79604b, .38, .47, .23),
    brass: coat('metal', 'Brushed brass', 0xd2a364, .27, .55, .37),
    nickel: coat('metal', 'Pewter', 0xbcbfc3, .27, .52),
    linen: coat('linen', 'Pleated linen', 0xe4d7be, .8),
    teal: coat('velvet', 'Bottle green', 0x286359, .69),
    red: coat('velvet', 'Oxblood', 0x8f3839, .66),
    weave: coat('rug', 'Hand knotted rug', 0x976449, .84),
    china: coat('solid', 'Porcelain', 0xf9f6ea, .22),
    blue: coat('solid', 'Cobalt slip', 0x2f5273, .22),
    green: coat('solid', 'Bank enamel', 0x008578, .32),
    leaf: coat('solid', 'Foliage', 0x47643c, .61),
    light: coat('shade', 'Opaline glass', 0xffdda6, .49, .05, .81),
    screen: coat('solid', 'LCD backlight', 0xbfe7e2, .28, .045, .73),
    glass: regentGlass(finish('Clear glazing', 0xc5dada, .12, .142, .001)),
  };
  const lights: Source[] = [];

  // Only rigid transforms here. Curved forms keep their original smooth
  // normals, and every finished material remains a direct child of the site.
  function frame(x: number, level: number, z: number, heading: number) {
    const f = localFace(x, z, heading);
    const point = (u: number, y: number, v: number): Vec3 => f(u, level + y, v);
    const at = (u: number, y: number, v: number, turn = 0) =>
      frame(...point(u, y, v), heading + turn);
    const glow = (u: number, y: number, v: number, power: number) => {
      const p = point(u, y, v);
      lights.push({ x: p[0], y: p[1], z: p[2], power });
    };
    function add(mat: Finish, geo: THREE.BufferGeometry, u = 0, y = 0, v = 0) {
      if (mat !== m.glass) {
        const uv = geo.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setXY(i, 1, 0);
      }
      g.add(geo.rotateY(-heading), mat, point(u, y, v));
    }
    function box(mat: Finish, u: number, y: number, v: number, w: number, h: number, d: number) {
      add(mat, new THREE.BoxGeometry(w, h, d), u, y, v);
    }
    function rod(mat: Finish, a: Vec3, b: Vec3, w: number, round = false, d = w) {
      const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
      const axis = end.clone().sub(start), len = axis.length();
      const geo = round ? new THREE.CylinderGeometry(w / 2, w / 2, len, 8)
        : new THREE.BoxGeometry(w, len, d);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
      add(mat, geo, ...start.lerp(end, .5).toArray());
    }
    function turn(mat: Finish, u: number, y: number, v: number, profile: Plan, n = 16) {
      add(mat, new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), n), u, y, v);
    }
    function disc(mat: Finish, u: number, y: number, v: number, r: number, h: number,
      n = 16, top = r, upright = false) {
      const geo = new THREE.CylinderGeometry(top, r, h, n);
      if (upright) geo.rotateX(pi / 2);
      add(mat, geo, u, y, v);
    }
    function ball(mat: Finish, u: number, y: number, v: number, rx: number, ry = rx, rz = rx, segments = 10) {
      add(mat, new THREE.SphereGeometry(1, segments, Math.max(4, segments / 2)).scale(rx, ry, rz), u, y, v);
    }
    function sheet(mat: Finish, u: number, y: number, v: number, w: number, h: number, tilt = 0, pitch = Infinity) {
      const geo = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w / pitch)), Math.max(1, Math.ceil(h / pitch)));
      add(mat, geo.rotateX(tilt), u, y, v);
    }
    function mould(mat: Finish, shape: Plan, back: number, thick = 0, holes: Plan[] = []) {
      const path = (points: Plan) => points.map(([a, b]) => new THREE.Vector2(a, b));
      const outline = new THREE.Shape(path(shape));
      outline.holes = holes.map(cut => new THREE.Path(path(cut)));
      const geo = thick ? new THREE.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false })
        : new THREE.ShapeGeometry(outline);
      if (geo instanceof THREE.ExtrudeGeometry) removeCollinearCaps(geo);
      add(mat, geo, 0, 0, back);
    }
    function text(mat: Finish, label: string, u: number, y: number, v: number, width: number, height: number) {
      for (const c of label) if (!font.data.glyphs[c]) throw Error('Missing Bund 26 glyph ' + c);
      const tidy = (path: THREE.Path) => {
        const p = path.getPoints(2);
        if (p[0].distanceToSquared(p[p.length - 1]) < 1e-10) p.pop();
        return p.filter((b, i) => {
          const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
          return Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) > 1e-8;
        });
      };
      const geo = new THREE.ShapeGeometry(font.generateShapes(label, 1).map(shape => {
        const outline = new THREE.Shape(tidy(shape));
        outline.holes = shape.holes.map(h => new THREE.Path(tidy(h)));
        return outline;
      }), 2);
      geo.computeBoundingBox();
      const span = geo.boundingBox!.getSize(new THREE.Vector3());
      add(mat, geo.center().scale(width / span.x, height / span.y, 1), u, y, v);
    }
    return { point, at, add, box, rod, turn, disc, ball, sheet, mould, text, glow };
  }

  const room = frame(...face(0, .275), Math.atan2(ne[1] - se[1], ne[0] - se[0]));
  function complete() {
    const group = site.group();
    bakeInterior(group, lights);
    return group;
  }
  return { room, m, coat, complete };
}
