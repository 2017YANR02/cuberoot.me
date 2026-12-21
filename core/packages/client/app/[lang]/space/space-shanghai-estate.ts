import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, counterclockwise, front, length, localFace, panel, sides, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { apartments, apartmentPool, edgeStrip, outside, sheet, type Apartments } from './space-shanghai-residential';
import { exteriorFinish } from './space-shanghai-finishes';
import { up } from './space-shanghai-tower-layout';
import works from './space-shanghai-estate.json';

type Bay=[Point,Point,Point,number,number];
type Grid=typeof works.lake.columns;
type Threshold=typeof works.club.door;
type Basin=typeof works.club.pool;

function piers(k:Apartments,q:Grid,round=true){
  for(const p of q.axes)k.white.strut(up(p,q.y[0]),up(p,q.y[1]),q.size,round?12:4);
}

function wallBays(k:Apartments,edges:unknown,windows:number[][],wide=false){
  const skin=k.skin;
  for(const [a,b,n,count,columns] of edges as Bay[]){
    const f=outside(a,b,n),w=length(a,b);
    for(const [i,[lo,hi]] of windows.entries()){
      sheet(skin,f,lo,hi,-w/2,w/2,.072,1,i,count+1,i+1);
      for(const y of [lo,hi])edgeStrip(k.post,f,w,y,.11,.096,.068);
      if(hi-lo>2.4)edgeStrip(k.post,f,w,hi-.534,.117,.072,.061);
      for(let j=0;j<=count;j++){
        const u=w*(j/count-.5);
        k.post.strut(f(u,lo,.091),f(u,hi,.091),.063,4,.098);
      }
    }
    if(wide)for(let j=0;j<=columns;j++){
      const u=w*(j/columns-.5),v=j===0||j===columns?.19:.35;
      panel(k.g,f,[v,11.86,.23],[u,6.2,.113],k.stone);
    }
  }
}

function doorway(k:Apartments,q:Threshold){
  const [x,y,z]=q.at,[w,h]=q.size;
  const f=localFace(x,z,Math.atan2(-q.n[0],q.n[1]));
  panel(k.g,f,[w+.304,h+.12,.235],[0,y+h/2,.091],k.dark);
  sheet(k.skin,f,y+.022,y+h,-w*.5,w*.5,.215,0,0,4,1);
  const transom=y+Math.min(2.43,h-.29);
  for(const at of [y+.055,transom,y+h])edgeStrip(k.trim,f,w,at,.247,.075,.062);
  for(let i=0;i<=4;i++){
    const u=w*(i/4-.5);
    k.white.strut(f(u,y+.015,.249),f(u,y+h,.249),.079);
  }
  for(const sign of [-1,1]){
    const u=sign*.163;
    k.trim.strut(f(u,y+.791,.358),f(u,y+1.684,.358),.031,8);
    for(const j of [.863,1.57])k.trim.strut(f(u,y+j,.24),f(u,y+j,.358),.026,8);
  }
  panel(k.g,f,[w+.45,.11,.94],[0,y-.044,.463],k.stone);
  if(y>.18)panel(k.g,f,[w+.65,y*.5,.35],[0,y*.25,1.102],k.stone);
}

function water(k:Apartments,pool:THREE.Material,q:Basin){
  k.slab(q.rim,k.stone);
  k.slab(q.body,pool);
  for(const [a,b] of q.jets as Vec3[][]){
    k.trim.strut([a[0],a[1]-.03,a[2]],[a[0],a[1]+.064,a[2]],.166,10);
    k.glass.strut(a,b,.063,8);
    for(let i=0;i<7;i++){
      const d=i*2*Math.PI/7,t=b[1]-a[1];
      let prev=a;
      for(let j=1;j<=10;j++){
        const u=j/10,r=t*(.034+.37*u);
        const end:Vec3=[a[0]+r*Math.cos(d),a[1]+t*2.84*u*(1-u),a[2]+r*Math.sin(d)];
        k.glass.strut(prev,end,.033,5);prev=end;
      }
    }
  }
}

function stripes(k:Apartments){ return k.finish('vermilion stripes',0xab341f,.14,.43,.236); }

function barrier(k:Apartments,a:Vec3,b:Vec3,m=stripes(k)){
  k.g.box([.32,a[1]+.15,.36],[a[0],a[1]/2,a[2]],k.dark);
  k.g.box([.334,.143,.385],[a[0],a[1]+.052,a[2]],m);
  const p=(u:number):Vec3=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
  for(let i=0;i<13;i++)k.g.beam(p(i/13),p((i+1)/13),.093,i%2?m:k.plaster,.061);
}

function terraceTable(k:Apartments,at:Vec3,shade:boolean){
  const [x,y,z]=at;
  k.post.strut(at,[x,y+.718,z],.158,10);
  k.g.add(new THREE.CylinderGeometry(.61,.586,.081,20),k.timber,[x,y+.715,z]);
  for(let i=0;i<4;i++){
    const d=i*Math.PI/2+.251, f=localFace(x,z,d);
    panel(k.g,f,[.466,.072,.422],[0,y+.437,.94],k.timber);
    for(const u of [-.178,.178])for(const v of [.781,1.09])
      k.post.strut(f(u,y,v),f(u,y+(v>1?.832:.432),v),.038);
    for(const h of [.631,.775])panel(k.g,f,[.466,.106,.045],[0,y+h,1.118],k.timber);
  }
  if(!shade)return;
  const peak:Vec3=[x,y+2.83,z];
  k.post.strut(at,peak,.064,8);
  for(let i=0;i<8;i++){
    const rim=(j:number):Vec3=>[x+1.58*Math.cos(j*Math.PI/4),y+2.33,z+1.58*Math.sin(j*Math.PI/4)];
    const a=rim(i),b=rim(i+1);
    k.white.triangle(a,peak,b);k.white.triangle(a,b,peak);
    k.white.quad(a,b,[b[0],b[1]-.138,b[2]],[a[0],a[1]-.138,a[2]]);
    k.trim.strut([x,y+2.79,z],a,.033);
  }
}

