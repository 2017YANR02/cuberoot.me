import * as THREE from 'three';
import { serviceSide } from './service';
import { box, mesh, ring, rod, type ShipKit } from './kit';
import { pivot, type Drive } from './propulsion';

// Bore × stroke for the L70MC series: Maritime Reporter, July 2003,
// https://magazines.marinelink.com/Magazines/MaritimeReporter/200307/page/48
// Rod lengths, firing phases, mounting and section cuts illustrate the
// mechanism. Passenger-boat engine dimensions are approximate.
function layout(d:Drive) {
  const {slow,hand,spec}=d;
  const bore=slow ? .7 : .16, radius=slow ? 1.134 : .1, rodLength=slow ? 2.73 : .38;
  const rise=slow ? 2.22 : 0, pitch=slow ? 1.54 : .326;
  const y=d.y+(slow ? 0 : .47);
  const first=slow ? 78.55 : 13.15;
  const phases=slow ? [0,2,4,1,3].map(i=>i*Math.PI*2/5) : [0,1,2,2,1,0].map(i=>i*Math.PI*2/3);
  const ratio=hand*spec.reduction*(slow ? 1 : -1);
  const cap=y+rodLength+radius+rise+bore*.72;
  const start=first-.5*pitch,end=start+phases.length*pitch;
  return {...d,bore,radius,rodLength,rise,pitch,y,first,phases,ratio,cap,start,end};
}
export type Engine=ReturnType<typeof layout>;

// Both webs and their eccentric journals belong to a single rotating crank.
// Piston pins and big ends share a phase with their corresponding webs.
function reciprocating(kit:ShipKit,e:Engine) {
  const {x,y,first,pitch,radius:r,rodLength:l,bore:b,rise,slow,side,ratio,phases,part}=e;
  const steel=kit.paint(0x9ba6a7,.32,.58),alloy=kit.paint(0xd5d4bf,.32,.61);
  const dark=kit.paint(0x283136,.32,.55);
  const shaft=part(kit,'crank','曲轴与飞轮','Crankshaft and flywheel',[side*3*b,-b*8,0]);
  const arms=part(kit,'rods','连杆','Connecting rods',[-side*6*b,-b*4,0]);
  const pistons=part(kit,'pistons',slow ? '活塞与十字头' : '活塞与活塞环',
    slow ? 'Pistons and crossheads' : 'Pistons and rings',[-side*6*b,b*2,0]);
  const crank=pivot(shaft,x,y,first);
  kit.motion(crank,'shaft',ratio);
  const section=slow ? .378 : .254;
  for(const [i,phase] of phases.entries()) {
    const z=i*pitch;
    const pin=pivot(crank,0,0,z);
    pin.rotation.z=phase;
    rod(pin,steel,[0,r,-pitch*.248],[0,r,pitch*.248],section*b,16);
    for(const s of [-1,1]) {
      rod(pin,steel,[0,0,s*.31*pitch],[0,0,s*.51*pitch],section*b,16);
      box(pin,dark,[0,r*.377,s*.295*pitch],[b*1.01,r*1.62,pitch*.126]);
      rod(pin,steel,[0,r,s*.218*pitch],[0,r,s*.365*pitch],b*.51,16);
      rod(pin,steel,[0,-.26*r,s*.218*pitch],[0,-.26*r,s*.365*pitch],b*.63,14);
    }
    const arm=pivot(arms,x,y,z+first);
    const piston=pivot(pistons,x,y,z+first);
    kit.crank(arm,phase,ratio,r,l,false);
    kit.crank(piston,phase,ratio,r,l,true);
    rod(arm,steel,[0,0,-.207*pitch],[0,0,.207*pitch],b*(section+.127),16);
    rod(arm,alloy,[0,.17*b,0],[0,l,0],.225*b,10,.14*b);
    rod(arm,steel,[0,l,-.29*b],[0,l,.29*b],.276*b,12);
    if(slow) {
      rod(piston,alloy,[0,0,0],[0,rise,0],.163*b,16);
      for(const s of [-1,1]) {
        box(piston,steel,[0,0,s*.502*b],[b*.81,b*.83,b*.217]);
        box(piston,dark,[0,0,s*.622*b],[b*.837,b*.79,b*.061]);
      }
    }
    rod(piston,alloy,[0,rise-b*.37,0],[0,rise+b*.536,0],.491*b,20);
    for(const h of [.178,.309,.443]) ring(piston,dark,[0,rise+b*h,0],.481*b,.022*b,[Math.PI/2,0,0],20);
    rod(piston,dark,[0,rise+.536*b,0],[0,rise+.543*b,0],.348*b,16);
  }
  const tail=e.end-first;
  const fly=slow ? 1.594 : .289;
  rod(crank,steel,[0,0,tail],[0,0,tail+b*.711],.43*b,16);
  rod(crank,dark,[0,0,tail+b*.292],[0,0,tail+b*.58],fly,36);
  ring(crank,steel,[0,0,tail+b*.58],fly*.95,fly*.048,[0,0,0],40);
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5,u=fly*.757*Math.sin(a),v=fly*.757*Math.cos(a);
    rod(crank,alloy,[u,v,tail+b*.574],[u,v,tail+b*.638],.049*fly,6);
  }
}

