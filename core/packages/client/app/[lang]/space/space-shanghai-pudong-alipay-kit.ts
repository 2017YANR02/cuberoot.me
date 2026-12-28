import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, planPoint, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass, architecturalGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bedding } from './space-shanghai-garden';

// Draw facing the long drop-off elevation. Positive x is towards Century
// Avenue and positive z towards Nanquan North Road. All y values in the
// drawings are measured from the top of the three entrance steps.
export const centre: [number, number] = [1284.65, 2162.2];
export const heading = -Math.PI / 2 - .19909;
export const stage = .57;
export const half = 28.92, depth = 21.43;
export const mezz = 5.4, first = 10.8, pitch = 4.5;
export const office = first + pitch * 17; // CVU highest occupied floor, 87.3 m.
export const roof = office + pitch;
export const quarter = Math.PI / 2;
export const both = [-1, 1] as const;
export type Paint = THREE.Material;

export function alipaySite(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Pudong Alipay', centre, lots, material);
  const { g, finish } = site;
  const room = (label: string, color: number, role: Parameters<typeof regentFinish>[1], light = .47, rough = .49) =>
    regentFinish(finish(label, color, .044, rough, light), role);
  const m = {
    skin: curtain(finish('silver blue insulated glass', 0x527389, .41, .15, .001), 'laminate'),
    clear: regentGlass(finish('clear lobby and sky office', 0xadc7d4, .21, .137, .001)),
    azure: architecturalGlass(finish('blue laminated rail', 0x168bd1, .18, .126, .001)),
    louvre: exteriorFinish(finish('screened plant', 0x617581, .35, .46, .078), 'louvre'),
    sill: finish('graphite mullions', 0x35434e, .43, .26, .105),
    blade: finish('inclined aluminium shades', 0xd5dde0, .48, .29, .24),
    edge: finish('cool perimeter light', 0xd7edff, .33, .32, .61),
    metal: finish('stainless fittings', 0xb0babf, .61, .246, .17),
    kerb: exteriorFinish(finish('charcoal forecourt', 0x70777a, .09, .64, .13), 'terrace'),
    granite: room('pale granite', 0xdddcd3, 'calacatta', .52, .25),
    white: room('white panels', 0xf3f4f1, 'solid', .58),
    birch: room('oak stair and worktops', 0xe8b481, 'walnut', .54),
    walnut: room('slatted counter', 0x96532c, 'walnut', .44),
    felt: room('smoke felt', 0x8c989f, 'linen', .51, .77),
    tangerine: room('coral upholstery', 0xf0633d, 'cloth', .55, .7),
    carpet: room('grey floor tiles', 0x77828a, 'rug', .44, .81),
    ink: room('dark fittings', 0x202930, 'soot', .31, .37),
    sea: finish('blue lacquer', 0x075695, .148, .32, .39),
    cyan: finish('blue sign faces', 0x009fec, .113, .25, 1.07),
    opal: finish('opal signs and downlights', 0xfffbf2, .049, .31, 1.68),
    violet: finish('interactive light bands', 0x9876fa, .113, .29, 1.17),
    fern: bedding(finish('shrub beds', 0x548341, .03, .81, .224)),
    jade: finish('forest exhibit', 0x17baa0, .09, .38, .65),
    moss: finish('energy spheres', 0xafdb57, .04, .58, .61),
  };
  m.fern.side = THREE.DoubleSide;
  const batches = new Map<Paint, Members>();
  function batch(paint: Paint) {
    let buffer = batches.get(paint);
    if (!buffer) {
      buffer = new Members(g, paint);
      batches.set(paint, buffer);
    }
    return buffer;
  }
  function frame(x0 = 0, z0 = 0, yaw = heading): Draft {
    const pose = localFace(x0, z0, yaw);
    const at: Face = (x, y, z = 0) => pose(x, y + stage, z);
    const sub = (x: number, z: number, angle = 0) => frame(...planPoint(at, x, z), yaw + angle);
    function box(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
      const a = batch(p), l = x-w/2, r = x+w/2, lo = y-h/2, hi = y+h/2, back = z-d/2, front = z+d/2;
      const A = at(l,lo,front), B = at(r,lo,front), C = at(r,hi,front), D = at(l,hi,front);
      const E = at(l,lo,back), F = at(r,lo,back), G = at(r,hi,back), H = at(l,hi,back);
      a.quad(B,C,D,A); a.quad(E,H,G,F);
      a.quad(A,D,H,E); a.quad(F,G,C,B);
      a.quad(D,C,G,H,l,front,r,back); a.quad(E,F,B,A);
    }
    function quad(p: Paint, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      batch(p).quad(at(...a),at(...b),at(...c),at(...d));
    }
    function panel(p: Paint, l: number, r: number, lo: number, hi: number, z: number, cols = 1, rows = 1, u = 0, v = 0) {
      batch(p).quad(at(r,lo,z),at(r,hi,z),at(l,hi,z),at(l,lo,z),u,v,u+cols,v+rows);
    }
    function bar(p: Paint, a: Vec3, b: Vec3, w: number, sides = 4, d = w) {
      batch(p).strut(at(...a),at(...b),w,sides,d);
    }
    function drum(p: Paint, x: number, y: number, z: number, r: number, h: number, top = r, n = 12) {
      g.add(new THREE.CylinderGeometry(top,r,h,n).rotateY(-yaw),p,at(x,y,z));
    }
    function oval(p: Paint, x: number, y: number, z: number, rx: number, ry: number, rz: number, n = 8) {
      const shape = new THREE.SphereGeometry(1,n,Math.max(4,n / 2));
      g.add(shape.scale(rx,ry,rz).rotateY(-yaw),p,at(x,y,z));
    }
    function slab(p: Paint, outline: Plan, low: number, high: number) {
      g.extrude({ points: outline.map(([x,z]) => planPoint(at,x,z)) },low + stage,high - low,p);
    }
    function relief(p: Paint, points: Plan, z: number, thickness: number) {
      const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
      const part = new THREE.ExtrudeGeometry(shape,{ depth: thickness, bevelEnabled: false });
      g.add(part.rotateY(-yaw),p,at(0,0,z));
    }
    function label(p: Paint, name: string, x: number, y: number, z: number, w: number, h: number, thickness = .016) {
      wordmark(g,at,font,name,[x,y,z],w,h,p,{weight:0,spacing:.036,depth:thickness,curveSegments:2});
    }
    return { at, sub, box, quad, panel, bar, drum, oval, slab, relief, label };
  }
  const axes = frame();
  function finishSite() {
    for (const buffer of batches.values()) buffer.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, Paint>[]) {
      const shader = mesh.material.userData.spaceShaderKey;
      if (mesh.material === m.azure || mesh.material === m.clear) continue;
      if (!shader?.startsWith('bund-regent-')) continue;
      // The room finish uses UV for the daylight and diffuse-light fields.
      // Grade, balcony and office have different floor contact elevations.
      const { position, normal, uv } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const a = position.getX(i), b = position.getZ(i), h = position.getY(i) - stage;
        const x = a*Math.cos(heading) + b*Math.sin(heading);
        const z = b*Math.cos(heading) - a*Math.sin(heading);
        const level = h > office - .2 ? office : h > mezz - .1 && z < 3.56 ? mezz : 0;
        const window = Math.max(Math.abs(x) / half, Math.abs(z) / depth);
        const lit = Math.max(normal.getY(i),0);
        const foot = Math.max(0, 1 - 3*Math.abs(h - level));
        uv.setXY(i, .733 + .212*window + .05*lit - .152*foot*(1-lit), .099 + .104*lit + .079*window);
      }
    }
    return group;
  }
  return { m, axes, finishSite };
}
export type Alipay = ReturnType<typeof alipaySite>;
export interface Draft {
  at: Face;
  sub(x: number, z: number, angle?: number): Draft;
  box(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number): void;
  quad(p: Paint, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void;
  panel(p: Paint, l: number, r: number, lo: number, hi: number, z: number, cols?: number, rows?: number, u?: number, v?: number): void;
  bar(p: Paint, a: Vec3, b: Vec3, w: number, sides?: number, d?: number): void;
  drum(p: Paint, x: number, y: number, z: number, r: number, h: number, top?: number, n?: number): void;
  oval(p: Paint, x: number, y: number, z: number, rx: number, ry: number, rz: number, n?: number): void;
  slab(p: Paint, outline: Plan, low: number, high: number): void;
  relief(p: Paint, points: Plan, z: number, thickness: number): void;
  label(p: Paint, text: string, x: number, y: number, z: number, w: number, h: number, thickness?: number): void;
}
