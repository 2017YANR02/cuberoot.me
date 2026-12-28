import { upper, type Museum } from './space-shanghai-long-museum-kit';
import { formwork } from './space-shanghai-long-museum-facades';
import type { Vec3 } from './space-state';

const stairEnd=53.44;

function decks(k:Museum) {
  const { m,box,slab,rail }=k;
  // Paving stops at each jamb. The two separate islands of indoor floor
  // and the open-air corridor all have the same collision foot height.
  slab(m.paving,-8.6,0,-10,90,0,.23);
  slab(m.paving,0,73.1,-10,0,0,.23);
  slab(m.paving,0,73.1,49.4,71.3,0,.23);
  slab(m.paving,0,73.1,85.7,90,0,.23);
  slab(m.paving,73.1,76,-10,90,0,.23);
  slab(m.paving,76,95.7,54,66,0,.23);
  slab(m.floor,0,73.1,0,49.4,0,.242);
  slab(m.floor,0,32.48,71.3,85.7,0,.242);
  slab(m.paving,32.48,40.6,71.3,85.7,0,.23);
  slab(m.floor,40.6,73.1,71.3,85.7,0,.242);
  // Flush slot drains on the apron and the two unroofed edges of the lane.
  for(const v of [51.17,69.12]) {
    for(const z of [v-.041,v+.041])box(m.dark,-8.52,75.96,z-.013,z+.013,-.021,.003);
    box(m.black,-8.49,75.93,v-.03,v+.03,-.013,.002);
    for(let u=-8;u<75;u+=.91)box(m.zinc,u-.013,u+.013,v-.041,v+.041,-.003,.004);
  }
  // A continuous upper route around three independent voids: the tall
  // lobby, the gallery on either side of the spine and the stepped hall.
  const deck=(a:number,b:number,p:number,q:number)=>{
    const u0=a===0||a===40.6&&p>=71.3?a+.29:a;
    const u1=b===73.1||b===32.48&&p>=71.3?b-.29:b;
    const v0=p===0||p===71.3?p+.29:p;
    const v1=q===49.4||q===85.7?q-.29:q;
    // Pale floorboards meet the dark stone stair at a flush threshold.
    // The upper gallery's concrete soffit remains exposed from below.
    const parquet=b<=48.72 && q<=49.4;
    const skin=parquet?.019:0;
    slab(m.floor,u0,u1,v0,v1,upper-skin,.387-skin);
    if(parquet)slab(m.boards,u0,u1,v0,v1,upper,skin+.001);
  };
  slab(m.floor,72.807,73.1,15,18.2,upper,.387);
  slab(m.floor,59.88,62.06,49.109,49.4,upper,.387);
  deck(0,16.24,0,49.4);
  deck(16.24,32.48,0,16.6);
  deck(24.36,40.6,33.2,41.5);
  deck(24.36,32.48,41.5,49.4);
  deck(32.48,stairEnd,0,8.3);
  deck(stairEnd,56.84,0,16.6);
  deck(32.48,40.6,16.6,21.8);
  deck(40.6,48.72,16.6,49.4);
  deck(48.72,56.84,41.5,49.4);
  deck(56.84,73.1,0,49.4);
  for (const [a,b,p,q] of [
    [16.245,32.49,16.6,16.6],[32.48,40.22,21.8,21.8],[24.36,40.24,33.2,33.2],
    [16.24,16.24,16.6,49.31],[24.36,24.36,33.2,49.25],
    [32.48,32.48,8.64,16.55],[32.48,32.48,16.67,21.8],
    [32.56,stairEnd,16.6,16.6],
  ]) {
    if (p===q) rail('u',a,b,p,upper);
    else rail('v',p,q,a,upper);
  }
  // Dark linear recesses delineate double-height rooms from the galleries
  // above. They stay clear of the stair noses.
  box(m.black,16.10,16.258,16.7,49.28,6.031,6.081);
  box(m.warm,16.08,16.229,16.93,49.08,5.994,6.039);
  box(m.warm,16.41,32.44,16.48,16.61,5.994,6.018);
  box(m.warm,24.45,40.11,33.18,33.32,5.994,6.018);

  // Ground-level shop, auditorium and dining area on the far bank of
  // the industrial passage. The two open terraces meet over the lift.
  deck(0,16.24,71.3,85.7);
  deck(40.6,48.0,71.3,77.93);
  slab(m.deck,40.6,40.89,73.36,76.72,upper,.461);
  deck(48.0,73.1,71.3,85.7);
  slab(m.deck,16.24,32.19,71.49,85.41,upper+.012,.018);
  slab(m.deck,32.48,40.6,71.3,77.93,upper,.49);
  slab(m.deck,32.48,40.6,77.93,85.7,upper+.012,.02);
  slab(m.deck,40.6,48,77.93,85.7,upper+.012,.02);
  slab(m.deck,18.26,31.83,49.4,65.15,upper+.012,.023);
  slab(m.deck,24.36,31.83,65.15,71.3,upper,.48);
  slab(m.deck,31.83,32.48,49.4,56.34,upper,.48);
  slab(m.deck,32.48,40.6,41.5,56.34,upper+.012,.022);
  for(const [a,b,s] of [[18.26,24.36,65.15],[32.53,40.48,85.66],[31.83,36.2,56.34],[39.35,40.6,56.34]])rail('u',a,b,s,upper);
  for(const [a,b,s] of [[49.44,65.15,18.26],[65.15,71.2,24.36],[56.34,71.25,31.83],[49.4,56.34,40.6]])rail('v',a,b,s,upper);
  // A gallery return, its soffit and four uplights below the entrance.
  box(m.ash,16.24,18.26,49.4,56.27,5.879,upper);
  slab(m.deck,16.24,18.26,49.4,56.27,upper+.012,.02);
  for(const v of [50.3,53.32]) for(const x of [16.99,17.69])box(m.lamp,x-.091,x+.091,v-.09,v+.09,5.864,5.881);
  formwork(k,'u',57.44,-1,18.35,31.73,.05,3.44);
  k.label(m.black,'龙美术馆',24.8,57.427,1.91,Math.PI,3.73,.719);
  k.label(m.black,'LONG MUSEUM',24.8,57.425,1.23,Math.PI,4.39,.265);
}

