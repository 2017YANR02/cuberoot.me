import { ShapeGeometry } from 'three';
import { shanghaiShape } from './space-shanghai-geometry';
import { counterclockwise, localFace, wall, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, floor, park, second, steps, third, vertex, type Podium } from './space-shanghai-raffles-podium-kit';

// Set out from the staggered courts in the architect's first floor plan
// and the overhead photograph. Smaller rooflights light the linking galleries.
type Court = [x:number,z:number,rx:number,rz:number,angle:number,count:number];
const venus:Court=[-3.65,-11.16,14.69,10.73,-.139,40];
export const jupiter:Court=[-5.77,48.46,14.32,9.05,-.606,40];
const mercury:Court=[68.69,-28.59,13.92,8.65,-.826,36];
const neptune:Court=[-69.631,-34.924,9.24,6.921,.55,28];
const small: Court[]=[[24.5,44.498,7.62,4.053,-.233,24],[44.62,28.13,4.393,4.086,-.738,20],
  [58.027,2.652,7.474,4.213,-1.159,24]];
export const courts=[venus,jupiter,mercury,neptune,...small];
const centreX=.874, centreZ=21.43, half=3.41, end=10.918, run=9.231;
const slot:Plan=[[centreX-half,centreZ-end],[centreX+half,centreZ-end],
  [centreX+half,centreZ+end],[centreX-half,centreZ+end]];
type Paint=Podium['m']['ivory'];

export function ellipse([x,z,a,b,yaw,n]:Court,border=0):Plan {
  const curve=localFace(x,z,yaw);
  return Array.from({length:n},(_,i)=>{
    const t=2*Math.PI*i/n;
    const [u,,v]=curve((a+border)*Math.cos(t),0,(b+border)*Math.sin(t));
    return [u,v];
  });
}

function well(k:Podium,court:Court,level:number) {
  const {m,mesh}=k;
  const roof=level===park, ground=level===floor;
  const loops=new Map<number,Plan>();
  function ring(r:number) {
    if(!loops.has(r))loops.set(r,ellipse(court,r));
    return loops.get(r)!;
  }
  function course(a:number,y:number,b:number,h:number,paint:Paint) {
    const first=ring(a),second=ring(b);
    const batch=mesh(paint);
    first.forEach((p,i)=>{
      const j=(i+1)%first.length;
      const A=vertex(p,level+y),B=vertex(first[j],level+y),C=vertex(second[j],level+h),D=vertex(second[i],level+h);
      if(y<0 && h<0) batch.quad(D,C,B,A); else batch.quad(A,B,C,D);
    });
  }
  if(ground) {
    // Two fine stone inlays trace the court without blocking the event floor.
    course(1.672,.006,1.963,.006,m.pavingDark);
    course(2.24,.008,2.284,.008,m.bronze);
    return;
  }
  // Rounded plaster return, shadow groove and continuous cove.
  course(-.057,-.098,-.057,-.59,m.ivory);
  course(-.057,-.59,-.022,-.752,m.ivory);
  course(-.022,-.752,.163,-.881,m.ivory);
  course(.163,-.881,.43,-.91,m.opal);
  course(.43,-.91,.84,-.736,m.ivory);
  course(-.057,-.1,.15,.003,m.ivory);
  const holes=ring(.062),n=holes.length;
  if(roof) {
    course(-.049,-.07,-.049,.519,m.ivory);
    course(-.049,.519,.42,.519,m.steel);
    course(.42,.519,.42,.002,m.graphite);
    course(-.103,-.268,-.103,-.454,m.opal);
  } else {
    course(.041,.004,.041,.134,m.steel);
    course(.062,.126,.062,1.218,m.guard);
    course(.042,1.178,.042,1.237,m.graphite);
    course(.042,1.237,.134,1.237,m.graphite);
    course(.134,1.237,.134,1.181,m.graphite);
    course(.134,1.181,.134,1.127,m.opal);
    course(.207,.144,.207,.01,m.ivory);
    course(.041,.134,.207,.144,m.ivory);
    course(1.922,.007,2.347,.007,m.pavingDark);
  }
  for(let i=0;i<n;i++) {
    if(!roof && i%2===0)mesh(m.steel).strut(vertex(holes[i],level+.093),vertex(holes[i],level+1.202),.047);
    if(i%2===0) {
      const [x,z]=ring(1.541)[i];
      const r=.131,y=level-.786;
      mesh(m.opal).quad([x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]);
    }
  }
}

