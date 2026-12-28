import { localFace, type Face, type Plan } from './space-shanghai-block';
import { east, west, south, north, plan, halfWidth, halfDepth, levels, towerX, towerZ,
  towerRadius, moonZ, lightwell, rect, seq, pair, type Yard } from './space-shanghai-bund-yesong-kit';

// Atria, continuous arches and both stairs are identified for conservation.
// The opening below follows the roof lantern. Bay sizes, internal partitions
// and the two return flights are estimates, not a surveyed floor plan.
const half=3.21, pitch=2*half/3;
const walls=[west(half,lightwell),north(lightwell+half),east(-half,lightwell),south(lightwell-half)];
const stairs = [
  { x:0, z:2.624, sign:1 },
  { x:-7.406, z:15.429, sign:-1 },
];
const treads=13, run=.313, landing=1.593, wellLength=treads*run+landing;
const stairRise=(levels[1]-levels[0])/(2*treads);

function decks(yard:Yard) {
  const {g,m,box}=yard;
  const a=halfWidth, b=halfDepth, c=towerX-towerRadius;
  const outline:Plan=[[-a,-b],[a,-b],[a,b],[-a,b],[-a,moonZ+1.93],[-15.3,moonZ+1.93],
    [-15.3,moonZ-1.93],[-a,moonZ-1.93],[-a,towerZ+towerRadius],[c,towerZ+towerRadius],
    [c,towerZ-towerRadius],[-a,towerZ-towerRadius]];
  box(plan,0,levels[0]-.089,0,2*a,.178,2*b,m.floor);
  for (const i of [1,2,3,4,5]) {
    const holes=[i===5?rect(0,lightwell,3.235,3.363):rect(0,lightwell,half-.049,half-.049)];
    if (i===1) for (const stair of stairs)
      holes.push(rect(stair.x,stair.z+stair.sign*wellLength/2,1.774,wellLength/2));
    const points:Plan=i===1 ? outline.map(([x,z])=>[x*.997,z*.997]) : rect(0,0,i<=3?a-.042:i===4?11.235:8.441,i<=3?b-.047:i===4?16.245:13.503);
    const y=levels[i]??20.907;
    g.extrude({points,holes},y-.228,.228,i===1?m.floor:m.pale);
    if (i===2) {
      box(plan,-15.556,8.912,towerZ,3.071,.226,2*towerRadius-.163,m.pale);
      box(plan,-14.641,8.917,moonZ,1.242,.227,3.725,m.pale);
    }
  }
  for (const s of pair) {
    box(plan,s*3.336,21.487,lightwell,.202,1.184,6.777,m.pale);
    box(plan,0,21.488,lightwell+s*3.458,6.601,1.183,.19,m.soffit);
  }
}

function stairwell(yard:Yard,{x,z,sign}:typeof stairs[number]) {
  const {g,m,box,panel,top,quad}=yard;
  const f=localFace(x,z,sign===1?0:Math.PI);
  const bottom=levels[0], middle=bottom+treads*stairRise;
  const end=run*treads;
  box(f,0,middle-.112,end+landing/2,3.548,.224,landing,m.timber);
  for (const s of pair) {
    const side=s*.884, forward=-s;
    const lo=s<0?bottom:middle;
    const along=(i:number)=>(s<0?i:treads-i)*run;
    const h=(i:number)=>lo+i*stairRise;
    const at=(i:number,d:number,height:number)=>f(side+d,h(i)+height,along(i));
    for (const i of seq(treads)) {
      const z0=along(i), z1=along(i+1), y=h(i+1);
      top(f,side,y,(z0+z1)/2,1.721,run,m.timber);
      panel(f,side,y-stairRise/2,z0,-forward*1.722,stairRise,m.drain);
      top(f,side,y+.003,z0+forward*.041,1.669,.024,m.brass);
      for (const v of pair) {
        const u=side+v*.86;
        const p=f(u,y,z0), q=f(u,y,z1);
        const a=f(u,h(i)-.11,z0), b=f(u,h(i+1)-.11,z1);
        if (v===s) quad(m.timber,p,q,b,a);
        else quad(m.timber,a,b,q,p);
      }
    }
    for (const v of pair) {
      const edge=v*.801;
      g.beam(at(0,edge,.984),at(treads,edge,.984),.078,m.timber);
      g.beam(at(0,edge,.187),at(treads,edge,.187),.038,m.iron);
      for (const i of seq(treads+1)) {
        const size=(i===0||i===treads) ? .082 : .031;
        box(f,side+edge,h(i)+.476,along(i),size,.978,size,m.iron);
      }
    }
    const a=at(0,-.861,-.102), b=at(0,.861,-.102), c=at(treads,.861,-.102), d=at(treads,-.861,-.102);
    if (s===-1) quad(m.pale,a,b,c,d);
    else quad(m.pale,d,c,b,a);
  }
  // The lower flight opens onto the landing, the upper flight onto the gallery.
  box(f,0,4.522,wellLength+.096,3.904,8.528,.185,m.pale);
  for (const side of pair) {
    box(f,side*1.871,4.532,wellLength/2,.183,8.542,wellLength+.052,m.pale);
    box(f,side*1.764,middle+.678,wellLength-.496,.103,1.171,.88,m.timber);
    box(f,side*1.756,middle+1.664,wellLength-.518,.148,.363,.176,m.opal);
  }
  box(f,-.89,levels[1]+.923,-.044,1.728,.078,.092,m.timber);
  for (const j of seq(9)) box(f,-1.688+j*.201,levels[1]+.441,-.044,.043,.905,.049,m.iron);
  for (const j of seq(5)) box(f,-1.281+j*.639,middle+.714,wellLength-.027,.566,1.196,.056,m.timber);
  box(f,0,middle+1.391,wellLength-.071,3.403,.103,.115,m.timber);
  box(f,0,middle+2.71,wellLength-.009,1.134,.152,.118,m.opal);
}

