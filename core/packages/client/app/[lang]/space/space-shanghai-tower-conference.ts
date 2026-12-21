import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { corners, front, length, panel, type Point, type Plan } from './space-shanghai-block';
import { lift } from './space-shanghai-walkway';
import { edge, podiumSkin, type PodiumKit } from './space-shanghai-tower-podium-kit';
import { up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import base from './space-shanghai-tower-base.json';

// A transom intersects every curved girder at the same level. Sample the
// girder by height so the 930 and 937 mm modules stay level on bowed glass.
function slice(line:Vec3[], y:number):Vec3 {
  const j=line.findIndex(p=>p[1]>=y);
  if(j===-1)return line[line.length-1];
  if(!j)return line[0];
  const a=line[j-1],b=line[j];
  return new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),(y-a[1])/(b[1]-a[1])).toArray();
}

type Elevation={line:number[][];seams:number[];normal:number[]};
const transpose=(a:Vec3[][])=>a[0].map((_,i)=>a.map(row=>row[i]));

// Each column carries its own top elevation. On the east face the cable
// wall ends at the sweeping roof edge rather than the nearest floor.
export function screen(k:PodiumKit,data:Elevation, paths:Vec3[][],style:'cable'|'beam'|'stone'|'hall') {
  const {g,steel,posts}=k;
  const beams=style==='beam', cable=style==='cable', stone=style==='stone';
  const sheet=new Members(g,stone?k.limestone:k.film);
  const [nx,nz]=data.normal;
  let u=0;
  const offset=([x,y,z]:Vec3,d:number):Vec3=>[x+nx*d,y,z+nz*d];
  const rows=stone?posts:steel;
  for(const [i,axis] of paths.entries()){
    const gate=beams && i>0 && i<=3;
    if(!stone||i%2===0)rows.chain(axis.slice(gate?1:0).map(p=>offset(p,.027)),stone?.017:cable?.035:beams?.093:.151,cable?6:4);
    if(beams){
      const heel=axis.map(([x,y,z]):Vec3=>[x,y,Math.max(z,-60+(x+22)*.164)+.013]);
      for(let j=gate?2:1;j<axis.length;j++){
        const a=axis[j-1],b=axis[j];
        steel.strut(a,heel[j-1],.094);
        steel.quad(a,b,heel[j],heel[j-1]);steel.quad(b,a,heel[j-1],heel[j]);
      }
    }
    if(!i)continue;
    const prev=paths[i-1],a0=prev[0],b0=axis[0];
    const width=Math.hypot(b0[0]-a0[0],b0[2]-a0[2]);
    const swap=(b0[2]-a0[2])*nx-(b0[0]-a0[0])*nz<0;
    const [left,right]=swap?[axis,prev]:[prev,axis];
    const face=stone?.012:.018;
    const opening=beams&&i<=3;
    for(let j=opening?2:1;j<left.length;j++){
      const a=offset(left[j-1],face), b=offset(left[j],face), c=offset(right[j],face), d=offset(right[j-1],face);
      sheet.quad(a,b,c,d,u,stone?a[1]:a[1]/4.52,u+width/(stone?1:1.985),stone?b[1]:b[1]/4.52);
    }
    for(const y of data.seams){
      if(y<Math.max(a0[1],b0[1])||(opening&&y<5.4))continue;
      const highA=prev[prev.length-1],highB=axis[axis.length-1];
      if(y>=Math.max(highA[1],highB[1]))break;
      const clamp=(a:Vec3,b:Vec3)=>new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),(y-a[1])/(b[1]-a[1])).toArray();
      const a=offset(highA[1]<y?clamp(highA,highB):slice(prev,y),.027);
      const b=offset(highB[1]<y?clamp(highB,highA):slice(axis,y),.027);
      rows.strut(a,b,stone?.014:cable?.024:.064,4,stone?.009:cable?.024:.033);
      if(cable)steel.strut(lift(a,-.097),lift(a,.097),.093,6);
    }
    u+=width/(stone?1:1.985);
  }
  sheet.flush();
}

