import * as THREE from 'three';
import { front, length, onFace, panel, wall, type Plan } from './space-shanghai-block';
import { G, L, axis, mix, pi, polar, ring, roofLine, sat, skirt, tau, type OrbitKit } from './space-shanghai-west-orbit-kit';

// Ground floor, measured proportionally from the plan. The continuous
// exhibition floor sits just above the external paving at the thresholds.
const floor=G+.017, crown=floor+10, cornice=L-.298;
const count=112, pitch=tau/count;
const gate=[7,3,7,2];
const core=(a:number)=>18.47-1.71*Math.sin(2*a)**2;
const soffit=(axis:number)=>floor+(axis%2?3.591:4.176);

type Sample = [a:number,y:number,offset:number];
// Cut an oblique strip exactly at the level soffit or floor. Clamping
// all four ends in y would fold a row back through the door lintel.
function clipped(points:Sample[],y:number,above:boolean):Sample[] {
  const result:Sample[]=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length];
    if(above?p[1]>=y:p[1]<=y)result.push(p);
    if((p[1]-y)*(q[1]-y)<0) {
      const t=(y-p[1])/(q[1]-p[1]);
      result.push([mix(p[0],q[0],t),y,mix(p[2],q[2],t)]);
    }
  }
  return result;
}

function raisedStone(k:OrbitKit) {
  const {m,batch}=k;
  const section=[[0,-.066],[.112,.024],[.694,.143],[.815,.132],[.897,-.028],[.916,-.071],[1,-.066]];
  const palette=[m.groove,m.pearl,m.lip,m.grc,m.pearl,m.pearl];
  const wrap=([a,y,d]:Sample)=>{
    const t=sat((y-crown+.217)/(cornice-crown+.217));
    return polar(a,mix(core(a),roofLine(a)-.432,t**1.47)+d,y);
  };
  // Looking in from the river the stone ridges sweep up to the right.
  // An integer number of courses closes the helix. The last two turn
  // outward below the second-floor sill while the auditorium stays flat.
  const turns=24, rise=.925;
  for(let j=0;j<count;j++) {
    const station=Math.round((j+.5)/(count/4));
    const portal=Math.abs(j+.5-station*count/4)<gate[station%4];
    const low=portal?soffit(station):floor;
    const a=j*pitch,b=a+pitch;
    const start=(low-G+.131)/rise+turns*j/count;
    const end=(cornice-G+.131)/rise+turns*(j+1)/count;
    for(let i=Math.floor(start);i<end;i++){
      for(let l=0;l+1<section.length;l++){
        const sample=(t:number,p:number):Sample=>[t,G-.131+rise*(i-turns*t/tau+section[p][0]),section[p][1]];
        const quad=[sample(a,l),sample(a,l+1),sample(b,l+1),sample(b,l)];
        if(quad[3][1]>cornice||quad[1][1]<low)continue;
        const clamped=clipped(clipped(quad,low,true),cornice,false);
        if(clamped.length<3)continue;
        const pts=clamped.map(wrap);
        for(let p=1;p+1<pts.length;p++){
          const [u,v]=clamped[0],[u1,v1]=clamped[p],[u2,v2]=clamped[p+1];
          if(Math.abs((u1-u)*(v2-v)-(u2-u)*(v1-v))<1e-8)continue;
          const finish=l===4&&i%3===0?m.warm:palette[l];
          batch(finish).triangle(pts[0],pts[p],pts[p+1],u*18,v,u1*18,v1,u2*18,v2);
        }
      }
    }
  }
}

function portals(k:OrbitKit){
  const {m,strip,batch}=k;
  for(let j=0;j<4;j++) {
    const center=j*pi*.5, half=gate[j]*pitch, y=soffit(j);
    const a=(t:number)=>center+half*(2*t-1);
    const n=gate[j]*3;
    strip(m.plaster,n,t=>[polar(a(t),core(a(t))-1.576,crown),polar(a(t),core(a(t))-1.576,y-.079)]);
    strip(m.bronze,n,t=>[polar(a(t),core(a(t))-1.589,y-.079),polar(a(t),core(a(t))+.192,y-.079)]);
    strip(m.bronze,n,t=>[polar(a(t),core(a(t))+.19,y-.079),polar(a(t),core(a(t))+.19,y+.057)]);
    strip(m.plaster,n,t=>[polar(a(t),core(a(t))-1.531,y-.112),polar(a(t),core(a(t))-.212,y-.112)]);
    strip(m.warm,n,t=>[polar(a(t),core(a(t))-1.468,y-.119),polar(a(t),core(a(t))-1.414,y-.119)]);
    for(const sign of [-1,1]) {
      const p=center+half*sign;
      const end=core(p);
      const [x,z]=axis(p,end-.118);
      k.box(x,(floor+y)/2,z,.632,y-floor,.094,m.bronze,p);
      const [u,v]=axis(p,end-1.519);
      k.box(u,(y+crown)/2,v,.19,crown-y,.083,m.steel,p);
    }
    if(j%2===0)for(const side of [-1,1]){
      const u=(j===0?1:-1)*16.948, v=side*4.19;
      k.drum(u,v,floor,y-.073,.397,m.steel,18);
      k.drum(u,v,floor,floor+.059,.42,m.bronze,16);
      k.drum(u,v,y-.165,y-.067,.433,m.bronze,16);
    }
    if(j%2===0)for(let i=-2;i<=2;i++){
      const a=center+i*.111;
      const nozzle=polar(a,core(a)-1.583,y+1.287);
      batch(m.steel).strut(nozzle,polar(a,core(a)-1.663,y+1.287),.198,8);
    }
  }
}

