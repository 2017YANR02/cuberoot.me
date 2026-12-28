import { galleryLight } from './space-shanghai-jinmao-light';
import type { MaterialFactory } from './space-shanghai-geometry';
import { front, length, panel, type Lot, type Plan, type Point } from './space-shanghai-block';
import { apartments, sheet, type Apartments } from './space-shanghai-residential';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import hotel from './space-shanghai-jinmao-gallery.json';
import { suiteOpening } from './space-shanghai-jinmao-suite-plan';
import link from './space-shanghai-jinmao-link.json';
import type { Vec3 } from './space-state';

function row(points:number[][],y:number):Vec3[]{return points.map(([x,z])=>[x,y,z]);}

// The north-west lift bank is an arc facing into the well. The remainder
// is a 246 degree wrap, with two projecting balconies moving round the
// stair core in 7.5 degree increments. The sequence repeats after 15 storeys.
function hotelAtrium(k:Apartments) {
  const {g,finish,trim,post,lamp}=k;
  const lit=(role:string,color:number,metal:number,rough:number,amount:number)=>galleryLight(finish(role,color,metal,rough,amount));
  const bronze=new Members(g,lit('Bronze lift reveals',0x7c5531,.542,.262,.237));
  const well=new Members(g,galleryLight(finish('Smoked lift wall',0x62554a,.624,.211,.349),true));
  const cove=new Members(g,lit('Cove light',0xffcd88,.265,.461,2.94));
  const warm=lit('Wheat gallery terrazzo',0xd5b890,.17,.429,.51);
  const rise=new Members(g,lit('Brushed honey spandrel',0xbd9462,.29,.417,.473));
  const marble=exteriorFinish(finish('Imperial marble',0xc4ae92,.113,.49,.179),'marble');
  const {floor,lifts,cap}=hotel;
  k.slab(floor,marble);
  for(let i=0;i<36;i++) {
    const a=i*Math.PI/18;
    const at=(r:number,h:number):Vec3=>[2+Math.cos(a)*r,h,2+Math.sin(a)*r];
    bronze.strut(at(3.82,227.333),at(6.55,227.333),.042);
    if(i%3===0)rise.strut(at(1.38,227.35),at(3.64,227.35),.164);
  }
  // The inner face starts on the far end and winds back towards the lifts.
  function band(m:Members,line:number[][],lo:number,hi:number){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i];
      m.quad([u,lo,v],[u,hi,v],[x,hi,z],[x,lo,z],i,lo,i-1,hi);
    }
  }
  for(const [i,l] of hotel.levels.entries()){
    const q=hotel.plans[i%hotel.plans.length];
    const [a,b]=l.y;
    k.slab({xz:q.slab,y:l.y},warm);
    band(rise,q.inner.map(([x,z])=>[x*.999,z*.999]),a-.045,b+.011);
    band(cove,q.accent,l.light[0],l.light[1]);
    for(const h of l.trim)bronze.chain(row(q.inner,h),.024);
    for(const [j,h] of l.h.entries())post.chain(row(q.railing,h),j===3?.071:.033);
    for(const [x,z] of q.posts)post.strut([x,b,z],[x,l.h[3],z],.046);
    // Recessed doors and downlights on the outer edge of the corridor.
    if(i+1<hotel.levels.length){
      const upper=hotel.levels[i+1].y[0];
      for(let j=0;j<28;j++){
        const a=(-79.5+j*246/28)*Math.PI/180, bAngle=(-79.5+(j+1)*246/28)*Math.PI/180;
        const point=(t:number):Point=>[12.79*Math.cos(t),12.79*Math.sin(t)];
        const p=point(a),q=point(bAngle),f=front(q,p),w=length(p,q);
        const open = i === suiteOpening.ring && j === suiteOpening.door;
        if (!open) sheet(j%2?bronze:well,f,b,upper,-w/2,w/2,.13);
        if(j%2===0){
          lamp.strut(f(-.18,upper-.041,.552),f(.18,upper-.041,.552),.086);
          for(const u of [-.61,.61])bronze.strut(f(u,b,.156),f(u,upper,.156),.081);
          if (!open) trim.strut(f(.427,b+.953,.21),f(.427,b+1.267,.21),.039);
        }
      }
    }
  }
  const [low,high]=lifts.y;
  band(well,lifts.front,low,high);
  for(const i of [0,lifts.front.length-1]){
    const [x,z]=lifts.front[i];
    trim.strut([x,low,z],[x,high,z],.245,8);
    const f=front([x,z],[x*1.205,z*1.205]);
    panel(g,f,[2.253,high-low,.113],[0,(high+low)/2,0],bronze.material);
  }
  for(const [a,b] of lifts.axis)bronze.strut(a as Vec3,b as Vec3,.116,4,.153);
  for(const l of hotel.levels){
    bronze.chain(row(lifts.front,l.y[1]),.066);
    k.glass.chain(row(lifts.front,l.y[0]),.052);
  }
  // Curved wall below the galleries and the dark head of the central well.
  const rim=hotel.plans[0].inner;
  for(const [a,b] of [[227.3,238.97],[325.7,333.45]]){
    band(rise,rim,a,b);
    for(const [x,z] of hotel.plans[0].posts)bronze.strut([x,a,z],[x,b,z],.147,4,.195);
    for(let h=a+.3;h<b;h+=1.6)bronze.chain(row(rim,h),.083);
    lamp.chain(row(rim,b-.195),.089);
  }
  k.slab(cap,warm);
  for(const r of cap.ribs)bronze.chain(row(r.xz,r.h),.092,4,true);
  for(const h of cap.guard)trim.chain(row(cap.hole,h),.066,4,true);
  for(const [j,[x,z]] of cap.hole.entries()){
    if(j%3)continue;
    trim.strut([x,cap.guard[0],z],[x,cap.guard[1],z],.061);
    cove.strut([x,cap.y[0],z],[x,cap.y[1]-.71,z],.084);
  }
  g.box([15.6,.143,15.6],[0,342.77,0],lit('Translucent ceiling',0xffedcb,.11,.83,.683));
  for(let i=-6;i<=6;i++) {
    post.strut([i,342.654,-7.29],[i,342.654,7.29],.091);
    post.strut([-7.29,342.654,i],[7.29,342.654,i],.091);
    if(i%2===0)lamp.strut([i,342.591,-7.21],[i,342.591,7.21],.086);
  }
  // The floor inlay follows the octagonal core; its brass rings are below
  // the observation axis so that the view from high up stays uninterrupted.
  for(const r of [1.4,1.66,3.64,3.81,5.214,6.56,6.71,8.03]){
    const path:Vec3[]=Array.from({length:88},(_,j)=>[2+r*Math.cos(j*Math.PI/44),227.319,2+r*Math.sin(j*Math.PI/44)]);
    bronze.chain(path,.053,4,true);
  }
  for(const m of [bronze,well,cove,rise])m.flush();
}

