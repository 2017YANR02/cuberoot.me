import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { localFace, wordmark, type Point } from './space-shanghai-block';
import { axis, depth, ends, north, pi, podium, south, type Marquis } from './space-shanghai-expo-marquis-kit';

const road = 65.18;
const service = 105.85;
const soffit = 10.82;
const throat = (x: number) => 10.52 + (x-depth)*.333;
const ledges = [0,.74,1.63,2.7,4,5.55,7.61,soffit,14.53,18.48,podium];

// The ballroom sits over the forecourt. The aluminium creases are more
// closely spaced at the base. This also leaves a full-depth, tapered void
// between the service side and the meeting-room side of the court.
export function podiumWings(k: Marquis) {
  const {m,g,quad,solid,font} = k;
  const {box} = k.frame();
  function facade(a: Point, b: Point, glazes: (row:number)=>number[][],
    start=0, stop=ledges.length-1, cornerA=true, cornerB=true) {
    const span = Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u = (b[0]-a[0])/span, v = (b[1]-a[1])/span;
    const at = (s:number,h:number,d:number):Vec3 => {
      const t = s + (cornerA && !s ? d : cornerB && s===span ? -d : 0);
      return [a[0]+u*t+v*d,h,a[1]+v*t-u*d];
    };
    for(let i=start;i<stop;i++) {
      const lo = ledges[i], hi = ledges[i+1], h=hi-lo;
      const lip = lo + .778*h, d0 = i===0?.176:Math.min(.433,.223*(lo-ledges[i-1]));
      const d1 = Math.min(.433,.223*h);
      const panels = glazes(i);
      const interval = (mat: Material, left: number, right: number) => {
        if (right-left<.008) return;
        quad(mat,at(left,lo,d0),at(right,lo,d0),at(right,lip,0),at(left,lip,0),
          8+left/1.47,8+right/1.47,i,i+1);
      };
      let cursor = 0;
      for (const [l,r] of panels) {
        interval(m.metal,cursor,l);
        interval(m.publicGlass,l,r);
        cursor = r;
      }
      interval(m.metal,cursor,span);
      quad(m.fold,at(0,lip,0),at(span,lip,0),at(span,hi,d1),at(0,hi,d1));
      for(let j=1;j<span/1.57;j++) {
        const s=j*1.57;
        if(panels.some(([l,r])=>s>l-.09 && s<r+.09)) continue;
        quad(m.fold,at(s-.012,lo,d0-.017),at(s+.012,lo,d0-.017),
          at(s+.012,lip,-.017),at(s-.012,lip,-.017));
      }
    }
  }
  const northEnd = 4.18;
  const club = (i:number) => i>=7?[[3.26,14.31],[18.18,21.94]]:i>=3?[[4.84,18.06]]:[];
  // The public paving already runs below the entry drums and the splayed
  // canopy. Two stone plinths take the remaining facades down to grade,
  // returning around the lift pockets and leaving the arrival route level.
  const plinth = (side:number):Point[] => {
    const z=axis+side*10.55;
    return [[.355,z],[9.73,z],[9.73,axis+side*16.87],[12.89,axis+side*16.87],
      [12.89,z],[depth-.081,z],[depth-.081,axis+side*11.836],
      [road-.134,axis+side*25.58]];
  };
  solid(m.mullion,[...plinth(-1),[road-.134,.128],[northEnd+.129,.128],
    [northEnd+.129,north+.187],[.355,north+.187]],-.21,.029);
  solid(m.mullion,[...plinth(1),[road-.134,service-.134],[3.293,service-.134],
    [3.293,79.914],[.355,79.914]],-.21,.029);
  // Outside left to right. The stair and service stacks are intentionally
  // opaque on Puming Road and broken by slivers of glass on the river.
  facade([road,0],[northEnd,0],i=>i===8?[[9.41,39.68]]:[]);
  facade([northEnd,0],[northEnd,north],i=>i>4?[[1.26,13.5]]:[],0,10,true,false);
  facade([3.16,80.19],[3.16,service],club,0,10,false,true);
  facade([3.16,service],[road,service],i=>i>=6?[[4.69,16.9],[33.7,39.3]]:[[6.41,11.16]]);
  const z0 = axis-throat(road), z1 = axis+throat(road);
  facade([road,service],[road,z1],()=>[],0,7,true,false);
  facade([road,z0],[road,0],()=>[],0,7,false,true);
  facade([road,service],[road,0],()=>[],7,10);
  // U-shaped cap is not a solid floor across the atrium or tower.
  solid(m.fold,[[4.586,.421],[road-.422,.421],[road-.422,service-.42],[3.562,service-.42],
    [3.562,south(podium)-.436],[depth-.711,south(podium)-.436],
    [depth-.711,north+.413],[4.586,north+.413]],podium-.44,podium);
  box(m.fold,[3.405,podium-.128,78.32],[.535,.26,3.945]);
  box(m.plaster,[depth+.633,(soffit+podium)/2,axis],[.227,podium-soffit,21.511]);
  // Screened roof plant kept away from the overhanging atrium glass.
  for(const z of [13.5,92.7]) {
    box(m.vent,[44.2,podium+.739,z],[20.2,1.52,5.66]);
    box(m.fold,[44.2,podium+1.49,z],[20.39,.113,5.85]);
    for(let j=0;j<7;j++) box(m.metal,[35.3+2.93*j,podium+1.57,z],[.103,.142,5.93]);
  }
  if([...'JW MARRIOTT'].every(ch=>font.data.glyphs[ch])) {
    wordmark(g,localFace(road,98.99,-pi/2),font,'JW MARRIOTT',[0,20.28,.075],9.28,.845,
      m.mullion,{depth:.074,weight:0,curveSegments:2});
    wordmark(g,localFace(55.9,0,pi),font,'JW MARRIOTT',[0,20.07,.039],8.16,.799,
      m.letters,{depth:.056,weight:0,curveSegments:2});
  }
  // The far end of the narrow leg on the site plan is back of house.
  // Its middle is an open event garden, not a 150 metre long hotel slab.
  solid(m.paving,[[3.19,105.76],[18,105.76],[18,150],[3.19,143.86]],-.21,.012);
  const stores: [number,number][]=[[3.34,133.91],[17.83,133.91],[17.83,149.82],[3.34,143.73]];
  solid(m.metal,stores,.01,4.72);
  solid(m.fold,[[3.28,133.81],[17.91,133.81],[17.91,149.88],[3.28,143.8]],4.69,4.92);
  box(m.vent,[3.294,2.29,139.05],[.12,2.71,6.27]);
  box(m.mullion,[12,.98,133.845],[3.14,1.965,.18]);
  box(m.leaves,[10.45,.05,119.9],[12.01,.09,24.66]);
  for(const z of [107.64,132.37]) box(m.fold,[10.41,.236,z],[12.71,.445,.38]);
}

