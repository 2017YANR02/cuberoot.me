import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, length, localFace, offsetPoint, planPoint,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { riverFinish } from './space-bund-river-finish';
import { avenueFinish } from './space-bund-plane-trees-finish';
import { QuayLight } from './space-bund-quay-light';
import { signKit } from './space-bund-avenues-signs-kit';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import { cityWalks, greenEdges, plazaWalks, type Surfaces } from './space-shanghai-bund-magnolia-street-survey';
import type { Vec3 } from './space-state';

// Chainage along the actual OSM ways, in metres. Westbound carriageways
// are reversed for stationing only. Positive transverse offsets lie on
// the right of the oriented path as seen on a north-up plan.
const routes = {
  daming: [168993860],
  lushun: [-1068447145,71521593],
  changzhi: [168993867,1068447146,35422924],
  westbound: [-53672154,-1533388566],
  shangqiu: [39688890],
  xianWest: [-1464967964],
  xian: [53672341],
  lushunNorth: [53672359,-39688861],
  xinjian: [-177714722],
  xinjianEast: [-145007013],
  xinjianSouth: [1533388567],
  hanyang: [176150317],
  tangshan: [145007012],
  machang: [-177714717],
  link: [-71365243],
};
export type Road = keyof typeof routes;
export const pavement = .213, lane = .029;
export const both = [-1,1] as const;
export const tau = Math.PI*2;
export const point = ([x,z]:Point,y:number):Vec3 => [x,y,z];

export class Axis {
  private distance: number[] = [0];
  private normal: Plan;
  constructor(readonly points:Plan) {
    this.normal=points.map(([x,z],i)=>{
      if (i) this.distance.push(this.distance[i-1]+length(points[i-1],points[i]));
      const [u,v]=offsetPoint(points,i,1);
      return [u-x,v-z];
    });
  }
  private segment(s:number) {
    let i=1;
    while(i<this.points.length-1 && this.distance[i]<s)i++;
    return i;
  }
  at(s:number,offset=0):Point {
    const i=this.segment(s);
    const t=(s-this.distance[i-1])/(this.distance[i]-this.distance[i-1]);
    const [x,z]=between(this.points[i-1],this.points[i],t);
    const [dx,dz]=between(this.normal[i-1],this.normal[i],t);
    return [x+dx*offset,z+dz*offset];
  }
  angle(s:number) {
    const i=this.segment(s),a=this.points[i-1],b=this.points[i];
    return Math.atan2(b[1]-a[1],b[0]-a[0]);
  }
  face(s:number,offset=0,turn=0):Face {
    return localFace(...this.at(s,offset),this.angle(s)+turn);
  }
  stations(start:number,end:number) {
    return [start,...this.distance.filter(d=>d>start+.02 && d<end-.02),end];
  }
}

function roadsByName(roads:ShanghaiRoad[],local:(p:Point)=>Point) {
  const map=new Map(roads.map(r=>[r.id,r.points]));
  const cache=new Map<Road,Axis>();
  return (key:Road) => {
    const known=cache.get(key);
    if (known) return known;
    const points:Plan=[];
    for(const way of routes[key]) {
      const src=map.get(Math.abs(way));
      if (!src) throw Error('Missing North Bund road '+Math.abs(way));
      const path=way<0 ? src.slice().reverse() : src;
      for(const p of path) {
        const at=local(p);
        if (!points.length||length(at,points[points.length-1])>.01) points.push(at);
      }
    }
    const axis=new Axis(points);
    cache.set(key,axis);
    return axis;
  };
}

function includes(path:Plan,[x,z]:Point) {
  let inside=false;
  for (let i=0,j=path.length-1;i<path.length;j=i++) {
    const [a,b]=path[j], [u,v]=path[i];
    if((b>z)!==(v>z) && x<a+(u-a)*(z-b)/(v-b)) inside=!inside;
  }
  return inside;
}

function distance(at:Point,path:Plan) {
  if (includes(path,at)) return 0;
  let nearest=Infinity;
  for(let i=0;i<path.length;i++) {
    const [x,z]=path[i], [u,v]=path[(i+1)%path.length];
    const dx=u-x,dz=v-z;
    const t=Math.max(0,Math.min(1,((at[0]-x)*dx+(at[1]-z)*dz)/(dx*dx+dz*dz||1)));
    nearest=Math.min(nearest,(x+t*dx-at[0])**2+(z+t*dz-at[1])**2);
  }
  return Math.sqrt(nearest);
}

