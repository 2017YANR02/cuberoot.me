import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, corners, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

// Metres in the Longwen Road frame. The F1 slab is centred on the two
// lift banks. The mapped contour includes both low-rise wings.
export const anchor: Point = [-4117.54, 10223.1];
export const cmgWay = 865171639;
export const street = .21, lobby = .32, deck = 7.81;
export const floor = (n: number) => n === 1 ? lobby : n === 2 ? deck : 13.54 + (n - 3) * 4.43;
export const research = floor(14), panorama = floor(27), roof = floor(32), crown = street + 150;
export const ends = [-1, 1] as const;
export const half = 27.6, northZ = -16.5, wingX = 3.6;
// Aperture of the folded south-east bay tapers to zero at the change
// of floor plate. Keep the break points in the glazing and floor plans.
export function plate(n: number): Plan {
  const low = Math.max(0, (14 - n) / 11), high = Math.max(0, (n - 14) / 18);
  const z = 20.19 - 1.98 * high;
  return [
    [-half, northZ], [half, northZ], [half, -3.37],
    [half + 3.1 * low, z + .92 * low], [wingX, z + 4.28 * low],
    [wingX, z], [-half, z],
  ];
}

export function fillet(x: number, z: number, w: number, d: number, r: number, n = 4): Plan {
  const pts: Plan = [];
  for (let i = 0; i < 4; i++) {
    const u = x + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r);
    const v = z + (i < 2 ? 1 : -1) * (d / 2 - r);
    for (let j = 0; j <= n; j++) {
      const a = (i + j / n) * Math.PI * .5;
      pts.push([u + r * Math.cos(a), v + r * Math.sin(a)]);
    }
  }
  return pts;
}

