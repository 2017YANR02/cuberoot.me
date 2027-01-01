import { block, front, length, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { laneNumbers } from './space-shanghai-huabin-campus-markings';
import { shiyanBuilding, shiyanMaterials, type ShiyanMaterials } from './space-shanghai-huabin-homes-yt-gym';
import {
  shiyanBank, shiyanBearing, shiyanCourt, shiyanCut, shiyanDatum, shiyanField, shiyanFieldLevel,
  shiyanGround, shiyanKey, shiyanOrigin, shiyanPitch, shiyanPoint, shiyanRunning, shiyanStand, shiyanTreads, shiyanTrees,
  shiyanVerge, shiyanVergeLevel, shiyanWalls, shiyanWay,
} from './space-shanghai-huabin-homes-yt-school-plan';
import { yingtaiBeds } from './space-shanghai-huabin-homes-yt-turf';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Way 544050171. The north building, side gallery and playing field
// occupy the part of the school visible from the Huabin estate.
const anchor=shiyanPoint(41,19);
const local=([x,z]:Point): Point => [x-anchor[0],z-anchor[1]];
const at=localFace(...local(shiyanOrigin),shiyanBearing);
const level=shiyanFieldLevel+.65;
const pitch:Face=(u,y,v=0)=>at(shiyanRunning.u+u,level+y,shiyanRunning.v+v);
type Site = ReturnType<typeof block>;

// Use the same half plane to cut the coloured infield and the strokes.
// The southwest corner of the turf lies just past the end of the map.
function pitchFace(m:Members,path:Plan,y:number) {
  const d=([x,z]:Point)=>shiyanCut(x+shiyanRunning.u)-z-shiyanRunning.v;
  let prev=path[path.length-1], prior=d(prev);
  const p:Plan=[];
  for (const b of path) {
    const step=d(b);
    if (step*prior<0) {
      const t=prior/(prior-step);
      p.push([prev[0]+(b[0]-prev[0])*t,prev[1]+(b[1]-prev[1])*t]);
    }
    if (step>=0) p.push(b);
    prior=step; prev=b;
  }
  if (p.length<3) return;
  const [x,z]=p[0], q=pitch(x,y,z);
  for (let i=2;i<p.length;i++) {
    const [a,b]=p[i-1], [c,e]=p[i];
    const area=(a-x)*(e-z)-(b-z)*(c-x);
    if (Math.abs(area)<1e-7) continue;
    if (area>0) m.triangle(q,pitch(c,y,e),pitch(a,y,b));
    else m.triangle(q,pitch(a,y,b),pitch(c,y,e));
  }
}

function grounds({g,finish}:Site,m:ShiyanMaterials) {
  const city=civicFinishes(finish);
  const field=shiyanField.map(local), court=shiyanCourt.map(local);
  const lawn=city('park-grass');
  for (const p of yingtaiBeds(shiyanGround.map(local),[field,court]))
    g.extrude(p,-.43,shiyanDatum+1.08,lawn);
  g.extrude({points:court},-.43,shiyanDatum+1.08,city('park-paving'));
  g.extrude({points:shiyanVerge.map(local)},-.431,shiyanVergeLevel+1.081,lawn);
  const verge=new Members(g,lawn);
  const point=([x,y,z]:Vec3):Vec3 => [x-anchor[0],y+.65,z-anchor[1]];
  for (const [a,b,c] of shiyanBank) verge.triangle(point(a),point(b),point(c));
  verge.flush();
  const {width,length}=shiyanPitch;
  const a=width/2+.546, b=length/2+.547;
  const turf=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>planPoint(pitch,u,v));
  for (const piece of yingtaiBeds(field,[turf])) g.extrude(piece,-.43,level+.43,m.track.material);
  for (let i=0;i<10;i++) {
    const v=(i/5-1)*b, w=((i+1)/5-1)*b;
    const face=i%2 ? m.turf : m.band;
    pitchFace(face,[[-a,v],[-a,w],[a,w],[a,v]],0);
  }
}