// The event rig hangs from real glazing bars. Interpolate their straight
// segments so the ends of the stays meet the steel instead of the sky.
function lattice(court:Court,cross:boolean) {
  const [x,z,a,b,yaw]=court,frame=localFace(x,z,yaw);
  const bays=2*Math.max(2,Math.round((cross?a:b)/2.143)),ticks=a>9?5:3;
  const node=(j:number,i:number)=>{
    const s=j*2/bays-1,t=Math.sqrt(1-s*s)*(i*2/ticks-1);
    const [u,v]=cross?[s,t]:[t,s];
    return frame(u*(a+.276),park+.523-(cross?.037:.079)+(.164*b+.312)*(1-u*u-v*v),v*(b+.276));
  };
  return {bays,ticks,node};
}

export function jupiterHook(x:number,z:number): Vec3 {
  const {bays,ticks,node}=lattice(jupiter,true);
  const j=Math.round((1-z/(jupiter[2]+.276))*bays/2),s=j*2/bays-1;
  const t=(1+x/((jupiter[3]+.276)*Math.sqrt(1-s*s)))*ticks/2,i=Math.floor(t);
  const a=node(j,i),b=node(j,i+1);
  return [a[0]+(b[0]-a[0])*(t-i),a[1]+(b[1]-a[1])*(t-i),a[2]+(b[2]-a[2])*(t-i)];
}

function skylight(k:Podium,court:Court) {
  const {m,mesh}=k;
  const [x,z,a,b,yaw,n]=court,frame=localFace(x,z,yaw),height=.164*b+.312;
  const point=(u:number,v:number)=>frame(u*(a+.276),park+.523+height*(1-u*u-v*v),v*(b+.276));
  const sample=(t:number,r:number)=>point(Math.cos(t)*r,Math.sin(t)*r);
  const count=a>9?5:3;
  const glass=mesh(m.clear),steel=mesh(m.steel);
  for(let i=0;i<n;i++) {
    const t=2*Math.PI*i/n,s=2*Math.PI*(i+1)/n;
    for(let j=count;j>1;j--) {
      glass.quad(sample(t,j/count),sample(t,(j-1)/count),sample(s,(j-1)/count),sample(s,j/count));
    }
    glass.triangle(sample(t,1/count),point(0,0),sample(s,1/count));
    steel.strut(sample(t,1),sample(s,1),.124);
  }
  // Orthogonal bent bars follow the glazing instead of converging in a fan.
  for(const cross of [true,false]) {
    const {bays,ticks,node}=lattice(court,cross);
    for(let j=1;j<bays;j++) {
      const line=Array.from({length:ticks+1},(_,i)=>node(j,i));
      steel.chain(line,cross?.119:.078);
    }
  }
}

