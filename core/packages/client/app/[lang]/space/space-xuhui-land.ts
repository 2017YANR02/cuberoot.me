import { lobbyGlass } from './space-shanghai-west-tank-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { dense, type Grade, type Plot } from './space-xuhui-plot';
import { steps } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import { apron, between, cubic, drums, ease, heading, mix, pathDistance, plaza, roof } from './space-xuhui-survey';

// The 'super-surface' over the exhibition rooms. All planting, walkways,
// service covers and guardrails use this section. At either end a walk
// rises from the street / river lawn and crosses the museum without steps.
const rise=(d:number,a:number,b:number)=>1-ease(a,b,d);
const north=(x:number)=>-20.7+x*.112;
export function northLimit(x:number) {
  return x<=16?-64:x<=82?north(x):x<=118?mix(north(82),-10,(x-82)/36):20.5;
}
const access=(x:number,z:number,ax:number,az:number,w:number,d:number)=>
  rise(Math.abs(x-ax),w,w+3.2)*rise(Math.abs(z-az),d,d+3.5);

export function parkGrade(x:number,z:number):number {
  const r1=Math.hypot(x+.84,z+43.93),r2=Math.hypot(x,z);
  const r3=Math.hypot(x-43.5,z+.12),r4=Math.hypot(x-104.07,z-5.9),r5=Math.hypot(x-105.4,z-55.91);
  const west=ease(-40,-17,x);
  const continuous=ease(11,27,x)*ease(13,18.8,r2);
  let y=mix(apron,roof,continuous);
  // Earth banks curl round the shells of 3 and 4. The northern loading
  // court stays low on the runway side. Small planted saddles between
  // buildings dip away from the levels of the parapets.
  const boundary=Math.max(0,Math.min(24-z+Math.max(0,x-82),x-82+Math.max(0,24-z)));
  y+=.29*Math.sin(.109*x+.23*z)*Math.sin(.48-.172*x+.068*z)
     *ease(13,21,Math.min(r1,r2))*ease(0,4,boundary);
  y+=1.32*rise(r3,12.08,19.2);
  y+=2.42*rise(r4,14.32,26.9);
  y+=.52*rise(r5,14.2,22.5);
  y+=1.08*access(x,z,90.2,55.91,4.73,8.36);
  y+=1.06*access(x,z,118,55.91,7.63,8.52);
  y=mix(y,apron,access(x,z,45.1,-14.3,1.64,3.36));
  y=mix(y,apron+1.08,access(x,z,108.4,-8.48,1.75,1.63));
  y=mix(y,apron,access(x,z,111.92,74.6,1.65,7.72));
  y=mix(y,apron,Math.max(access(x,z,-13.9,0,3,2.24),access(x,z,-14,-43.93,2.41,2.54)));
  y=mix(y,roof,ease(78.45,80,z)*rise(x,103,114));
  y=mix(y,roof,ease(14,19.65,x)*ease(20,23.15,z)*rise(x,82,85)*rise(z,24,26));
  // The east side of tank 5 fans out into a sloping lawn. The east
  // balcony is rooted in its own berm, leaving the event field clear.
  const crest=106+18*ease(23,50,z)*(1-ease(64,82,z));
  const east=mix(1,rise(x,crest,142),ease(12,28,z));
  const arrival=ease(-64,-58,z);
  const foot=mix(1,ease(24,12,z),rise(x,-25,-1));
  return mix(plaza,y,west*east*arrival*foot);
}