export function court(k: Marquis) {
  const {m,solid,quad} = k;
  const {box,rod,drum} = k.frame();
  const x0=depth-.08, end=68.54;
  solid(m.paving,[[x0,axis-11.83],[end,axis-26.74],[end,axis+26.74],[x0,axis+11.83]],-.21,0);
  // Flanking folds open towards the street. The two inset glazed foyers
  // belong to different circulation systems on SOM's construction plan.
  for(const side of ends) {
    const at = (x:number,h:number,offset=0):Vec3 =>
      [x,h,axis+side*(throat(x)+offset)];
    const run = (mat:Material, start:number, stop:number, lo:number, hi:number, d0:number, d1:number) => {
      const a=side<0?start:stop, b=side<0?stop:start;
      quad(mat,at(a,lo,d0),at(b,lo,d0),at(b,hi,d1),at(a,hi,d1),a/1.62,b/1.62,lo/4.25,hi/4.25);
    };
    const a = side<0 ? 26.32 : 31.22, b=side<0 ? 40.87 : 44.98;
    const heights=[0,.66,1.43,2.39,3.44,4.64,6.21,8.24,soffit];
    for(let i=1;i<heights.length;i++) {
      const lo=heights[i-1],hi=heights[i], lip=lo+(hi-lo)*.68, d=lo>5?.53:.347;
      const panel = (x:number,q:number) => {
        run(i<3?m.limestone:m.plaster,x,q,lo,lip,0,-d);
        run(m.limestone,x,q,lip,hi,-d,0);
        rod(m.glow,at(x,hi-.014,-.044),at(q,hi-.014,-.044),.039);
      };
      if(i<=5) {panel(depth,a);panel(b,road);}
      else panel(depth,road);
    }
    run(m.publicGlass,a,b,.013,4.645,.169,.169);
    for(const x of [a,b]) {
      const p=at(x,2.333);
      box(m.fold,p,[.294,4.658,.581]);
    }
    for (let i=0;i<=9;i++) {
      const x=a+(b-a)*i/9;
      rod(m.brass,at(x,.014,.08),at(x,4.7,.08),.064,.123);
      if(i===4 || i===5) rod(m.chrome,at(x,.68,-.108),at(x,1.59,-.108),.034);
    }
    rod(m.mullion,at(a,3.42,.054),at(b,3.42,.054),.084,.139);
    const p=at(a,4.673,.221), q=at(b,4.673,.221), r=at(b,4.673,-.281), s=at(a,4.673,-.281);
    if(side<0) quad(m.fold,p,q,r,s);
    else quad(m.fold,s,r,q,p);
    // The inlaid lines frame the island and turn with the arrival lane.
    for(let j=0;j<3;j++) {
      const apex=4.987+j*.16;
      const line:Point[]=[[31,2.07],[37.07,2.07],[51.614,apex],[54.383,apex],
        [56.798,apex-1.058],[58.826,apex-1.546],[63.21,apex-1.546]];
      const p=(i:number):Vec3=>[line[i][0],.005,axis+side*(line[i][1]+j*.11)];
      for(let i=1;i<line.length;i++)rod(m.fold,p(i-1),p(i),.013,.061);
    }
    for(let i=0;i<6;i++) {
      const x=44.9+3.49*i,z=at(x,0,-1.06)[2];
      drum(m.black,[x,.405,z],.39,.797,.289,10);
      k.frame().oval(m.leaves,[x,.99,z],[.5,.377,.5],8);
      drum(m.glow,at(x,.01,-2.18),.088,.031,.088,8);
    }
  }
  // Side-lit soffit folds. Each bay covers one trapezoid, its neighbouring
  // ridge is shared. Small recessed squares trace the two traffic lanes.
  for(let j=0;j<10;j++) {
    const x=depth+(road-depth)*j/10, y=depth+(road-depth)*(j+1)/10, mid=x+.29*(y-x);
    const edge=(a:number,t:number,h:number):Vec3=>[a,h,axis+t*throat(a)];
    for(const [a,b,h0,h1,mat] of [[x,mid,soffit,soffit-.183,m.limestone],
      [mid,y,soffit-.183,soffit,m.plaster]] as const) {
      quad(mat,edge(a,-1,h0),edge(b,-1,h1),edge(b,1,h1),edge(a,1,h0));
    }
    for (const side of ends) {
      const [u,v,w]=edge(mid,side*.743,soffit-.192);
      box(m.chrome,[u,v,w],[.419,.042,.396]);
      for(const offset of ends) box(m.glow,[u+.089*offset,v-.028,w],[.072,.032,.156]);
    }
  }
  // The central island narrows into the turning circle. Its overlapping
  // stepped discs and cool, recessed spillways are visible from both doors.
  const basin: Point[] = [[38.4,axis-1.07],[51.85,axis-4.58],[54.06,axis-4.41],[56.45,axis-2.69],
    [57.18,axis+.37],[55.08,axis+3.86],[52.81,axis+4.6],[38.44,axis+1.16],[37.94,axis]];
  solid(m.black,basin,.003,.213);
  solid(m.pool,basin.map(([x,z])=>[x*.976+1.14,axis+(z-axis)*.966]),.216,.241);
  for(let j=0;j<6;j++) {
    const x=39.86+j*2.747, z=axis+(j%2?1:-1)*(.32+.201*j), r=1.11+j*.252;
    const h=.38+j*.111;
    drum(m.black,[x,(h+.205)/2,z],r*.77,h-.201,r*.64,20);
    drum(m.blue,[x,h-.047,z],r*.913,.054,r*.927,24);
    drum(m.chrome,[x,h+.036,z],r,.129,r*.977,24);
    drum(m.pool,[x,h+.106,z],r*.942,.021,r*.937,24);
  }
}
