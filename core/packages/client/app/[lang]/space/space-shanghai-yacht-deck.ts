import * as THREE from 'three';
import type { CivicWorks } from './space-shanghai-civic';
import type { Vec3 } from './space-state';
import { belt, localFace, panel, planPoint, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import { member, railing, spanDeck } from './space-shanghai-walkway';
import { shrub, slattedSeat } from './space-shanghai-furnishing';

// Narrow paired parapets follow the helical stair down to a curved pool.
// All treads are level. Only the continuous stringer and handrails slope.
function spiral(site:CivicWorks,f:Face) {
  const {g,surface,finish}=site;
  const white=surface('warm-white-enamel'), bronze=surface('light-brass-letter'),tile=surface('honed-stone');
  const silver=surface('satin-stainless');
  const origin=26.534;
  const at=(t:number,h:number,r:number):Vec3=>f(origin+r*Math.cos(t),h,-11.05+r*Math.sin(t));
  const n=27,turn=(i:number)=>-1.878+i/n*3.448,level=(i:number)=>.125+4.465*i/n;
  const flight=(r:number,dy:number)=>Array.from({length:n+1},(_,i)=>at(turn(i),level(i)+dy,r));
  for(let i=1;i<=n;i++) {
    const atHeight=(r:number)=>[at(turn(i-1),level(i),r),at(turn(i),level(i),r)];
    spanDeck(g,tile,atHeight(4.035),atHeight(2.18),.224);
  }
  spanDeck(g,white,flight(4.071,-.105),flight(2.133,-.105),.284);
  for(const r of [2.158,4.043]) {
    const a=flight(r,-.315),b=flight(r,.986);
    const c=flight(r-.124,-.315),d=flight(r-.124,.986);
    ribbon(g,a,b,white);
    ribbon(g,d,c,white);
    ribbon(g,b,d,white);
    ribbon(g,c,a,white);
    for(let i=1;i<=n;i++){
      member(g,silver,b[i-1],b[i],.071,.068);
      if(i%2)member(g,surface('warm-led'),a[i-1],a[i],.041,.038);
    }
    for(const i of [0,n])panel(g,f,[.164,1.317,.182], [origin+(r-.063)*Math.cos(turn(i)),level(i)+.334,
      -11.05+(r-.063)*Math.sin(turn(i))],white);
  }
  const exit:Face=(u,y,d=0)=>f(origin-u,y,-8.824-d);
  panel(g,exit,[3.75,.293,2.13],[1.813,4.441,-.941],white);
  railing(g,silver,[exit(.024,4.59,-.04),exit(3.636,4.59,-.04),exit(3.636,4.59,-1.923)],1.062,1.725,surface('glass-clear'));
  panel(g,exit,[2.412,2.976,.19],[1.844,6.076,-1.691],surface('ferry-glass'));
  for(const u of [.638,1.844,3.048])panel(g,exit,[.082,2.988,.149],[u,6.087,-1.557],silver);
  const ring=(r:number):Plan=>Array.from({length:56},(_,i)=>{
    const t=2*Math.PI*i/56;
    const radius=r*(1+.182*Math.cos(t*2)-.078*Math.sin(t*3));
    return planPoint(f,origin-.414+radius*Math.cos(t),-11.131+radius*Math.sin(t));
  });
  g.extrude({points:ring(3.538),holes:[ring(3.292)]},.119,.581,white);
  g.extrude({points:ring(3.311)},.121,.461,reflectivePool(finish('cascade',0x397686,.327,.121,.126)));
  g.add(new THREE.CylinderGeometry(.541,.786,.564,20),tile,f(origin-.572,.844,-11.319));
  for(let j=0;j<3;j++) {
    const a=.266+2*Math.PI*j/3, h=2.014+.543*j;
    const matrix=(r:number,y:number,d:number)=>f(origin-.57+Math.cos(a+d)*r,y,-11.323+Math.sin(a+d)*r);
    const rail=(w:number)=>Array.from({length:14},(_,i)=>{
      const t=i/13;
      return matrix(.071+Math.sin(t*2.673)*.637,t*h+1.11,t*1.344+w*(1-.733*t));
    });
    ribbon(g,rail(-.446),rail(.446),bronze);
    ribbon(g,rail(.446),rail(-.446),bronze);
    member(g,surface('warm-led'),matrix(.791,.578,0),matrix(.884,.578,.263),.082);
  }
}

function fabric({g,surface}:CivicWorks,f:Face,x:number,z:number,y:number,width:number,depth:number) {
  const white=surface('warm-white-enamel'), cloth=surface('white-granite');
  const lamplight=surface('warm-led'),steel=surface('brushed-metal');
  const grid=(i:number,j:number)=>{
    const s=i/5-1,t=j/5-1;
    const sag=(2-s*s-t*t)*.236;
    const peak=1.66*Math.pow((1-Math.abs(s))*(1-Math.abs(t)),2);
    return f(x+s*width/2,y+3.07+peak-sag,z+t*depth/2);
  };
  const row=(j:number)=>Array.from({length:11},(_,i)=>grid(i,j));
  for(let j=0;j<10;j++)spanDeck(g,cloth,row(j),row(j+1),.063);
  for(const i of [0,10])for(const j of [0,10]) {
    const v=grid(i,j);
    member(g,white,[v[0],y,v[2]],v,.146,.146,true);
    member(g,steel,v,grid(5,5),.039);
    member(g,lamplight,[v[0],y+2.637,v[2]],[v[0],y+2.917,v[2]],.18);
  }
  for(let j=0;j<3;j++) {
    const u=x+(j-1)*.265*width;
    member(g,steel,f(u,y,z),f(u,y+.735,z),.099);
    g.add(new THREE.CylinderGeometry(.736,.722,.095,14),white,f(u,y+.741,z));
    for(let k=0;k<4;k++){
      const a=Math.PI*k/2;
      const p=f(u+1.029*Math.cos(a),y,z+1.029*Math.sin(a));
      g.add(new THREE.CylinderGeometry(.309,.263,.464,9),surface('chocolate-ash'),[p[0],p[1]+.236,p[2]]);
      g.add(new THREE.CylinderGeometry(.317,.318,.082,9),white,[p[0],p[1]+.485,p[2]]);
    }
  }
}

function palm({g,surface}:CivicWorks,base:Vec3,h:number) {
  const [x,y,z]=base;
  const at=(a:number,w:number,r:number):Vec3=>[x+r*Math.cos(a),y+w,z+r*Math.sin(a)];
  g.add(new THREE.CylinderGeometry(.122,.172,h,8),surface('bark'),[x,y+h/2,z]);
  g.add(new THREE.CylinderGeometry(.542,.381,.768,11),surface('offwhite-metal'),[x,y+.381,z]);
  for(let j=0;j<17;j++) {
    const t=j*2.3967+h;
    const span=1.347+.431*Math.sin(j*2.618);
    const drop=j/16*1.82;
    const path=(s:number)=>Array.from({length:8},(_,i)=>{
      const f=i/7;
      return at(t+s*(.036+Math.sin(f*2.979)*.176),h+Math.sin(f*2.579)*1.116-drop*f*f-.151*s*s,span*f+.153);
    });
    const leaves=surface(j%5?'evergreen':'boxwood');
    const left=path(-1),spine=path(0),right=path(1);
    ribbon(g,left,spine,leaves); ribbon(g,spine,right,leaves);
    ribbon(g,spine,left,leaves); ribbon(g,right,spine,leaves);
  }
}

export function clubGardens(site:CivicWorks,f:Face) {
  const {g,surface}=site;
  const white=surface('white-parapet'),glass=surface('club-glass'),turf=surface('dark-turf');
  const arc=(u:number,r:number,count=52):Plan=>Array.from({length:count},(_,j)=>{
    const a=j/count*2*Math.PI;
    return planPoint(f,u+r*Math.cos(a),r*Math.sin(a));
  });
  const rotunda=arc(-24.887,6.597);
  wall(g,rotunda,16.79,20.396,glass);
  belt(g,rotunda,17.003,.445,.128,white,.038);
  belt(g,rotunda,20.071,.296,.197,white,.062);
  for(let i=0;i<rotunda.length;i+=2) {
    const [x,z]=rotunda[i];
    member(g,surface('satin-stainless'),[x,16.926,z],[x,20.036,z],.058);
  }
  panel(g,f,[10.311,3.551,5.336],[-15.857,18.551,.127],glass);
  panel(g,f,[14.782,.129,10.504],[-22.149,20.912,.581],turf);
  panel(g,f,[14.327,.153,10.336],[-36.061,8.673,.119],turf);
  panel(g,f,[23.744,.158,10.113],[17.637,25.318,1.03],turf);
  fabric(site,f,-23.042,.563,20.979,9.937,8.32);
  fabric(site,f,-39.328,-.518,8.75,7.873,7.342);
  for(const [u,v] of [[-33.56,-5.286],[-35.85,-5.265],[-38.531,-5.122],[-42.74,4.169],[-40.18,5.31],[-36.57,5.467]]) {
    palm(site,f(u,8.75,v),2.891+.462*Math.sin(3.141*u));
  }
  for(const y of [8.61,12.73])for(const u of [-30.704,-26.88,-22.917]){
    const [x,,z]=f(u,y,6.961);
    slattedSeat(site,localFace(x,z,42.583*Math.PI/180),2.416,y,.207);
  }
  for(let i=0;i<21;i++){
    const x=-11.841+2.024*i;
    shrub(site,planPoint(f,x,-5.352),20.993,.569+.13*Math.cos(3.47*i),'boxwood');
  }
  for(let i=0;i<10;i++){
    const x=7.681+i*2.32;
    panel(g,f,[.088,1.54,3.61],[x,21.591,-4.342],white);
    panel(g,f,[.121,.11,4.352],[x,23.791,-4.285],white);
    member(g,white,f(x,22.302,-6.115),f(x,23.815,-2.331),.105);
    panel(g,f,[2.109,.071,4.135],[x-1.16,23.729,-4.301],surface('glass-clear'));
  }
  spiral(site,f);
}
