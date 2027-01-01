import { localFace, offsetPoint } from './space-shanghai-block';
import { lawn, paving } from './space-shanghai-huabin-garden-paths';
import { galleryPaving, roundPaving } from './space-shanghai-huabin-garden-inlays';
import {
  fitnessAngle as yaw, fitnessBays, fitnessBed, fitnessEave, fitnessGear, fitnessGrid, fitnessMat,
  fitnessOrigin, fitnessPoint as at, fitnessSeat, fitnessSeats, fitnessSides,
  postHead, roundPost, roundRim, roundTop,
} from './space-shanghai-huabin-garden-fitness-plan';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

const frame=localFace(...fitnessOrigin,yaw);
const point=(u: number,h: number,v: number)=>frame(u,paving+h,v);

// Both exposed ends taper under a pale top edge. Cut the bevel into
// the beam itself so there is no separate piece floating off the end.
function crossbeam(p: Plot, v: number) {
  const section=[[-2.169,.086],[2.169,.086],[2.323,.163],
    [2.323,.259],[-2.323,.259],[-2.323,.163]];
  const edge=(s:number)=>section.map(([u,h])=>point(u,fitnessEave+h,v+s*.068));
  const a=edge(1),b=edge(-1);
  for(let j=0;j<a.length;j++) {
    const next=(j+1)%a.length;
    p.quad(j===0?'plank':'oak',a[j],b[j],b[next],a[next]);
    if(j && next) {
      p.tri('oak',a[0],a[j],a[next]);
      p.tri('oak',b[0],b[next],b[j]);
    }
  }
}

// See the 5i5j street-level view of Huabin. The open lattice, rose
// columns with square plinths and stone-ended benches form one walk.
export function fitnessCourt(p: Plot, plants: Plants) {
  // Use the fine aggregate without the panel joints of the large slabs.
  p.surface('column','asphalt',0xc99b86,.049,.796,.053);
  p.surface('oak','wood',0xb4a28b,.045,.762,.054);
  p.surface('grey','asphalt',0x65686d,.061,.777,.036);
  p.surface('walk','asphalt',0xd8d2c9,.046,.761,.045);
  galleryPaving(p);
  const box=(k: string,u: number,y: number,v: number,w: number,h: number,d: number)=>
    p.box(k,...point(u,y,v),w,h,d,yaw);
  const mat=fitnessMat;
  box('mat',mat.u,-.011,mat.v,mat.w,.074,mat.d);
  // Three inserts across the walk alternate with two in the next row.
  box('walk',0,-.011,0,2.27,.027,15.72);
  for (let i=-2;i<=2;i++) for (let j=-14;j<=14;j++) {
    const u=i*fitnessGrid.across,v=(j+(i%2 ? .5 : 0))*fitnessGrid.along+fitnessGrid.origin,k=.094;
    p.quad('column',point(u-k,.007,v-k),point(u-k,.007,v+k),point(u+k,.007,v+k),point(u+k,.007,v-k));
  }
  for (const u of fitnessSides) {
    for (const v of fitnessBays) {
      const [x,z]=at(u,v);
      box('rose',u,.139,v,.53,.278,.53);
      const h=paving+fitnessEave;
      p.lathe('column',x,z,[[.212,paving+.259],[.207,paving+.303],[.198,h-.402],
        [.204,h-.371],[.237,h-.319],[.249,h-.297]],20);
      box('rose',u,fitnessEave-.25,v,.521,.127,.521);
      box('rose',u,fitnessEave-.14,v,.626,.107,.626);
    }
    const {length,width,height,leg}=fitnessSeat;
    for (const v of fitnessSeats) for (const s of [-1,1]) {
      box('grey',u,.201,v+s*leg,width,.402,length-2*leg);
      box('grey',u,.439,v+s*(length/2-.052),width,height-.399,.104);
      box('oak',u+s*.117,.432,v,.224,.067,length-.211);
    }
    for (const side of [-1,1]) box('plank',u+side*.111,fitnessEave,0,.154,.192,13.59);
  }
  for (let j=-10;j<=10;j++) crossbeam(p,j*.644);
  for (let j=-5;j<=5;j++) box('plank',j*.364,fitnessEave+.296,0,.071,.08,13.55);
  for(const u of [-.52,2.27,5.06])
    p.strip('seat',[at(u+2.05,-12.58),at(u,-10.41),at(u+3.32,-7.21)],paving+.006,.158);
  p.strip('seat',[at(-1.82,7.72),at(1.57,10.84),at(4.18,7.61)],paving+.006,.158);
  const bed=fitnessBed;
  box('seat',bed.u,.066,bed.v,bed.w,.446,bed.d);
  box('curb',bed.u,.312,bed.v,bed.w+.074,.052,bed.d+.074);
  box('earth',bed.u,.337,bed.v,bed.w-.29,.027,bed.d-.29);
  for (let i=-1;i<=1;i++) {
    const [x,z]=at(bed.u+.203*i,i*5.54);
    plants.tree(i ? 'camphor' : 'lime',x,paving+.35,z,7.62+i*.86,3.2);
  }
  for (let i=-8;i<=8;i++) {
    const [x,z]=at(bed.u+.279*Math.sin(i*.947),i*.89);
    plants.tuft(i%3 ? leaf.privet : leaf.blade,x,paving+.349,z,1.24,.576+p.random()*.247);
  }
  equipment(p);
}

