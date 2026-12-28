import {
  cornice, doorOffset, doorRadius, eastWall, end, galleryX, pair, pi, sequence, start,
  threshold, westWall, type Frame, type Gallery,
} from './space-shanghai-bund-28-gallery-kit';
import { casing, coffer, dado, leaf } from './space-shanghai-bund-28-gallery-timber';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

function amberDoor(k:Gallery,f:Frame) {
  const {m}=k;
  const r=.566;
  casing(k,f);
  f.box(m.teak,0,1.182,-.038,r*2,2.364,.082,true);
  const w=.217,h=1.106;
  for (const u of [-.281,0,.281]) {
    const t=f.at(u,.869,.011);
    t.bevel(m.shade,0,h/2,0,w+.056,h+.054,.017,.018);
    t.bevel(m.carving,0,h/2,.018,w+.022,h+.02,.011,-.01);
    t.wall(m.milk,0,h/2,.009,w,h);
    t.plate(m.amber,[[-w/2,.852],[0,.763],[w/2,.852],[w/2,.753],[0,.661],[-w/2,.753]],.011);
    for(const y of [.215,.417,.656,.861])t.wall(m.bronze,0,y,.013,w,.012);
    for(const [lo,hi] of [[0,.154],[.272,.656],[.765,1.106]])t.wall(m.bronze,0,(lo+hi)/2,.014,.01,hi-lo);
    for(const s of pair){
      // Staggered amber chevrons above a clear interlocked lozenge.
      for(const y of [.656,.755])t.tube(m.bronze,[[0,y,.016],[s*w/2,y+.101,.016]],.007,4,false);
      t.tube(m.bronze,[[0,.154,.016],[s*.055,.215,.016],[0,.272,.016]],.007,4,false);
      t.tube(m.bronze,[[s*.092,.861,.016],[s*.057,.817,.016],[s*.022,.861,.016]],.006,4,false);
    }
    coffer(k,f,u,.457,.01,.259,.594);
  }
  f.box(m.bronze,.471,.923,.019,.068,.244,.029);
  f.tube(m.brass,[[.468,.977,.032],[.468,.977,.11],[.345,.977,.113]],.018,7);
}

function endWall(k:Gallery,south:boolean) {
  const {m,frame}=k;
  const f=frame(galleryX,0,south?end:start,south?pi:0);
  const w=(eastWall-westWall)/2;
  const r=south ? .566:.477;
  for (const s of pair){
    const a=(w+r)/2;
    f.wall(m.plaster,s*a,cornice/2,-.006,w-r,cornice,.375);
    if(!south)dado(k,f,s>0?r:-w,s>0?w:-r);
  }
  f.wall(m.plaster,0,(2.362+cornice)/2,-.006,r*2,cornice-2.362);
  if(south)amberDoor(k,f);
  else {
    casing(k,f,r);
    leaf(k,f.at(0,0,-.026),r,1);
    f.box(m.brass,-.763,1.852,.009,.202,.089,.021,true);
    f.wall(m.teak,-.763,1.852,.022,.186,.072);
  }
}

function archedGlass(k:Gallery,f:Frame) {
  const {m}=k;
  const r=1.328,base=.766,spring=1.987,rise=1.155,ys=sequence(11,base,spring+rise);
  const loop=(u:number,dy:number):Plan=>[
    [-u,base-dy],[u,base-dy],
    ...sequence(29,0,pi).map((a):[number,number]=>[u*Math.cos(a),spring+(rise+dy)*Math.sin(a)]),
  ];
  const portal=loop(r,0),outer=loop(r+.076,.076);
  const row=(p:Plan,d:number)=>p.map(([u,h]):Vec3=>[u,h,d]);
  f.plate(m.milk,portal,-.123);
  f.join(m.shade,row(portal,.048),row(portal,-.123));
  f.join(m.teak,row(outer,-.011),row(outer,.048));
  f.join(m.carving,row(outer,.048),row(portal,.048));
  const cap:Plan=outer.slice(2).reverse();
  f.plate(m.plaster,[...cap,[r+.076,cornice],[-r-.076,cornice]],-.004);
  f.wall(m.teak,0,(base-.076)/2,0,2*r+.152,base-.076);
  for (const x of sequence(7,-1.189,1.189))coffer(k,f,x,.387,.003,.328,.414);
  f.box(m.teak,0,.716,.036,2*r+.189,.079,.177);
  f.box(m.carving,0,.748,.104,2*r+.177,.023,.071,true);
  f.box(m.shade,0,.071,.022,2*r+.152,.143,.07,true);
  // Vertical bars reach the curved head, with thicker divisions every fourth light.
  for (let j=1;j<16;j++) {
    const u=(j/8-1)*r,top=spring+rise*Math.sqrt(1-(u/r)**2);
    if (j%4===0) f.box(m.lead,u,(base+top)/2,-.073,.036,top-base,.078);
    else f.wall(m.bronze,u,(base+top)/2,-.089,.013,top-base);
  }
  for(const [i,y] of ys.slice(1,-1).entries()) {
    const width=2*r*Math.sqrt(1-(Math.max(0,y-spring)/rise)**2);
    if(i%3===1)f.box(m.lead,0,y,-.078,width,.025,.036,true);
    else f.wall(m.bronze,0,y,-.086,width,.012);
  }
  for(const s of pair)f.wall(m.lead,s*(r-.011),(spring+base)/2,-.082,.022,spring-base);
  k.light(...f.point(0,1.968,.132),.119);
}

