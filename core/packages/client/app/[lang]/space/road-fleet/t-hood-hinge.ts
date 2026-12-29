import * as THREE from 'three';
import { box, rod } from '../vessels/kit';
import type { RoadKit, XYZ } from './kit';
import { joint, mount } from './t-cab-forms';
import { collar } from './t-engine-geometry';

// Deere AL207042 rear hinge and AL231077 lift support. The pin locations
// and 60 degree service angle are estimates. The 434747 replacement strut
// allows 410–710 mm between eye centres. Both eyes must follow their pins.
const axis:XYZ=[0,1.883,-.331];
const serviceAngle=Math.PI/3;

function support(k:RoadKit,steel:THREE.Material,hinge:THREE.Group,leaf:THREE.Group,s:number) {
  const fixed=k.part('bonnet'),x=s*.372;
  const base:XYZ=[x,1.52,-.375],tip:XYZ=[x,1.811,-.73];
  // A pair of side cheeks captures the pin. The moving eye sits between
  // them, on a short arm bonded to the longitudinal stiffener.
  const a=s*.257;
  for(const offset of [-.029,.029]) {
    box(fixed,steel,[a+offset,1.863,-.302],[.013,.062,.077]);
    rod(fixed,k.alloy,[a+offset,1.85,-.346],[a+offset,1.85,-.338],.008,6);
  }
  rod(fixed,k.alloy,[a-.044,axis[1],axis[2]],[a+.044,axis[1],axis[2]],.01,16);
  collar(leaf,k.black,[a,axis[1],axis[2]],.019,.0105,.042,20,false).rotation.z=Math.PI/2;
  box(leaf,steel,[a,1.884,-.404],[.034,.017,.118]);
  box(leaf,k.black,[a,1.899,-.444],[.072,.017,.103]);
  // The bottom support bolts to the firewall, independently of the
  // detachable lower valance and the exhaust on the right.
  box(fixed,k.black,[x-s*.025,1.52,-.327],[.021,.05,.129]);
  rod(fixed,steel,[x-s*.025,base[1],base[2]],[x+s*.017,base[1],base[2]],.009,12);
  box(leaf,k.black,[x+s*.025,1.853,tip[2]],[.016,.098,.043]);
  box(leaf,steel,[x+s*.025,1.888,tip[2]],[.055,.019,.133]);
  rod(leaf,steel,[x+s*.025,tip[1],tip[2]],[x-s*.017,tip[1],tip[2]],.009,12);
  for(const z of [-.778,-.683])
    rod(leaf,k.alloy,[x+s*.025,1.873,z],[x+s*.025,1.879,z],.007,6);

  // The piston and barrel are both rigid. The barrel slides on the
  // actuator axis, with a gland and a small overlap even at full travel.
  const ram=mount(fixed,base),sleeve=mount(ram,[0,0,0]);
  ram.name='Hood piston';
  sleeve.name='Hood cylinder';
  for(const end of [ram,sleeve])
    collar(end,k.black,[0,0,0],.016,.0095,.021,16,false).rotation.z=Math.PI/2;
  rod(ram,k.alloy,[0,.011,0],[0,.356,0],.006,12);
  const tube=(mat:THREE.Material,r:number,top:number,bottom:number)=>
    collar(sleeve,mat,[0,-(top+bottom)/2,0],r,.0065,bottom-top,16,false);
  tube(k.black,.014,.013,.358);
  tube(steel,.015,.358,.376);
  tube(k.rubber,.011,.376,.379);
  for(const y of [.035,.341]) tube(k.alloy,.0145,y,y+.003);
  const localTip=new THREE.Vector3(...tip).sub(hinge.position);
  const delta=new THREE.Vector3();
  k.animate(ram,()=>{
    delta.copy(localTip).applyQuaternion(hinge.quaternion).add(hinge.position).sub(ram.position);
    ram.rotation.x=Math.atan2(delta.z,delta.y);
  });
  k.animate(sleeve,()=>{ sleeve.position.y=delta.length(); });
}

export function hoodHinges(k:RoadKit,steel:THREE.Material) {
  // Preserve separate pick, visibility and explosion transforms. All three
  // subassemblies have the same rear pivot in their own part coordinates.
  const hinged=(id:'bonnet'|'grille'|'headlights')=>{
    const {pivot,leaf}=joint(k.part(id),axis);
    pivot.name='Hood hinge';
    k.motion(pivot,'open',serviceAngle);
    return {pivot,leaf};
  };
  const {pivot,leaf:bonnet}=hinged('bonnet');
  const grille=hinged('grille').leaf,lamps=hinged('headlights').leaf;
  if(!k.ride) for(const s of [-1,1]) support(k,steel,pivot,bonnet,s);
  return {bonnet,grille,lamps};
}