export function cmgKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('CMG Shanghai International Media Port F1', anchor, lots, material);
  const { g, finish } = site;
  const ring = site.outline(cmgWay);
  const [p, q] = ring;
  const yaw = Math.atan2(p[1] - q[1], q[0] - p[0]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const outline: Plan = ring.map(([x, z]) => [c * x - s * z, s * x + c * z]);
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    blue: batch(curtain(finish('Blue vision glass', 0x41657d, .374, .19), 'laminate')),
    shop: batch(curtain(finish('Retail glazing', 0x375b64, .293, .201), 'entrance')),
    clear: batch(regentGlass(finish('Vision panels', 0xa2c6ce, .128, .147))),
    glass: batch(architecturalGlass(finish('Structural glass', 0x568f97, .163, .176))),
    alu: batch(exteriorFinish(finish('Clear anodised fins', 0xbfc7cb, .372, .3, .121), 'aluminium')),
    edge: batch(finish('Champagne trims', 0xd8c9ad, .42, .305, .184)),
    steel: batch(finish('Brushed stainless', 0x9da6a8, .527, .265, .263)),
    ink: batch(finish('Powder coated frames', 0x232e38, .21, .378, .089)),
    vent: batch(exteriorFinish(finish('Plant screens', 0x46525d, .22, .364, .044), 'louvre')),
    paving: batch(exteriorFinish(finish('Granite pavers', 0xa3a5a7, .034, .61, .094), 'square')),
    stone: batch(exteriorFinish(finish('Silvery stone', 0xd3cbbf, .05, .554, .16), 'cladding')),
    walnut: batch(regentFinish(finish('Oak soffits', 0xc39568, .047, .46, .224), 'oak')),
    ivory: batch(finish('Porcelain panels', 0xebe9df, .042, .495, .316)),
    floor: batch(exteriorFinish(finish('Polished cream marble', 0xe7d7b9, .117, .237, .251), 'marble')),
    grey: batch(regentFinish(finish('Grey marble', 0xb8afa4, .16, .241, .207), 'calacatta')),
    rug: batch(regentFinish(finish('Woven graphite', 0x67707f, .031, .887, .17), 'rug')),
    navy: batch(regentFinish(finish('Indigo pile', 0x153d86, .016, .83, .232), 'cloth')),
    red: batch(finish('Signal red', 0xd72f2d, .093, .337, .394)),
    gold: batch(finish('Apricot', 0xf2a83f, .041, .46, .402)),
    lamp: batch(regentFinish(finish('Diffuser', 0xffebc8, .043, .35, 1.76), 'shade')),
    cool: batch(finish('Opal panels', 0xdbeaff, .052, .377, .903)),
    line: batch(outlineLight(finish('Vertical LEDs', 0x84bbff, .135, .333, .809))),
    dusk: batch(outlineLight(finish('Sunset LEDs', 0xf49886, .14, .384, .672))),
    leaf: batch(finish('Laurel', 0x386846, .017, .722, .115)),
    bud: batch(finish('Spring leaves', 0x8aa64f, .022, .72, .174)),
  };
  for (const mat of [m.line, m.dusk, m.leaf, m.bud]) mat.material.side = THREE.DoubleSide;
  for (const mat of [m.line, m.dusk]) mat.material.opacity = .69;

  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
    const u = Math.cos(a) * w / 2, v = Math.sin(a) * w / 2;
    const du = -Math.sin(a) * d / 2, dv = Math.cos(a) * d / 2;
    const side = (dir: number): Vec3[] => {
      const Y = y + dir * h / 2;
      return [[x-u-du,Y,z-v-dv],[x+u-du,Y,z+v-dv],[x+u+du,Y,z+v+dv],[x-u+du,Y,z-v+dv]];
    };
    const b = side(-1), t = side(1);
    mat.quad(b[0], b[1], b[2], b[3], 0, 0, d, w);
    mat.quad(t[3], t[2], t[1], t[0], 0, 0, d, w);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      mat.quad(b[i], t[i], t[j], b[j], 0, 0, i % 2 ? d : w, h);
    }
  }
  function slab(mat: Members, pts: Plan, top: number, thickness: number) {
    g.extrude({ points: pts }, top - thickness, thickness, mat.material);
  }
  function drum(mat: Members, x: number, y: number, z: number, r: number, h: number, n = 12, foot = r) {
    g.add(new THREE.CylinderGeometry(r, foot, h, n), mat.material, [x,y,z]);
  }
  function sheet(mat: Members, a: Point, b: Point, bottom: number, top: number, bays = 1, row = 0) {
    mat.quad([a[0],bottom,a[1]], [a[0],top,a[1]], [b[0],top,b[1]], [b[0],bottom,b[1]],
      0, row, bays, row + 1);
  }
  function sign(mat: Members, face: Face, text: string, at: Vec3, w: number, h: number, depth = .019) {
    wordmark(g, face, font, text, at, w, h, mat.material, { depth, weight: 0, curveSegments: h < .296 ? 2 : 3, spacing: .044 });
  }
  function inlay(mat: Members, text: string, at: Vec3, w: number, h: number) {
    // Carpet weaving lies flat. Simplify the outline in type space,
    // before a sub-centimetre curve is translated to a high floor.
    const contour = (path: THREE.Path) => {
      const pts: Plan = path.getPoints(3).map(p => [p.x,p.y]);
      const first = pts[0], last = pts[pts.length-1];
      if (Math.hypot(first[0]-last[0],first[1]-last[1])<1e-6) pts.pop();
      return corners(pts).map(([x,z])=>new THREE.Vector2(x,z));
    };
    const shapes = font.generateShapes(text,1).map(path=>{
      const outer=new THREE.Shape(contour(path));
      outer.holes=path.holes.map(hole=>new THREE.Path(contour(hole)));
      return outer;
    });
    const geo = new THREE.ShapeGeometry(shapes);
    geo.center();
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.scale(w/size.x,h/size.y,1);
    geo.rotateX(-Math.PI/2).rotateY(-Math.PI/2);
    g.add(geo, mat.material, at);
  }
  function plane(x: number, z: number, angle: number) {
    const f = localFace(x, z, angle);
    const piece = (mat: Members, u: number, y: number, v: number, w: number, h: number, d: number, turn = 0) =>
      box(mat, ...f(u,y,v), w,h,d,angle + turn);
    return { f, piece };
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  }
  return { g, m, outline, box, slab, drum, sheet, sign, inlay, plane, group };
}
export type Cmg = ReturnType<typeof cmgKit>;