export type Path = { plan:Plan; width:number; rope?:boolean; lamp?:boolean };
// Composite Béziers with tangent-continuous transitions for the main path.
// Routes follow the bends of OSM 745536119/120 and the upper level plan.
function track(a:Point,...legs:[Point,Point,Point][]) {
  const plan=[a];
  for(const [b,c,d] of legs){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1])+Math.hypot(d[0]-c[0],d[1]-c[1]));
    plan.push(...cubic(a,b,c,d,Math.max(6,n*2)).slice(1));
    a=d;
  }
  return plan;
}
export const crossPark=track([-40,-26.85],
  [[-16,-25.65],[-10.7,-25.9],[1.1,-19.2]],
  [[14.4,-11.64],[18,-.7],[20.75,6.48]],
  [[24.3,15.75],[33.6,20.78],[43.89,20.54]],
  [[52.74,20.34],[56.72,12.11],[63.36,11.84]],
  [[73.5,11.44],[82.62,19.65],[87.71,26.93]],
  [[94.83,37.11],[103.85,34.81],[114.48,33.5]],
  [[124.22,32.3],[133.46,33.21],[142,33.53]]);
export const parkPaths:Path[]=[
  {plan:crossPark,width:2.19,rope:true,lamp:true},
  {plan:track([-39.6,21.35],[[-30,21.35],[-24.4,16.43],[-12.8,16.34]],[[-4.53,16.28],[7.2,16.3],[16.6,16.27]],[[21.2,16.25],[21.4,13.6],[22.15,9.42]]),width:1.86,rope:true},
  {plan:track([-14.08,-.04],[[-20.4,0],[-29.32,-.26],[-39.5,-6.35]]),width:3.65},
  {plan:track([-14.08,-43.93],[[-25.6,-43.96],[-29.01,-44.26],[-40,-44.26]]),width:5.19},
  {plan:track([12.55,-44.3],[[16.53,-44.54],[15.6,-35.2],[13.16,-30.43]],[[11.9,-27.98],[10.7,-18.4],[10.17,-12.57]]),width:1.73},
  {plan:track([-.32,11.78],[[-.52,13.93],[-.74,14.94],[-.52,16.24]]),width:1.29},
  {plan:track([11.48,-7.12],[[12.4,-6.1],[15.27,-5.87],[15.55,-4.56]]),width:1.14},
  {plan:track([60.84,12.51],[[61.21,6.62],[63.03,-5.4],[64.2,-13.18]]),width:1.67,rope:true},
  {plan:track([51.71,18.71],[[56.33,15.21],[63.06,15.7],[70.79,23.15]]),width:1.69},
  {plan:track([83.73,23.12],[[84.48,25.39],[83.93,35.76],[84.56,45.91]],[[84.76,49.31],[87.78,50.2],[90,49.38]]),width:1.67,rope:true},
  {plan:track([84,45.5],[[88.46,41.67],[92.33,40.51],[95.35,34.05]]),width:1.56},
  {plan:track([84.62,46],[[84.3,53.79],[84.13,71.9],[84.11,79.11]]),width:1.52},
];
export function pathClearance(x:number,z:number,paths=parkPaths) {
  let d=Infinity;
  for(const path of paths)d=Math.min(d,pathDistance(x,z,path.plan)-path.width/2);
  return d;
}
export function insidePark(x:number,z:number) {
  return x>=-40 && x<=142 && z<=80 && z>=-64 && z>=northLimit(x)
     && (z<=24||x>=82) && (x<=118||z>=20.5);
}

export function groundGrid(p:Plot,k:string,a:number,b:number,z0:number,z1:number,grade:Grade,step=.8) {
  const n=Math.ceil((b-a)/step),m=Math.ceil((z1-z0)/step);
  p.patch(k,n,m,(u,v)=>{
    const x=mix(a,b,u),z=mix(z1,z0,v);
    return [x,grade(x,z),z];
  });
}
export function wall(p:Plot,k:string,path:Plan,grade:Grade,floor=plaza-.34) {
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    const y0=grade(x,z),y1=grade(u,v);
    p.quad(k,[x,floor,z],[u,floor,v],[u,y1,v],[x,y0,z]);
  }
}

