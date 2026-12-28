import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { between, block, counterclockwise, length, localFace, offsetPoint, onFace, panel, planPoint, ribbon, wall,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { bedding } from './space-shanghai-garden';

// The axis follows the two kerbs of Linyao and Yongyao roads. Drawing
// coordinates use the same datum for both halves of Origin New Bund.
export const origin: Point = [-2746,10333];
export const bearing = -.293;
export const street = .21;
export const shop = street + 5.7;
export const deck = street + 11;
export const pi = Math.PI;
export const signs = [-1,1] as const;

export function shift(f: Face, x: number, z: number, turn = 0): Face {
  const c=Math.cos(turn), s=Math.sin(turn);
  return (u,h,d=0)=>f(x+u*c-d*s,h,z+u*s+d*c);
}
export const loop = (run:Plan):Plan=>[...run,run[0]];
export const inPlan = (f: Face, xy: Plan):Plan=>xy.map(([x,z])=>planPoint(f,x,z));
export function move(ring:Plan, d:number): Plan {
  const padded=[ring[ring.length-1],...ring,ring[0]];
  return ring.map((_,i)=>offsetPoint(padded,i+1,-d));
}

// Use a tangent at each side of the corner, including the obtuse corners
// where the retail podium meets a bridge. No collinear samples on caps.
export function fillet(pts:Plan, trim:number|number[], count=4):Plan {
  return pts.flatMap((p,i)=>{
    const a=pts[(i+pts.length-1)%pts.length], b=pts[(i+1)%pts.length];
    const t=Math.min(Array.isArray(trim)?trim[i]:trim,.47*length(p,a),.47*length(p,b));
    if(t<=.001) return [p];
    const q=between(p,a,t/length(p,a)), r=between(p,b,t/length(p,b));
    return Array.from({length:count+1},(_,j):Point=>{
      const angle=j/count*pi/2, u=1-Math.sin(angle), v=1-Math.cos(angle);
      return [p[0]+u*(q[0]-p[0])+v*(r[0]-p[0]),p[1]+u*(q[1]-p[1])+v*(r[1]-p[1])];
    });
  });
}

export function capsule(f:Face,x:number,z:number,w:number,d:number,r:number,n=4): Plan {
  return fillet(inPlan(f,[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]),r,n);
}

export const at = (a:Plan,y:number):Vec3[]=>a.map(([x,z])=>[x,y,z]);
export function mediaSite(lots:Lot, material:MaterialFactory, font:Font, name:string, anchor:Point=origin) {
  const site=block(name,anchor,lots,material);
  const {g,finish}=site;
  const f=localFace(origin[0]-anchor[0],origin[1]-anchor[1],bearing);
  const m={
    fin:exteriorFinish(finish('Bone white fins',0xf2f0ea,.18,.41,.148),'aluminium'),
    edge:finish('Porcelain rolled returns',0xfffcf3,.17,.36,.166),
    intrados:exteriorFinish(finish('Rippled steel soffits',0x82929b,.66,.22,.082),'silver'),
    zinc:exteriorFinish(finish('Rooftop plant',0x989fa4,.32,.59,.043),'louvre'),
    glass:curtain(finish('Double floor glazing',0x36485a,.38,.26,.001),'laminate'),
    retail:curtain(finish('Retail glazing',0x414a55,.27,.27,.001),'entrance'),
    clear:regentGlass(finish('Low iron safety glass',0xa4bcbd,.19,.19,.002)),
    pool:reflectivePool(finish('Black mirror pool',0x2d4448,.18,.21,.003)),
    bronze:finish('Anodised bronze',0x493831,.49,.36,.072),
    rail:finish('Satin nickel',0x8f928b,.68,.29,.095),
    gold:finish('Pale brass',0xc19b67,.63,.32,.123),
    shadow:finish('Shadow joints',0x252e36,.21,.58,.03),
    cove:finish('Warm concealed lamps',0xffdfa4,.02,.39,1.38),
    strip:finish('Terrace edge lights',0xffefca,.07,.37,.81),
    stone:exteriorFinish(finish('Limestone pavement',0xb8b8af,.038,.76,.092),'promenade'),
    basalt:exteriorFinish(finish('Sawn granite',0x716f6b,.045,.79,.046),'court'),
    ecru:exteriorFinish(finish('Honed travertine',0xe0d5c3,.029,.55,.23),'ashlar'),
    veneer:exteriorFinish(finish('Oak lining',0x926848,.04,.64,.19),'timber'),
    floor:exteriorFinish(finish('Lobby stone',0xbfb8a9,.086,.28,.209),'marble'),
    plaster:finish('Lobby ceiling',0xf0eadf,.06,.59,.28),
    moss:bedding(finish('Ground cover',0x688047,.025,.91,.069)),
    leaf:bedding(finish('Tree crowns',0x406037,.02,.92,.079)),
    leather:finish('Smoked saddle leather',0x874830,.026,.72,.18),
  };
  type Mat=THREE.Material;
  const plate=(ring:Plan,y:number,h:number,mat:Mat,holes?:Plan[])=>g.extrude({points:ring,holes},y-h,h,mat);
  const box=(q:Face,mat:Mat,size:Vec3,xyz:Vec3)=>panel(g,q,size,xyz,mat);
  const spin=(q:Face,mat:Mat,xyz:Vec3,rt:number,rb:number,h:number,n=12)=>{
    onFace(g,q,new THREE.CylinderGeometry(rt,rb,h,n).translate(...xyz),mat);
  };
  const band=(run:Plan,y:number,h:number,mat:Mat,upper=run)=>wall(g,run,y,y+h,mat,upper,false);
  const panes=(run:Plan,low:number,h:number,mat:Mat,pitch:number,row:number,rows=1)=>{
    ribbon(g,at(run,low),at(run,low+h),mat,(u,v)=>[u/pitch,row+rows*v]);
  };
  const rail=(p:Plan,y:number,posts=true,ht=1.15)=>{
    band(p,y+.024,ht-.05,m.clear);
    band(p,y, .086,m.rail);
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i];
      if(posts){
        g.beam([a[0],y+ht,a[1]],[b[0],y+ht,b[1]],.058,m.bronze);
        const n=Math.max(1,Math.ceil(length(a,b)/2.65));
        for(let j=0;j<n;j++){
          const [x,z]=between(a,b,j/n);
          g.box([.041,ht,.042],[x,y+ht/2,z],m.rail);
        }
      }
    }
    if(!posts)band(p,y+ht-.045,.059,m.bronze);
  };
  const verge=(p:Plan,y:number,height=.4)=>{
    const ring=counterclockwise(p);
    plate(ring,y+.16,.166,m.basalt);
    plate(move(ring,-.13),y+height,height-.157,m.moss);
  };
  const tree=(q:Face,x:number,z:number,y:number,h:number,seed:number)=>{
    const crown=h*.64,top=q(x+.08,y+crown,z-.12);
    g.beam(q(x,y,z),top,.14,m.veneer,.16,true);
    for(let j=0;j<5;j++){
      const angle=j*2.4+seed, r=h*(.139-.015*j);
      const p=q(x+r*Math.cos(angle),y+crown+h*.054*j,z+r*Math.sin(angle));
      const a=q(x+.04,y+crown-h*.117,z-.06);
      g.beam(a,p,.064,m.veneer);
      const cap=new THREE.IcosahedronGeometry(h*.172,0).scale(1.06,.89+.18*Math.sin(j+seed),1.06);
      g.add(cap,j%3?m.leaf:m.moss,p);
    }
  };
  // A pair of rolled lips, a narrow shadow gap and a concealed LED can
  // turn the same radii as the deck without the joins of rectangular rails.
  const lip=(ring:Plan,y:number,depth=.67)=>{
    const p=loop(ring),q=loop(move(ring,.072)),r=loop(move(ring,.145));
    band(p,y-depth,.137,m.fin,r);
    band(r,y-depth+.137,.049,m.cove);
    band(r,y-depth+.186,.117,m.edge,q);
    band(q,y-depth+.303,.051,m.rail);
    band(q,y-depth+.354,depth-.354,m.fin,p);
  };
  return {...site,f,m,font,box,plate,spin,band,panes,rail,verge,tree,lip};
}
export type Port = ReturnType<typeof mediaSite>;
