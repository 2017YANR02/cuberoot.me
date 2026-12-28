import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, onFace, panel, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import labels from './space-shanghai-inscriptions.json';
import { printSign } from './space-bund-chen-square-inscriptions';
import { bundDeckY, bundWestX } from './space-bund-promenade-grade';
import type { PromenadeMaterials } from './space-bund-promenade-materials';
import { promenadeOrigin, type PromenadeMesh } from './space-bund-promenade-mesh';
import type { GarageMouth } from './space-bund-promenade-plaza';

// No. 49 beside the signal tower. The photographed sign has a reversed P,
// separate entrance panel, number plaque and red-bordered height limit.
function entrance(g:CityGeometry,f:Face,m:PromenadeMaterials,font:Font,w:number,h:number) {
  const plate=(x:number,width:number) => panel(g,f,[width,.761,.095],[x,2.537,.092],m.blue);
  const legend=(text:string,x:number,width:number,height:number) =>
    printSign(g,f,font,text,[x,2.537,.145],width,height,m.chalk);
  panel(g,f,[.574,.761,.095],[-2.113,2.537,.092],m.chalk);
  printSign(g,f,font,'P',[-2.113,2.57,.145],.373,.529,m.blue);
  panel(g,f,[.197,.065,.009],[-2.023,2.256,.142],m.blue);
  plate(-.735,2.168);
  legend(labels.bundGarage,-.735,2.018,.494);
  plate(1.396,1.084);
  legend(labels.bundGarageEntry,1.396,.884,.492);
  panel(g,f,[.462,.166,.023],[.055,2.01,.058],m.caution);
  printSign(g,f,font,'49',[.055,2.01,.073],.218,.101,m.strut);
  plate(2.941,.915);
  onFace(g,f,new THREE.RingGeometry(.232,.301,24).translate(2.941,2.537,.145),m.red);
  onFace(g,f,new THREE.CircleGeometry(.232,24).translate(2.941,2.537,.145),m.chalk);
  printSign(g,f,font,'1.9m',[2.941,2.537,.151],.368,.116,m.strut);
  const span=w-.085;
  panel(g,f,[2*span,.079,.122],[0,h+.017,.018],m.strut);
  for(let i=0;i<10;++i)
    panel(g,f,[span*.10,.074,.012],[-span+(i+.25)*span*.2,h+.017,.084],m.caution);

  // Louvred ventilation with a pale surround, reader island and striped
  // guide post in the recess. Only the legible inscriptions are modelled.
  panel(g,f,[.059,.779,.873],[w-.021,.838,-.834],m.joint);
  for(let i=0;i<11;++i) panel(g,f,[.045,.045,.82],[w-.065,.513+i*.064,-.834],m.rail);
  panel(g,f,[.522,.145,2.866],[-1.26,-.583,-2.946],m.dark);
  panel(g,f,[.184,.861,.148],[-.992,-.176,-2.151],m.red);
  panel(g,f,[.066,.305,.081],[-.94,.23,-2.151],m.red);
  panel(g,f,[2.148,.072,.064],[.065,.34,-2.152],m.chalk);
  for(let i=0;i<6;++i) panel(g,f,[.152,.069,.008],[-.815+.344*i,.34,-2.118],m.red);
  panel(g,f,[.354,.049,.335],[1.384,-.627,-1.91],m.strut);
  for(let i=0;i<5;++i) {
    const radius=(i:number)=>.139-.023*i;
    onFace(g,f,new THREE.CylinderGeometry(radius(i+1),radius(i),.128,8,1,true)
      .translate(1.384,-.545+i*.128,-1.91),i%2?m.chalk:m.red);
  }
  panel(g,f,[3.9,1.244,.187],[.17,.754,-5.72],m.strut);
  panel(g,f,[2.813,1.077,.025],[.611,.754,-5.618],m.screen);
  panel(g,f,[.875,1.077,.026],[-1.253,.754,-5.618],m.chalk);
  onFace(g,f,new THREE.RingGeometry(.212,.264,20).translate(-1.253,.754,-5.597),m.red);
  onFace(g,f,new THREE.BoxGeometry(.061,.487,.013).rotateZ(.783).translate(-1.253,.754,-5.595),m.red);
}

