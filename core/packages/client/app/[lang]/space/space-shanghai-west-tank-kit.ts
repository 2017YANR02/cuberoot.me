import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { plot, type Plot } from './space-xuhui-plot';
import { ring, tau } from './space-xuhui-kit';
import { bearing, polar3, world } from './space-xuhui-survey';
import { fourth, third, fourFloors, threeFloor, terraceSoffit } from './space-shanghai-west-tank-plan';

type Drum = typeof third | typeof fourth;
export const innerThree = 11.18, innerFour = 13.22;
export const pair = [-1, 1] as const;
export const circle = (r: number, a: number, y: number) => polar3(0,0,r,a,y);

export function finishes(p: Plot) {
  // Use the same mineral shading as the waterfront masonry for the exposed
  // aggregates and the room material's two baked channels for the white paint.
  regentFinish(p.paint('gesso',0xf6f7f6,.018,.71,.34),'solid');
  regentFinish(p.paint('milk',0xe3e7e9,.065,.55,.267),'solid');
  regentFinish(p.paint('opal',0xfff4e5,.03,.31,1.34),'shade');
  regentGlass(p.paint('museum glass',0xc7d8dc,.083,.134,.003));
  heritageFinish(p.paint('resin',0x42464b,.112,.211,.13),'granite');
  heritageFinish(p.paint('tuff',0xb2a596,.028,.765,.088),'granite');
  heritageFinish(p.paint('chalk stone',0xe1dccc,.021,.71,.106),'granite');
  heritageFinish(p.paint('earth',0x724c3a,.028,.93,.077),'granite');
  heritageFinish(p.paint('slag',0x373a3f,.22,.63,.071),'granite');
  heritageFinish(p.paint('clay',0xb76542,.039,.837,.09),'granite');
  heritageFinish(p.paint('nickel',0xc4c7c6,.62,.302,.097),'bronze');
  p.paint('carbon',0x1f2226,.215,.372,.059);
  p.paint('joint',0x191b1f,.09,.75,.022);
  p.paint('track',0x979b9e,.42,.44,.097);
  p.paint('paper',0xfffaf0,.012,.86,.33);
  p.paint('vermilion',0xb44827,.063,.63,.178);
  p.paint('indigo',0x29465f,.03,.71,.144);
  p.paint('turquoise',0x268581,.035,.64,.17);
  p.paint('ochre',0xd19943,.034,.61,.164);
}

// Shallow occlusion at real wall/floor and wall/soffit junctions. Fixture
// spill is painted in UV.y, leaving all glass UVs and regular finishes alone.
function wash(mesh: THREE.Mesh, d: Drum) {
  const geometry = mesh.geometry;
  const {position, uv} = geometry.attributes;
  const r = d.n === 3 ? innerThree : innerFour;
  const levels = d.n === 3 ? [threeFloor, d.eave] : [...fourFloors, terraceSoffit];
  const c = Math.cos(bearing), s = Math.sin(bearing);
  for(let i=0; i<position.count; i++) {
    const y = position.getY(i), a = position.getX(i), b = position.getZ(i);
    const x = a*c+b*s, z = b*c-a*s, radial = Math.hypot(x,z);
    const angle = Math.atan2(x,z);
    let gap = Infinity;
    for(const h of levels) gap = Math.min(gap, Math.abs(y-h));
    const occlusion = .93 - .32*Math.exp(-gap*4.1) - .085*Math.exp(-Math.abs(radial-r)*4);
    const dome = .106*Math.exp(-radial*.178) + .12*Math.exp(-((radial-1.4)**2)*.66);
    const pools = (.59+.41*Math.cos(12*angle))**3 * Math.exp(-((y-7.43)**2)/8);
    const bay = (.52+.48*Math.cos(2.2*(Math.abs(x)>Math.abs(z)?z:x)))**3;
    const spill = d.n === 3 ? .048 + dome + .154*pools : .077 + .088*bay;
    uv.setXY(i,occlusion,spill);
  }
}

// plot() handles the Xuhui survey rotation and grouping exactly as it does
// for the original five drums. Its parent datum is world Y=0, not -0.65.
export function gallery(d: Drum, lots: Lot, material: MaterialFactory, font: Font, build:(p:Plot)=>void) {
  const title = 'TANK '+d.n+' gallery';
  const group = plot(title,[0,0],p=>{
    finishes(p);
    build(p);
  })(lots,material,font,[]);
  const [x,z] = world(d.x,d.z);
  group.position.set(x,0,z);
  for(const mesh of group.children) if(mesh instanceof THREE.Mesh) {
    if(mesh.material.userData.spaceShaderKey === 'bund-regent-solid-v1') wash(mesh,d);
    if(mesh.material.transparent || mesh.material.name==='opal') mesh.castShadow=false;
  }
  return group;
}

export function disk(p:Plot,k:string,x:number,y:number,z:number,r:number,n=24) {
  // The positive sweep on the survey frame points upward at the centre.
  for(let i=0;i<n;i++)p.tri(k,[x,y,z],polar3(x,z,r,tau*i/n,y),polar3(x,z,r,tau*(i+1)/n,y));
}

export function deck(p:Plot, r:number, h:number, holes:Plan[] = []) {
  const points = ring(0,0,r,144);
  p.g.extrude({points,holes},h-.185,.185,p.finishMaterial('resin'));
}

// Recessed optics, aimed in world space, with a rolled snoot. Each face
// ring follows the same unit axis as the corresponding viewing cone.
export function spot(p:Plot, anchor:Vec3, target:Vec3, body='carbon', scale=1) {
  const a=new THREE.Vector3(...anchor);
  const forward=new THREE.Vector3(...target).sub(a).normalize();
  const side = new THREE.Vector3(1,0,0);
  if(Math.abs(forward.x)>.9)side.set(0,0,1);
  side.cross(forward).normalize();
  const up=forward.clone().cross(side);
  const sample=(t:number,h:number,r:number):Vec3=>a.clone()
    .addScaledVector(forward,h*scale).addScaledVector(side,r*scale*Math.cos(t))
    .addScaledVector(up,r*scale*Math.sin(t)).toArray();
  const sections:[string,number,number,number,number][]=[
    [body,0,.052,.038,.075],[body,.038,.075,.211,.075],
    ['track',.211,.075,.229,.075],[body,.229,.075,.229,.058],
    ['joint',.229,.058,.207,.058],
  ];
  for (let j=0; j<12; j++) {
    const t=j*tau/12, next=(j+1)*tau/12;
    for (const [k,y0,r0,y1,r1] of sections) {
      p.quad(k,sample(t,y0,r0),sample(next,y0,r0),sample(next,y1,r1),sample(t,y1,r1));
    }
    p.tri('opal',sample(0,.207,0),sample(t,.207,.058),sample(next,.207,.058));
    p.tri(body,sample(0,0,0),sample(next,0,.052),sample(t,0,.052));
  }
}
