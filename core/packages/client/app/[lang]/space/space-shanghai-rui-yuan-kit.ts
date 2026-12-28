import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import { logoLight } from './space-shanghai-super-cladding';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI, sides = [-1, 1] as const;
export const grade = .21, podium = 8.4, pitch = 3.1, penthouse = podium + 30 * pitch;
export const top = 112, suiteIndex = 27, suite = podium + suiteIndex * pitch;
export type Paint = THREE.Material;
export type Kit = ReturnType<typeof ruiYuanKit>;
export const height = (i: number) => i <= 30 ? podium + pitch * i : penthouse + (top - penthouse) * (i - 30) / 3;

// OSM 369819131 has a long straight garden front. Keep the slightly
// asymmetric twin service cores behind it. All dimensions below are metres
// along and perpendicular to this frontage, before baking its yaw.
export function ruiYuanKit(lots: Lot, material: MaterialFactory) {
  const site = block('Rui Yuan Apartments', [720, 1277], lots, material);
  const { g, finish } = site;
  const plan = site.outline(369819131);
  const [a, b] = [plan[0], plan[plan.length - 1]];
  const yaw = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const m = {
    peach: finish('salmon render', 0xd99983, .016, .81, .046),
    shadow: finish('terracotta reveals', 0xae6d5d, .02, .81, .038),
    cream: finish('balcony fascia', 0xeddecb, .045, .53, .056),
    stone: exteriorFinish(finish('red granite plinth', 0x825147, .084, .45, .068), 'cladding'),
    granite: heritageFinish(finish('sandstone paving', 0xaba391, .046, .65, .064), 'paving'),
    aluminium: finish('anodised silver', 0xbcbeb8, .55, .266, .112),
    bronze: finish('bronze frames', 0x413732, .38, .35, .096),
    brass: finish('polished brass', 0xc79451, .55, .24, .284),
    louvre: exteriorFinish(finish('roof louvres', 0x354152, .32, .44, .037), 'louvre'),
    window: curtain(finish('apartment windows', 0x637c88, .21, .25, .001), 'apartment'),
    glass: architecturalGlass(finish('smoked balcony rails', 0x67887e, .2, .17, .006)),
    clear: regentGlass(finish('clear windows', 0xb4cacc, .12, .093, .001)),
    letters: logoLight(finish('roof letters', 0xf3f3ea, .23, .32, .014)),
    lamp: regentFinish(finish('opal shades', 0xffe4b6, .014, .36, 1.13), 'shade'),
    plaster: regentFinish(finish('warm plaster', 0xf5ede0, .018, .74, .458), 'solid'),
    oak: regentFinish(finish('honey oak', 0xc18e60, .082, .465, .347), 'oak'),
    wood: heritageFinish(finish('mahogany', 0x6c3b2a, .087, .37, .267), 'wood'),
    dark: regentFinish(finish('ink stone', 0x322c2b, .128, .217, .229), 'soot'),
    marble: regentFinish(finish('beige marble', 0xe1c9a7, .094, .312, .397), 'calacatta'),
    red: regentFinish(finish('claret carpet', 0x9b2537, .024, .857, .423), 'cloth'),
    linen: regentFinish(finish('ivory satin', 0xfff7e9, .009, .762, .506), 'bed'),
    cloth: regentFinish(finish('sand upholstery', 0xcbb799, .012, .829, .415), 'linen'),
    blue: regentFinish(finish('slate velvet', 0x607178, .036, .741, .38), 'velvet'),
    lawn: bedding(finish('lawn and new shoots', 0x72954a, .017, .89, .091)),
    hedge: bedding(finish('clipped box', 0x426731, .014, .853, .123)),
    leaves: plantMaterial(finish('garden canopy', 0x87a05e, .013, .877, .076)),
  };

  const parts = new Map<Paint, Members>();
  function batch(mat: Paint) {
    let p = parts.get(mat);
    if (!p) { p = new Members(g, mat); parts.set(mat, p); }
    return p;
  }
  // The two UV coordinates on window sheets are pane and floor addresses.
  // Clamping them to the unit square would light the entire building at once.
  function pane(mat: Paint, face: Face, l: number, r: number, y0: number, y1: number,
    d = 0, col = 0, floor = 0, panes = 1, rows = 1) {
    batch(mat).quad(face(r, y0, d), face(r, y1, d), face(l, y1, d), face(l, y0, d),
      col, floor, col + panes, floor + rows);
  }
  function box(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number,
    bevel = 0, turn = 0, rake = 0) {
    if (bevel || turn || rake) {
      // A half-thickness roundover would weld the central strip to a line.
      const radius = Math.min(bevel, .43 * Math.min(w,h,d));
      const geo = bevel ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d);
      if (rake) geo.rotateX(rake);
      if (turn) geo.rotateY(-turn);
      g.add(geo, mat, [x, y, z]);
      return;
    }
    const p = batch(mat);
    const l=x-w/2, r=x+w/2, t=y+h/2, b=y-h/2, f=z+d/2, k=z-d/2;
    const A: Vec3=[l,b,f], B: Vec3=[r,b,f], C: Vec3=[r,t,f], D: Vec3=[l,t,f];
    const E: Vec3=[l,b,k], F: Vec3=[r,b,k], G: Vec3=[r,t,k], H: Vec3=[l,t,k];
    p.quad(B,C,D,A); p.quad(E,H,G,F);
    p.quad(F,G,C,B); p.quad(A,D,H,E);
    p.quad(D,C,G,H); p.quad(E,F,B,A);
  }
  function disc(mat: Paint, x: number, y: number, z: number, radius: number, h: number,
    bottom = radius, count = 14) {
    g.add(new THREE.CylinderGeometry(radius, bottom, h, count), mat, [x, y, z]);
  }
  function oval(mat: Paint, x: number, y: number, z: number, rx: number, ry: number, rz: number,
    count = 10, turn = 0) {
    const geo = new THREE.SphereGeometry(1, count, Math.max(4, Math.floor(count / 2)));
    g.add(geo.scale(rx, ry, rz).rotateY(-turn), mat, [x,y,z]);
  }
  function slab(mat: Paint, points: Plan, y: number, h: number, holes?: Plan[]) {
    g.extrude({ points, holes }, y, h, mat);
  }
  function beam(mat: Paint, a: Vec3, b: Vec3, w: number, depth = w, count = 4) {
    batch(mat).strut(a, b, w, count, depth);
  }
  function finishGroup() {
    for (const p of parts.values()) p.flush();
    const result = site.group();
    for (const child of result.children as THREE.Mesh<THREE.BufferGeometry, Paint>[]) {
      const { geometry, material } = child;
      if (material !== m.clear && material.userData.spaceShaderKey?.startsWith('bund-regent-')) {
        const { position, normal, uv } = geometry.attributes;
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), z = position.getZ(i), y = position.getY(i);
          const upper = y > suite - 1;
          const above = Math.max(0, y - (upper ? suite : grade));
          const floor = Math.min(1, above * 4);
          const up = Math.max(0, normal.getY(i));
          const light = upper ? Math.max(0, -z-3)/5 : Math.max(0, z-1)/7;
          uv.setXY(i, .73 + .117*floor + .11*up, .063 + .096*floor + .075*up
            + .091*Math.min(1,light) + (Math.abs(x)<6 && !upper ? .048 : 0));
        }
      }
      geometry.rotateY(-yaw);
    }
    return result;
  }
  return { g, m, box, disc, oval, slab, batch, pane, beam, finishGroup };
}

export const point3 = ([x,z]: Point, y: number): Vec3 => [x,y,z];