// The parking garage uses the hollow floodwall. Each original service
// carriageway ends a couple of metres before the masonry. Join those exact
// endpoints to the opening, leaving the neighbouring pavement untouched.
export function garagePortals(g:CityGeometry, mesh:PromenadeMesh, m:PromenadeMaterials,
  font:Font, mouths:GarageMouth[]) {
  const local=([x,z]:Point):Point=>[x-promenadeOrigin[0],z-promenadeOrigin[1]];
  for(const {slot:[a,b],drive,entry} of mouths) {
    const left:Point=[bundWestX(a),a],right:Point=[bundWestX(b),b];
    const p=front(right,left), f=front(local(right),local(left));
    const w=length(left,right)/2,h=entry?1.67:1.89,depth=5.8,y=bundDeckY(a);
    const l=p(-w,-.64),r=p(w,-.64);
    const li=p(-w,-.684,-depth),ri=p(w,-.684,-depth);
    const lt=p(-w,h),rt=p(w,h);
    const lti=p(-w,h,-depth),rti=p(w,h,-depth);
    const road=([x,z]:Point):Vec3=>[x,-.64,z];
    mesh.quad(m.drive,l,road(drive[0]),road(drive[1]),r);
    const floor=(u:number,d:number)=>p(u,-.64-.044*d/depth,-d);
    const slot=.297;
    mesh.quad(m.drive,l,r,floor(w,.158),floor(-w,.158),
      [[-w,0],[w,0],[w,-.158],[-w,-.158]]);
    mesh.quad(m.drain,floor(-w,.158),floor(w,.158),floor(w,slot),floor(-w,slot),
      [[-w,0],[w,0],[w,1],[-w,1]]);
    mesh.quad(m.drive,floor(-w,slot),floor(w,slot),ri,li,
      [[-w,-slot],[w,-slot],[w,-depth],[-w,-depth]]);
    mesh.quad(m.dark,l,li,lti,lt);
    mesh.quad(m.dark,r,rt,rti,ri);
    mesh.quad(m.joint,lt,lti,rti,rt);
    mesh.quad(m.recess,li,ri,rti,lti);
    mesh.quad(m.stone,lt,rt,p(w,y),p(-w,y));
    for(const side of [-1,1]) {
      panel(g,f,[.35,h+.449,.165],[side*(w+.143),h*.5-.234,.075],m.trim);
      panel(g,f,[.389,.205,.239],[side*(w+.143),h-.111,.107],m.stone);
      panel(g,f,[.166,.129,3.76],[side*(w-.075),h-.078,-1.857],m.rail);
    }
    for(const d of [-.455,-2.45,-4.42]) {
      panel(g,f,[1.32,.065,.17],[0,h-.028,d],m.rail);
      panel(g,f,[1.24,.029,.118],[0,h-.066,d],m.glow);
    }
    const reader=entry?-1.26:1.361;
    panel(g,f,[.374,1.23,.43],[reader,-.073,-1.743],m.machine);
    panel(g,f,[.265,.181,.019],[reader,.361,-1.527],m.blue);
    panel(g,f,[.181,.026,.011],[reader,.163,-1.524],m.chalk);
    panel(g,f,[2*w+1.39,3.071-h,.056],[0,(3.074+h)*.5,.019],m.dark);
    if(entry) entrance(g,f,m,font,w,h);
    else {
      // Only the direction of travel is known at the north exit.
      panel(g,f,[1.203,.69,.085],[0,2.508,.085],m.blue);
      printSign(g,f,font,labels.bundGarageExit,[0,2.508,.132],1.023,.476,m.chalk);
    }
  }
}