export type Street=ReturnType<typeof streetKit>;
export function streetKit(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[],north:boolean) {
  const anchor:Point=north?[-610,84]:[-590,282];
  const title=north?'East Changzhi flower avenue':'Magnolia Plaza streets';
  const site=block(title,anchor,lots,material);
  const {g,finish}=site;
  const local=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
  const road=roadsByName(roads,local);
  const signs=signKit(g,finish,font);
  const m={
    paving:riverFinish(finish('fine stone flags',0xb4b3ac,.035,.83,.055),'esplanade'),
    asphalt:riverFinish(finish('bituminous surface',0x414647,.028,.92,.03),'road'),
    cycle:riverFinish(finish('cycle bypass',0x556964,.028,.93,.028),'road'),
    kerb:riverFinish(finish('silver granite',0xcec9ba,.03,.84,.118),'pavement'),
    pavingBand:riverFinish(finish('basalt borders',0x7d8180,.078,.76,.092),'pavement'),
    yellow:finish('ochre guide tiles',0xd2aa56,.015,.75,.154),
    iron:avenueFinish(finish('perforated cast iron',0x575751,.26,.73,.068),'iron'),
    soil:avenueFinish(finish('tree pit loam',0x3b3124,.01,.963,.026),'soil'),
    bark:avenueFinish(finish('plane bark',0x716451,.014,.92,.036),'bark'),
    lightLeaf:plantMaterial(finish('plane sprays',0xd2e594,.006,.91,.015)),
    leaf:plantMaterial(finish('deep summer sprays',0xabcb80,.004,.93,.012)),
    hedge:bedding(finish('privet shoots',0x557337,.003,.91,.076)),
    bloom:bedding(finish('velvet crape myrtle',0xd65185,.006,.88,.183)),
    rose:bedding(finish('groundcover roses',0xed898e,.006,.87,.184)),
    lamp:finish('ceramic LED',0xffeaca,.08,.34,3.18),
    glass:architecturalGlass(finish('shelter glazing',0x8cb6bc,.19,.18,.066)),
    oak:riverFinish(finish('slat seats',0xae7650,.056,.65,.094),'oak'),
    ...signs,
  };
  const light=new QuayLight();
  const buffers=new Map<THREE.Material,Members>();
  function batch(mat:THREE.Material) {
    let b=buffers.get(mat);
    if (!b) { b=new Members(g,mat); buffers.set(mat,b); }
    return b;
  }
  // The older, unrefined houses are real exclusions. Keep the trees tied
  // to the same lot map as their neighbours even after a building update.
  const blocked=greenEdges.map(path=>path.map(local));
  for(const p of lots.values()) {
    if (p.kind==='building' && p.points.some(([x,z])=>x>-895&&x<-310&&z>-106&&z<465)) blocked.push(p.points.map(local));
  }
  const [west,top]=local([-870,-80]),[east]=local([-340,0]);
  function clearance(p:Point) {
    let room=Math.min(p[0]-west,east-p[0],p[1]-top);
    for(const area of blocked)room=Math.min(room,distance(p,area));
    return room;
  }
  const paving:Surfaces=north?cityWalks:plazaWalks;
  const loops=paving.map(rings=>rings.map(path=>path.map(([x,z])=>local([x,z]))));
  function onWalk(p:Point) {
    return loops.some(([outer,...voids])=>includes(outer,p)&&!voids.some(h=>includes(h,p)));
  }
  const fits=(face:Face,w:number,d:number) =>
    both.every(u=>both.every(v=>onWalk(planPoint(face,w*u,d*v))));
  let seed=north?71365243:168993860;
  const pick=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function finishStreet() {
    for (const b of buffers.values()) b.flush();
    const result=site.group();
    light.bake(result,m.paving,north?20:16);
    return result;
  }
  return {g,north,local,road,m,signs,light,batch,finishStreet,paving,onWalk,fits,pick,clearance};
}