function colonnade(yard: Yard, f:Face, i:number) {
  const {m,box,quad,panel}=yard;
  const y=levels[i], high=(levels[i+1]??20.907)-.214;
  const spring=high-1.176, depth=.162, radius=pitch/2-depth;
  const shaft=spring-y;
  for (const k of seq(3)) {
    const x=(k-1)*pitch, column=x-pitch/2;
    box(f,column,(spring+y)/2,0,.324,shaft+.016,.324,m.pale,'pier');
    box(f,column,y+.17,0,.413,.34,.413,m.ebony);
    box(f,column,spring-.073,0,.446,.137,.446,m.stone);
    if (i===0) box(f,column,y+.396,0,.39,.087,.39,m.stone);
    box(f,column,(high+spring)/2,0,.324,high-spring,.324,m.soffit,'pier');
    const n=i<2?12:9;
    for (const j of seq(n)) {
      const p=(s:number,h:number,z:number)=>{
        const a=Math.PI*s/n;
        return f(x-radius*Math.cos(a),spring+radius*Math.sin(a)+h,z);
      };
      const above=(s:number,z:number)=>f(x-radius*Math.cos(Math.PI*s/n),high,z);
      const a=p(j,0,depth), b=p(j+1,0,depth), c=p(j+1,0,-depth), d=p(j,0,-depth);
      quad(m.pale,a,b,above(j+1,depth),above(j,depth));
      quad(m.pale,c,d,above(j,-depth),above(j+1,-depth));
      quad(m.stone,d,c,b,a);
      quad(m.stone,p(j,0,.167),p(j+1,0,.167),p(j+1,.101,.167),p(j,.101,.167));
    }
    if (!i) continue;
    box(f,x,y+.993,0,2*radius,.086,.098,m.timber);
    box(f,x,y+.149,0,2*radius,.063,.061,m.iron);
    for (const j of seq(6)) {
      const u=x+(j-2.5)*.271;
      box(f,u,y+.537,0,.032,.957,.041,m.iron,'pier');
      panel(f,u,y+.785,.026,.055,.093,m.brass);
    }
  }
  box(f,0,high+.085,depth,2*half,.134,.119,m.stone,'relief');
  box(f,0,high+.172,depth,2*half,.028,.147,m.brass,'rail');
}

function wall(yard:Yard,f:Face,lo:number,hi:number,start:number,end:number,doors:number) {
  const {m,box,panel}=yard;
  const w=end-start,x=(start+end)/2;
  box(f,x,(hi+lo)/2,-.098,w,hi-lo,.196,m.pale,'beam');
  box(f,x,lo+.092,.026,w,.172,.077,m.ebony,'rail');
  box(f,x,lo+.934,.036,w,.079,.082,m.timber,'rail');
  for (const i of seq(doors)) {
    const u=start+w*(i+.5)/doors;
    box(f,u,lo+1.259,.079,1.413,2.519,.123,m.timber,'relief');
    panel(f,u,lo+1.156,.149,1.207,2.213,m.drain);
    panel(f,u,lo+1.432,.161,.985,1.316,m.sheer);
    panel(f,u,lo+.464,.161,.991,.509,m.timber);
    panel(f,u,lo+2.346,.161,1.193,.16,m.occupied);
    box(f,u+.509,lo+1.112,.223,.129,.044,.109,m.brass);
  }
}

function galleryWalls(yard: Yard, i: number) {
  const low=levels[i],high=(levels[i+1]??20.907)-.211;
  const a=5.846;
  const bay=(f:Face,start=-a,end=a,count=3)=>wall(yard,f,low,high,start,end,count);
  bay(south(lightwell-a));
  bay(west(a,lightwell));
  if (i>=2) {
    bay(north(lightwell+a));
    bay(east(-a,lightwell));
    return;
  }
  for (const side of pair) {
    const x=side*(1.937+a)/2, r=(a-1.937)/2;
    bay(north(lightwell+a),x-r,x+r,1);
  }
  const limit=-9.391;
  const t=towerZ-towerRadius, b=towerZ+towerRadius;
  bay(east(-a),-2.635,-b,1);
  bay(east(-a),-t,a-lightwell,0);
  // Open lobby and long west passage connect both working entrances.
  bay(south(t),limit,-a,1);
  bay(north(b),a,-limit,1);
  bay(west(limit),-14.41,t,2);
  bay(west(limit),b,9.536,3);
  bay(south(-14.406),-13.811,limit,1);
  bay(south(9.55),limit,-5.369,0);
  bay(north(18.294),5.358,13.831,1);
  bay(west(-5.389),9.542,18.281,1);
}

export function gallery(yard:Yard) {
  decks(yard);
  for (const i of seq(5)) {
    for (const f of walls) colonnade(yard,f,i);
    galleryWalls(yard,i);
  }
  for (const stair of stairs) stairwell(yard,stair);
}