function beds(p:Plot) {
  // Split the terrain only at long, straight construction joints. Match
  // the sampling step on both sides, including the crown of each seam.
  const sections:[number,number,number][]=[[-40,16,-64],[16,82,-19],[82,118,-12],[118,142,20.5]];
  for(const [x0,x1,z0] of sections){
    const northEdge=(x:number)=>x0===16?north(x):x0===82?mix(north(82),-10,(x-82)/36):z0;
    const riseFrom=(u:number,v:number):Point=>{
      const x=mix(x0,x1,u);
      return [x,mix(24,northEdge(x),v)];
    };
    const n=Math.round((x1-x0)/.5),m=x0<0?147:x0===118?6:73;
    p.patch('verge',n,m,(u,v)=>{
      const [x,z]=riseFrom(u,v);
      return [x,parkGrade(x,z),z];
    });
    wall(p,'precast',Array.from({length:n+1},(_,i)=>riseFrom(1-i/n,1)),parkGrade);
    if(x0===-40)wall(p,'lip',Array.from({length:m+1},(_,i)=>riseFrom(0,1-i/m)),parkGrade);
    if(x1===16||x1===118)wall(p,'precast',dense([[x1,x1===16?north(16):20.5],[x1,northEdge(x1)]],.43),parkGrade);
  }
  groundGrid(p,'verge',82,118,24,80,parkGrade,.5);
  groundGrid(p,'turf',118,142,24,80,parkGrade,.5);
  // Retain the end piers and return at the corner of the glazed lobby.
  const fronts:Plan[]=[[[-40,24],[82,24]],[[82,24],[82,80]]];
  lobbyGlass.forEach(({from,to},i)=>{
    const path=dense(fronts[i],.5);
    wall(p,'precast',path.filter(point=>point[i]<=from),parkGrade);
    wall(p,'precast',path.filter(point=>point[i]>=to),parkGrade);
  });
  wall(p,'precast',dense([[82,80],[142,80]],.5),parkGrade);
  wall(p,'lip',dense([[142,80],[142,20.5]],.5),parkGrade);
  // Western and eastern threshold rings and service aprons.
  for(const d of drums.slice(0,2)){
    p.lathe('slate',d.x,d.z,[[12.57,apron-.14],[12.57,apron+.007],[12,apron+.007]],96);
    p.band('lip',d.x,d.z,12.57,apron+.022,.09,.08);
  }
  for(const [x,z,w,depth] of [[45,-13.55,2.75,4.22],[108.4,-8.59,3.07,3.24],[111.92,74.05,2.65,11.94]]){
    p.box('granite-pavers',x,parkGrade(x,z)-.15,z,w,.341,depth);
  }

  // The three roof flights meet the lower plaza at a hard edge. Keep a
  // shallow landing on each side of the run so the walk index has a
  // horizontal contact before the first riser and after the last tread.
  // The upper platforms extend into the roof, while the outer ends stop at
  // the edge so they do not create a bridge over the lawn.
  const landing=(start:Point,end:Point,lower:number,upper:number,width:number,run:number)=>{
    const a=heading(start,end);
    const platform=(centre:Point,sign:number,level:number)=>{
      const p0=offset(centre[0],centre[1],a,0,-width/2);
      const p1=offset(centre[0],centre[1],a,0,width/2);
      const p2=offset(centre[0],centre[1],a,sign*run,width/2);
      const p3=offset(centre[0],centre[1],a,sign*run,-width/2);
      p.slab('granite-pavers',[p0,p1,p2,p3],level-.04,level);
    };
    platform(start,-1,lower);
    platform(end,1,upper);
  };
  steps(p,[45,-21.61],[45,-15.66],plaza,apron,2.73,19);
  landing([45,-21.61],[45,-15.66],plaza,apron,2.73,.86);
  steps(p,[108.4,-18.29],[108.4,-10.21],plaza,apron+1.08,3.04,26);
  landing([108.4,-18.29],[108.4,-10.21],plaza,apron+1.08,3.04,.86);
  steps(p,[111.92,86.03],[111.92,80.02],plaza,apron,2.63,19);
  landing([111.92,86.03],[111.92,80.02],plaza,apron,2.63,.86);
}