function fortuneClub(lots:Lot,material:MaterialFactory){
  const k=apartments('Fortune community centre',[511,2795],lots,material);
  const {club:q,lake,sunroom}=works;
  const [base,body,cap,rim,plant]=q.parts;
  for(const p of [base,body,rim,...q.ledges])k.slab(p,k.stone);
  k.slab(cap,k.plaster); k.slab(plant,k.shade);
  wallBays(k,q.flat,q.windows,true);
  // The crescent spans ten stone bays. Chord lengths vary at the
  // two transitions to the surveyed straight returns.
  const arc=q.arc as Plan;
  for(let i=1;i<arc.length;i++){
    const a=arc[i-1],b=arc[i],mid=between(a,b,.5),w=length(a,b);
    const f=outside(a,b,[mid[0]-q.center[0],mid[1]-q.center[1]]);
    for(const [j,[lo,hi]] of q.windows.entries()){
      sheet(k.skin,f,lo,hi,-w/2-.005,w/2+.005,.081,i-1,j,i,j+1);
      for(const y of [lo,hi-.538,hi])edgeStrip(k.post,f,w+.022,y,.107,.079,.068);
      k.post.strut(f(w/2,lo,.092),f(w/2,hi,.092),.064,4,.083);
    }
    for(const y of [4.108,8.048,12.03])edgeStrip(k.lamp,f,w+.006,y,.127,.042,.048);
  }
  for(const p of q.columns)k.white.strut(up(p,.27),up(p,12.16),q.diameter,12);
  doorway(k,q.door);
  k.slab(q.porch,k.rail);
  sides(q.porch.xz as Plan,(a,b)=>k.trim.strut(up(a,3.766),up(b,3.766),.092,4,.159));
  water(k,apartmentPool(k),q.pool);
  barrier(k,up(q.gate,1.1),up(q.gate,4.52));

  for(const [i,p] of lake.parts.entries())k.slab(p,[k.timber,k.dark,k.dark,k.plaster,k.shade][i]);
  wallBays(k,lake.flat,[[.39,3.681]]);
  piers(k,lake.columns);
  for(const [i,p] of sunroom.parts.entries())k.slab(p,[k.stone,k.dark,k.plaster][i]);
  wallBays(k,sunroom.flat,[[.132,3.164]]);
  for(const p of sunroom.seats)terraceTable(k,p as Vec3,true);
  return k.build();
}

function yanlordFacilities(lots:Lot,material:MaterialFactory){
  const k=apartments('Yanlord sports court and Puming gate',[312,2424],lots,material);
  const {court,hall,gates,pools}=works;
  const tiles=exteriorFinish(k.finish('burnt clay',0x91513b,.04,.679,.046),'tile');
  const pool=apartmentPool(k);
  for(const q of pools)water(k,pool,q);
  const paint=stripes(k);
  for(const gate of gates){
    const [sill,base,eave,roof,cap]=gate.parts;
    k.slab(sill,k.stone); k.slab(base,k.stone); k.slab(cap,k.dark);
    for(const p of [eave,roof]){
      const bottom=p.xz as Plan, top=p.top! as Plan;
      const ccw=counterclockwise(bottom)===bottom;
      wall(k.g,ccw?bottom:bottom.slice().reverse(),p.y[0],p.y[1],p===roof?tiles:k.plaster,
        ccw?top:top.slice().reverse());
      for(let i=0;i<4;i++)k.post.strut(up(bottom[i],p.y[0]),up(top[i],p.y[1]),.077);
    }
    piers(k,gate.columns,false);
    wallBays(k,gate.flat,[gate.windows]);
    barrier(k,gate.arm[0] as Vec3,gate.arm[1] as Vec3,paint);
  }
  for(const [i,p] of hall.parts.entries())k.slab(p,[k.stone,k.plaster,k.stone,k.stone,k.alloy][i]);
  wallBays(k,hall.flat,[hall.windows]);
  doorway(k,hall.door);
  for(const [i,p] of court.parts.entries())k.slab(p,[k.stone,k.timber,k.dark][i]);
  piers(k,court.columns);
  for(const p of court.tables)terraceTable(k,up(p,.14),false);
  k.slab(court.grill,k.cladding);
  const [a,b]=court.grill.xz as Plan;
  const f=front(a,b);
  for(let i=1;i<=26;i++)k.trim.strut(f(-.372,1.054,-i*.077),f(.372,1.054,-i*.077),.024,6);
  const play=k.finish('rubber paving',0xae704c,.021,.87,.051);
  k.slab(court.play,play);
  const [left,right]=court.bench as Plan;
  const bench=front(left,right);
  for(let i=0;i<6;i++)panel(k.g,bench,[3.6,.064,.077],[0,.447,.089*i],k.timber);
  for(const x of [-1.47,0,1.47])panel(k.g,bench,[.081,.434,.392],[x,.22,.21],k.dark);
  return k.build();
}

export const estateSites=[
  // The final polygon is a basement footprint, not a freestanding tower.
  {key:'fortuneClub',ways:[964452001,964452012,964420112],build:fortuneClub},
  {key:'yanlordFacilities',ways:[810390875,836643387,948059115,948059114],build:yanlordFacilities},
];
