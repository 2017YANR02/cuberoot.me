import { between, length, type Plan, type Point } from './space-shanghai-block';
import {
  baiseLamps, baisePoint, baiseRails, centre, junctions, longwuNorth, longwuZebra,
  medianCuts, northLanePoint, northStop, refuge,
} from './space-shanghai-huabin-garden-junction-plan';
import {
  baise, baiseCrossing, branch, crossings, flagsY, longwu, northLane, schoolLimit, schoolPoint, southLane,
} from './space-shanghai-huabin-garden-sidewalks';
import { offsetPoint } from './space-shanghai-plan-path';
import { leaf, type Plants } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

const stripeY=-.604;
function offsetRun(line:Plan,d:number):Plan {
  return line.map((_,i)=>offsetPoint(line,i,d));
}
function dashed(p:Plot,line:Plan,interval:number,span:number,paint='white') {
  let next=2.44;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],d=length(a,b);
    while(next<d) {
      const [x,z]=between(a,b,next/d);
      p.box(paint,x,stripeY,z,span,.011,.128,heading(a,b));
      next+=interval;
    }
    next-=d;
  }
}
function markings(p:Plot) {
  const [northKerb,southKerb]=baiseCrossing;
  const acrossBaise:Plan=[between(northKerb,southKerb,.045),between(northKerb,southKerb,.955)];
  const acrossLongwu:Plan=[between(...longwuZebra,.009),between(...longwuZebra,.991)];
  for(const [a,b] of [...crossings,acrossBaise,acrossLongwu]) {
    const angle=heading(a,b),n=Math.round(length(a,b)/.84);
    for(let i=0;i<=n;i++){
      const [x,z]=between(a,b,i/n);
      p.box('white',x,stripeY,z,.442,.013,3.2,angle);
    }
  }
  const north=northLane.slice(1,8),south=southLane.slice(0,4);
  const baiseLine=[baise[1],baise[2],baise[3],between(baise[3],baise[4],.947)];
  const branchLine=[between(branch[0],branch[1],.84),...branch.slice(1,4),between(branch[3],branch[4],.795)];
  dashed(p,north,7.25,3.21);
  dashed(p,[schoolPoint(6.7,0),schoolPoint(schoolLimit,0)],7.25,3.21);
  dashed(p,[...south.slice(0,3),between(south[2],south[3],.243)],7.25,3.21);
  // Baise has a broken yellow centre line, white cycle-lane edges
  // and a two-way turn arrow before the Longwu stop bar.
  dashed(p,baiseLine,6.63,2.57,'yellow');
  for(const d of [-2.76,2.76]) p.strip('white',offsetRun(baiseLine,d),stripeY,.117);
  p.strip('white',[baisePoint(-12.58,.034),baisePoint(-12.58,3.89)],stripeY+.009,.309);
  p.strip('white',[baisePoint(-46.23,1.38),baisePoint(-42.8,1.38)],stripeY,.156);
  for(const sign of [-1,1]) {
    const head=(u:number,v:number)=>baisePoint(u,1.38+sign*v);
    p.strip('white',[head(-42.82,0),head(-41.93,.51)],stripeY+.003,.218);
    p.slab('white',[head(-42.24,.608),head(-41.81,.28),head(-41.57,.984)],stripeY-.016,stripeY+.006);
  }
  const longwuLane=[between(longwu[0],longwu[1],.244),longwu[1],between(longwu[1],longwu[2],.817)];
  for(const d of [-2.31,2.31]) dashed(p,offsetRun(longwuLane,d),7.93,3.61);
  for(const line of [branchLine,offsetRun(longwuLane,6.71)])
    p.strip('yellow',line,stripeY,.133);
  for(const line of [offsetRun(south,-4.96),offsetRun(north,4.96),offsetRun(south,4.89)])
    p.strip('white',line,stripeY,.126);
  // Taper the white hatching into the loop before the zebra crossing.
  const lane=heading(southLane[2],southLane[3]);
  const hatch=(t:number,d:number):Point=>offset(...southLane[3],lane,t,d);
  const lower=(t:number)=>Math.min(-.2,-.2+(t+4)*.111);
  const taper:Plan=[hatch(-29,lower(-29)),hatch(-4,lower(-4)),hatch(8.17,lower(8.17))];
  p.strip('white',taper,stripeY,.158);
  for(let i=0;i<8;i++){
    const t=-18.5+3.28*i,end=lower(t)-.32;
    p.strip('white',[hatch(t,-4.41),hatch(t+1.26,(-4.41+end)/2),hatch(t,end)],stripeY+.006,.271);
  }
  for(let i=0;i<4;i++) for(let j=0;j<5;j++){
    const t=-32+i*10+j*1.11;
    p.strip('white',[hatch(t,4.7),hatch(t+2.84,1.69)],stripeY,.198);
  }
  const [ux,uz]=between(crossings[1][0],crossings[1][1],.5);
  p.box('white',ux-3.88,stripeY,uz,.316,.011,9.44,.012);
}