function bedplate(kit:ShipKit,e:Engine) {
  const {x,y,first,phases,pitch,bore:b,start,end,slow,cap,radius:r,part,side}=e;
  const block=part(kit,'beds','机座与曲轴箱','Bedplate and crankcase',[side*6*b,-b*4,0]);
  const cylinders=part(kit,'liners','剖面气缸套','Cutaway liners',[side*6*b,b*4,0]);
  const green=kit.paint(0x40776a,.49,.22),teal=kit.paint(0x29564f),steel=kit.paint(0xb5c5bd,.4,.55);
  const liners=kit.paint(0x8a9b9e,.36,.58).clone();
  liners.side=THREE.DoubleSide;
  const width=slow ? 1.73 : .348,base=y-r-b*.78;
  const length=end-start,mid=(start+end)/2;
  serviceSide(kit,e,block,base,width);
  box(block,teal,[x,base,mid],[width*2.265,.24*b,length+.49*b]);
  for(const s of [-1,1]) {
    box(block,green,[x+s*width,base+.26*b,mid],[.58*b,.35*b,length+.49*b]);
    box(block,green,[x+s*.82*b,cap-.51*b,mid],[.35*b,.92*b,length+.055*b]);
    for(let j=0;j<=phases.length;j++) {
      const z=start+j*pitch;
      rod(block,green,[x+s*width,base,z],[x+s*.787*b,cap-.78*b,z],.139*b,7);
      box(block,teal,[x+s*width,base+.17*b,z],[.884*b,.188*b,.489*b]);
      rod(block,steel,[x+s*width,base+.211*b,z],[x+s*width,base+.45*b,z],.132*b,6);
    }
  }
  const foot=cap-(r*2+b*1.77);
  for(const [i] of phases.entries()) {
    const z=first+i*pitch;
    // Open the inspection side so the piston rings remain visible in motion.
    const sleeve=new THREE.CylinderGeometry(b*.522,b*.522,cap-foot,22,1,true,Math.PI,Math.PI);
    mesh(cylinders,liners,sleeve).position.set(x,(foot+cap)*.5,z);
    for(const h of [foot,cap-.06*b]) ring(cylinders,green,[x,h,z],.563*b,.044*b,[Math.PI/2,0,0]);
    if(!slow) continue;
    for(const s of [-1,1]) {
      box(block,steel,[x,y+e.rodLength,z+s*.707*b],[b,.278+r*2+b,.104*b]);
      box(block,green,[x-.579*b,y+e.rodLength,z+s*.707*b],[.169*b,.278+r*2+b,.315*b]);
    }
  }
}

function cylinderHeads(kit:ShipKit,e:Engine) {
  const {x,cap,first,pitch,bore:b,start,end,phases,slow,part,side}=e;
  const heads=part(kit,'heads','气缸盖与喷油器','Cylinder heads and injectors',[0,8*b,0]);
  const exhaust=part(kit,'manifolds','排气与增压器','Exhaust and turbocharger',[-side*10*b,8*b,0]);
  const green=kit.paint(0x538878),black=kit.paint(0x384141),copper=kit.paint(0xbf874c,.35,.59);
  const lagging=kit.paint(0xcacac0,.72),silver=kit.paint(0x9cb1b3,.32,.54);
  rod(exhaust,lagging,[x-1.64*b,cap+.87*b,start],[x-1.64*b,cap+.87*b,end],.55*b,16);
  rod(heads,green,[x+1.336*b,cap-.132*b,start],[x+1.336*b,cap-.132*b,end],.336*b,12);
  rod(heads,copper,[x+.972*b,cap+.657*b,start],[x+.972*b,cap+.657*b,end],.074*b);
  for(const [i] of phases.entries()) {
    const z=first+i*pitch;
    box(heads,green,[x,cap+.16*b,z],[b*1.57,b*.39,pitch*.874]);
    rod(heads,silver,[x,cap+.355*b,z],[x,cap+.5*b,z],.604*b,16);
    rod(heads,black,[x,cap+.5*b,z],[x,cap+.97*b,z],.24*b,10);
    rod(heads,copper,[x,cap+.666*b,z],[x+.974*b,cap+.657*b,z],.042*b);
    rod(heads,green,[x+.483*b,cap+.146*b,z],[x+1.34*b,cap-.132*b,z],.195*b);
    rod(exhaust,silver,[x-.39*b,cap+.295*b,z],[x-1.64*b,cap+.87*b,z],.247*b,10);
    ring(exhaust,silver,[x-1.64*b,cap+.87*b,z-.392*pitch],.55*b,.035*b);
    for(const sx of [-1,1]) for(const sz of [-1,1])
      rod(heads,black,[x+sx*.582*b,cap+.34*b,z+sz*.582*b],[x+sx*.582*b,cap+.518*b,z+sz*.582*b],b*.098,6);
  }
  const center=x-1.64*b,height=cap+.87*b;
  rod(exhaust,black,[center,height,end],[center,height,end+1.6*b],.684*b,20);
  for(const dz of [.21,1.18]) ring(exhaust,dz<1 ? silver : green,[center,height,end+dz*b],.659*b,.26*b);
  rod(exhaust,lagging,[center,height,end+.4*b],[center,height+(slow ? 3.4 : 1.3)*b,end+.4*b],.331*b,12);
}

export function buildDiesel(kit:ShipKit,d:Drive) {
  const engine=layout(d);
  reciprocating(kit,engine);
  bedplate(kit,engine);
  cylinderHeads(kit,engine);
  return engine.end;
}
