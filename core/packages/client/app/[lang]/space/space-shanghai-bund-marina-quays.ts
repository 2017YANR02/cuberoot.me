import { CylinderGeometry, type Mesh } from 'three';
import { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {
  between, length, localFace, offsetPoint, wordmark, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { at, box, deck, edge, outlet, paneRail, quay, water, xy, type Basin } from './space-shanghai-bund-marina-kit';
import { gates, lifeRing } from './space-shanghai-bund-marina-piers';

// Open ring, starting at the east return and ending at the west one.
// The neighbouring office forecourts terminate at this exact 3.30 m offset.
const perimeter = [outlet[1], ...edge.slice(7), ...edge.slice(0,7), outlet[0]];
const strip = (d:number) => perimeter.map((_,i) => offsetPoint(perimeter,i,d)).slice(1,-1);
const shore = strip(0), rail = strip(.18);
export const land = strip(3.3);
const surveyIndex = (i:number) => (7+i)%edge.length;
const index = (i:number) => (i+edge.length-7)%edge.length;

function quayEdge(site:Basin) {
  const {m}=site;
  const support = shore.map(p=>at(p,quay)), outer = land.map(p=>at(p,quay));
  deck(m.stone,support,outer,quay+.37);
  const wet=strip(-.058), top=strip(-.089), curb=strip(.27);
  let path:Plan=[rail[0]];
  for(let i=1;i<shore.length;i++) {
    const j=surveyIndex(i-1);
    const a=wet[i-1], b=wet[i];
    m.kerb.quad(at(a,water-.024),at(a,quay-.054),at(b,quay-.054),at(b,water-.024));
    m.frame.strut(at(a,water+.092),at(b,water+.092),.053,4,.123);
    m.light.strut(at(a,quay-.168),at(b,quay-.168),.042,4,.031);
    m.kerb.quad(at(top[i-1],quay+.009),at(curb[i-1],quay+.009),at(curb[i],quay+.009),at(top[i],quay+.009));
    m.kerb.strut(at(top[i-1],quay-.038),at(top[i],quay-.038),.049,4,.097);
    const entry = gates.find(g=>g.edge===j);
    if(entry) {
      const f=edge[j], h=edge[(j+1)%edge.length], d=length(f,h);
      const cut=(delta:number):Point=>{
        const [x,z]=between(f,h,entry.t+delta/d);
        return [x+(f[1]-h[1])*.18/d,z+(h[0]-f[0])*.18/d];
      };
      const gap=j===7?1.752:j===13?1.435:1.276;
      path.push(cut(-gap));
      paneRail(site,path,quay);
      path=[cut(gap)];
    }
    path.push(rail[i]);
  }
  paneRail(site,path,quay);
}

function facing(i:number,t:number) {
  const a=rail[index(i)],b=rail[index(i+1)];
  return localFace(...between(a,b,t),Math.atan2(b[1]-a[1],b[0]-a[0]));
}

// The marked photo panel is on the inside elbow opposite the red bridge.
// Keep the low-iron panel clear. Both English lines use the existing sign font.
function photoSpot({m,g,font}:Basin) {
  const a=rail[index(19)],b=rail[index(20)];
  const n=Math.ceil(length(a,b)/1.96);
  const f=facing(19,(Math.floor(n*.54)+.5)/n);
  const h=quay+.604;
  const w=Math.min(.788,length(a,b)/n*.443);
  const cant=.184, c=Math.cos(cant),s=Math.sin(cant);
  const mark:Face=(x,y,z=0)=>f(c*x-s*y,h+.039+s*x+c*y,z);
  for(const side of [-1,1]) {
    box(m.yellow,[2*w,.032,.018],[0,h+side*.423,.019],f);
    box(m.yellow,[.033,.849,.018],[side*w,h,.019],f);
    for(const d of [-1,1]) {
      box(m.yellow,[.106,.024,.019],[side*.276,d*.161,.019],mark);
      box(m.yellow,[.024,.081,.019],[side*.317,d*.11,.019],mark);
    }
    box(m.yellow,[.254,.014,.012],[side*.223,h-.319,.019],f);
    // The silver bracket on the top rail supports a phone at this panel.
    box(m.steel,[.123,.037,.203],[side*.286,quay+1.209,0],f);
    m.steel.chain([f(side*.256,quay+1.22,.052),f(side*.256,quay+1.293,.034),
      f(side*.301,quay+1.353,-.037),f(side*.301,quay+1.424,-.041)],.043,6);
    m.frame.strut(f(side*.301,quay+1.41,-.086),f(side*.301,quay+1.41,.037),.066,7);
  }
  box(m.steel,[.872,.033,.264],[0,quay+1.175,0],f);
  for(const [x,y] of [[-.514,-.143],[.511,-.121],[.417,.293]]) {
    const point=(i:number)=>{
      const a=i*Math.PI/4, r=i%2===0?.059:.027;
      return f(x+r*Math.cos(a),h+y+1.163*r*Math.sin(a),.018);
    };
    for(let i=0;i<8;i++)m.yellow.triangle(f(x,h+y,.026),point(i),point(i+1));
  }
  // Tilt the complete lettering as a unit, so each letter keeps its true
  // baseline. Only glyphs present in the city's shared font are used.
  const letters=new CityGeometry();
  for(const [i,text] of ['NORTH','BUND'].entries()) {
    wordmark(letters,xy,font,text,[0,.012-i*.097,0],.471-i*.037,.082,m.yellow.material,{weight:0,depth:.012,curveSegments:2});
  }
  wordmark(letters,xy,font,'北外滩',[.106,.107,0],.235,.067,m.yellow.material,{weight:0,depth:.012,curveSegments:2});
  letters.finish();
  const yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(const part of letters.group.children as Mesh[]) {
    g.add(part.geometry.rotateZ(cant).rotateY(yaw),m.yellow.material,mark(0,0,.019));
  }
}

// Slender split-column lamps carry a saucer over the public walk. Low
// rescue ladders with two handholds reach the water on the *wet* side.
function safety(site:Basin) {
  const {m,g}=site;
  for(const [i,t] of [[0,.73],[3,.544],[9,.133],[9,.275],[9,.423],[9,.577],[9,.731],[9,.884],
    [12,.231],[12,.544],[12,.869],[17,.486],[21,.625],[23,.433],[24,.61],[27,.734]]) {
    const f=facing(i,t),d=.329;
    box(m.steel,[.24,.24,.24],[0,quay+.116,d],f);
    for(const u of [-.076,.076]) m.steel.strut(f(u,quay+.189,d),f(0,quay+4.15,d),.053);
    g.add(new CylinderGeometry(.312,.201,.12,10),m.light.material,f(0,quay+4.108,d));
    g.add(new CylinderGeometry(.363,.342,.046,10),m.steel.material,f(0,quay+4.178,d));
  }
  for(const [i,t] of [[0,.177],[4,.48],[9,.116],[9,.56],[9,.919],[12,.549],[18,.577],[22,.751],[25,.45]]) {
    const f=facing(i,t);
    lifeRing(site,f,0,quay+.586,.105);
    for(const d of [-1,1]) m.steel.strut(f(d*.203,quay+.057,.044),f(d*.203,quay+.872,.044),.035);
  }
  for(const [i,t] of [[4,.634],[9,.706],[12,.387],[18,.218],[25,.662]]) {
    const f=facing(i,t);
    for(const d of [-.238,.238]) {
      m.steel.chain([f(d,water-.155,-.512),f(d,quay+.401,-.512),f(d,quay+.511,-.479),
        f(d,quay+.546,-.344),f(d,quay+.443,-.226),f(d,quay,-.226)],.059,6);
    }
    for(let j=0;j<5;j++)m.steel.strut(f(-.246,water+j*.279,-.501),f(.246,water+j*.279,-.501),.044);
  }
}

export const trackHalf = 3.24;
export const stop = 9.54;
export const trackOffset = (x:number) => x>23.53 ? -(x-23.53)*.01004 : x< -17.34 ? -(x+17.34)*.01093 : 0;
export const trackHeight = (x:number) => quay-(quay-.031)*Math.min(1,Math.max(0,(-x-53.4)/23.64,(x-131.71)/22.29));

function stencil({m}:Basin, f:Face, bicycle:boolean) {
  const y=quay+.021;
  const point=(x:number,z:number)=>f(x,y,z);
  const paint=(points:Plan)=>m.porcelain.chain(points.map(p=>point(...p)),.054,4,false,.009);
  const circle=(x:number,z:number,r:number)=>{
    const p=Array.from({length:10},(_,i)=>point(x+r*Math.cos(i*Math.PI/5),z+r*Math.sin(i*Math.PI/5)));
    m.porcelain.chain(p,.044,4,true,.011);
  };
  if(bicycle) {
    circle(-.29,.102,.213); circle(.31,.102,.213);
    paint([[-.29,.102],[-.088,-.172],[.026,.102],[-.29,.102]]);
    paint([[.032,.102],[.177,-.13],[.31,.102]]);
    paint([[-.101,-.079],[.177,-.13],[.152,-.239],[.242,-.239]]);
    paint([[-.166,-.172],[-.016,-.172]]);
  } else {
    circle(.114,-.305,.066);
    paint([[-.331,.298],[-.049,.143],[.059,-.144],[.187,-.004],[.267,-.091]]);
    paint([[-.022,.092],[.268,.108],[.157,.316]]);
    paint([[.048,-.151],[-.174,-.198],[-.292,-.034]]);
  }
  paint([[.706,-.152],[.926,0],[.706,.152]]);
}

function paths(site:Basin) {
  const {m}=site;
  for(const run of [[-77.04,-53.4,-17.34,-stop],[stop,23.53,131.71,154]]) {
    const side=(d:number)=>run.map(x=>[x,trackHeight(x),trackOffset(x)+d] as Vec3);
    deck(m.lane,side(-trackHalf),side(-.006),1.655);
    deck(m.track,side(.006),side(trackHalf),1.655);
    for(const delta of [-trackHalf+.042,0,trackHalf-.042]) {
      m.porcelain.chain(side(delta).map(([x,y,z])=>[x,y+.009,z]),.073,4,false,.009);
    }
    for(const s of [-1,1]) {
      for(let x=run[0]+.96;x<run[run.length-1]-.33;x+=1.128) {
        if(Math.abs(x-28)<1.53 || Math.abs(x+29)<1.53 || Math.abs(x-112)<1.53) continue;
        const d=s*trackHalf*.5;
        m.porcelain.quad([x,trackHeight(x)+.011,trackOffset(x)+d-.037],[x,trackHeight(x)+.011,trackOffset(x)+d+.037],
          [x+.133,trackHeight(x+.133)+.011,trackOffset(x+.133)+d+.037],[x+.133,trackHeight(x+.133)+.011,trackOffset(x+.133)+d-.037]);
      }
    }
  }
  for(const x of [-29,28,112]) for(const dir of [-1,1]) for(const lane of [-1,1]) {
    stencil(site,localFace(x,trackOffset(x)+lane*1.622+dir*.799,dir<0?Math.PI:0),lane<0);
  }
}

// The public path and the service quay widen into a single boardwalk. Its
// edge follows the survey bends, including the notch at the floating ramp.
function aprons({g,m}:Basin) {
  const fill=(points:Plan)=>g.extrude({points},-.343,quay+.338,m.paving.material);
  const margin=(x:number,d=0):Point=>[x,trackOffset(x)-trackHalf-d];
  const taper=(a:number,b:number,d:number)=>{
    const strip=[a,b].map(x=>margin(x,d));
    const top=strip.map(p=>at(p,quay-.005));
    const low=[a,b].map(x=>at(margin(x),trackHeight(x)-.005));
    // The full-height interior edge and the flat end are already closed
    // by the main boardwalk. Only the lowered end is exposed.
    m.paving.quad(top[0],low[0],low[1],top[1]);
    const side=a<0?0:1, right=at(margin(a<0?a:b),-.343),left=at(strip[side],-.343);
    if(a<0)m.paving.quad(top[0],left,right,low[0]);
    else m.paving.quad(top[1],low[1],right,left);
    return strip;
  };
  const east=taper(131.71,150.55,2.341), west=taper(-64.2,-53.4,2.728);
  fill([land[0],land[1],land[2],land[3],east[1],east[0],margin(131.71),[23.53,-trackHalf],[9.57,-trackHalf]]);
  fill([...land.slice(index(1),index(6)+1),[-10.437,-trackHalf],[-17.34,-trackHalf],
    margin(-53.4),west[1],west[0]]);
}

export function quays(site:Basin) {
  quayEdge(site);
  aprons(site);
  paths(site);
  photoSpot(site);
  safety(site);
}

export function bench({m}:Basin, f:Face, u:number, z:number, y:number) {
  for(const side of [-1,1]) {
    const x=u+.873*side;
    m.frame.chain([f(x,y,z-.212),f(x,y+.411,z-.212),f(x,y+.411,z+.218),f(x,y,z+.218)],.064);
    m.frame.strut(f(x,y+.389,z-.214),f(x,y+.87,z-.361),.047);
  }
  for(let i=0;i<5;i++)box(m.paving,[2.227,.054,.102],[u,y+.459,z+(i-2)*.115],f);
  for(let i=0;i<3;i++)box(m.paving,[2.22,.092,.056],[u,y+.608+i*.098,z-.258-i*.037],f);
}