// All markings, including the outside bend, end on the same latitude
// as the ground mesh. The photographed four lanes wrap a 200 m circuit.
function markings(m:ShiyanMaterials) {
  const {radius,lane,lanes}=shiyanRunning;
  const half=(200-2*Math.PI*radius)/4;
  const line=(x:number,z:number,w:number,h:number,batch=m.chalk)=>pitchFace(batch,[
    [x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2],
  ],.017);
  function arc(x:number,z:number,r:number,begin:number,end:number,n:number,thick:number,batch=m.chalk) {
    const p=(i:number,s:number):Point=>{
      const t=begin+(end-begin)*i/n;
      return [x+(r+s*thick/2)*Math.cos(t),z+(r+s*thick/2)*Math.sin(t)];
    };
    for (let i=0;i<n;i++) pitchFace(batch,[p(i,1),p(i+1,1),p(i+1,-1),p(i,-1)],.017);
  }
  // Separate the pitch and the outline of the track from fine divider
  // strokes, so both remain legible in the distant mesh.
  for (let j=0;j<=lanes;j++) {
    const r=radius+j*lane, edge=j===0||j===lanes, batch=edge ? m.trim : m.line;
    for (const s of [-1,1]) {
      line(s*r,0,.082,half*2,batch);
      arc(0,s*half,r,0,s*Math.PI,edge ? 20 : 40,.082,batch);
    }
    line(r,half+6,.082,12,batch);
  }
  const {width,length}=shiyanPitch;
  // At the numbered end, a diagonal line crosses lanes 2–4. Two
  // short stagger marks on the bend run perpendicular to the lanes.
  const stroke=(x:number,z:number,u:number,v:number)=>{
    const t=.041/Math.hypot(u-x,v-z), a=(v-z)*t, b=(x-u)*t;
    pitchFace(m.line,[[x+a,z+b],[u+a,v+b],[u-a,v-b],[x-a,z-b]],.017);
  };
  function bendMark(inner:number,outer:number,angle:number,start=angle) {
    const r=radius+inner*lane, q=radius+outer*lane;
    stroke(r*Math.cos(start),-half-r*Math.sin(start),q*Math.cos(angle),-half-q*Math.sin(angle));
  }
  bendMark(1,lanes,.113,0);
  bendMark(1,2,.195);
  bendMark(0,1,.286);
  line(radius+lanes*lane/2,-half+1.087,lanes*lane,.078,m.line);
  laneNumbers(radius+lane/2,-half+.544,lane,4,(x,z,w,h) => line(x,z,w,h,m.line));
  line(0,0,width,.087);
  line(0,0,.175,.175);
  arc(0,0,4.574,0,Math.PI*2,32,.087);
  const penalty=7.95, spot=6.91, ring=4.18;
  const start=Math.asin((penalty-spot)/ring);
  for (const s of [-1,1]) {
    line(s*width/2,0,.09,length);
    line(0,s*length/2,width,.09);
    line(s*(radius+lanes*lane/2),-half,lanes*lane,.078,m.line);
    line(s*(radius+lanes*lane/2),half,lanes*lane,.078,m.line);
    for (const [w,h] of [[18.53,penalty],[8.77,2.79]]) {
      for (const t of [-1,1]) line(t*w/2,s*(length-h)/2,.088,h);
      line(0,s*(length/2-h),w,.088);
    }
    const z=s*(length/2-spot);
    arc(0,z,ring,-s*start,-s*(Math.PI-start),18,.084,m.line);
    line(0,z,.191,.191);
    for (const t of [-1,1]) {
      const angle=Math.atan2(-s,-t);
      arc(t*width/2,s*length/2,.982,angle-Math.PI/4,angle+Math.PI/4,8,.09);
    }
  }
}

function goals(m:ShiyanMaterials) {
  const {length,mouth,net}=shiyanPitch;
  const half=mouth/2, height=2.084, columns=20, rows=8, runs=4;
  for (const s of [-1,1]) {
    const f:Face=(x,y,d=0)=>pitch(s*x,y,s*(length/2+d));
    for (const side of [-1,1]) {
      const x=side*half;
      box(f,m.line,x,height/2,0,.108,height+.038,.108);
      box(f,m.silver,x,height/2,net,.058,height+.028,.058);
      box(f,m.line,x,height,net/2,.072,.067,net);
      box(f,m.silver,x,.029,net/2,.058,.061,net);
      for (let j=1;j<rows;j++) m.silver.strut(f(x,j*height/rows),f(x,j*height/rows,net),.022,3);
      for (let j=1;j<runs;j++) {
        const d=net*j/runs;
        m.silver.strut(f(x,0,d),f(x,height,d),.019,3);
      }
    }
    box(f,m.line,0,height,0,mouth+.12,.108,.108);
    box(f,m.silver,0,height,net,mouth+.061,.058,.058);
    box(f,m.silver,0,.029,net,mouth+.062,.061,.058);
    for (let i=1;i<rows;i++) {
      const y=height*i/rows;
      m.silver.strut(f(-half,y,net),f(half,y,net),.023,3);
    }
    // Share every knot on the top panel so both directions sag
    // together between the two crossbars. Keep the goal mouth open.
    const knot=(i:number,j:number)=>{
      const t=2*i/columns-1, v=j/runs;
      return f(t*half,height-.082*(1-t*t)*Math.sin(v*Math.PI),net*v);
    };
    for (let i=1;i<columns;i++) {
      m.silver.strut(f((i/columns-.5)*mouth,0,net),knot(i,runs),.021,3);
      m.silver.chain(Array.from({length:runs+1},(_,j)=>knot(i,j)),.017,3);
    }
    for (let j=1;j<runs;j++)
      m.silver.chain(Array.from({length:columns+1},(_,i)=>knot(i,j)),.017,3);
  }
}

