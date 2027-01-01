import { between, length, type Point } from './space-shanghai-block';
import {
  approachEnds, approachLawns, approachTrees, bendFence, bridgehead, spanDriveToe, spanSides, spanWalkWidth, walkEnds,
} from './space-shanghai-huabin-street-span-plan';
import type { streetTrees } from './space-shanghai-huabin-street-trees';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// The low white posts and black-edged translucent panels follow the
// western pavement beyond the bridge. The street trees stand between
// the carriageway and the cycle track, on a separate kerbed verge.
function panels(p:Plot) {
  const [a,b]=bendFence,n=Math.round(length(a,b)/2.52);
  const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),pitch=length(a,b)/n;
  const box=(key:string,t:number,y:number,w:number,h:number,d:number)=>{
    const [x,z]=between(a,b,t/n);
    p.box(key,x,y,z,w,h,d,yaw);
  };
  for(let i=0;i<=n;i++) {
    box('post',i,.338,.236,2.041,.294);
    box('post',i,1.399,.291,.092,.325);
    if(i===n)continue;
    box('post',i+.5,-.433,pitch-.196,.433,.214);
    box('track',i+.5,.471,pitch-.219,1.434,.16);
    for(const t of [.275,.725])box('panel',i+t,.471,pitch*.45-.066,1.268,.189);
  }
}

export function avenueLamp(p:Plot,[x,z]:Point,slope:number,side=-1,ground=-.64) {
  const lift=ground+.64;
  p.beam('rail',[x,ground-.03,z],[x,8.66+lift,z],.162,7);
  for(const arm of spanSides) {
    const dx=(arm<0 ? 1.87 : -2.636)*side, y=(arm<0?6.87:8.36)+lift;
    p.beam('rail',[x,y-.534,z],[x+dx,y,z-dx*slope],.095,6);
    p.box('rail',x+dx,y,z-dx*slope,.928,.165,.284,-Math.atan(slope));
    p.box('lamp',x+dx,y-.088,z-dx*slope,.813,.051,.237,-Math.atan(slope));
  }
}

export function longtengLanding(p:Plot,{tree,plants}:ReturnType<typeof streetTrees>) {
  p.paint('post',0xe2dfd2,.039,.814,.046);
  p.paint('panel',0x93aaaf,.14,.39,.029);
  p.paint('track',0x363b3e,.189,.792,.021);
  p.paint('lamp',0xffe7c4,.038,.47,2.06);
  panels(p);
  for(const ring of approachLawns) {
    p.slab('verge',ring,-.829,-.53);
    p.line('edge',ring,-.574,.124,.186,true);
    const n=ring.length/2;
    for(let i=1;i<n;i++) {
      const at=(t:number,side:number):Point=>between(
        between(ring[i-1],ring[i],t),between(ring[2*n-i],ring[2*n-i-1],t),side);
      const steps=Math.ceil(length(at(0,.5),at(1,.5))/1.165);
      for(let j=0;j<steps;j++) {
        const t=(j+.5)/steps, w=length(at(t,0),at(t,1));
        for(const row of w>2.2?[.26,.74]:[.5]) {
          const [x,z]=at(t,row);
          plants.tuft(leaf.privet,x,-.529,z,Math.min(1.78,w*1.08),.423+.116*p.random(),3,.18);
        }
      }
    }
  }
  for(const {point:[x,z],lamp} of approachTrees) {
    if(lamp)avenueLamp(p,[x,z],.194);
    else {
      tree([x,-.535,z],6.44+p.random()*.493,2.258,5);
      for(let j=0;j<3;j++){
        const t=.43+j*Math.PI*2/3;
        p.beam('bark-ridge',[x+.733*Math.cos(t),-.529,z+.733*Math.sin(t)],[x,1.79,z],.067,5);
      }
    }
  }

  // Carry the existing edge paint onto the approaches. Start the first
  // broken line clear of the concrete joint at both ends of the bridge.
  for(const side of spanSides)for(const south of [false,true]) {
    const a=south?12105.33:approachEnds.north, b=south?approachEnds.south:11985.3;
    const paint=(z:number,d:number):Point=>{
      const {motor}=bridgehead(side,south,z);
      return [motor.x+motor.scale*d,z];
    };
    for(const d of [-3.74,3.74]){
      const zs=south?[a+2,12169.7,b]:[b-2,a];
      const tape=(q:number)=>[spanDriveToe(side,south,q),
        ...zs.map((z):Vec3=>[paint(z,q)[0],-.614,z])];
      const left=tape(d+(south?-.066:.066)),right=tape(d+(south?.066:-.066));
      for(let i=1;i<left.length;i++)p.quad('line',left[i-1],left[i],right[i],right[i-1]);
    }
    for(let z=a+2;z<b-3;z+=6)p.strip('line',[paint(z,0),paint(z+2.91,0)],-.614,.146);
    const toe=walkEnds[side][south?5:0],end=south?b:a;
    const walk=(z:number,d:number)=>bridgehead(side,south,z).sidewalk(d);
    const zs=south ? [toe,12170.3,end] : [end,toe];
    p.slab('sill',[...zs.map(z=>walk(z,0)),...zs.map(z=>walk(z,spanWalkWidth)).reverse()],-.938,-.657);
  }
}
