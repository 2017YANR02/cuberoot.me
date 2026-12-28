import * as THREE from 'three';
import { shanghaiShape } from './space-shanghai-geometry';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { entranceZ, ground, lift, line, mix, southZ, type Museum } from './space-shanghai-expo-pingpong-kit';

const kerb = (x:number) => 44.45-.054*x;
const pad:Plan=[[-22.31,-33.27],[34.24,-33.27],[34.24,kerb(34.24)],[-22.31,kerb(-22.31)]];
const body:Plan=[[-20.25,-27.86],[18.75,-27.86],[18.75,18],[15.35,entranceZ(15.35)],[-20.25,entranceZ(-20.25)]];
const slope=(x:number)=>13.197-.229*(x+20.25);
const brow=(x:number):Vec3=>[x,slope(x),37.47-.212*(x+20.25)];
const pathEnd=13.61;

function courtFloor(s:Museum) {
  const {m,g,strip,quad}=s;
  g.extrude({points:pad},0,ground-.063,m.slate);
  const surface=new THREE.ShapeGeometry(shanghaiShape({points:pad,holes:[body]}));
  surface.rotateX(-Math.PI/2);
  g.add(surface,m.plaza,[0,ground,0]);
  for(let i=0;i<pad.length;i++) {
    const [x,z]=pad[i], [u,v]=pad[(i+1)%pad.length];
    quad(m.plaza,[x,0,z],[u,0,v],[u,ground,v],[x,ground,z]);
  }
  g.add(new THREE.ShapeGeometry(shanghaiShape({points:body})).rotateX(-Math.PI/2),m.stone,[0,ground,0]);
  // Dark stone lines turn in from the street rather than crossing the
  // recessed sculpture pool, which occupies the western part of the approach.
  for(let i=0;i<5;i++) {
    const trail=(w:number)=>line(24,t=>{
      const x=2.4+(i-1.7)*1.44+w+1.56*t+15.84*t*t-4.27*t*t*t;
      const start=entranceZ(2.4-(1.7-i)*1.44)+.58;
      return [x,ground+.012,start+(kerb(x)-start-.29)*t];
    });
    strip(m.slate,trail(-.044),trail(.044));
  }
  const lineAt=(z:number):Vec3[]=>[[-22.29,ground+.006,kerb(-22.29)+z],[34.21,ground+.006,kerb(34.21)+z]];
  strip(m.steel,lineAt(-.22),lineAt(-.06));
}

function balustrade(s:Museum,rail:Vec3[],side=1) {
  const {m,beam,strip}=s;
  const raised=(h:number)=>rail.map(v=>lift(v,h));
  strip(m.clear,raised(.067),raised(.976));
  strip(m.steel,raised(.012),raised(.071));
  strip(m.opal,raised(.917),raised(.94));
  for(let j=0;j<rail.length;j++) {
    const a=rail[j];
    beam(m.steel,a,lift(a,1.008),.045,.052);
    if(j) beam(side===1?m.chrome:m.steel,lift(rail[j-1],1.015),lift(a,1.015),.064,.053);
  }
}

// The long dark fold starts high on the glazed west gable, drops diagonally
// across the entrance, then runs down to grade in front of the planted bank.
// The upper promenade turns north instead of following that last steep fold.
function wedge(s:Museum) {
  const {m,beam,strip,quad}=s;
  const front=line(22,t=>brow(-20.25+(pathEnd+20.25)*t));
  const inside=front.map(([x,y]):Vec3=>[x,y,entranceZ(x)-.062]);
  const edge=front.map(v=>lift(v,-1.061));
  strip(m.slate,front,edge);
  strip(m.slate,inside.map(v=>lift(v,-1.061)),edge);
  strip(m.turf,front,inside);
  const walk=front.map(([x,y,z]):Vec3=>[x,y+.022,z-.233]);
  const back=walk.map(([x,y,z]):Vec3=>[x,y,z-2.391]);
  strip(m.plaza,walk,back);
  balustrade(s,walk);
  for(let i=1;i<front.length;i++) {
    const [x,y,z]=front[i];
    beam(m.steel,[x,y-.012,z+.012],[x,y-1.033,z+.012],.021,.022);
  }
  const end=front[front.length-1], backEnd=inside[inside.length-1];
  const foot:Vec3=[29.6,ground+.94,41.4], base:Vec3=[28.72,ground,41.91];
  quad(m.slate,end,foot,base,lift(end,-1.061));
  const deep:Vec3=[31.12,ground+.88,40.13];
  quad(m.slate,end,foot,deep,[end[0]+.59,end[1],end[2]-.58]);
  quad(m.slate,foot,base,[30.06,ground,40.94],deep);
  quad(m.slate,end,backEnd,lift(backEnd,-1.061),lift(end,-1.061));
  // Side closure at the west gable and soffit joint above the double doors.
  quad(m.slate,front[0],inside[0],lift(inside[0],-1.061),edge[0]);
  const x=front[0][0];
  quad(m.shell,[x,slope(x)-1.06,entranceZ(x)],[x,slope(x)-1.06,southZ(x)],
    [x,10.21,southZ(x)],[x,10.21,entranceZ(x)]);
  for(let j=0;j<15;j++) {
    const u=-18.8+j*2.12;
    const z=entranceZ(u)+1.26, h=slope(u)-1.089;
    beam(m.opal,[u-.507,h+.116,z],[u+.506,h-.116,z],.055,.078);
  }
  return {end,foot,walk:walk.at(-1)!,back:back.at(-1)!};
}