// Four shallow flights turn gently through the long bay. Every tread is
// level across its full width, including the wide landings used for viewing.
function gallerySteps(k:Museum) {
  const {m}=k;
  const run=19.48,start=stairEnd-run;
  const z=(d:number)=>12.26+.397*Math.sin(d*Math.PI/run);
  const p=(d:number,h:number,side:number):Vec3=>[start+d,h,z(d)+side*3.27];
  const path:Vec3[][]=[[],[]];
  let t=0,y=0;
  const guard=(along:number,h:number)=>{
    for(const side of [-1,1])path[side>0?1:0].push(p(along,h,side));
  };
  guard(0,0);
  for(let i=0;i<43;i++) {
    const landing=(i+1)%11===0;
    const d=t+(landing?1.80:.352),h=landing?y:y+.16;
    const L=p(t,h,-1),R=p(t,h,1),A=p(d,h,-1),B=p(d,h,1);
    const under=(q:number,u:number,side:number)=>p(q,Math.max(.007,u-.363),side);
    if(!landing)m.step.quad(p(t,y,-1),p(t,y,1),R,L);
    m.step.quad(L,R,B,A);
    const l=under(t,y,-1),r=under(t,y,1),a=under(d,h,-1),b=under(d,h,1);
    m.step.quad(l,a,b,r);
    m.step.quad(l,L,A,a);
    m.step.quad(r,b,B,R);
    m.steel.strut(p(t+.021,h+.001,-.985),p(t+.021,h+.001,.985),.018,4,.009);
    if(landing||i%11===0)m.warm.strut(p(t-.002,h-.074,-.978),p(t-.002,h-.074,.978),.025,4,.026);
    if(landing||(i%11)%5===4)guard(d,h);
    t=d;y=h;
  }
  for(const points of path){
    const add=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];
    for(let i=0;i<points.length;i++) {
      const a=points[i];
      m.steel.strut(a,add(a,1.131),.047);
      if(!i)continue;
      const b=points[i-1];
      m.glass.quad(add(a,.036),add(a,1.127),add(b,1.127),add(b,.036));
      m.steel.strut(add(a,1.135),add(b,1.135),.056,8);
      m.zinc.strut(add(a,.094),add(b,.094),.056);
    }
  }
}

// The stair and its central lift connect the two open-air decks to the
// lane. The opening is on the river side of the porch, off the rail bed.
function courtStair(k:Museum) {
  const {m,post,box,rail}=k;
  const x=36.2,v=59.62,r=1.52,R=3.05,n=40;
  post(m.ash,x,v,0,7.852,1.438,32);
  post(m.zinc,x,v,7.85,7.936,1.487,32);
  const p=(i:number,y:number,rad:number):Vec3=>{
    const t=-Math.PI/2+.404+(Math.PI*2-.404)*i/n;
    return [x+rad*Math.cos(t),y,v+rad*Math.sin(t)];
  };
  for(let i=0;i<n;i++){
    const low=upper*i/n,y=upper*(i+1)/n;
    const a=p(i,y,r),b=p(i,y,R),c=p(i+1,y,R),d=p(i+1,y,r);
    m.step.quad(a,d,c,b);
    m.step.quad(p(i,low,R),p(i,low,r),a,b);
    m.ash.quad(p(i,low-.135,r),p(i,low-.135,R),p(i+1,y-.135,R),p(i+1,y-.135,r));
    m.step.quad(b,c,p(i+1,y-.135,R),p(i,low-.135,R));
    m.step.quad(a,p(i,low-.135,r),p(i+1,y-.135,r),d);
    m.steel.strut(p(i,low+1.134,R),p(i+1,y+1.134,R),.047,6);
    m.steel.strut(p(i,low+1.036,r),p(i+1,y+1.036,r),.047,6);
    if(!(i%2)) {
      for(const rad of [r,R])m.steel.strut(p(i,low,rad),p(i,low+1.125,rad),.047);
      m.warm.strut(p(i,y-.079,R-.303),p(i,y-.079,R-.093),.033);
    }
    m.glass.quad(p(i,low+.07,R),p(i+1,y+.07,R),p(i+1,y+1.12,R),p(i,low+1.12,R));
  }
  box(m.cast,36.2,39.35,56.34,58.10,6.123,upper);
  rail('u',36.2,39.35,58.10,upper);
  rail('v',56.34,58.1,39.35,upper);
}

export function museumCirculation(k:Museum) {
  decks(k);
  gallerySteps(k);
  courtStair(k);
}
