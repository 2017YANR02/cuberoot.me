import {
  beamDepth, brickTops, bridgeEnd, bridgeFloor, bridgeSides, bridgeStart, bridgeTops, flightTop,
  hydrant, kerbLine, pavement, pingfuLamps, pingfuPoint as at, pingfuRoadY, pingfuWalkY,
  sidewalkJoints, span, tail, walkTops,
} from './space-shanghai-huabin-garden-quay-bridge-plan';
import { grades, type GradeCorner } from './space-shanghai-huabin-street-grade';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

const point=(u:number,y:number,v:number):Vec3=>{
  const [x,z]=at(u,v);
  return [x,y,z];
};
export function pingfuBridge(p:Plot) {
  p.paint('lane-line',0xc5a86a,.025,.82,.024);
  p.paint('rail',0x464e51,.36,.51,.014);
  p.paint('zinc',0x878d8d,.33,.62,.017);
  p.paint('lamp',0xffeac6,.03,.44,3.2);
  p.surface('walk-brick','pavers',0x9f7568,.022,.94,.023);
  p.paint('hydrant',0xab362d,.24,.57,.018);
  for(const t of bridgeTops)p.tri('asphalt',...t);
  for(const t of walkTops)p.tri('flags',...t);
  for(const t of brickTops)p.tri('walk-brick',...t);
  for(const t of bridgeSides)p.tri('seat',...t);
  const yaw=heading(at(0,0),at(1,0));
  // The white edge beam and dark recess read even below the deck. Leave
  // water visible at both ends of the short opening, between the abutments.
  const slab=(key:string,u:number,v:number,w:number,d:number,y:number,h:number)=>{
    const [x,z]=at(u,v);
    p.box(key,x,y,z,w,h,d,yaw);
  };
  slab('quay-stone',0,span/2,2*pavement-.08,span,bridgeFloor+.132,.264);
  for(const s of [-1,1]){
    slab('curb',s*(pavement-.063),span/2,.225,span,bridgeFloor+.263,.372);
    slab('seat',s*(pavement-.012),span/2,.192,span,bridgeFloor+.507,.098);
    slab('quay-stone',s*(pavement-.058),span/2,.168,span,bridgeFloor+.047,.093);
    for(let i=1;i<10;i++)slab('seat',s*(pavement+.053),span*i/10,.016,.018,bridgeFloor+.266,.368);
  }
  for(const end of [0,span]) {
    const direction=end? -1 : 1;
    slab('quay-stone',0,end+.53*direction,2*pavement-.13,1.1,-.069,2.155);
    slab('seat',0,end+.75*direction,2*pavement-.139,1.591,bridgeFloor-.19,.38);
    // The joint shows as a thin dark line within a lighter repair strip.
    // Keep the lip below the paint, on the same grade as the carriageway.
    for(const [mat,w,lift] of [['seat',.443,.004],['rail',.048,.006]] as const){
      for(const s of [-1,1]){
        const q=(x:number,v:number):GradeCorner=>[at(x,v),pingfuRoadY(v)+lift];
        const b=end+s*w/2;
        for(const t of grades(q(-kerbLine,end),q(kerbLine,end),q(kerbLine,b),q(-kerbLine,b)))p.tri(mat,...t);
      }
    }
    // Horizontal water stains and the reveal beneath the beam wrap
    // around the two wing walls. No solid fill across the open channel.
    for(const s of [-1,1]){
      const u=s*(pavement-.032),v=end+direction*.492;
      slab('seat',u,v,.087,1.106,-.425,.212);
      slab('quay-stone',u,v,.092,1.106,-.119,.034);
      slab('seat',u,v,.084,1.106,.178,.044);
      slab('rail',s*(pavement-.384),end+direction*1.178,.298,.236,bridgeFloor-.036,.088);
    }
  }
  for(let i=1;i<12;i++)
    slab('seat',-pavement+i*2*pavement/12,span*.5,.217,span-2.36,bridgeFloor-beamDepth*.5,beamDepth);

  // Each stripe follows both ramp breakpoints. Keep the sidewalk joints
  // independent of the road paint so the dropped entry stays clear.
  const marking=(key:string,u:number,w:number,a:number,b:number)=>{
    const q=(x:number,v:number):GradeCorner=>[at(x,v),pingfuRoadY(v)+.008];
    for(const t of grades(q(u,a),q(u+w,a),q(u+w,b),q(u,b)))p.tri(key,...t);
  };
  const joints=[bridgeStart+5,0,span,tail,span+27.36,bridgeEnd-4];
  for(let i=1;i<joints.length;i++) {
    const a=joints[i-1],b=joints[i];
    marking('lane-line',-.061,.122,a,b);
    for(const s of [-1,1])marking('mark',s*3.96-.051,.102,a,b);
  }
  for(const s of [-1,1])for(let j=1;j<17;j++){
    slab('quay-stone',s*(pavement+kerbLine)/2,span*j/17,3.18,.019,flightTop+.003,.005);
    for(let k=0;k<4;k++){
      const u=s*9.113,v=span*(j-.2*k)/17,y=flightTop+.008;
      p.quad('seat',point(u-.151,y,v),point(u-.151,y,v+.043),point(u+.151,y,v+.043),point(u+.151,y,v));
    }
  }
  // The grey slabs on the span give way to brick at the expansion
  // joint. Two narrow stone bands follow the sidewalk grade on each side.
  for(let i=1;i<sidewalkJoints.length;i++){
    const a=sidewalkJoints[i-1],b=sidewalkJoints[i];
    for(const side of [-1,1]){
      const q=(x:number,v:number):GradeCorner=>[at(side*x,v),pingfuWalkY(side,v)+.005];
      for(const [u,w] of [[kerbLine,.19],[8.953,.33]]) {
        for(const t of grades(q(u,a),q(u+w,a),q(u+w,b),q(u,b)))p.tri('curb',...t);
      }
      if(a===0)continue;
      const n=Math.max(1,Math.round((b-a)/1.06));
      for(let j=0;j<n;j++){
        const v=a+(j+.5)*(b-a)/n;
        for(const x of [7.41,8.32]){
          for(const t of grades(q(x,v),q(x+.177,v),q(x+.177,v+.176),q(x,v+.176)))p.tri('seat',...t);
        }
      }
    }
  }
  for(const [u,v] of pingfuLamps){
    const ground=pingfuWalkY(u,v),s=Math.sign(u),y=ground+7.76;
    const [x,z]=at(u,v);
    p.pole('rail',x,z,ground,ground+.49,.264,8);
    p.taper('zinc',point(u,ground+.42,v),point(u,y,v),.138,.081,8);
    p.beam('zinc',point(u,y-.21,v),point(u-s*1.24,y+.26,v),.074,6);
    p.beam('zinc',point(u-s*1.24,y+.26,v),point(u-s*2.25,y+.32,v),.074,6);
    slab('rail',u-s*2.48,v,.732,.343,y+.302,.14);
    slab('lamp',u-s*2.48,v,.595,.28,y+.212,.043);
  }
  const [u,v]=hydrant,[x,z]=at(u,v),h=pingfuWalkY(u,v);
  p.pole('rail',x,z,h-.02,h+.08,.295,8);
  p.pole('hydrant',x,z,h+.07,h+.681,.201,8);
  p.pole('hydrant',x,z,h+.612,h+.692,.252,8);
  p.taper('hydrant',point(u,h+.687,v),point(u,h+.799,v),.239,.081,8);
  p.beam('hydrant',point(u-.165,h+.48,v),point(u+.165,h+.48,v),.118,8);
  for(const side of [-1,1])p.beam('rail',point(u+side*.148,h+.48,v),point(u+side*.179,h+.48,v),.136,8);
}