// The paving index uses these very same treads. Expose only the riser
// to the lower step and let the rear rail slope down both approaches.
function stand(m:ShiyanMaterials) {
  const {left,right,centre,deck,span,rise,run,steps}=shiyanStand;
  const x=left+.058, height=shiyanDatum+.65+steps*rise;
  shiyanTreads.forEach(({points,top,v0,v1},i)=>{
    const y=top+.65, ring=points.map(local);
    const pt=(j:number):Vec3=>[ring[j][0],y,ring[j][1]];
    m.stand.quad(pt(0),pt(3),pt(2),pt(1),left,v0,right,v1);
    sides(ring,(a,b,edge,w)=>{
      const adj=edge===0 ? shiyanTreads[i-1] : edge===2 ? shiyanTreads[i+1] : null;
      sheet(m.stand,front(a,b),(adj?.top??shiyanDatum-.043)+.65,y,-w/2,w/2,0,0,0,w,rise);
    });
    box(at,m.silver,right-.058,y+.053,(v0+v1)/2,.116,.116,v1-v0);
  });
  const bar=(v:number,y:number)=>at(x,height+y,centre+v);
  for (let i=0;i<=6;i++) {
    const v=(i/3-1)*deck;
    m.steel.strut(bar(v,-.017),bar(v,1.024),.061);
    box(at,m.silver,x,height+.059,centre+v,.104,.126,.104);
  }
  for (const h of [.261,.504,.747,1.011]) {
    const width=h>1 ? .062 : .039;
    m.steel.strut(bar(-deck,h),bar(deck,h),width);
    for (const s of [-1,1]) {
      const end=bar(s*(span-run*.25),h-rise*(steps-1));
      m.steel.strut(bar(s*deck,h),end,width);
      if (h>1) m.steel.strut(bar(s*(span-run*.25),-rise*(steps-1)-.019),end,.061);
    }
  }
}

function fence(m:ShiyanMaterials) {
  shiyanWalls.forEach(([a,b],i)=>{
    const f=front(local(a),local(b)), w=length(a,b), h=i ? 3.86 : 1.92;
    const n=Math.ceil(w/(i ? 3.49 : 2.81));
    box(f,m.steel,0,.06,0,w,.956,.24);
    box(f,m.silver,0,.531,0,w,.066,.278);
    for (const y of [.623,h-.073]) box(f,m.steel,0,y,0,w,.069,.068);
    for (let j=0;j<=n*10;j++) {
      const x=w*(j/(n*10)-.5);
      if (j%10) m.steel.strut(f(x,.588),f(x,h-.071),.036,3);
      else box(f,m.steel,x,h/2,0,.121,h,.121);
    }
    if (i) for (let j=1;j<10;j++) box(f,m.steel,0,.625+j*.309,0,w,.024,.025);
  });
}

function planting(trees:ReturnType<typeof neighboringTrees>) {
  shiyanTrees.forEach(({point,level,h,r},i)=>{
    const [x,z]=local(point);
    trees.tree([x,level+.65,z],h,r,5,true);
    trees.plants.bush(x,level+.637,z,1.44+.227*(i%3),.805+.163*(i%4),i%6===0);
  });
  for (let i=0;i<26;i++) {
    const [x,z]=planPoint(at,-7.722+.88*Math.cos(i*.429),-13.51+i*1.705);
    trees.plants.bush(x,shiyanVergeLevel+.614,z,1.39+.24*Math.sin(i),.75+.26*Math.cos(i*1.4),i%5===0);
  }
}

export const huabinShiyanSchool:ShanghaiSite={
  key:shiyanKey,ways:[shiyanWay],
  build(lots,material,font) {
    const site=block('Xuhui Experimental Primary School',anchor,lots,material);
    const m=shiyanMaterials(site);
    const trees=neighboringTrees(material,font,'Xuhui Experimental Primary School garden');
    grounds(site,m);
    shiyanBuilding(site,m,at);
    markings(m);
    goals(m);
    stand(m);
    fence(m);
    planting(trees);
    for (const a of Object.values(m)) a.flush();
    return site.group().add(...trees.finish());
  },
};