function skywalk(k:Apartments){
  const w=hotel.walk, [a,b]=w.y;
  const outer=row(w.outside,b),inner=row(w.inside,b);
  for(let i=1;i<outer.length;i++){
    // Keep the diagonal, with both triangles facing up for walking on the glass.
    k.glass.quad(outer[i-1],inner[i-1],inner[i],outer[i]);
    k.trim.strut(outer[i],inner[i],.05);
  }
  for(const line of [w.inside,w.outside])k.trim.chain(row(line,a),.13,4,false,.091);
  for(const [a,b] of w.brackets)k.trim.strut(a as Vec3,b as Vec3,.119);
  k.post.chain(w.wire as Vec3[],.085,8);
  for(const i of [0,w.wire.length-1]){
    const [x,h,z]=w.wire[i];
    k.trim.strut([x,b,z],[x,h,z],.12);
  }
}

function shoppingGallery(k:Apartments) {
  const {g,trim,post,lamp,glass}=k;
  k.slab(link.link,k.alloy);
  for(const s of link.sides){
    const [a,b]=s.base as Plan;
    const w=length(a,b),f=front(a,b);
    panel(g,f,[w,.12,.146],[0,s.glass[0],0],k.dark);
    sheet(glass,f,s.glass[0],s.glass[1],-w/2,w/2,0);
    panel(g,f,[w,s.metal[1]-s.metal[0],.103],[0,(s.metal[1]+s.metal[0])/2,0],k.shade);
    for(const [x,z] of s.axis)trim.strut([x,s.glass[0],z],[x,s.rails[2],z],.091);
    for(const h of s.rails)trim.strut(f(-w/2,h,0),f(w/2,h,0),.068);
    lamp.strut(f(-w/2,3.22,0),f(w/2,3.22,0),.095);
  }
  k.slab(link.bridge,k.rail);
  for(const [a,b] of link.suspension)post.strut(a as Vec3,b as Vec3,.048,6);
  for(const line of link.rails){
    const [lo,hi]=link.guard;
    trim.chain(row(line,lo-.068),.127,4,false,.238);
    trim.chain(row(line,hi),.086);
    for(let i=1;i<line.length;i++){
      const a=line[i-1] as Point,b=line[i] as Point,w=length(a,b),f=front(a,b);
      sheet(glass,f,lo,hi,-w/2,w/2,0);
      const n=Math.ceil(w/1.56);
      for(let j=0;j<n;j++){
        const u=w*(j/n-.5);
        trim.strut(f(u,lo,0),f(u,hi,0),.03);
      }
    }
  }
  const seen=new Set<string>();
  for(const q of link.landings){
    const id=JSON.stringify(q);
    if(!seen.has(id))k.slab(q,k.alloy);
    seen.add(id);
  }
  for(const flight of link.stairs){
    for(const [x,y,z] of flight.steps){
      g.box([1.325,flight.h,flight.d],[x,y-.5*flight.h,z],k.dark);
      trim.strut([x-.661,y,z-flight.d*.473],[x+.661,y,z-flight.d*.473],.038);
    }
    for(const side of flight.sides){
      const [a,b]=side.top as Vec3[], [c,d]=side.rail as Vec3[];
      trim.strut(a,b,.153);
      trim.strut(side.lower[0] as Vec3,side.lower[1] as Vec3,.104);
      post.strut(c,d,.113,6);
      glass.quad(a,b,d,c);
      for(const [p,q] of side.cross)trim.strut(p as Vec3,q as Vec3,.081,6);
    }
  }
}

export function jinMaoGallery(lots:Lot,material:MaterialFactory){
  const k=apartments('Grand Hyatt atrium and J-Life',[218,1796],lots,material);
  hotelAtrium(k);
  skywalk(k);
  shoppingGallery(k);
  return k.build();
}
