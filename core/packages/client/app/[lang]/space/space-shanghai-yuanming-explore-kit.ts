import * as T from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, removeCollinearCaps, type Lot, type Plan, type Point } from './space-shanghai-block';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Same facade frame as space-bund-yuanming. Positive X runs north, positive
// Z points into Yuanmingyuan Road. Elevations here are above the paving.
export const lower = .457, upper = 4.918, soffit = 4.433, ceiling = 8.89;
export const stair = { left: 2.674, right: 5.74, back: -9.37, front: -4.35 };
export const stairVoid: Plan = [[stair.left, stair.back], [stair.left, stair.front],
  [stair.right, stair.front], [stair.right, stair.back]];
export const bay = (2.22 + 9.25) / 2;
export const sideLights = [4.245, 7.018, 9.092, 11.166, 14.022, 17.288];
export const jadeX = 7.78, jadeZ = -15.655;
export const signs = [-1, 1] as const;
export const pi = Math.PI;
export type Brush = T.Material;
export type Atelier = ReturnType<typeof atelier>;
type Role = Parameters<typeof regentFinish>[1];

export function chamfered(w: number, d: number, cut: number, x = 0, z = 0): Plan {
  const a = w / 2, b = d / 2;
  return [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut],
    [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]]
    .map(([u, v]): Point => [x + u, z + v]);
}

export function ellipse(x: number, y: number, rx: number, ry: number, n = 16, angle = 0): Plan {
  const c = Math.cos(angle), s = Math.sin(angle);
  return Array.from({ length: n }, (_, i) => {
    const a = i * pi * 2 / n, u = rx * Math.cos(a), v = ry * Math.sin(a);
    return [x + u * c - v * s, y + u * s + v * c];
  });
}

export function rectangle(x: number, y: number, width: number, height: number): Plan {
  const l = x - width / 2, r = x + width / 2, b = y - height / 2, t = y + height / 2;
  return [[l, b], [r, b], [r, t], [l, t]];
}

export function atelier(lots: Lot, factory: MaterialFactory, font: Font) {
  const site = block('Yuanmingyuan Sea Pavilion', [-1465.102, 1110.578], lots, factory);
  site.g.group.position.y = -.44;
  const tools = studio(site);
  const { add } = tools;
  const surface = (role: Role, name: string, color: number, light: number, rough: number, metal = 0) =>
    regentFinish(site.finish(name, color, metal, rough, light), role);
  const m = {
    plaster: surface('solid', 'Hand rubbed plaster', 0xebd6bc, .44, .81),
    chalk: surface('solid', 'Ivory carved gesso', 0xffefd7, .38, .41),
    marble: surface('calacatta', 'Carved alabaster', 0xf7e8d3, .4, .33),
    floor: surface('mosaic', 'Wheat terrazzo', 0xe8d5b5, .36, .45),
    ink: surface('solid', 'Ink black lacquer', 0x211d20, .21, .32, .17),
    brass: surface('metal', 'Brushed gold', 0xd2a45f, .41, .3, .59),
    walnut: surface('walnut', 'Rosewood mouldings', 0x73412b, .36, .39),
    honey: surface('walnut', 'Honey satinwood', 0xbe7949, .34, .42),
    oak: surface('oak', 'Salon parquet', 0x975337, .31, .39),
    dark: surface('jade', 'Deep nephrite', 0x334838, .34, .26),
    jade: surface('jade', 'Carved spinach jade', 0x748665, .37, .29),
    cloud: surface('calacatta', 'Pale celadon', 0xbac6a1, .39, .27),
    moss: surface('solid', 'Evergreen sprigs', 0x465d34, .28, .71),
    ochre: surface('solid', 'Yellow sprays', 0xf4bd35, .41, .6),
    amber: surface('solid', 'Amber flacons', 0xb27121, .43, .2, .25),
    red: surface('solid', 'Vermilion petals', 0xce423b, .38, .53),
    rose: surface('solid', 'Peach petals', 0xee9c85, .37, .59),
    turquoise: surface('solid', 'Teal enamel', 0x387674, .34, .47),
    burgundy: surface('solid', 'Ox blood enamel', 0x73312b, .34, .33),
    linen: surface('linen', 'Silk embroidery', 0xd2bd93, .34, .77),
    silk: surface('velvet', 'Inky brocade', 0x302c2d, .25, .88),
    glass: tools.m.glass,
    glow: tools.m.glow,
    wick: tools.m.wick,
  };
  // Use single-span rails and trim. Subdivide broad plaster surfaces only,
  // so the existing contact and lamp bake has interior sample positions.
  function box(mat: Brush, x: number, y: number, z: number, w: number, h: number, d: number) {
    const divisions = (v: number) => Math.max(1, Math.ceil(v / 1.15));
    const grid = Math.min(Math.max(w, h), Math.max(h, d), Math.max(d, w)) > .42;
    add(mat, grid ? new T.BoxGeometry(w, h, d, divisions(w), divisions(h), divisions(d))
      : new T.BoxGeometry(w, h, d), x, y, z);
  }
  function outline(points: Plan, holes: Plan[] = []) {
    function path(ring: Plan, cw: boolean) {
      const p = ring.map(([x, y]) => new T.Vector2(x, y));
      return T.ShapeUtils.isClockWise(p) === cw ? p : p.reverse();
    }
    const shape = new T.Shape(path(points, true));
    shape.holes = holes.map(ring => new T.Path(path(ring, false)));
    return shape;
  }
  function plaque(mat: Brush, points: Plan, z: number, depth: number, holes: Plan[] = []) {
    const geo = new T.ExtrudeGeometry(outline(points, holes), { depth, bevelEnabled: false });
    removeCollinearCaps(geo);
    add(mat, geo, 0, 0, z);
  }
  // Thin inlays use the same local XY outline on the floor or ceiling.
  function motif(mat: Brush, points: Plan, at: number, plane: 'front' | 'up' | 'down' = 'front', holes: Plan[] = []) {
    const geo = new T.ShapeGeometry(outline(points, holes));
    if (plane === 'front') add(mat, geo, 0, 0, at);
    else {
      const up = plane === 'up';
      if (up) {
        const p = geo.getAttribute('position');
        for (let i = 0; i < p.count; ++i) p.setY(i, -p.getY(i));
        const index = geo.index!;
        for (let i = 0; i < index.count; i += 3) {
          const a = index.getX(i);
          index.setX(i, index.getX(i + 1));
          index.setX(i + 1, a);
        }
      }
      add(mat, geo.rotateX(up ? -pi / 2 : pi / 2), 0, at, 0);
    }
  }
  function stroke(mat: Brush, points: Vec3[], width: number, depth = width) {
    for (let i = 1; i < points.length; ++i) tools.rod(mat, points[i - 1], points[i], width, depth, false);
  }
  function bead(mat: Brush, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, roll = 0) {
    add(mat, new T.IcosahedronGeometry(1).scale(rx, ry, rz).rotateZ(roll), x, y, z);
  }
  function lettering(mat: Brush, text: string, x: number, y: number, z: number, width: number, height: number) {
    const geometry = new T.ShapeGeometry(font.generateShapes(text, 1), 3);
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox!, size = bounds.getSize(new T.Vector3()), c = bounds.getCenter(new T.Vector3());
    geometry.translate(-c.x, -c.y, 0).scale(width / size.x, height / size.y, 1);
    add(mat, geometry, x, y, z);
  }
  return { ...tools, m, site, softBox: tools.box, box, plaque, motif, bead, stroke, lettering };
}
