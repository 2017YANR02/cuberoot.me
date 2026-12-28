import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, between, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// OSM contributors, huangpu.json, relation/12899002. All three polygons
// have the same id. Looking up that id in Lot retains just the link.
export const origin: Point = [1348.1,874.1];
const heading = Math.atan2(5.5,43.1);
function local(ring: Plan): Plan {
  const c = Math.cos(heading), s = Math.sin(heading);
  return ring.map(([x,z]) => {
    const u = x-origin[0], v = z-origin[1];
    return [u*c-v*s,u*s+v*c];
  });
}
export const west = local([
  origin,[1353.6,917.2],[1364.6,915.8],[1366.8,893.5],[1367.1,891],[1359.6,872.6],
]);
export const east = local([
  [1377.4,888.7],[1376.7,892.1],[1374.4,903],[1375.6,909.8],[1377.3,914.1],
  [1383.7,930.9],[1395.5,929.1],[1395.7,910.5],[1389.5,886.8],
]);
export const link = local([
  [1364.6,915.8],[1377.3,914.1],[1375.6,909.8],[1374.4,903],[1376.7,892.1],[1366.8,893.5],
]);

// Local Y. Glass head heights from the architect's longitudinal section.
// A narrow plant screen above the final office pair completes the 142.80 m ridge.
export const grade=.21, lobby=1.11, plaza=6.01, deck=grade+11.8;
export const paired = (i:number) => deck + 8.6*Math.min(12,i) + 9.6*Math.max(0,Math.min(2,i-12)) + 8.6*Math.max(0,i-14);
export const meeting = paired(7), linkTop = paired(9), eastTop = paired(10), westTop = paired(15);
export const pt = ([x,z]:Point, y:number):Vec3 => [x,y,z];
export const alongZ = (a:Point,b:Point,z:number) => between(a,b,(z-a[1])/(b[1]-a[1]));