// Each pair has an actual stair surface, an underside, sloping glass sides,
// a central divider and a disembarkation plate. All three flights ascend northwards.
function escalators(k:Podium,index:number) {
  const {m,box,mesh}=k;
  const f=localFace(centreX,centreZ,0);
  const low=steps[index], high=steps[index+1],h=high-low;
  const n=Math.round(h/.193), d=run*2/n, rise=h/n;
  const w=1.917, rim=.217;
  const grey=mesh(m.graphite), metal=mesh(m.steel),glazing=mesh(m.guard);
  for(const sign of [-1,1]) {
    const left=sign<0?-w:rim,right=sign<0?-rim:w;
    const width=right-left;
    for(let i=0;i<n;i++) {
      const front=run-d*i,back=front-d,y=low+(i+1)*rise;
      grey.quad(f(left,y,front),f(left,y-rise,front),f(right,y-rise,front),f(right,y,front));
      grey.quad(f(left,y,front),f(right,y,front),f(right,y,back),f(left,y,back));
      metal.quad(f(left+.025,y+.004,front),f(right-.025,y+.004,front),
        f(right-.025,y+.004,front-.038),f(left+.025,y+.004,front-.038));
      for(const edge of [left,right]) {
        const u=i%4===0 ? .09 : .037;
        const a=edge===left?edge+.018:edge-.018, b=edge===left?a+u:a-u;
        mesh(m.honey).quad(f(a,y+.007,front-.053),f(b,y+.007,front-.053),
          f(b,y+.007,back+.016),f(a,y+.007,back+.016));
      }
    }
    box(f,(left+right)/2,high+.011,-(run+end)/2,width,.022,end-run-.018,m.steel);
    box(f,(left+right)/2,low+.016,(run+end)/2,width-.081,.032,end-run-.03,m.graphite);
    for(let j=0;j<5;j++)box(f,(left+right)/2,high+.029,-run-.103-j*.163,width-.049,.015,.044,m.graphite);
  }
  const skirt=2.163, thick=.68;
  mesh(m.ivory).quad(f(-skirt,low-.149,run),f(-skirt,high-thick,-run),f(skirt,high-thick,-run),f(skirt,low-.149,run));
  mesh(m.graphite).strut(f(0,low-.163,run),f(0,high-thick-.031,-run),.113,4,.074);
  for(const x of [-2.016,0,2.016]) {
    const top=(y:number,z:number)=>f(x,y+1.007,z);
    const front=top(low,run),back=top(high,-run);
    const glassEnds=[f(x,low+.08,run),front,back,f(x,high+.08,-run)] as const;
    glazing.quad(...glassEnds);
    metal.strut(f(x,low+.121,run),f(x,high+.121,-run),x===0?.432:.246,4,.359);
    grey.strut(front,back,.121,4,.089);
    for(const side of [-1,1]) {
      const height=side<0?high:low;
      const path:Vec3[]=[top(height,side*run)];
      for(let i=0;i<=6;i++) {
        const a=Math.PI*i/6;
        path.push(f(x,height+.565+.442*Math.cos(a),side*(run+.378+.442*Math.sin(a))));
      }
      grey.chain(path,.117,4,false,.093);
      metal.strut(path.at(-1)!,f(x,height+.116,side*(run-.04)),.131,4,.21);
      glazing.quad(f(x,height+.127,side*run),top(height,side*run),path[1],path.at(-1)!);
    }
  }
  box(f,0,high-.397,-(end+run)/2,2*half-.004,.794,end-run,m.ivory);
  if(index) box(f,0,low-.397,(end+run)/2,2*half-.004,.794,end-run,m.ivory);
  for(const side of [-1,1]) {
    const pos=side*(half-.185);
    for(const [a,b] of [[-run,-end],[run,end]]) {
      const y=a<0?high:low;
      const z=(a+b)*.5;
      box(f,pos,y+.072,z,.154,.148,Math.abs(a-b)-.033,m.steel);
    }
    const x=side*skirt;
    const wall=mesh(m.ivory);
    const row=[f(x,low-.149,run),f(x,low+.219,run),f(x,high+.219,-run),f(x,high-thick,-run)];
    if(side>0)row.reverse();
    wall.quad(row[0],row[1],row[2],row[3]);
    for(const z of [-run+.081,run-.081]) {
      const y=z<0?high:low;
      box(f,side*(half+skirt)/2,y+.524,z,half-skirt,1.058,.061,m.guard);
      box(f,side*(half+skirt)/2,y+1.096,z,half-skirt,.07,.093,m.graphite);
    }
    box(f,side*half,high+.075,0,.168,.166,2*end-.014,m.ivory);
    glazing.quad(f(side*half,high+.09,-end),f(side*half,high+1.174,-end),
      f(side*half,high+1.174,end),f(side*half,high+.09,end));
    box(f,side*half,high+1.211,0,.075,.081,2*end-.066,m.graphite);
    for(let j=0;j<=10;j++)box(f,side*half,high+.618,(j/5-1)*(end-.043),.047,1.159,.052,m.steel);
  }
}

