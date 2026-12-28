import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const sides = [-1, 1] as const;
export const pi = Math.PI;
export const level = [.48, 5.48, 9.98, 13.93, 17.88, 21.83] as const;
export const grade = .21;
export const east = localFace(0, 0, pi), west = localFace(0, 0, 0);
export const north = localFace(0, 0, pi / 2), south = localFace(0, 0, -pi / 2);
type Mat = THREE.Material;

// The rectangular tower footprint and the curved hall are both parts of
// way/1274074066. Local +X follows Pudong South Road to the SE. The wide
// glazed street entrance is on -Z, the curved west entrance on +Z.
export function exchangeKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Stock Exchange Building', [731.3, 1685.65], lots, material);
  const { g, finish } = site;
  const [, a, b] = site.outline(153273252);
  const bearing = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const arc = site.outline(965047351).map(([x, z]): Point => [x * c + z * s, z * c - x * s]);
  const m = {
    skin: curtain(finish('Cobalt glazing', 0x2d5279, .42, .24, .001), 'laminate'),
    band: curtain(finish('Ribbon windows', 0x47616a, .34, .22, .001), 'bluecap'),
    clear: regentGlass(finish('Clear panels', 0xb8d7db, .12, .14, .001)),
    strut: finish('Silver diagonal', 0xd4d9dc, .34, .38, .18),
    alloy: exteriorFinish(finish('Metal casing', 0xc4c9cc, .32, .39, .144), 'aluminium'),
    trim: finish('Brushed mullions', 0x98a8b1, .55, .37, .146),
    vent: exteriorFinish(finish('Roof screens', 0x667176, .32, .54, .086), 'louvre'),
    dark: finish('Steel reveals', 0x394650, .36, .41, .123),
    black: finish('Black lacquer', 0x181e24, .14, .44, .146),
    stone: exteriorFinish(finish('Light granite', 0xb5b2a8, .055, .67, .109), 'cladding'),
    paving: exteriorFinish(finish('Paving', 0xb3b1ab, .06, .72, .093), 'square'),
    marble: exteriorFinish(finish('Polished marble', 0xaea9a0, .14, .24, .139), 'marble'),
    tile: exteriorFinish(finish('Lift portals', 0x998576, .107, .53, .115), 'porphyry'),
    white: finish('Porcelain', 0xeeeae0, .095, .38, .309),
    oak: finish('Honey veneer', 0xc48f55, .07, .48, .36),
    wood: finish('Sapele', 0x94502b, .064, .45, .28),
    green: finish('Evergreens', 0x3f592e, .018, .82, .095),
    bud: finish('Boxwood', 0x648043, .038, .68, .117),
    bronze: finish('Cast bronze', 0x43615a, .46, .37, .188),
    brass: finish('Polished brass', 0xddaa55, .57, .28, .43),
    crimson: finish('Garnet carpet', 0x952236, .012, .86, .35),
    red: finish('Vermilion silk', 0xea2534, .093, .41, .54),
    rug: finish('Trading floor', 0x949181, .032, .76, .24),
    light: finish('Opal lights', 0xfff5da, .048, .39, 1.22),
    honey: finish('Amber soffit', 0xffc16e, .06, .39, 1.09),
    amber: finish('Amber LEDs', 0xffaf3c, .043, .35, 1.71),
    rose: finish('Red LEDs', 0xff413a, .046, .37, 1.5),
    mint: finish('Green LEDs', 0x40d99a, .045, .39, 1.5),
  };

  function box(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w, h, d], [x, y, z], mat);
  }
  function slab(mat: Mat, points: Plan, y: number, h: number) {
    g.extrude({ points }, y, h, mat);
  }
  function drum(mat: Mat, x: number, y: number, z: number, r: number, h: number, base = r, seg = 12) {
    g.add(new THREE.CylinderGeometry(r, base, h, seg), mat, [x, y, z]);
  }
  function rect(mat: Mat, face: Face, u: number, y: number, v: number, w: number, h: number, d: number) {
    panel(g, face, [w, h, d], [u, y, v], mat);
  }
  function strip(mat: Mat, face: Face, x: number, y: number, u: number, h: number, out: number, w: number, d: number) {
    const geo = new THREE.BoxGeometry(Math.hypot(u - x, h - y), w, d);
    onFace(g, face, geo.rotateZ(Math.atan2(h - y, u - x)).translate((x + u) / 2, (y + h) / 2, out), mat);
  }
  // One UV unit per actual light and storey. A single sheet also keeps
  // the transparent door leaves and the gallery windows free of dark edges.
  function pane(mat: Mat, face: Face, u: number, y: number, v: number, w: number, h: number,
    cols = 1, rows = 1, start = 0, storey = 0) {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, start + uv.getX(i) * cols, storey + uv.getY(i) * rows);
    }
    onFace(g, face, geo.translate(u, y, v), mat);
  }
  function sign(mat: Mat, face: Face, text: string, at: Vec3, width: number, height: number) {
    // Screen-printed faces on the fascia and history panels. Solid,
    // extruded sides on every ink stroke would outnumber the frames.
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!, centre = bb.getCenter(new THREE.Vector3());
    const size = bb.getSize(new THREE.Vector3());
    geo.translate(-centre.x, -centre.y, 0).scale(width / size.x, height / size.y, 1);
    // Some glyph contours have three samples on the same straight edge.
    // Remove only flat caps here, before rotating into the survey frame.
    const p = geo.getAttribute('position'), index = geo.index!, keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
      const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a))
        - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a));
      if (Math.abs(area) > .00000001) keep.push(a, b, c);
    }
    geo.setIndex(keep);
    onFace(g, face, geo.translate(...at), mat);
  }
  function group() {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  }
  return { g, m, arc, box, slab, drum, rect, strip, pane, sign, group };
}

export type Exchange = ReturnType<typeof exchangeKit>;