export function polyKit(lots:Lot, material:MaterialFactory, font:Font) {
  const site=block('Poly Plaza E',origin,lots,material);
  const {g,finish}=site;
  const batch=(mat:THREE.Material) => new Members(g,mat);
  const m={
    sky:batch(curtain(finish('Pale blue insulated glass',0x82a7b1,.40,.13,.001),'crease')),
    smoke:batch(curtain(finish('Graphite double skin',0x3a545f,.37,.15,.001),'laminate')),
    clear:batch(regentGlass(finish('Low iron glass',0xbddce1,.09,.12,.001))),
    bronze:batch(exteriorFinish(finish('Champagne fins',0x9c8980,.56,.32,.10),'bronze')),
    graphite:batch(finish('Dark extrusions',0x3d3a3d,.46,.35,.10)),
    steel:batch(finish('Stainless steel',0xb8c1c1,.66,.21,.15)),
    deep:batch(finish('Shadow gap',0x171b20,.11,.56,.08)),
    grille:batch(exteriorFinish(finish('Louvres',0x40444a,.45,.45,.06),'louvre')),
    kerb:batch(exteriorFinish(finish('Stone stairs',0xa29993,.09,.63,.12),'court')),
    paving:batch(regentFinish(finish('Polished basalt',0x4d4b49,.14,.32,.22),'tile')),
    stone:batch(exteriorFinish(finish('Buff travertine',0xd0bda5,.09,.51,.28),'cladding')),
    white:batch(regentFinish(finish('White columns',0xe6e4dd,.06,.54,.28),'solid')),
    cream:batch(regentFinish(finish('Porcelain',0xe7d8c5,.11,.35,.28),'calacatta')),
    ash:batch(regentFinish(finish('Oak screen',0xb7865d,.08,.51,.23),'oak')),
    walnut:batch(regentFinish(finish('Dark veneer',0x6e4934,.09,.37,.23),'walnut')),
    jade:batch(regentFinish(finish('Patinated bronze',0x317266,.33,.28,.27),'jade')),
    leather:batch(regentFinish(finish('Leather',0x292729,.06,.41,.18),'cloth')),
    linen:batch(regentFinish(finish('Office carpet',0xa39b92,.025,.79,.20),'rug')),
    leaf:batch(finish('Laurel foliage',0x3c642f,.017,.73,.19)),
    spring:batch(finish('New foliage',0x709248,.017,.76,.21)),
    red:batch(finish('Vermilion',0xbc432a,.05,.61,.23)),
    brass:batch(finish('Brushed brass',0xe0b46c,.53,.33,.25)),
    opal:batch(regentFinish(finish('Opaline diffusers',0xe5f0ff,.01,.32,1.18),'shade')),
    lamp:batch(regentFinish(finish('Warm spotlights',0xffefd2,.01,.33,1.68),'shade')),
  };
  m.leaf.material.side=m.spring.material.side=m.red.material.side=THREE.DoubleSide;
  const box=(b:Members,x:number,y:number,z:number,w:number,h:number,d:number) =>
    g.box([w,h,d],[x,y,z],b.material);
  const cylinder=(b:Members,x:number,y:number,z:number,r:number,h:number,base=r,n=16) =>
    g.add(new THREE.CylinderGeometry(r,base,h,n),b.material,[x,y,z]);
  function slab(b:Members,points:Plan,low:number,high:number,holes:Plan[]=[]) {
    const f=new THREE.ExtrudeGeometry(shanghaiShape({points,holes}), {depth:high-low,bevelEnabled:false});
    g.add(f.rotateX(-Math.PI/2),b.material,[0,low,0]);
  }
  // Positive depth is out of an anticlockwise ring. The units of each
  // curtain UV are one glazed bay horizontally and one office level vertically.
  function edge(a:Point,b:Point) {
    const span=length(a,b), dx=(b[0]-a[0])/span, dz=(b[1]-a[1])/span;
    const at=(u:number,y:number,d=0):Vec3 => [a[0]+dx*u+dz*d,y,a[1]+dz*u-dx*d];
    const pane=(mat:Members,l:number,r:number,lo:number,hi:number,d=0,
      u=0,v=0,cols=1,rows=1) => {
      mat.quad(at(l,lo,d),at(l,hi,d),at(r,hi,d),at(r,lo,d),u,v,u+cols,v+rows);
    };
    // Closed along the visible faces, open only at the joins to the next member.
    function band(mat:Members,lo:number,hi:number,back:number,out:number,l=0,r=span) {
      pane(mat,l,r,lo,hi,out,0,lo,r-l,hi-lo);
      mat.quad(at(l,hi,out),at(l,hi,back),at(r,hi,back),at(r,hi,out));
      mat.quad(at(l,lo,back),at(l,lo,out),at(r,lo,out),at(r,lo,back));
      pane(mat,r,l,lo,hi,back);
    }
    function post(mat:Members,u:number,width:number,lo:number,hi:number,back:number,out:number) {
      const l=u-width/2,r=u+width/2;
      pane(mat,l,r,lo,hi,out);
      mat.quad(at(l,lo,back),at(l,hi,back),at(l,hi,out),at(l,lo,out));
      mat.quad(at(r,lo,out),at(r,hi,out),at(r,hi,back),at(r,lo,back));
      pane(mat,r,l,lo,hi,back);
    }
    return {span,at,pane,band,post};
  }
  function complete() {
    Object.values(m).forEach(member=>member.flush());
    const group=site.group();
    for(const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      if(mesh.material!==m.clear.material && mesh.material.userData.spaceShaderKey?.startsWith('bund-regent-')) {
        const {position:p,normal:n,uv}=geo.attributes;
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          const high=y>meeting-1, floor=high?meeting:y>=plaza-.03?plaza:lobby;
          const edge=high ? z-21.5 : Math.min(60.6-z,z,x,39-x);
          const shadow=Math.max(0,1-3*Math.abs(y-floor))*(1-Math.abs(n.getY(i)));
          const dist=(x-18)**2+(z-(high?25.5:51))**2;
          uv.setXY(i,.77+.18/(1+.12*Math.abs(edge))-.18*shadow,
            .055+.125/(1+.05*dist)+.065*Math.max(0,n.getY(i)));
        }
      }
      geo.rotateY(heading);
    }
    return group;
  }
  return {m,g,box,cylinder,slab,edge,font,complete};
}
export type PolyKit=ReturnType<typeof polyKit>;
