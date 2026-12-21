import * as THREE from 'three';
import type { CivicWorks } from './space-shanghai-civic';
import type { Vec3 } from './space-state';
import { localFace, onFace, panel, type Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';

export type SignalHead = [...Vec3,...Point,...Vec3,number,number,...number[]];
export type AvenueLamp = [...Vec3,number,...Vec3,...Point,number,number];

// The shafts and stop bars are set out with the crossing. Rotate each
// head separately, looking back at its approach. Lenses are unpowered
// coloured glass. Traffic on the existing network has no signal phases.
export function signalHead({g,surface}: CivicWorks, row: SignalHead) {
  const [x,y,z,nx,nz,w,h,d,diameter,rows,...button] = row;
  const f = localFace(x,z,Math.atan2(-nx,nz));
  const housing = surface('charcoal'), hood = surface('graphite-metal');
  panel(g,f,[w,h,d],[0,y,0],housing);
  const pitch = h/(rows+.13);
  for (let i=0;i<rows;i++) {
    const axis=y+pitch*((rows-1)*.5-i);
    const lens=surface(i===0?'lens-red':i===rows-1?'lens-green':'lens-amber');
    const face=new THREE.CircleGeometry(diameter*.5,14).translate(0,axis,d*.5+.009);
    onFace(g,f,face,lens);
    // Open below the visor. The two skins meet at its rolled outer lip.
    const lip=new THREE.RingGeometry(diameter*.532,diameter*.565,12,1,-Math.PI*.1,Math.PI*1.2);
    onFace(g,f,lip.translate(0,axis,d*.5+diameter*.565),hood);
    for (const inner of [false,true]) {
      const r=diameter*(inner?.532:.565);
      const shell=new THREE.CylinderGeometry(r,r,diameter*.57,12,1,true,-Math.PI*.6,Math.PI*1.2);
      shell.rotateX(Math.PI*.5).rotateZ(Math.PI).translate(0,axis,d*.5+diameter*.28);
      if(inner) {
        const index=shell.index!.array;
        for(let j=0;j<index.length;j+=3)[index[j],index[j+1]]=[index[j+1],index[j]];
      }
      onFace(g,f,shell,hood);
    }
  }
  if(button.length===3) {
    const [bx,by,bz]=button;
    const box=localFace(bx,bz,Math.atan2(-nx,nz));
    panel(g,box,[.146,.225,.113],[0,by,0],surface('signal-button'));
    onFace(g,box,new THREE.CircleGeometry(.046,12).translate(0,by,.059),housing);
  }
}

export function avenueLamp({g,surface}: CivicWorks,row: AvenueLamp) {
  const [x,y,z,top,hx,hy,hz,nx,nz,len,width]=row;
  const shaft=surface('silver-grey-metal'), trim=surface('graphite-metal');
  const f=localFace(hx,hz,Math.atan2(-nx,nz));
  const shoulder:Vec3=[x,top-.64,z], elbow:Vec3=[x+nx*.76,top-.12,z+nz*.76];
  g.add(new THREE.CylinderGeometry(.058,.0965,top-y+.43,9),shaft,[x,(y+top-.55)/2,z]);
  member(g,trim,[x,y-.09,z],[x,y+.575,z],.28,.28,true);
  member(g,shaft,shoulder,elbow,.101,.101,true);
  member(g,shaft,elbow,f(0,hy,-len*.38),.095,.095,true);
  panel(g,f,[width,.137,len],[0,hy,0],trim);
  panel(g,f,[width*.87,.037,len*.71],[0,hy-.077,len*.084],surface('warm-led'));
}