// The curved apron only exists with the west garden group. The two
// chevrons continue across the join, clear of the round inset.
export function fitnessLanding(p:Plot, plants:Plants) {
  p.paint('amber',0xd48a34,.124,.61,.028);
  roundPaving(p);
  p.strip('slate',[at(-3.81,10.47),at(1.19,15.02),at(4.93,10.79)],paving+.006,.171);
  p.strip('slate',[at(-1.67,16.28),at(.32,18.05),at(2.33,15.96)],paving+.006,.171);
  const [x,z]=roundPost, y=roundTop;
  p.lathe('frame',x,z,[[.437,y-.013],[.437,y+.026],[.421,y+.049],[.278,y+.056]],12);
  p.lathe('amber',x,z,[[.421,y+.043],[.421,y+.067],[.384,y+.092],[.356,y+.154],
    [.277,y+.489],[.264,y+.532],[.244,y+.547],[.096,y+.594]],16);
  p.band('silver',x,z,.366,y+.145,.013,.021,16);
  p.band('frame',x,z,.142,y+.591,.038,.022,12);
  p.lathe('silver',x,z,[[.109,y+.577],[.109,y+.651],[.073,y+.68],[.057,postHead-.095]],10);
  p.lathe('amber',x,z,[[.076,postHead-.136],[.076,postHead-.037],[.001,postHead]],10);
  // Thick cover along the river, lower tufts by the walk to the east.
  for(let j=8;j<roundRim.length-1;j++) {
    const [u,v]=offsetPoint(roundRim,j,-.754);
    plants.tuft(j%4?leaf.privet:leaf.blade,u,lawn,v,.946,.46+.236*p.random(),4,.158);
    if(j<22 || j%2)continue;
    const [a,b]=offsetPoint(roundRim,j,-1.91);
    plants.tuft(leaf.privet,a,lawn,b,2.211,1.18+p.random()*.674,5,.235);
  }
}

function equipment(p: Plot) {
  const bar=(a: Vec3,b: Vec3,diameter=.051,k='ochre')=>p.beam(k,a,b,diameter,6);
  const post=(u: number,v: number,h: number)=>{
    const [x,z]=at(u,v);
    p.pole('violet',x,z,paving+.022,paving+h,.092);
    p.lathe('violet',x,z,[[.046,paving+h],[.043,paving+h+.008],[.001,paving+h+.012]],8);
    p.pole('ochre',x,z,paving+h-.085,paving+h-.05,.107);
    p.pole('violet',x,z,paving+.024,paving+.11,.143);
  };
  // A wheel is upright, with its centre fastened to a cantilever.
  function wheel(u: number,h: number,v: number,r: number,spokes: boolean) {
    const rim=(i: number)=>point(u+r*Math.cos(i*Math.PI/8),h+r*Math.sin(i*Math.PI/8),v);
    for (let i=0;i<16;i++) {
      bar(rim(i),rim(i+1),.03);
      if (spokes && i%4===0) bar(point(u,h,v),rim(i),.026);
    }
  }
  const [a,b,w,d,h]=fitnessGear.ladder;
  const dx=w/2-.069,dz=d/2-.069;
  for (const side of [-1,1]) {
    const u=a+side*dx;
    for (const v of [b-dz,b+dz]) post(u,v,h);
    bar(point(u,h-.131,b-dz),point(u,h-.131,b+dz));
    bar(point(a-dx,h-.131,b+side*dz),point(a+dx,h-.131,b+side*dz));
    for (let j=0;j<9;j++) bar(point(u,.198+.265*j,b-dz),point(u,.198+.265*j,b+dz),.029,'violet');
    const loop=a+side*.328;
    bar(point(loop,h-.131,b+dz),point(loop,h-.482,b+dz),.019,'violet');
    wheel(loop,h-.57,b+dz,.094,false);
  }
  const [x,z]=fitnessGear.wheels;
  post(x,z,1.57);
  const [s,t]=fitnessGear.pull;
  post(s,t,2.42);
  const [u,v]=fitnessGear.twist;
  post(u,v,1.24);
  for (const i of [-1,1]) {
    bar(point(x,1.16,z),point(x+i*.334,1.31,z+.22),.069,'violet');
    wheel(x+i*.334,1.31,z+.22,.295,true);
    bar(point(s,2.29,t),point(s+i*.472,2.29,t));
    bar(point(s+i*.472,2.29,t),point(s+i*.472,1.94,t),.027,'violet');
    wheel(s+i*.472,1.85,t,.09,false);
    const [m,n]=at(u,v+i*.417);
    p.pole('violet',m,n,paving+.025,paving+.177,.196);
    p.lathe('ochre',m,n,[[.229,paving+.144],[.229,paving+.196],[.002,paving+.198]],12);
    bar(point(u,1.12,v),point(u+i*.376,1.12,v));
  }
  // Two positions on the air walker, with separate hanging foot treads.
  const [l,r]=fitnessGear.swing;
  for (let j=-1;j<=1;j++) post(l+j,r,1.43);
  bar(point(l-1,1.29,r),point(l+1,1.29,r));
  bar(point(l-1,.967,r),point(l+1,.967,r),.063,'violet');
  for (const side of [-1,1]) for (const foot of [-1,1]) {
    const start=l+side*.5+foot*.385, end=l+side*.5+foot*.214;
    bar(point(start,.967,r),point(end,.241,r+foot*.179),.067);
    p.box('violet',...point(end,.197,r+foot*.179),.218,.088,.391,yaw);
  }
}