function glazing(k:PodiumKit) {
  const {rim,slab,steel,g}=k;
  screen(k,base.bays,base.curves as Vec3[][],'hall');
  for(const [p,q] of base.corners as Vec3[][][]){
    // The corner piers wrap the ends of the suspended western wall.
    const t=p.map(([x,y],j):Vec3=>[x,y,q[j][2]]);
    const s=q.map(([x,y],j):Vec3=>[x,y,p[j][2]]);
    for(const [a,b] of [[p,t],[t,q],[q,s],[s,p]]){
      for(let j=1;j<p.length;j++){
        rim.quad(a[j-1],a[j],b[j],b[j-1]);
        rim.quad(a[j],a[j-1],b[j-1],b[j]);
      }
    }
    const j=p.length-1;
    rim.quad(p[j],t[j],q[j],s[j]);rim.quad(p[j],s[j],q[j],t[j]);
    steel.chain(t,.087);
  }
  slab(base.ribbon,k.seal);
  slab(base.parapet,k.gold);
  const ref=base.parapet.xz as Plan;
  rim.chain(ref.map(p=>up(p,24.154)),.144,4,true);
  for(let j=0;j<=53;j++) k.posts.strut([-102.719,21.61,-56.3+j],[-102.719,24.14,-56.3+j],.019);
  screen(k,base.north,transpose(base.grid as Vec3[][]),'beam');
  const east=(base.top as Vec3[]).map(([x,y,z])=>[[x+.396,.06,z-.091],[x+.396,y,z-.091]] as Vec3[]);
  screen(k,base.east,east,'cable');
  for (const i of [0,east.length-1]) {
    const [x,y,z]=east[i][1];
    panel(g,front([x-.752,z],[x+.041,z]),[.865,y,.098],[0,y/2,0],k.bronze);
  }
  const seam=[[-65.35,-42.338],[-65.35,-16.8],[-54.4,-16.8],[-43.5,-16.8]] as Plan;
  for(let j=1;j<seam.length;j++){
    const a=seam[j-1],b=seam[j],w=length(a,b);
    const f=front(b,a);
    panel(g,f,[w,4.95,.123],[0,2.524,0],k.film);
    const bays=Math.ceil(w/1.431);
    for(let i=j===3?1:0;i<=bays;i++)panel(g,f,[.088,4.98,.187],[(i/bays-.5)*w,2.521,0],k.bronze);
    panel(g,f,[w,.143,.224],[0,3.486,0],k.bronze);
    k.lamps.strut(f(-w/2,4.866,.146),f(w/2,4.866,.146),.082);
  }
}

function creamWalls(k:PodiumKit) {
  const {g,posts,slab}=k;
  const straight=(q:Elevation,y:number)=>q.line.map(p=>[up(p,.05),up(p,y)]);
  for(const q of base.stone)screen(k,q,straight(q,q.y),'stone');
  const arr=base.edge, bays=base.hotel.line.length-1;
  const paths=base.hotel.line.map((p,i)=>{
    const t=i*(arr.length-1)/bays, j=Math.min(Math.floor(t),arr.length-2);
    return [up(p,.024),up(p,arr[j]+(arr[j+1]-arr[j])*(t-j))];
  });
  screen(k,base.hotel,paths,'stone');
  const header=base.header as Vec3[][];
  screen(k,{...base.north,seams:Array.from({length:12},(_,i)=>22.13+i*1.149)},header,'stone');
  const returns=transpose(base.wall as Vec3[][]);
  screen(k,{...base.cove,seams:Array.from({length:31},(_,i)=>.033+i*1.136)},returns,'stone');
  for(const q of base.openings){
    const [a,b]=q.xz as Plan,[lo,hi]=q.y;
    const f=edge(a,b,[.15,-1]),w=length(a,b);
    panel(g,f,[w,hi-lo,.081],[0,(lo+hi)/2,.148],k.black);
    panel(g,f,[w-.116,hi-lo-.131,.022],[0,(lo+hi)/2,.196],k.film);
    for(const y of [lo,hi])posts.strut(f(-w/2,y,.18),f(w/2,y,.18),.186,4,.078);
    const n=Math.ceil(w/1.48);
    for(let i=1;i<n;i++)panel(g,f,[.062,hi-lo,.13],[(i/n-.5)*w,(lo+hi)*.5,.217],k.trim);
  }
  for (const pier of base.piers){
    slab(pier,k.limestone);
    for(const y of [.194,1.72,3.45,4.943])posts.chain(pier.xz.map(p=>up(p,y)),.024,4,true);
  }
  for(const p of base.shops)g.box([.712,5.15,.712],up(p,2.598),k.trim);
}

export function conferencePodium(k:PodiumKit) {
  const {g,slab}=k;
  const [main,...outer]=base.ground;
  const vestibule=[...main.xz.slice(0,26),[-19.82,-53.02],[-10.608,-51.88],...main.xz.slice(30)];
  slab({...main,xz:vestibule},k.limestone);
  for(const p of outer)slab(p,k.limestone);
  const end=base.north.line[0] as Point;
  const f=front(end,main.xz[25] as Point);
  const w=length(end,main.xz[25] as Point);
  panel(g,f,[w,5.382,.182],[0,2.719,.162],k.film);
  panel(g,f,[w,.106,.879],[0,5.311,.416],k.trim);
  for(const y of base.north.seams.filter(y=>y<5.4))panel(g,f,[w,.06,.112],[0,y,.297],k.trim);
  const q=base.body;
  podiumSkin(k,q.xz as Plan,q.y[0],q.y[1],k.limestone,q.cap as Plan);
  g.extrude({points:corners(q.cap as Plan)},22.019,.201,k.limestone);
  slab(base.soffit,k.gold);
  const line=base.passage as Plan;
  for(let i=1;i<line.length;i++){
    const w=length(line[i-1],line[i]), f=front(line[i-1],line[i]);
    for(const v of [-1.8,1.8]) k.lamps.strut(f(-w/2,5.004,v),f(w/2,5.004,v),.074,4,.039);
  }
  creamWalls(k);
  glazing(k);
}
