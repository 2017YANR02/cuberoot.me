import * as THREE from 'three';
import type { Engine } from './diesel';
import { box, mesh, ring, rod, type ShipKit, type XYZ } from './kit';

// Keep the near face sectioned for the moving big ends. The port bank
// carries full-height webbing and separate crankcase inspection doors.
export function serviceSide(kit:ShipKit,e:Engine,frame:THREE.Group,base:number,width:number) {
  const {x,y,first,start,end,phases,pitch,bore:b,cap,side,part}=e;
  const panels=part(kit,'service','检修门与油路','Inspection doors and oil lines',[side*11*b,-2.3*b,0]);
  const green=kit.paint(0x326a5b,.44,.21),deep=kit.paint(0x214940,.49,.21);
  const iron=kit.paint(0x344342,.43,.44),silver=kit.paint(0xc9cbbf,.32,.62);
  const brass=kit.paint(0xbb8d4d,.37,.47),red=kit.paint(0xac3829,.43);
  const mid=(start+end)/2;
  const face=new THREE.Shape();
  const lower=base-y,top=cap-y;
  face.moveTo(-width,lower);
  face.lineTo(-width,lower+.53*b);
  face.lineTo(-.92*b,top-.48*b);
  face.lineTo(.92*b,top-.48*b);
  face.lineTo(width,lower+.53*b);
  face.lineTo(width,lower);
  face.closePath();
  const bearing=new THREE.Path();
  bearing.absarc(0,0,.477*b,0,2*Math.PI,false);
  face.holes.push(bearing);
  const wall=new THREE.ExtrudeGeometry(face,{depth:.195*b,bevelEnabled:false,curveSegments:10});
  for(const z of [start,end]) {
    mesh(frame,green,wall).position.set(x,y,z-.0975*b);
    ring(frame,silver,[x,y,z],.513*b,.102*b);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      const u=x+.784*b*Math.cos(a),v=y+.784*b*Math.sin(a);
      rod(frame,iron,[u,v,z-.146*b],[u,v,z+.146*b],.067*b,6);
    }
  }
  const inner=x-width,door=y+.18*b;
  box(panels,deep,[inner+.045*b,(base+cap-.64*b)/2,mid],[.119*b,cap-base-.64*b,end-start]);
  box(frame,green,[x+width,base+.62*b,mid],[.194*b,.58*b,end-start]);
  const inlet=x+width+.29*b;
  const pipeY=cap-.78*b;
  for(const h of [pipeY,pipeY-.24*b]) {
    rod(panels,brass,[inlet,h,start],[inlet,h,end],.053*b);
    rod(panels,brass,[inlet,h,end],[x+1.37*b,h,end],.053*b);
  }
  for(const [i] of phases.entries()) {
    const z=first+i*pitch;
    const run=(m:THREE.Material,a:number,c:number,r:number) =>
      rod(panels,m,[inner+a*b,door,z],[inner+c*b,door,z],r*b,16);
    run(iron,.03,-.057,.833);
    run(green,-.057,-.144,.745);
    run(deep,-.144,-.191,.462);
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      const v=door+.629*b*Math.sin(a),w=z+.629*b*Math.cos(a);
      rod(panels,silver,[inner-.14*b,v,w],[inner-.212*b,v,w],.056*b,6);
    }
    rod(panels,silver,[inlet,pipeY,z],[inlet,base+.69*b,z],.043*b,6);
    rod(panels,silver,[inlet,base+.69*b,z],[x+width,base+.69*b,z],.043*b,6);
    box(panels,green,[inlet,pipeY-.12*b,z],[.236*b,.45*b,.279*b]);
    rod(panels,brass,[inlet,pipeY-.14*b,z],[inlet+.228*b,pipeY-.14*b,z],.082*b);
  }
  const valve:XYZ=[inlet+.317*b,pipeY-.105*b,first];
  ring(panels,red,valve,.286*b,.038*b,[0,Math.PI/2,0],20);
  for(let i=0;i<3;i++) {
    const a=i*2*Math.PI/3;
    rod(panels,red,valve,[valve[0],valve[1]+.284*b*Math.cos(a),valve[2]+.284*b*Math.sin(a)],.024*b,5);
  }
  rod(panels,silver,[inlet,pipeY-.105*b,first],valve,.055*b);
}
