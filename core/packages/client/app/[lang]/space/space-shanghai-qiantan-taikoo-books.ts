import {
  between, front, length, localFace, planPoint, roundedPlan, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { expand, face, lantern, pitch, point, roof, signs, xyz, type Site } from './space-shanghai-qiantan-taikoo-kit';
import { flight } from './space-shanghai-qiantan-taikoo-flight';

// The second aperture is the small circular bookshop rotunda, not a second
// opaque plant room. One pair of stairs actually cuts the L4 plate here.
export const bookAxis=face(670,581,.428);
export const bookOpening=roundedPlan(bookAxis,5.88,4.86,2.23,48);
const angle=(t:number)=>t*2*Math.PI;
function bay(t:number,r:number) {
  const x=8.37*r*Math.cos(t), z=7.38*r*Math.sin(t);
  const p=planPoint(bookAxis,x,z);
  return localFace(...p,Math.atan2(7.38*Math.cos(t),-8.37*Math.sin(t))+.428);
}
function bookcase(k:Site,f:Face,w:number,seed:number) {
  const {m,beam}=k;
  const veneers=[m.wood,m.ink,m.vent,m.teak,m.white,m.stone,m.bronze,m.rubber,m.grass];
  beam(f,0,roof+1.56,0,w,3.12,.111,m.wood);
  for(const sign of signs)beam(f,sign*(w/2-.03),roof+1.56,.164,.056,3.14,.373,m.teak);
  for(let j=0;j<=6;j++){
    const h=.11+j*.491;
    beam(f,0,roof+h,.197,w-.05,.053,.397,m.teak);
    if(j===6||j===4)beam(f,0,roof+h-.042,.309,w-.12,.036,.052,m.night);
    if(j===6)continue;
    // Grouped spines and a few face-out covers, with visible shelf air.
    const count=j<3?6:4;
    for(let i=0;i<count;i++){
      const code=(j*11+i*3+seed*7)%23;
      const b=((w-.183)/count),x=b*((i+.5)-count/2);
      const height=.248+.142*(code/23);
      const mat=veneers[(code+j+seed)%veneers.length];
      const wide=i===1||j<3?b-.013:.227;
      const z=j<3?.351:.346;
      if(i===1 || j===0)beam(f,x,roof+h+.025+height/2,z-.061,wide,height,.122,mat);
      else k.inlay(f,x,roof+h+.025+height/2,z,wide,height,mat);
      if(i===1&&j>2)k.inlay(f,x,roof+h+height*.74,.356,wide*.744,.031,m.white);
    }
  }
}

export function readingCourt(k:Site) {
  const {m,g,plate,trim,beam}=k;
  const y=pitch[4],f=bookAxis;
  const rim=roundedPlan(f,8.65,7.67,2,40),eye=roundedPlan(f,5.48,4.49,2,40);
  // Leave an entrance at the west side, overlooking the long skylight.
  const rear:Plan=rim.slice(22).concat(rim.slice(0,19));
  wall(g,rear,roof,y-.319,m.low,rear,false);
  const wide=length(rear[0],rear[rear.length-1]);
  const transom=front(rear[rear.length-1],rear[0]);
  beam(transom,0,roof+4.129,0,wide+.16,2.062,.16,m.wood);
  for(const t of signs)beam(transom,t*(wide-.146)/2,roof+1.67,.021,.165,3.364,.158,m.bronze);
  k.letters('TSUTAYA',transom,roof+3.782,3.739,.434,.104);
  for(let i=0;i<rear.length;i+=2)k.pillar(rear[i],roof,y-roof-.29,.061,m.bronze);
  plate(rim,y-.09,.378,m.wood,[eye]);
  plate(expand(rim,-.041),roof+3.457,.225,m.pearl,[expand(eye,-.054)]);
  trim(expand(eye,.41),roof+3.246,.062,.094,m.night);
  wall(g,eye.slice().reverse(),roof+3.206,y+.244,m.stone);
  lantern(k,f,y-.18,5.491,4.513,2);
  for(let j=0;j<40;j++){
    // Open T-shaped white fretwork sits in front of the high clerestory.
    const p=eye[j],q=eye[(j+1)%eye.length],a=between(p,q,.5);
    const center=point(670,581),r=between(a,center,.019);
    const frame=localFace(...r,Math.atan2(q[1]-p[1],q[0]-p[0]));
    const w=length(p,q);
    for(let i=0;i<4;i++){
      const u=i%2?w*.191:-w*.191;
      k.inlay(frame,u,roof+3.686+i*.402,.037,w*.563,.093,m.white);
      k.inlay(frame,u,roof+3.521+i*.402,.037,.102,.241,m.white);
    }
  }
  for(let i=2;i<=25;i++){
    if(i>10&&i<17)continue;
    const t=angle((i+.5)/28);
    const chord=2*Math.sin(Math.PI/28)*Math.hypot(8.37*Math.sin(t),7.38*Math.cos(t));
    bookcase(k,bay(t,.982),chord*.946,i);
  }
  for(const t of [0,Math.PI]){
    const pos=bay(t,.899);
    beam(pos,0,roof+.413,0,2.29,.112,.62,m.teak);
    for(const x of [-.88,.88]){
      beam(pos,x,roof+.184,0,.111,.388,.415,m.dark);
      k.pillar(planPoint(pos,x,.475),roof,.671,.043,m.bronze);
      k.pillar(planPoint(pos,x,.475),roof+.671,.053,.302,m.wood);
    }
  }
  const o=planPoint(f,0,0);
  // White travertine lining, actual open landing, bowed bronze pickets.
  const sill=expand(bookOpening,.049);
  trim(sill,roof-.125,.47,.117,m.stone);
  trim(sill,roof-.591,.07,.129,m.night);
  for(let j=0;j<sill.length;j++){
    const a=sill[j],b=sill[(j+1)%sill.length];
    const idx=Math.min(j,sill.length-j-1);
    if(idx<=2)continue;
    const q=(p:Point,d:number)=>between(p,o,-d);
    const top=[q(a,.027),q(b,.027)];
    k.stroke(top,roof+1.193,.081,.098,m.bronze);
    k.stroke([a,b],roof+.123,.127,.077,m.bronze);
    for(let t=0;t<3;t++){
      const p=between(a,b,(t+.5)/3);
      k.picket(xyz(p,roof+.084),xyz(p,roof+.789),.024,m.bronze);
      k.picket(xyz(p,roof+.789),xyz(q(p,.027),roof+1.143),.024,m.bronze);
    }
  }
  for(const side of signs){
    flight(k,planPoint(f,-5.77,.902*side),planPoint(f,5.82,.902*side),pitch[2],roof,1.36);
  }
  // Side landing joins the rotunda floor, clear of the paired handrails.
  beam(f,5.976,roof-.046,0,.38,.12,3.834,m.grey);
  for(const side of signs){
    const spot=planPoint(f,6.06,side*2.49);
    const box=roundedPlan(localFace(...spot,.428),.491,.54,2.12,16);
    k.flowerBed(box,roof,.68,m.lime);
    k.tree(spot,roof+.595,1.917,3.1*side);
  }
}
