import * as THREE from 'three';
import { both, ceiling, pi, seq, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';

// Keep pendant heights and the shooting apertures in the same coordinate
// system as the tables and the soffit. Every shade has an actual diffuser.
export function pendant(k:Room,x:number,z:number,bottom:number,r:number,teal=false,roof=ceiling) {
  const {m,cone,disc,bounce}=k;
  const h=teal?.508:.41,drop=roof-bottom-h;
  cone([x,roof-drop/2,z],.011,drop,m.bronze,.011,5,true);
  cone([x,roof-.026,z],.095,.056,m.lacquer,.095,8);
  cone([x,bottom+h*.5,z],r,h,teal?m.teal:m.amberGlow,.912*r,12,true);
  for(const y of [bottom+.012,bottom+h-.01]) {
    const radius=y>bottom+.1?.953*r:r*1.04;
    cone([x,y,z],radius,.026,m.gold,radius,12,true);
  }
  disc([x,bottom+.008,z],r,m.lamp,12,true);
  disc([x,bottom+h-.002,z],r*.918,m.bronze,12);
  bounce(x,bottom-.135,z,.825);
}

export function diningDrum(k:Room,x:number,z:number) {
  const {m,box,add,cone,disc,bounce,spin}=k;
  const low=2.352,high=3.198;
  cone([x,ceiling-.071,z],.384,.142,m.bronze,.4,24);
  cone([x,3.646,z],.042,.904,m.lacquer,.042,9,true);
  for(const s of both)for(const t of both) {
    k.g.beam([x+s*.174,ceiling-.078,z+t*.174],[x+s*.649,high-.071,z+t*.649],.014,m.gold);
  }
  // A silk-lined drum inside fine vertical bronze fins, with a shallow
  // turned dish over the centre of the lazy Susan.
  cone([x,(low+high)/2,z],.953,high-low,m.amberGlow,.953,40,true);
  for(const h of [low,high]) {
    add(new THREE.TorusGeometry(.964,.029,6,40).rotateX(pi/2),[x,h,z],m.gold);
    cone([x,h+(h===high?-.054:.054),z],.964,.044,m.bronze,.964,40,true);
  }
  for(const i of seq(48)) {
    const a=i*2*pi/48;
    box(x+.972*Math.sin(a),(low+high)/2,z+.972*Math.cos(a),.018,high-low,.027,m.bronze,-a);
  }
  spin([x,low,z],[[.323,-.109],[.714,-.056],[.945,.021]],m.cream,32);
  disc([x,low-.112,z],.331,m.lamp,24,true);
  disc([x,high-.003,z],.953,m.bronze,32);
  bounce(x,low-.281,z,1.443);
  for(const i of seq(6)) {
    const t=pi*i/3;
    bounce(x+1.109*Math.sin(t),low-.08,z+1.109*Math.cos(t),.385);
  }
}

export function lobbyCeiling(k:Room) {
  const {box,m,spot}=k;
  box(-10.616,3.918,7.421,5.946,.717,3.959,m.lacquer);
  for(const z of [5.794,8.993]) {
    box(-10.652,3.545,z,5.496,.056,.067,m.amberGlow);
    box(-10.617,3.507,z+.064,5.612,.117,.071,m.bronze);
  }
  for(const x of [-12.741,-11.27,-9.375])for(const z of [6.423,8.448])spot(x,3.56,z,.758);
  for(const s of both)pendant(k,-9.015,7.332+s*.583,2.184+s*.172,.137,false,3.57);
}
