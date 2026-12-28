import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export type { Face, Plan };
export type Hotel = ReturnType<typeof waterhouseKit>;
export type Opening = [left: number, right: number, bottom: number, top: number, infill?: Members, lights?: number];
export const pi = Math.PI;
export const pair = [-1, 1] as const;
export const front = localFace(0, 0, 0);
export const across = (x: number, z: number, angle = 0) => localFace(x, z, angle);
export const grade = .24, second = 3.64, third = 7.04, fourth = 10.44, terrace = 14.52;
export const southRoom = 4.12, southRoof = 8.35;
export const radius = 5, cx = 35.1, cz = -5, turn = pi / 2 + .193;
export const round = (a: number, offset = 0): [number, number] =>
  [cx + (radius + offset) * Math.sin(a), cz + (radius + offset) * Math.cos(a)];
export const corner = (offset = 0, n = 24) =>
  Array.from({length:n+1}, (_, i) => round(turn * i / n, offset));
export const east = localFace(...round(turn), -turn);
export const end = 15.74;
export const riverEdge = (z:number) => cx + (radius - (z-cz)*Math.cos(turn)) / Math.sin(turn);
export const north = east(end, 0);
export const at = (f:Face, x:number, z:number, angle = 0):Face => {
  const a = f(x,0,z), b = f(x+1,0,z);
  return localFace(a[0],a[2],angle+Math.atan2(b[2]-a[2],b[0]-a[0]));
};

