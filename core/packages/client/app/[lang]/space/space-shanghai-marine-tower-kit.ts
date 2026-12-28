import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import {
  block, localFace, panel, removeCollinearCaps, wordmark, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const pair = [-1, 1] as const;
export const ground = .21, lobby = .63, gallery = 4.75, upper = 8.87, ceiling = 13.13;
export const pitch = 3.64;
export const level = (storey: number) => ceiling + (storey - 4) * pitch;
export const office = level(9), deskClear = 2.66;
export const frontZ = 14.06, frontX = 19.69;
export const radius = 22.9, centreZ = -.83;
export const halfArc = Math.acos((frontZ - centreZ) / radius);
export const bow: Face = (u,y,d=0) => [
  (radius+d)*Math.sin(u/radius), y, centreZ+(radius+d)*Math.cos(u/radius),
];
export const xyz = ([x,z]:Point, y:number):Vec3 => [x,y,z];
export const bowPath: Plan = Array.from({length:21},(_,i)=>{
  const [x,,z] = bow((10-i)*radius*halfArc/10,0);
  return [x,z];
});

// Elevations are drawn facing the intersection of Pudong Avenue and Pudong
// South Road. The two folded wings share a recessed black-glass knife edge.
export const wing: Plan = [
  [frontX,frontZ],[-frontX,frontZ],[-34.15,.26],[-21.45,-13.72],
  [20.95,-14.64],[34.35,-1.02],
];
export const setback: Plan = [
  [frontX,frontZ],[-frontX,frontZ],[-30.3,3.925],[-29.65,3.17],[-30.32,2.49],
  [-27.36,-7.215],[-21.45,-13.72],[20.95,-14.64],[27.08,-8.409],
  [30.28,2.18],[29.69,2.85],[30.3,3.146],
];
export const rear: Plan = [[-21.45,-13.72],[-10.6,-13.95],[-2.77,-16.7],[2.77,-16.7],[10.6,-14.42],[20.95,-14.64]];
export const podium: Plan = [
  ...bowPath,wing[1],wing[2],...rear,wing[5],wing[0],
];

export function marineKit(lots:Lot, material:MaterialFactory, font:Font) {
  const site=block('Marine Tower',[718,1408],lots,material);
  const {g,finish}=site;
  const [east,west]=site.outline(164972442);
  const heading=Math.atan2(east[1]-west[1],east[0]-west[0]);
  const origin:Point=[
    (east[0]+west[0])*.5+frontZ*Math.sin(heading),
    (east[1]+west[1])*.5-frontZ*Math.cos(heading),
  ];

  const batch=(m:THREE.Material)=>new Members(g,m);
  const m={
    granite:batch(exteriorFinish(finish('Buff granite',0xac8561,.078,.433,.083),'cladding')),
    basalt:batch(heritageFinish(finish('Dark plinth',0x4d3937,.179,.214,.096),'granite')),
    metal:batch(finish('Brushed stainless',0xb0bbc0,.564,.242,.144)),
    mullion:batch(finish('Window rebates',0x384147,.392,.321,.148)),
    graphite:batch(finish('Anthracite',0x1f272d,.163,.524,.153)),
    vent:batch(exteriorFinish(finish('Plant louvres',0x56626a,.373,.47,.076),'louvre')),
    mirror:batch(curtain(finish('Silver ribbon windows',0x90a9b2,.394,.142,.001),'crease')),
    sky:batch(curtain(finish('Ice blue sail',0x72aabb,.368,.18,.001),'laminate')),
    obsidian:batch(curtain(finish('Polished glass fascia',0x293d4a,.362,.211,.001),'bluecap')),
    clear:batch(regentGlass(finish('Low iron glass',0xb1d2d6,.079,.099,.001))),
    gold:batch(heritageFinish(finish('Gilt channel letters',0xf6bf56,.465,.243,.773),'bronze')),
    bronze:batch(heritageFinish(finish('Bronze trim',0x956442,.434,.303,.181),'bronze')),
    enamel:batch(finish('Carmine enamel',0xb62333,.135,.31,.68)),
    blue:batch(finish('Cobalt film',0x1b498d,.08,.37,.287)),
    court:batch(exteriorFinish(finish('Court granite',0xb3a79b,.046,.786,.103),'court')),
    terrazzo:batch(heritageFinish(finish('Polished terrazzo',0xcac6b8,.09,.311,.287),'granite')),
    marble:batch(regentFinish(finish('Pale marble',0xd7d5c9,.106,.325,.306),'calacatta')),
    jade:batch(regentFinish(finish('Verde inlays',0x23483e,.124,.234,.211),'jade')),
    white:batch(regentFinish(finish('Ivory enamel',0xeeeae1,.06,.596,.314),'solid')),
    lamp:batch(regentFinish(finish('Warm diffusers',0xfff3dc,.021,.377,1.62),'shade')),
    timber:batch(regentFinish(finish('Ash veneer',0xc59874,.061,.426,.285),'oak')),
    rug:batch(regentFinish(finish('Charcoal carpet',0x6a6c70,.017,.87,.193),'cloth')),
    textile:batch(regentFinish(finish('Deep blue cloth',0x264554,.055,.762,.225),'linen')),
    screen:batch(finish('Display phosphor',0x58b5cb,.16,.184,.93)),
    walnut:batch(heritageFinish(finish('Sawn walnut',0x744b33,.026,.511,.265),'wood')),
    leaf:batch(bedding(finish('Evergreen',0x2e6339,.018,.802,.182))),
    bud:batch(bedding(finish('Spring green',0x739545,.016,.779,.168))),
    foliage:batch(plantMaterial(finish('Street tree crowns',0xcdd5ad,.008,.86,.06))),
  };
  for(const b of [m.leaf,m.bud,m.enamel]) b.material.side=THREE.DoubleSide;
  const door={
    g,bronze:m.metal.material,seal:m.graphite.material,trim:m.metal.material,
    light:m.lamp.material,glass:m.clear.material,
  };

  function box(b:Members,x:number,y:number,z:number,w:number,h:number,d:number,angle=0) {
    if (angle) panel(g,localFace(x,z,angle),[w,h,d],[0,y,0],b.material);
    else g.box([w,h,d],[x,y,z],b.material);
  }
  function bar(b:Members,f:Face,u:number,y:number,d:number,w:number,h:number,t:number) {
    panel(g,f,[w,h,t],[u,y,d],b.material);
  }
  function sheet(b:Members,f:Face,u:number,lo:number,hi:number,d:number,w:number,
    col=0,row=0,cols=1,rows=1) {
    const l=u-w*.5,r=u+w*.5;
    b.quad(f(r,lo,d),f(r,hi,d),f(l,hi,d),f(l,lo,d),col,row,col+cols,row+rows);
  }
  function slab(b:Members,points:Plan,y:number,top:number) {
    const geometry=new THREE.ExtrudeGeometry(shanghaiShape({points}),{depth:top-y,bevelEnabled:false});
    removeCollinearCaps(geometry);
    g.add(geometry.rotateX(-pi/2),b.material,[0,y,0]);
  }
  function drum(b:Members,x:number,y:number,z:number,r:number,h:number,foot=r,n=16) {
    g.add(new THREE.CylinderGeometry(r,foot,h,n),b.material,[x,y,z]);
  }
  function text(b:Members,f:Face,s:string,at:Vec3,w:number,h:number,d=.055) {
    wordmark(g,f,font,s,at,w,h,b.material,{weight:0,depth:d,spacing:.067,curveSegments:2});
  }
  function complete() {
    Object.values(m).forEach(b=>b.flush());
    const group=site.group();
    for(const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      const role=mesh.material.userData.spaceShaderKey;
      if(role?.startsWith('bund-regent-') && mesh.material!==m.clear.material) {
        const {position:p,normal:n,uv}=geo.attributes;
        // The common interior shader reads sky access and warm spill from UV.
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          const base=y>office-1?office:y>=upper-.03?upper:y>=gallery-.03?gallery:lobby;
          const edge=base===office ? Math.min(frontZ-z,34+x-z) : Math.min(radius-Math.hypot(x,z-centreZ),z+16);
          const contact=Math.max(0,1-3*Math.abs(y-base))*(1-Math.abs(n.getY(i)));
          const radius2=base===office ? (x+11.6)**2+(z-6.2)**2 : x*x+(z-8.15)**2;
          uv.setXY(i,.795+.14/(1+.11*Math.abs(edge))-.195*contact,
            .045+.11/(1+.11*radius2)+.064*Math.max(0,n.getY(i)));
        }
      }
      geo.rotateY(-heading).translate(origin[0],0,origin[1]);
    }
    return group;
  }
  return {g,m,door,box,bar,sheet,slab,drum,text,font,complete};
}
export type Marine=ReturnType<typeof marineKit>;
