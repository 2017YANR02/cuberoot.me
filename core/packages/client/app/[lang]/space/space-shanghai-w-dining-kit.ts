import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, panel, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { axis, guestBase, storey, wet } from './space-shanghai-w-hotel-kit';
import type { Vec3 } from './space-state';

// Same axes as the hotel. All furniture dimensions are measured from the
// finished floor, including the existing 27 mm boards under the roof garden.
export const kitchenY = wet + .027;
export const diningY = guestBase + .036;
export const barY = diningY + storey;
const floor = (height: number): Face => (u, y, v) => axis(u, y + height, v);
export const kitchen = floor(kitchenY);
export const dining = floor(diningY);
export const bar = floor(barY);
export const lowerHead = storey - .354;
export const upperHead = storey - .462;
export const circle = Math.PI * 2;
export const samples = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
export const arc = (f: Face, r: number, h: number, t: number) => f(r * Math.cos(t), h, r * Math.sin(t));
export const ring = (f: Face, r: number, n: number, start = 0, sweep = circle): Plan =>
  samples(n + Number(sweep !== circle), i => {
    const a = start + sweep * i / n;
    return planPoint(f, r * Math.cos(a), r * Math.sin(a));
  });

export function diningKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('W Shanghai Dining', [-676.2, 274.8], lots, material);
  const { g, finish, outline } = site;
  const m = {
    basalt: exteriorFinish(finish('Veined black marble', 0x3a343c, .23, .27, .149), 'marble'),
    cream: exteriorFinish(finish('Honed limestone', 0xe5d9c7, .06, .41, .187), 'marble'),
    oak: heritageFinish(finish('Smoked oak', 0xa37454, .045, .58, .19), 'wood'),
    walnut: heritageFinish(finish('Walnut panels', 0x684036, .07, .49, .189), 'wood'),
    brass: heritageFinish(finish('Spun brass', 0xd2a269, .52, .28, .245), 'bronze'),
    honey: finish('Gilded bowls', 0xf1ca74, .545, .214, .34),
    steel: exteriorFinish(finish('Brushed nickel', 0xb4bdc1, .57, .31, .118), 'aluminium'),
    coal: finish('Blackened metal', 0x26232b, .34, .36, .079),
    opal: finish('Porcelain shades', 0xffefd6, .082, .342, 1.392),
    filament: finish('Concealed strips', 0xffbd72, .109, .39, 1.203),
    clear: regentGlass(finish('Screen glass', 0xadc4ca, .14, .159, .026)),
    blue: finish('Cobalt enamel', 0x244d83, .189, .211, .277),
    lilac: finish('Violet bar lighting', 0xe087cc, .129, .277, .75),
    cyan: finish('Lit water', 0x47c7e9, .127, .244, .917),
    aqua: regentFinish(finish('Peacock velvet', 0x329898, .022, .79, .312), 'velvet'),
    jade: regentFinish(finish('Malachite mohair', 0x396f57, .021, .814, .262), 'cloth'),
    amber: finish('Saddle leather', 0xc98037, .083, .558, .213),
    oxblood: finish('Vermilion lacquer', 0xbc3433, .121, .32, .317),
    china: finish('Rice porcelain', 0xfff9ed, .037, .229, .273),
    carpet: regentFinish(finish('Indigo wool', 0x475870, .019, .847, .229), 'rings'),
    stone: finish('Plaster', 0xe5dacc, .044, .804, .218),
    shadow: finish('Ebony tile', 0x191c25, .081, .243, .061),
    flax: regentFinish(finish('Buttoned linen', 0xe8d6b3, .035, .846, .249), 'linen'),
  };
  const batches = new Map<THREE.Material, Members>();
  function batch(paint: THREE.Material) {
    let member = batches.get(paint);
    if (!member) { member = new Members(g, paint); batches.set(paint, member); }
    return member;
  }
  const box = (f: Face, size: Vec3, pos: Vec3, paint: THREE.Material) => panel(g, f, size, pos, paint);
  const disc = (p: Vec3, r: number, h: number, paint: THREE.Material, n = 12, foot = r) =>
    g.add(new THREE.CylinderGeometry(r, foot, h, n), paint, p);
  // A radial section can turn back inside a plate, lamp or cup. Omit
  // hidden caps. The optional fan closes just the final horizontal ring.
  function turned(p: Vec3, path: Point[], paint: THREE.Material, n = 10, cap = false) {
    const b = batch(paint);
    const at = (i: number, [r,h]: Point): Vec3 => [p[0]+r*Math.cos(circle*i/n), p[1]+h, p[2]+r*Math.sin(circle*i/n)];
    let row = samples(n, i => at(i,path[0]));
    for (let k = 1; k < path.length; k++) {
      const next = samples(n, i => at(i,path[k]));
      for (let i = 0; i < n; i++) {
        const j = (i+1)%n;
        b.quad(row[i], next[i], next[j], row[j]);
      }
      row = next;
    }
    if (cap) {
      const centre: Vec3 = [p[0],row[0][1],p[2]];
      for (let i = 0; i < n; i++) b.triangle(row[i], centre, row[(i+1)%n]);
    }
  }
  const line = (f: Face, path: Vec3[], width: number, paint: THREE.Material, sides = 4, depth = width) =>
    batch(paint).chain(path.map(p => f(...p)), width, sides, false, depth);
  // Join the two edges of a narrow inlay with a mitered ribbon. Its
  // ceramic substrate lies behind the visible face, so no rear mesh is needed.
  function inlay(f: Face, points: Plan, width: number, depth: number, paint: THREE.Material) {
    const normal = (i: number): Point => {
      const [x,y] = points[i], [u,v] = points[i+1];
      const span=Math.hypot(u-x,v-y);
      return [(y-v)/span, (u-x)/span];
    };
    const row=points.map(([x,y],i)=>{
      const prev = normal(Math.max(i-1,0)), next = normal(Math.min(i,points.length-2));
      const scale = .5*width/Math.max(.58,1+prev[0]*next[0]+prev[1]*next[1]);
      const u = scale*(prev[0]+next[0]), v = scale*(prev[1]+next[1]);
      return [f(x-u,y-v,depth),f(x+u,y+v,depth)];
    });
    for(let i=1;i<row.length;i++) batch(paint).quad(row[i-1][0],row[i][0],row[i][1],row[i-1][1]);
  }
  const complete = () => {
    for (const b of batches.values()) b.flush();
    const group = site.group();
    for (const child of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      if (![m.aqua,m.jade,m.carpet,m.flax].includes(child.material)) continue;
      const { position, normal, uv } = child.geometry.attributes;
      for (let i=0; i<position.count; i++) {
        const y = position.getY(i), ny = normal.getY(i);
        const level = y > barY-.1 ? barY : y > diningY-.1 ? diningY : kitchenY;
        const clear = Math.min(1, Math.abs(y-level)*3.4);
        // Regent fabrics read the ambient and warm return from the UVs.
        uv.setXY(i, .72+.135*clear+.11*ny, .119+.091*clear+.043*ny);
      }
    }
    return group;
  };
  return { g, m, font, outline, box, disc, turned, line, batch, inlay, complete };
}

export type Dining = ReturnType<typeof diningKit>;