function arrival(k:Podium) {
  const {mesh,m,box}=k, f=localFace(centreX,centreZ,0);
  const length=12.291;
  function rib(v:number): Vec3[] {
    return Array.from({length:13},(_,i)=>{
      const a=i*Math.PI/12;
      return f(-4.01*Math.cos(a),park+3.307+2.096*Math.sin(a),v);
    });
  }
  const hoops=Array.from({length:9},(_,i)=>rib((i/4-1)*length));
  const silver=mesh(m.steel), clear=mesh(m.clear);
  for(let i=0;i<hoops.length;i++) {
    const arc=hoops[i],v=(i/4-1)*length;
    silver.chain(arc,.165);
    for(const s of [-1,1])box(f,s*4.01,park+1.631,v,.177,3.403,.179,m.steel);
    if(!i)continue;
    const last=hoops[i-1];
    for(let j=1;j<arc.length;j++){
      clear.quad(last[j-1],arc[j-1],arc[j],last[j]);
    }
    for(const s of [-1,1]) {
      const edge=s>0?12:0;
      clear.quad(last[edge],f(s*4.01,park,v-length/4),f(s*4.01,park,v),arc[edge]);
    }
  }
  for(let j=0;j<=12;j+=2)silver.strut(hoops[0][j],hoops[8][j],.092);
  for(const s of [-1,1]) {
    const z=s*length, back=s>0;
    box(f,0,park+3.311,z,8.218,.176,.203,m.graphite);
    const arc=rib(z);
    for(let j=1;j<=12;j++)clear.triangle(arc[j-1],arc[j],f(0,park+3.284,z));
    if(back)k.face(f,-4.01,4.01,park,park+3.27,z,m.clear);
    for(const u of [-1,1]) {
      if(!back)k.face(f,Math.min(u*2.181,u*4.01),Math.max(u*2.181,u*4.01),park,park+3.27,z,m.clear);
      box(f,u*2.181,park+1.605,z,.142,3.234,.177,m.steel);
    }
  }
}

export function halls(k:Podium) {
  const {g,m,box}=k;
  g.extrude({points:k.plinth},0,floor,m.travertine);
  for(const [i,y] of [second,third,park].entries()) {
    const openings=courts.filter((_,j)=>j<=3||i>0);
    const holes=[...openings.map(c=>ellipse(c)),slot];
    const top=new ShapeGeometry(shanghaiShape({points:k.shell,holes})).rotateX(-Math.PI/2);
    const underside=top.clone(),tri=underside.index!;
    for(let j=0;j<tri.count;j+=3) {
      const a=tri.getX(j);
      tri.setX(j,tri.getX(j+1));
      tri.setX(j+1,a);
    }
    underside.computeVertexNormals();
    g.add(top,y===park?m.paving:m.travertine,[0,y,0]);
    g.add(underside,m.ivory,[0,y-.778,0]);
    wall(g,counterclockwise(k.shell),y-.778,y,m.ivory);
    for(const hole of holes)wall(g,counterclockwise(hole).slice().reverse(),y-.778,y,m.ivory);
    for(const court of openings)well(k,court,y);
    escalators(k,i);
  }
  for(const c of courts) {
    skylight(k,c);
    if(c===venus||c===mercury||c===jupiter)well(k,c,floor);
  }
  const z=centreZ+end;
  box(at,centreX,park+.614,z,2*half-.149,1.211,.054,m.guard);
  box(at,centreX,park+1.225,z,2*half-.103,.072,.074,m.graphite);
  arrival(k);
}