// The six points of way 781767763 enclose the historic corner and the
// smaller houses behind it. Restore the courtyard and the curved corner from
// Neri&Hu's floor plans. Local X follows Maojiayuan Road, Z faces the road.
export function waterhouseKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('The Waterhouse at South Bund', [184.4,3484.6],lots,material);
  const { g,finish } = site, lot = site.outline(781767763);
  if (lot.length!==6 || Math.hypot(...lot[1])>.2 || Math.abs(length(lot[1],lot[2])-40.61)>.25) {
    throw Error('Recheck the Waterhouse and its Waima Road neighbour against the new Maojiayuan survey');
  }
  const metal = (name:string, color:number, m:number, r:number, light:number) =>
    new Members(g, finish(name,color,m,r,light));
  const stone = (name:string, color:number, role:Parameters<typeof heritageFinish>[1], m=.067, r=.78, light=.048) =>
    new Members(g, heritageFinish(finish(name,color,m,r,light),role));
  const fabric = (name:string, color:number, role:'silk'|'plaster'|'opal') =>
    new Members(g,peaceInteriorFinish(finish(name,color,.024,.75,.084),role));
  const m = {
    render: stone('Patched grey render',0x958d80,'granite'),
    infill: stone('Lime mortar',0x837c6f,'granite',.042,.884,.035),
    lime: stone('Chalking lime',0xcac0ac,'granite',.041,.86,.066),
    soot: stone('Exposed aggregate',0x635f56,'granite',.088,.83,.02),
    brick: stone('Old fired brick',0x915e43,'brick'),
    plaster: stone('Courtyard limewash',0xece8df,'granite',.02,.88,.075),
    paver: stone('Reclaimed grey brick floor',0xaa9b87,'brick',.042,.77,.14),
    curb: stone('Street flags',0x989893,'paving'),
    rust: stone('Weathering steel',0x86422a,'granite',.244,.7,.083),
    oxide: stone('Oxide burnish',0xa95632,'granite',.198,.69,.074),
    iron: metal('Blacked steel',0x242327,.398,.42,.062),
    seam: metal('Rust inside folds',0x4d3026,.3,.58,.09),
    bronze: stone('Old brass',0xc49656,'bronze',.52,.34,.185),
    timber: stone('Reclaimed oak',0xb48a5a,'wood',.037,.63,.119),
    walnut: stone('Walnut boards',0x69412b,'wood',.059,.53,.118),
    deck: stone('Terrace teak',0x885e44,'deck',.02,.71,.128),
    shadow: stone('Window shade',0x3d4d53,'window',.189,.24,.027),
    room: stone('Lit window shade',0x655746,'window',.17,.27,.562),
    clear: new Members(g,regentGlass(finish('Low iron glazing',0xa6bec6,.115,.173,.014))),
    nickel: metal('Brushed nickel',0xbfc3bb,.723,.203,.169),
    milk: fabric('Porcelain and lacquer',0xfff8ed,'plaster'),
    linen: fabric('Cotton voile',0xebe6dd,'silk'),
    moss: fabric('Olive leather',0x415448,'silk'),
    shade: fabric('Parchment shades',0xffd795,'opal'),
    lamp: metal('Warm filaments',0xffdfae,.05,.31,2.62),
    green: metal('Herb leaves',0x55733e,.012,.93,.119),
  };
  m.green.material.side = THREE.DoubleSide;
  // Rectangular panels are batched at the source. U,V are metres for wood,
  // normalized for the window shader. Quad order gives the outside normal.
  function pane(a:Members, f:Face, l:number,r:number,b:number,t:number,z:number) {
    const w = a===m.timber||a===m.walnut||a===m.deck;
    a.quad(f(r,b,z),f(r,t,z),f(l,t,z),f(l,b,z),0,0,w?Math.abs(r-l):1,w?t-b:1);
  }
  function box(a:Members,x:number,y:number,z:number,w:number,h:number,d:number,f:Face=front) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2, n=z-d/2, s=z+d/2;
    pane(a,f,l,r,b,t,s);
    pane(a,f,r,l,b,t,n);
    const wood = a===m.timber||a===m.walnut||a===m.deck;
    a.quad(f(l,b,s),f(l,t,s),f(l,t,n),f(l,b,n),0,0,wood?d:1,wood?h:1);
    a.quad(f(r,b,n),f(r,t,n),f(r,t,s),f(r,b,s),0,0,wood?d:1,wood?h:1);
    a.quad(f(l,t,n),f(l,t,s),f(r,t,s),f(r,t,n),0,0,wood?w:1,wood?d:1);
    a.quad(f(r,b,n),f(r,b,s),f(l,b,s),f(l,b,n),0,0,wood?w:1,wood?d:1);
  }
  function slab(a:Members, points:Plan, top:number, h:number, holes:Plan[] = []) {
    g.extrude({points,holes},top-h,h,a.material);
  }
  function beam(a:Members,p:Vec3,q:Vec3,d:number,n=4,f:Face=front) {
    a.strut(f(...p),f(...q),d,n);
  }
  function drum(a:Members,x:number,y:number,z:number,r:number,h:number,
    f:Face=front,top=r,n=12,open=false) {
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),a.material,f(x,y,z));
  }
  function soft(a:Members,x:number,y:number,z:number,w:number,h:number,d:number,r:number,
    f:Face=front,pitch=0,roll=0) {
    const origin=f(x,y,z), u=f(x+1,y,z);
    const geo=new RoundedBoxGeometry(w,h,d,1,r).rotateX(pitch).rotateZ(roll)
      .rotateY(-Math.atan2(u[2]-origin[2],u[0]-origin[0]));
    g.add(geo,a.material,origin);
  }
  function sign(a:Members,f:Face,letters:string,p:Vec3,w:number,h:number) {
    wordmark(g,f,font,letters,p,w,h,a.material,{depth:.006,weight:0,spacing:.079,curveSegments:2});
  }
  // A cut removes the complete wall thickness. Omitted infill is a doorway.
  // Retain four independent returns so views through the reveal work on both sides.
  function wall(f:Face, left:number,right:number,bottom:number,top:number,d:number,
    outside:Members,cuts:Opening[]=[],inside:Members=outside) {
    if(cuts.some(([l,r,b,t])=>l<left||r>right||b<bottom||t>top||r<=l||t<=b))
      throw Error('Opening exceeds the Waterhouse wall on '+outside.material.name);
    const levels=[...new Set([bottom,top,...cuts.flatMap(c=>[c[2],c[3]])])].sort((a,b)=>a-b);
    for(let i=1;i<levels.length;i++) {
      const b=levels[i-1], t=levels[i];
      const span=(l:number,r:number) => {
        if (r-l<.0001) return;
        pane(outside,f,l,r,b,t,0);
        pane(inside,f,r,l,b,t,-d);
      };
      let x=left;
      for(const [u,v] of cuts.filter(c=>c[2]<=b&&c[3]>=t).sort((a,b)=>a[0]-b[0])) {
        if(u<x) throw Error('Overlapping Waterhouse openings at '+u+' m');
        span(x,u); x=v;
      }
      span(x,right);
    }
    for (const [l,r,b,t,infill,count=1] of cuts) {
      if(l>left) outside.quad(f(l,b,-d),f(l,t,-d),f(l,t,0),f(l,b,0));
      if(r<right) outside.quad(f(r,b,0),f(r,t,0),f(r,t,-d),f(r,b,-d));
      if(b>bottom) outside.quad(f(l,b,-d),f(l,b,0),f(r,b,0),f(r,b,-d));
      if(t<top) outside.quad(f(r,t,-d),f(r,t,0),f(l,t,0),f(l,t,-d));
      if(!infill) continue;
      const jamb=.046, inset=-d*.63;
      for(const x of [l,r]) box(m.iron,x,(b+t)/2,inset,jamb,t-b,.096,f);
      for(const y of [b,t]) box(m.iron,(l+r)/2,y,inset,r-l+.031,jamb,.1,f);
      for(let i=0;i<count;i++) {
        const a=l+(r-l)*i/count, u=l+(r-l)*(i+1)/count;
        pane(infill,f,a,u,b,t,inset);
        if (infill!==m.clear) pane(infill,f,u,a,b,t,inset-.019);
        if(i) box(m.iron,a,(b+t)/2,inset,.034,t-b,.066,f);
      }
      if (b-bottom>.16 && d>.14) box(m.soot,(r+l)/2,b-.021,.018,r-l+.093,.051,.13,f);
    }
  }
  // Two uneven edges describe a piece of old limewash. Keep their horizontal
  // samples in order so narrow flakes cannot double back across themselves.
  function scar(a:Members,f:Face,x:number,y:number,z:number,w:number,h:number,n=14) {
    const steps=Math.ceil(n*.5);
    const boundary=(i:number,dir:number)=>{
      const t=i/steps, seed=x*17.219+y*42.731;
      const s=Math.sin(i*5.1639+seed);
      const u=w*((t-.5)*.96+.298*s/steps);
      const v=Math.sin(i*(13.78+dir*2.49)+seed*1.417);
      const contour=.095*Math.sin(seed*.741+dir*4.615+t*9.137)+.046*Math.cos(t*18.792-dir+seed*.624);
      const curl=.071*Math.sin(seed+5.81*t)+.021*Math.cos(i*2.27+seed);
      const b=h*(curl+dir*(.271+contour+.025*v)*(.27+.73*Math.sin(pi*t)**.47));
      return f(x+u,y+b,z);
    };
    for(let i=0;i<steps;i++)
      a.quad(boundary(i,-1),boundary(i+1,-1),boundary(i+1,1),boundary(i,1));
  }
  function finishHotel() {
    for (const a of Object.values(m)) a.flush();
    const result=site.group();
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      // The pavement is aligned to road 51294479, not to the approximate
      // six-node placeholder. Preserve identity transforms after authoring.
      geo.rotateY(Math.atan2(16.6,64.4));
      if(mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
        const uv=geo.getAttribute('uv');
        for(let i=0;i<uv.count;i++) uv.setXY(i,.84,.019);
      }
    }
    return result;
  }
  return {m,wall,box,pane,beam,slab,drum,soft,sign,scar,finishHotel};
}
