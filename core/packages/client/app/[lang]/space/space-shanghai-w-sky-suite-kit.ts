import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { block, counterclockwise, length } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { exteriorFinish } from './space-shanghai-finishes';
import { reflectivePool } from './space-shanghai-glass';
import { crescent, wSkySpan } from './space-shanghai-w-hotel';
import { guestBase, storey } from './space-shanghai-w-hotel-kit';

// Local drawing axes follow the published W Hotels Extreme WOW Suite plans.
// Left to right runs from the dining room to the dragon wall. Z points inland.
// The actual inner face of the existing 16 panes replaces the drawn outer arc.
export const centreZ = 26.4;
export const rear = 16;
export const stair = { from: .054, to: .418, inner: 16.3, outer: 17.83, rises: 22 };
export const upper = storey;
export const soffit = storey - .529;
export const both = [-1, 1] as const;
export const radial = (a: number, radius: number): Point =>
  [radius * Math.sin(a), centreZ - radius * Math.cos(a)];
export const arc = (r: number, a: number, b: number, n: number) =>
  Array.from({length:n+1}, (_,i) => radial(a + (b-a)*i/n, r));
export const sector = (a: number, b: number, near: number, far: number, n = 10) =>
  [...arc(far,a,b,n), ...arc(near,b,a,n)];

export function suite(site: ReturnType<typeof block>) {
  const { g, finish, group } = site;
  const s = studio(site);
  const m = {
    ...s.m,
    cobalt: regentFinish(finish('Cobalt stair backing',0x243575,.36,.23,.245),'solid'),
    tin: exteriorFinish(finish('Metallic brick piers',0xb3aba4,.51,.32,.206),'brick'),
    gunmetal: exteriorFinish(finish('Graphite brick wall',0x534850,.36,.38,.176),'brick'),
    fuchsia: regentFinish(finish('Window banquette',0xe11967,.02,.86,.36),'velvet'),
    mauve: regentFinish(finish('Aubergine velvet',0x714858,.012,.87,.34),'velvet'),
    pattern: regentFinish(finish('Peony brocade',0xb91f61,.022,.79,.35),'peony'),
    mink: regentFinish(finish('Dove upholstery',0xa99899,.021,.84,.31),'cloth'),
    sand: regentFinish(finish('Silk pile',0xd2b9ad,.011,.93,.28),'rug'),
    nero: regentFinish(finish('Black marble',0x362d34,.186,.21,.25),'calacatta'),
    violet: regentFinish(finish('Violet neon',0xb66cff,.12,.22,1.24),'shade'),
    blue: regentFinish(finish('Blue neon',0x44bcff,.14,.22,1.18),'shade'),
    bath: reflectivePool(finish('Whirlpool',0x509caa,.26,.15,.32)),
  };
  const { first, last, level } = wSkySpan;
  const edge = crescent(site.outline(442978944)).slice(first,last+1);
  const [x,z] = edge[0], [u,v] = edge[edge.length-1];
  const yaw = Math.atan2(v-z,u-x), c = Math.cos(yaw), sn = Math.sin(yaw);
  const origin: Point = [(x+u)*.5 + sn*3.47,(z+v)*.5 - c*3.47];
  const base = guestBase + storey*level;
  const facade: Plan = edge.map(([a,b]) =>
    [(a-origin[0])*c+(b-origin[1])*sn, (b-origin[1])*c-(a-origin[0])*sn]);
  const end = Math.atan2(length(edge[0],edge[edge.length-1])*.5,centreZ-3.47);
  const floor = [...facade,...arc(rear,end,-end,26)];
  const gallery: Plan = [radial(.092,22.06),
    radial(.0931,22.253),radial(.0973,22.395),radial(.104,22.476),
    ...arc(22.5,.112,stair.to-.02,14),radial(stair.to-.012,22.476),
    radial(stair.to-.0053,22.395),radial(stair.to-.0011,22.253),radial(stair.to,22.06)];
  const well: Plan = [...arc(16.18,stair.to,.092,14), ...gallery];
  // ExtrudeGeometry only corrects hole winding when it also has to flip
  // the outer polygon. Orient all reveals explicitly, including the tub.
  const slab = (mat:THREE.Material, points:Plan, y:number,h:number, holes:Plan[]=[]) =>
    s.slab(mat,counterclockwise(points),y,h,holes.map(path=>counterclockwise(path).slice().reverse()));
  // One structural plate, with parquet only on upward faces. A second
  // solid cap just under the floor would be a spurious walking surface.
  const mezzanine = () => {
    const shape = shanghaiShape({points:counterclockwise(floor),
      holes:[counterclockwise(well).slice().reverse()]});
    const deck = new THREE.ExtrudeGeometry(shape,{depth:upper-soffit,bevelEnabled:false});
    deck.rotateX(-Math.PI/2);
    const n = deck.getAttribute('normal'), top: number[] = [], body: number[] = [];
    for(let i=0; i<n.count; i+=3) (n.getY(i)>.99 ? top : body).push(i,i+1,i+2);
    s.add(m.oak,deck.clone().setIndex(top),0,soffit,0);
    s.add(m.plaster,deck.setIndex(body),0,soffit,0);
  };
  const view = (a: number, r: number, build: () => void) => {
    const [x,z] = radial(a,r);
    s.place(x,0,z,a,build);
  };
  // Straight trims and rails do not need the room kit's large-area light grid.
  const bar = (mat: THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number) =>
    s.add(mat,new THREE.BoxGeometry(w,h,d),x,y,z);
  const coin = (mat:THREE.Material,x:number,y:number,z:number,r:number,h:number,
    n = 12, foot = r) => s.add(mat,new THREE.CylinderGeometry(r,foot,h,n),x,y,z);
  const panel = (mat:THREE.Material,x:number,y:number,z:number,w:number,h:number) =>
    s.add(mat,new THREE.PlaneGeometry(w,h),x,y,z);
  const spot = (x:number,z:number,h=soffit) => {
    coin(m.piano,x,h-.007,z,.068,.014,10);
    coin(m.wick,x,h-.018,z,.044,.01,10);
  };
  function done() {
    const result = group();
    for (const obj of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const {geometry, material} = obj;
      if (material !== m.glass && material !== m.tin && material !== m.gunmetal && material !== m.bath) {
        const { position:p, normal:n, uv } = geometry.attributes;
        // UV0 is ambient occlusion and the warm local return in regentFinish.
        // Preserve illumination at the large curved windows on both levels.
        for (let i=0; i<p.count; ++i) {
          const x = p.getX(i), depth = centreZ-p.getZ(i);
          const h = p.getY(i), rel = h >= upper-.04 ? h-upper : h;
          const light = Math.min(1,Math.max(0,(Math.hypot(x,depth)-16)/9));
          const lift = Math.min(1,Math.max(0,rel)*2.35);
          const vertical = n.getY(i);
          const top = Math.min(1,Math.max(0,(rel-2.7)*1.56));
          uv.setXY(i, (.735 + lift*.12 + light*.074 + vertical*.065)*uv.getX(i),
            .074 + .122*light + .042*vertical + .106*top + .047*lift);
        }
      }
      geometry.rotateY(-yaw);
      geometry.translate(origin[0],base,origin[1]);
    }
    return result;
  }
  return { ...s, g, m, edge, facade, end, floor, well, gallery, slab, mezzanine, origin, yaw, base, view, bar, coin, panel, spot, done };
}
export type Suite = ReturnType<typeof suite>;