function alcove(k:Gallery) {
  const {frame,m}=k;
  const x=galleryX,w=(eastWall-westWall)/2;
  const f=frame(x,0,threshold);
  const r=.832, shoulder=2.294;
  const arc=sequence(25,pi,0).map((a):[number,number]=>[r*Math.cos(a),shoulder+r*Math.sin(a)]);
  const silhouette:Plan=[[-r,0],...arc,[r,0]];
  const edges=(z:number)=>silhouette.map(([x,y]):Vec3=>[x,y,z]);
  const cap:Plan=[[-w,0],...silhouette,[w,0],[w,cornice],[-w,cornice]];
  f.plate(m.plaster,cap,.24);
  f.at(0,0,0,pi).plate(m.plaster,cap,.021);
  f.join(m.ivory,edges(-.021),edges(.24),false);
  f.flat(m.black,0,.002,0,w*2,.025);
  f.flat(m.brass,0,.003,.049,w*2,.023);
  for(const sign of pair)f.box(m.shade,sign*.853,.094,.124,.074,.188,.379);
}

function plant(k:Gallery,f:Frame,phase:number) {
  const {m}=k;
  f.spin(m.garnet,0,0,0,[[.089,0],[.096,.016],[.069,.023],[.089,.159],[.097,.165],[.097,.187],[.079,.187]],8);
  f.spin(m.shade,0,0,0,[[.08,.169],[.002,.17]],8);
  for(let i=0;i<9;i++) {
    const t=f.at(0,.165,0,i*2.39996+phase);
    const h=.123+.117*((i+phase)%4)/4,r=.142-.068*(i%3)/2;
    const a:Vec3=[-.02,0,.01],b:Vec3=[.02,0,.01],c:Vec3=[0,h,r];
    const d:Vec3=[0,h*.462,r*.348];
    t.facet(m.leaves,a,b,d);
    t.facet(m.leaves,d,b,c);
    t.facet(m.leaves,a,d,c);
    t.facet(m.leaves,c,b,a);
  }
}

export function gallery(k:Gallery) {
  const {frame,m}=k;
  const east=frame(eastWall,0,0,pi/2);
  const west=frame(westWall,0,0,-pi/2);
  const casingX=[-doorOffset,doorOffset,7.181];
  let cut=start;
  for(const z of casingX) {
    const y=z-doorRadius;
    east.wall(m.plaster,(cut+y)/2,cornice/2,-.005,y-cut,cornice,.396);
    dado(k,east,cut,y);
    const t=east.at(z,0,0);
    t.wall(m.plaster,0,(cornice+2.372)/2,-.003,doorRadius*2,cornice-2.372);
    if(z===7.181)amberDoor(k,t); else casing(k,t);
    cut=z+doorRadius;
  }
  east.wall(m.plaster,(cut+end)/2,cornice/2,-.005,end-cut,cornice,.4);
  dado(k,east,cut,threshold);
  east.tube(m.garnet,[[6.104,2.264,0],[6.104,2.264,.058]],.075,10);
  east.box(m.garnet,6.104,1.525,.017,.118,.105,.038,true);
  for(const [l,r] of [[start,-1.744],[1.064,3.744],[6.552,threshold]]) {
    west.wall(m.plaster,-(l+r)/2,cornice/2,-.005,r-l,cornice,.395);
    dado(k,west,-r,-l);
  }
  for (const z of [-.34,5.148])archedGlass(k,west.at(-z,0,0));
  west.wall(m.plaster,-(threshold+end)/2,cornice/2,-.005,end-threshold,cornice,.395);
  for(const [f,s] of [[east,1],[west,-1]] as const){
    for(const [y,height,d] of [[3.144,.041,.035],[3.188,.061,.074],[3.245,.058,.119],[3.311,.081,.188],[3.367,.048,.24]]){
      f.box(m.ivory,s*(start+end)/2,y,d/2-.005,end-start,height,d,true);
    }
    f.box(m.black,s*(threshold+end)/2,.078,.024,end-threshold,.156,.063,true);
    f.box(m.shade,s*(threshold+end)/2,.16,.028,end-threshold,.029,.072,true);
  }
  frame().flat(m.ivory,galleryX,cornice,(start+end)/2,eastWall-westWall,end-start,.236,true);
  for (const [i,z] of [-3.068,-1.193,.163,1.153,3.161,4.566,6.139,8.235].entries()){
    plant(k,frame(westWall+.187,.002,z),i/7);
    if (i!==2&&i!==4)plant(k,frame(eastWall-.19,.002,z+.124),i/9+.454);
  }
  endWall(k,false);
  endWall(k,true);
  alcove(k);
}