function innerDrum(k:OrbitKit){
  const {g,m}=k;
  // Four service wedges bound the column-free room. Their angled faces
  // match the dressing room, twin lift cores and service doors in plan.
  for(const u of [-1,1])for(const v of [-1,1]){
    const a=gate[0]*pitch,b=pi/2-gate[v===1?1:3]*pitch;
    const end=axis(b,core(b)-.117);
    const pts:Plan=[axis(a,core(a)-.107),[13.26,5.47],[13.26,6.387],[5.87,13.581],[end[0],13.581],end];
    const plan:Plan=pts.map(([x,z])=>[x*u,z*v]);
    if(u*v>0)plan.reverse();
    wall(g,plan,floor,floor+3.873,m.mist,plan,false);
    wall(g,plan,floor+3.873,crown,m.plaster,plan,false);
    const a1=plan[2],a2=plan[3],width=length(a1,a2);
    const side=front(a1,a2);
    panel(g,side,[width,.063,.061],[0,floor+.039,.032],m.silver);
    panel(g,side,[width,.074,.14],[0,floor+3.863,.079],m.pearl);
    for(let i=-2;i<=2;i++){
      const step=i*(width-2.162)/4;
      // White jet diffusers have a recessed black throat.
      onFace(g,side,new THREE.CylinderGeometry(.227,.186,.134,12).rotateX(pi/2).translate(step,floor+5.253,.061),m.pearl);
      onFace(g,side,new THREE.CylinderGeometry(.118,.139,.091,12).rotateX(pi/2).translate(step,floor+5.253,.14),m.steel);
    }
    for(const x of [-3.54,2.56]){
      panel(g,side,[1.196,2.441,.026],[x,floor+1.221,.018],m.groove);
      panel(g,side,[1.165,2.419,.033],[x,floor+1.212,.051],m.mist);
      panel(g,side,[.033,.338,.075],[x+.467,floor+1.12,.104],m.silver);
    }
    for(const i of [0,1,4]){
      const f=front(plan[i],plan[i+1]),w=length(plan[i],plan[i+1]);
      if(w<.9)continue;
      panel(g,f,[w,.059,.033],[0,floor+.031,.024],m.steel);
      panel(g,f,[w,.051,.044],[0,floor+3.893,.026],m.pearl);
    }
  }
}

function decks(k:OrbitKit){
  const {m,strip,plate,batch}=k;
  const outline=ring(count,core);
  plate(outline,floor,m.terrazzo);
  plate(outline,crown+.005,m.dark,true);
  const at=(a:number,f:number)=>core(a)+(skirt(a)-core(a)-.127)*f
    +.38*Math.sin(a*4+4.6*f)*Math.sin(f*pi);
  const cuts=[0,.143,.438,.501,.772,.887,1];
  for(let i=0;i+1<cuts.length;i++){
    const mat=[m.pearl,m.mist,m.terrazzo,m.pearl,m.mist,m.terrazzo][i];
    strip(mat,count,t=>[polar(t*tau,at(t*tau,cuts[i+1]),floor),polar(t*tau,at(t*tau,cuts[i]),floor)]);
  }
  // Bronze end strip, warm pocket and stone return against the window.
  const row=[-.548,-.358,-.291,-.136];
  for(let i=0;i<3;i++){
    const mat=[m.bronze,m.warm,m.pearl][i];
    const seam=(a:number,j:number)=>polar(a,roofLine(a)+row[j],cornice-.012);
    strip(mat,count,t=>[seam(t*tau,i),seam(t*tau,i+1)]);
  }
  // A mineral plinth returns into the glazed entrances. Keep these inlaid
  // rings below the step threshold throughout the exhibition floor.
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
    if(!i&&!j)continue;
    k.band(m.silver,floor+.003,.078,.119,12,i*6.23,j*6.23);
  }
  // Rectilinear technical ceiling in the event hall. Avoid running the
  // trusses over the curved spill-out or through the perimeter glazing.
  for(let i=-10;i<=10;i++){
    const u=i*1.545;
    const s=Math.min(Math.sqrt(16.88**2-u*u),21.5-Math.abs(u));
    batch(m.steel).strut([u,crown-.202,-s],[u,crown-.202,s],i%4===0?.27:.057,4,.107);
    batch(m.steel).strut([-s,crown-.32,u],[s,crown-.32,u],.062,4,.059);
    if(i%2!==0)continue;
    for(let j=-4;j<=4;j++){
      const v=j*3.09;
      if(Math.abs(v)+.56>s)continue;
      k.drum(u,v,crown-.61,crown-.258,.116,m.steel,7);
      k.drum(u,v,crown-.628,crown-.606,.084,m.light,7);
    }
  }
}

export function vortexHall(k:OrbitKit) {
  decks(k);
  raisedStone(k);
  innerDrum(k);
  portals(k);
}