function longwuApproach(p:Plot) {
  // The paired carriageways separate at the public crossing. Behind
  // the stop line a short concrete median divides the through lanes.
  const a=longwuNorth+.27,b=northStop-.39;
  const base=(d:number)=>[refuge(a,-d),refuge(b,-d),refuge(b,d),refuge(a,d)];
  p.slab('curb',base(.317),-.454,.049);
  p.slab('stone',base(.198),.048,.126);
  for(let z=a+.17;z<b;z+=2.81) {
    const [x,t]=refuge(z,0);
    p.box('stone',x,-.164,t,.652,.447,.037,-.059);
  }
  for(const side of [-1,1] as const) {
    const line=(from:number,to:number,d:number)=>
      [northLanePoint(side,from,d),northLanePoint(side,to,d)];
    for(const d of [-3.66,0,3.66]) {
      for(let z=a+.3;z<11878;z+=7.86) p.strip('white',line(z,z+3.27,d),stripeY,.13);
      p.strip('white',line(11882,northStop+.48,d),stripeY,.133);
    }
    p.strip('white',line(a,b,7.31*side),stripeY,.119);
    p.strip('yellow',line(a,b,-7.87*side),stripeY,.141);
    for(const d of [-1.83,1.83,5.49]) {
      const at=(u:number,v:number)=>northLanePoint(side,11891.6-u*side,d+v);
      p.strip('white',[at(-2.19,0),at(.809,0)],stripeY,.217);
      p.slab('white',[at(.716,-.489),at(.716,.489),at(2.29,0)],stripeY-.017,stripeY+.005);
    }
  }
  p.strip('white',[northLanePoint(-1,northStop+.87,-7.96),northLanePoint(-1,northStop+.87,7.56)],stripeY,.345);
  for(const d of [-2.31,2.31]) {
    const at=(z:number)=>northLanePoint(1,z,d);
    p.strip('white',[at(11938.9),at(11962)],stripeY,.133);
    for(let z=11966.46;z<12040;z+=7.86) p.strip('white',[at(z),at(z+3.47)],stripeY,.123);
  }
}

function lamps(p:Plot) {
  for(const [x,z] of baiseLamps) {
    p.beam('steel',[x,-.674,z],[x,6.68,z],.136,8);
    p.beam('steel',[x,6.08,z],[x-.37,6.79,z-1.19],.088,6);
    p.beam('steel',[x-.37,6.79,z-1.19],[x-.61,6.83,z-2.11],.083,6);
    p.box('steel',x-.63,6.804,z-2.18,.366,.119,.91,-.296);
    p.box('lamp',x-.63,6.746,z-2.18,.296,.044,.72,-.296);
  }
  // Only place the silver rails on straight sections of kerb. Leave
  // the entire lowered drive, side streets and crossing ramps open.
  for(const [a,b] of baiseRails) {
    const n=Math.round(length(a,b)/2.84);
    for(let i=0;i<=n;i++){
      const [x,z]=between(a,b,i/n);
      p.box('steel',x,flagsY+.449,z,.078,.911,.078);
    }
    for(const h of [.19,.345,.5,.655,.805]) p.line('steel',[a,b],flagsY+h,.029);
  }
}
export function junctionDetails(p:Plot,plants:Plants) {
  p.paint('yellow',0xd9aa52,.03,.82,.062);
  p.paint('soil',0x42452c,.01,.96,.015);
  for(const pts of junctions) p.slab('asphalt-base',pts,-.82,-.648);
  for(let i=1;i<medianCuts.length;i++){
    const a=medianCuts[i-1],b=medianCuts[i],u=centre(a),v=centre(b);
    const left=u.point[0]-u.width/2+.163,right=u.point[0]+u.width/2-.163;
    const nextLeft=v.point[0]-v.width/2+.163,nextRight=v.point[0]+v.width/2-.163;
    p.quad('soil',[left,-.377,a],[nextLeft,-.377,b],[nextRight,-.377,b],[right,-.377,a]);
  }
  for(let z=11941.3;z<12104.47;z+=1.38){
    const {point:[x],width}=centre(z);
    for(const d of [-.253,0,.253]) plants.tuft(leaf.privet,x+d*width,-.396,z,2.08,.76,3,.21);
  }
  markings(p);
  longwuApproach(p);
  lamps(p);
}
