import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { type block, type Plan } from './space-shanghai-block';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { hallFloor, riverHeading, salonAxis, teaFloor } from './space-shanghai-shangri-lobby-plan';

export const pi = Math.PI;
export const sides = [-1, 1] as const;
export const wave = (n: number, fn: (t: number, i: number) => Vec3) =>
  Array.from({length: n + 1}, (_, i) => fn(i / n, i));
type Material = THREE.Material;

// All rooms are drawn in the U,V frame of the River Wing. Their glass,
// marble, silk, crystal and woodgrain reuse the city's existing shaders.
export function lobbyKit(site: ReturnType<typeof block>) {
  const k = studio(site);
  const { add, m } = k;
  const surface = (role: Parameters<typeof regentFinish>[1], name: string,
    color: number, rough: number, light = .34, metal = .025) =>
    regentFinish(site.finish(name, color, metal, rough, light), role);
  m.plaster = surface('solid', 'Coved plaster', 0xfff5e5, .77, .41);
  m.shell = surface('calacatta', 'Cream marble', 0xf7ecd7, .26, .38);
  m.jade = surface('rose', 'Honey travertine', 0xdabf9a, .29, .4);
  m.shale = surface('calacatta', 'Portoro inlay', 0x41302c, .25, .25);
  m.walnut = surface('walnut', 'Burl veneer', 0x64372d, .32, .26);
  m.maple = surface('walnut', 'Honey veneer', 0xc99058, .35, .35);
  m.bronze = surface('metal', 'Cast bronze', 0x875337, .32, .33, .45);
  m.gold = surface('metal', 'Gilded moulding', 0xe5b966, .22, .43, .54);
  m.silver = surface('metal', 'Nickel silver', 0xdbd8d3, .23, .36, .58);
  m.piano = surface('solid', 'Polished ebony', 0x231e21, .133, .14, .16);
  m.linen = surface('cloth', 'Parchment damask', 0xf7e3be, .72, .39);
  m.grey = surface('linen', 'Muted sage', 0xb5b8a5, .71);
  m.river = surface('rings', 'Knotted wool', 0x89a4aa, .9, .31);
  m.aqua = surface('cloth', 'Cornflower silk', 0x8497cd, .67, .38);
  m.olive = surface('cloth', 'Celadon', 0x91a995, .75);
  m.ochre = surface('cloth', 'Apricot silk', 0xd49d62, .72, .4);
  m.cabernet = surface('cloth', 'Aubergine mohair', 0x905b5b, .74);
  m.garnet = surface('peony', 'Rose hydrangea', 0xcf4880, .56, .48);
  m.petal = surface('peony', 'Orchid hydrangea', 0xf5afd3, .56, .48);
  m.leaf = surface('solid', 'Myrtle', 0x45653e, .76, .35);
  m.glow = surface('shade', 'Alabaster', 0xffdb97, .42, .55);
  m.wick = surface('wick', 'Warm pin lights', 0xffebb9, .27, .81);
  m.crystal = surface('crystal', 'Crystal drops', 0xffdea6, .16, .44, .27);
  m.inkWash = surface('screen', 'Painted silk', 0x97b4b1, .81, .4);

  function box(mat: Material, x: number, y: number, z: number, w: number, h: number, d: number,
    bevel = 0, tilt = 0, roll = 0) {
    if (bevel) return k.box(mat, x, y, z, w, h, d, bevel, tilt, roll);
    const grid = (a: number, b: number, c: number) =>
      Math.max(b, c) > 1.45 && a > 2.7 ? Math.ceil(a / 2.5) : 1;
    const geo = new THREE.BoxGeometry(w, h, d, grid(w,h,d), grid(h,w,d), grid(d,w,h));
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    add(mat, geo, x, y, z);
  }
  function disc(mat: Material, x: number, y: number, z: number, r: number,
    height: number, n = 12, top = 1, aspect = 1) {
    add(mat, new THREE.CylinderGeometry(r * top, r, height, n).scale(1, 1, aspect), x, y, z);
  }
  function line(mat: Material, a: Vec3, b: Vec3, thickness: number, depth = thickness) {
    k.rod(mat, a, b, thickness, depth, false);
  }
  function triangle(mat: Material, points: Vec3[], indices: number[]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length * 2), 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    add(mat, geometry);
  }
  // Adjacent bands share a rim. Reversing the two rows turns a lining inward.
  function skin(mat: Material, rings: Vec3[][]) {
    const n = rings[0].length, index: number[] = [];
    for (let j = 1; j < rings.length; ++j) for (let i = 1; i < n; ++i) {
      const a = n * (j - 1) + i - 1;
      index.push(a, a+n, a+1, a+1, a+n, a+n+1);
    }
    triangle(mat, rings.flat(), index);
  }
  function field(mat: Material, region: Plan, y: number, top = true) {
    const path = region.map(([x,z]) => new THREE.Vector2(x, top ? -z : z));
    add(mat, new THREE.ShapeGeometry(new THREE.Shape(path)).rotateX(top ? -pi/2 : pi/2), 0, y, 0);
  }
  function border(mat: Material, x: number, y: number, z: number, w: number, d: number,
    thickness: number, height: number) {
    for (const s of sides) {
      box(mat, x, y, z + d * s / 2, w + thickness, height, thickness);
      box(mat, x + w * s / 2, y, z, thickness, height, d - thickness);
    }
  }
  function oval(mat: Material, x: number, y: number, z: number, rx: number, rz: number,
    width: number, n = 48) {
    const surface = new THREE.RingGeometry(1 - width / rx, 1, n);
    add(mat, surface.rotateX(-pi/2).scale(rx, 1, rz), x,y,z);
  }

  const shadows: {x: number; z: number; w: number; d: number; density: number}[] = [];
  const foot = (x: number,z: number,w: number,d = w,density = .4) =>
    shadows.push({x,z,w,d,density});
  // Fold broad indirect light and furniture contacts into the two existing
  // Regent UV channels. No lightmaps or run-time light objects are required.
  function finish() {
    const group = site.group();
    const c = Math.cos(riverHeading), s = Math.sin(riverHeading);
    const lamps = k.sources.map(p => ({u: p.x*c+p.z*s, v: -p.x*s+p.z*c, y:p.y, power:p.power}));
    const cells = new Map<number, typeof lamps>();
    for (const lamp of lamps) {
      const x = Math.floor(lamp.u / 3), z = Math.floor(lamp.v / 3);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const key = x+i + 128*(z+j);
        const a = cells.get(key) ?? [];
        a.push(lamp);
        cells.set(key,a);
      }
    }
    for (const el of group.children as THREE.Mesh<THREE.BufferGeometry,Material>[]) {
      if (el.material === m.glass || el.material === m.wick || el.material === m.glow) continue;
      const {position:p, normal:n, uv} = el.geometry.attributes;
      for (let i = 0; i < p.count; ++i) {
        const x = p.getX(i)*c+p.getZ(i)*s, z = p.getZ(i)*c-p.getX(i)*s, y = p.getY(i);
        const nx = n.getX(i)*c+n.getZ(i)*s, nz = n.getZ(i)*c-n.getX(i)*s, ny = n.getY(i);
        const h = y - (x < -1.55 ? teaFloor : hallFloor);
        const margin = Math.min(1,Math.max(0,h/.42));
        let ambient = uv.getX(i) * (.99 - (1-margin)*(.22*(1-Math.max(ny,0))));
        if (ny > .88 && Math.abs(h) < .06) for (const contact of shadows) {
          const dx = (contact.x-x)/contact.w, dz = (contact.z-z)/contact.d;
          const d = dx*dx+dz*dz;
          if (d < 3) ambient *= 1 - contact.density * Math.exp(-1.19*d);
        }
        let bounce = .041 + .084*Math.max(ny,0) + .042*Math.max(-ny,0);
        const v = (z-salonAxis)/11;
        bounce += .14*Math.exp(-v*v)*Math.exp(-.02*(x+6)**2);
        if (x < -6) bounce += .084 * Math.max(0,-nx);
        const near = cells.get(Math.floor(x/3) + 128*Math.floor(z/3));
        if (near) for (const light of near) {
          const dx = light.u-x, dy = light.y-y, dz = light.v-z;
          const d = dx*dx + dy*dy + dz*dz;
          const amount = nx*dx+ny*dy+nz*dz;
          if (d < 9 && amount > 0) bounce += light.power * amount * (1 - d/9) / ((.19+d) * Math.sqrt(d));
        }
        uv.setXY(i,Math.max(.15, Math.min(1,ambient)),Math.min(.76,bounce / (.99+bounce)));
      }
    }
    return group;
  }
  return { ...k, m, box, disc, line, triangle, skin, field, border, oval, foot, finish };
}
export type Kit = ReturnType<typeof lobbyKit>;