export function railCord(p:Plot,path:Plan,grade:Grade,level=.62,spacing=2.64){
  let prev:Vec3|undefined;
  for(const [x,z] of stations(path,spacing)){
    const y=grade(x,z),a=level*.958+p.random()*.056;
    const top:Vec3=[x+.025*p.random(),y+a,z-.036*p.random()];
    p.taper('plank',[x,y-.045,z],top,.071,.067,6);
    p.pole('rope',top[0],top[2],y+a-.141,y+a-.08,.081,7);
    top[1]-=.11;
    if(prev) {
      let start=prev;
      for(let i=1;i<=4;i++){
        const f=i/4;
        const end:Vec3=[mix(prev[0],top[0],f),mix(prev[1],top[1],f)-.135*4*f*(1-f),mix(prev[2],top[2],f)];
        p.beam('rope',start,end,.023);start=end;
      }
    }
    prev=top;
  }
}
export function stations(path:Plan,spacing:number) {
  const pts:Plan=[path[0]];
  let dist=0;
  for(let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    let k=spacing-dist;
    for(;k<=d;k+=spacing)pts.push(between(a,b,k/d));
    dist=d-k+spacing;
  }
  const b=path[path.length-1],a=pts[pts.length-1];
  if(Math.hypot(b[0]-a[0],b[1]-a[1])>spacing*.45)pts.push(b);
  return pts;
}
export function pathSide(path:Plan,d:number) {
  return path.map(([x,z],i)=>offset(x,z,heading(path[i-1]??path[i],path[i+1]??path[i]),0,d));
}
export function bollard(p:Plot,x:number,y:number,z:number,a=0,h=.79){
  p.box('ink',x,y+h/2,z,.142,h,.157,a);
  p.box('lip',x,y+.035,z,.201,.07,.199,a);
  p.box('light',x,y+h-.133,z,.15,.159,.163,a);
  p.box('liner',x,y+h-.022,z,.17,.055,.176,a);
}
function walks(p:Plot) {
  for(const [i,{plan,width,rope,lamp}] of parkPaths.entries()) {
    const lift=.044+.005*(parkPaths.length-i);
    p.graded('granite-pavers',plan,parkGrade,width,lift,Math.ceil(width/.49));
    for(const side of [-1,1]){
      const border=pathSide(plan,side*(width*.5+.052));
      const joins=parkPaths.filter((_,j)=>j!==i);
      const pieces:Plan[]=[];
      let piece:Plan=[];
      for(const [x,z] of border){
        if(pathClearance(x,z,joins)<.39){
          if(piece.length>3)pieces.push(piece);
          piece=[];
        }else piece.push([x,z]);
      }
      if(piece.length>3)pieces.push(piece);
      for(const segment of pieces){
        p.graded('lip',segment,parkGrade,.122,lift+.011,1);
        if(rope)railCord(p,pathSide(segment,.29*side),parkGrade);
        if(lamp&&side===1)for(const [x,z] of stations(pathSide(segment,.71),12.4)){
          if(pathClearance(x,z,joins)>.87&&insidePark(x,z))bollard(p,x,parkGrade(x,z),z,0,.89);
        }
      }
    }
  }
  // The paved shelf along the sunken garden side has its own parapet.
  const edge:Plan=[[26,23.74],[81.64,23.74],[82.26,23.12],[82.26,45.98]];
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i];
    const path=dense([a,b],.5);
    const [ax,az]=a,[bx,bz]=b;
    const rise=(pt:Point):Vec3=>[pt[0],parkGrade(...pt)+1.08,pt[1]];
    for(let j=1;j<path.length;j++){
      const p0=path[j-1],p1=path[j],h0=parkGrade(...p0),h1=parkGrade(...p1);
      p.beam('zinc',rise(p0),rise(p1),.05,5);
      p.quad('rail',[...rise(p0)],[...rise(p1)],[p1[0],h1,p1[1]],[p0[0],h0,p0[1]]);
    }
    for(const [x,z] of stations([[ax,az],[bx,bz]],1.22).slice(i===1?0:1))p.pole('steel',x,z,parkGrade(x,z),parkGrade(x,z)+1.081,.033,5);
  }
}
export function plantedRoof(p:Plot) {
  beds(p);
  walks(p);
}
