import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, panel, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';
import { band, polar, TAU } from './space-shanghai-pearl-base-kit';
import type { Vec3 } from './space-state';

export const level = 98;
export const shell = 22.52;
export const roof = 104.57;
export function kit(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('Pearl flight gallery',[-365,1280],lots,material);
  const { g,finish }=site;
  const coat=(role:string,c:number,m:number,r:number,l:number)=>new Members(g,finish(role,c,m,r,l));
  const lamp=(role:string,c:number,warm=false)=>new Members(g,peaceInteriorFinish(
    finish(role,c,.036,.438,.012),warm?'wick':'opal'));
  const m={
    silver:coat('Brushed alloy',0xbcc9d1,.51,.35,.222),
    steel:coat('Machined edges',0x7592a0,.58,.29,.196),
    rim:coat('Anodised ribs',0x314455,.37,.37,.197),
    rubber:coat('Black joint',0x101826,.061,.727,.122),
    enamel:new Members(g,exteriorFinish(finish('Ivory shells',0xd5dddf,.241,.375,.204),'aluminium')),
    plate:coat('Ceramic casing',0xeae7e1,.13,.353,.262),
    liner:coat('Deep blue liner',0x1c2c41,.139,.557,.169),
    louvre:new Members(g,exteriorFinish(finish('Grilles',0x26384b,.29,.619,.122),'louvre')),
    stone:new Members(g,exteriorFinish(finish('Terrazzo',0xbab7ac,.041,.564,.202),'terrace')),
    floor:coat('Non-slip deck',0x455667,.223,.504,.24),
    seat:coat('Dark seat fabric',0x192231,.019,.706,.205),
    orange:coat('Tangerine enamel',0xe17739,.169,.433,.274),
    rust:coat('Red earth',0x9d4935,.135,.467,.235),
    lens:coat('Equipment display',0x0c2133,.43,.16,.126),
    glass:new Members(g,regentGlass(finish('Polished glass',0x9fbeca,.097,.135,.001))),
    screen:lamp('Unlit projection surface',0x203149),
    blue:lamp('Blue reticle',0x3485cc),
    aqua:lamp('Cyan wayfinding',0x4adaee),
    white:lamp('Diffused lighting',0xe4f7ff),
    amber:lamp('Amber guide',0xffab57,true),
    warm:lamp('Warm lighting',0xffe1c1),
  };
  const box=(batch:Members,face:Face,size:Vec3,at:Vec3)=>panel(g,face,size,at,batch.material);
  function sign(face:Face,txt:'90M'|'98M',at:Vec3,w:number,h:number,metal=m.white) {
    wordmark(g,face,font,txt,at,w,h,metal.material,{depth:.012,weight:0,curveSegments:2});
  }
  // Make closed cylinders only where the end of a spindle or wheel is
  // exposed. Long handrails use the shared open-section member primitive.
  function pin(mat:Members,from:Vec3,to:Vec3,r:number,n=10,r1=r) {
    const a=new THREE.Vector3(...from), b=new THREE.Vector3(...to);
    const axis=b.sub(a);
    const length=axis.length();
    const turn=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    const geometry=new THREE.CylinderGeometry(r1,r,length,n);
    g.add(geometry,mat.material,a.addScaledVector(axis,length*.5).toArray(),turn);
  }
  function spot(pos:Vec3,r=.116,warm=false) {
    const [x,y,z]=pos, pivot:Point=[x,z];
    band(m.rim,[[r,y-.061],[r*1.17,y-.061],[r*1.3,y-.028],[r*1.3,y+.009]],12,0,TAU,pivot);
    band(m.silver,[[r,y-.017],[r,y-.062]],12,0,TAU,pivot);
    for(let i=0;i<12;++i) {
      (warm?m.warm:m.white).triangle([x,y-.047,z],polar(i*TAU/12,r,y-.05,pivot),
        polar((i+1)*TAU/12,r,y-.05,pivot));
    }
  }
  function finishGroup() {
    for(const batch of Object.values(m)) batch.flush();
    const group=site.group();
    for(const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      if(!mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) continue;
      mesh.castShadow=false;
      const uv=mesh.geometry.getAttribute('uv');
      for(let i=0;i<uv.count;++i) uv.setXY(i,.83,.053);
    }
    return group;
  }
  return {g,m,box,pin,spot,sign,finishGroup};
}

export type FlightKit = ReturnType<typeof kit>;