function bank(s:Museum,ramp:ReturnType<typeof wedge>) {
  const {m,strip,tri,quad,beam,g}=s;
  const {end,foot}=ramp;
  // Sample two independent edges around the bend. Avoid twisting the
  // broad lawn or sliding the eastern walkway onto the service road.
  const outside:Vec3[]=[ramp.walk,[16.48,4.87,28.57],[20.24,4.04,25.25],[23.16,3.71,21.22],
    [25.36,3.612,15.7],[26.82,3.73,8.21],[27.32,3.92,1.32],[27.91,3.37,-3.69],[29.4,ground+.029,-21.55]];
  const inside:Vec3[]=[ramp.back,[14.97,4.87,26.59],[18.48,4.04,23.48],[21.12,3.71,19.81],
    [23.02,3.612,14.93],[24.34,3.73,7.81],[24.88,3.92,1.17],[25.45,3.37,-3.92],[26.93,ground+.029,-21.75]];
  const footline:Vec3[]=[foot,[32.72,ground+.021,35.22],[32.72,ground+.021,29.13],
    [32.72,ground+.021,22.48],[32.72,ground+.021,15.28],[32.72,ground+.021,7.83],
    [32.72,ground+.021,1.51],[32.51,ground+.021,-4.11],[31.12,ground+.021,-21.45]];
  strip(m.turf,outside,footline);
  strip(m.plaza,inside,outside);
  tri(m.slate,end,ramp.walk,foot);
  quad(m.turf,foot,[30.06,ground,40.94],[32.72,ground,35.22],footline[1]);
  const close=inside.map(([x,,z]):Vec3=>[x,ground-.008,z]);
  strip(m.slate,inside,close);
  for(const track of [inside,outside]) {
    const samples:Vec3[]=[];
    for(let i=1;i<track.length;i++) {
      const a=track[i-1],b=track[i];
      const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.78);
      for(let j=0;j<n;j++)samples.push(mix(a,b,j/n));
    }
    samples.push(track.at(-1)!);
    if(track===outside)samples.shift(); // The shared corner already has a post.
    balustrade(s,samples,-1);
    if(track===outside) {
      beam(m.chrome,lift(track[0],1.015),lift(samples[0],1.015),.057);
      quad(m.clear,lift(track[0],.067),lift(samples[0],.067),lift(samples[0],.976),lift(track[0],.976));
    }
  }
  // Small deciduous trees along the lawn crest. Their root points are on
  // the bank triangles rather than in the horizontal ground plane.
  for(const [j,r,tall] of [[1,.43,2.72],[2,.51,2.99],[3,.32,2.57],[4,.47,3.34],[5,.37,3.25],[6,.63,2.84],[7,.25,2.51]]) {
    const p=mix(outside[j],footline[j],r);
    beam(m.brown,lift(p,-.12),lift(p,tall*.74),.109,.097);
    for(let k=0;k<6;k++) {
      const a=k*2.34+j*2.9;
      const q:Vec3=[p[0]+(.54+.21*Math.sin(j))*Math.cos(a),p[1]+tall*(.7+.061*k),p[2]+.814*Math.sin(a)];
      beam(m.brown,lift(p,tall*.48),q,.058,.052);
      const leaves=new THREE.IcosahedronGeometry(.61+.274*(.5+.5*Math.cos(1.76*j+3.43*k)),1);
      leaves.scale(1.09,.91,.982).rotateY(a);
      const pos=leaves.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
        const scale=.96+.174*Math.cos(x*14+y*21+z*17);
        pos.setXYZ(i,scale*x,scale*y,scale*z);
      }
      leaves.computeVertexNormals();
      g.add(leaves,m.turf,q);
    }
  }
}

function flags(s:Museum) {
  const {m,cylinder,orb,quad,tri}=s;
  for(const j of [-1,0,1]) {
    const x=-13.46+2.49*j,z=38.43-j*.15,h=11.56+(j===0?.34:0);
    cylinder(m.slate,[x,ground+.136,z],.256,.272);
    cylinder(m.steel,[x,ground+h/2,z],.081,h,10,.043);
    orb(m.chrome,[x,ground+h,z],.086,.086,.086,7);
    const cloth=(u:number,v:number):Vec3=>[x-.046-1.89*u,ground+h-.17-v*1.26-u*u*.316,z+.215*Math.sin(7*u)+.032*v];
    for(let i=0;i<10;i++)quad(j?m.white:m.red,cloth(i/10,0),cloth((i+1)/10,0),cloth((i+1)/10,1),cloth(i/10,1));
    if(j===0) {
      for(const [u,v,r] of [[.1667,.25,.15],[.333,.10,.05],[.40,.20,.05],[.40,.35,.05],[.333,.45,.05]]) {
        const centre=cloth(u,v);
        centre[2]+=.034;
        const point=(i:number):Vec3=>{
          const a=i*Math.PI/5+(r<.1?Math.atan2(v-.25,u-.1667)+Math.PI/2:0);
          const d=r*1.26*(i%2?.38197:1);
          return [centre[0]+d*Math.sin(a),centre[1]-d*Math.sin(a)*u*.319+d*Math.cos(a),centre[2]-.33*d*Math.sin(a)*Math.cos(7*u)];
        };
        for(let i=0;i<10;i++)tri(m.gold,centre,point(i),point(i+1));
      }
    }
  }
}

export function museumCourt(s:Museum) {
  courtFloor(s);
  const ramp=wedge(s);
  bank(s,ramp);
  flags(s);
}
