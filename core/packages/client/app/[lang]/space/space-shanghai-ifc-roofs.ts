import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import {
  front, length, localFace, onFace, panel, planPoint, scaled, wall,
  type Face, type Plan, type Point,
} from './space-shanghai-block';

type Material = THREE.Material;
type RoofKit = Record<'sheet'|'steel'|'metal'|'blade'|'shadow'|'clear'|'lobby'|'lamps'|'ivory'|'bronze'|'warm',Material>;

// Retain the actual opening around recessed equipment in the sloping sheet.
function slopingDeck(g: CityGeometry, boundary:Plan, holes:Plan[], y:(x:number,z:number)=>number,
  thickness:number, m:Material) {
  const run=(r:Plan)=>r.map(([x,z])=>new THREE.Vector2(x,-z));
  const shape=new THREE.Shape(run(boundary));
  for (const cut of holes) shape.holes.push(new THREE.Path(run(cut)));
  const mesh=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
  mesh.rotateX(-Math.PI/2);
  const p=mesh.getAttribute('position');
  for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+y(p.getX(j),p.getZ(j))-thickness);
  mesh.computeVertexNormals();
  g.add(mesh,m);
}

export function ifcRoof(g:CityGeometry,ring:Plan,north:boolean,base:number,kit:RoofKit) {
  const {steel,metal,blade,shadow,clear,lobby,lamps}=kit;
  const edgeHeight = north ?
    (_x:number,z:number)=>259.91-.194*(z+29.56) :
    (_x:number,z:number)=>249.94-.139*(25.14-z);
  const at=([x,z]:Point)=>edgeHeight(x,z);
  const rail=.935, lid=1.26;
  const slab=(x:number,z:number)=>edgeHeight(x,z)-rail;
  const cap=north ? ring:ring.filter((_,i)=>i!==4);
  const mask=scaled(cap,.987);
  g.extrude({points:ring},base-.33,.431,metal);
  // The southwest roof is cut across two facets to form the open
  // north-facing terrace recessed between the roof and the top suite.
  const walls=mask.slice().reverse();
  const heights=walls.map(v=>at(v)-rail-lid+.067);
  // Skip the terrace opening. The glass behind it is visible from both
  // the roof bar and the Oriental Pearl.
  for(let j=0;j<walls.length;j++){
    if(!north && j===walls.length-5) continue;
    const n=(j+1)%walls.length;
    wall(g,[walls[j],walls[n]],base+.083,[heights[j],heights[n]],shadow,undefined,false);
  }
  for(let i=0;i<cap.length;i++){
    const a=cap[i],b=cap[(i+1)%cap.length],w=length(a,b);
    const h0=at(a),h1=at(b);
    const face=front(b,a),steps=Math.max(3,Math.round(w/1.48));
    const terrace=!north && i===3;
    const fins=north ? [0,2,4,6].includes(i) : i===4;
    const high=(u:number)=>h0+(h1-h0)*u;
    if(terrace) {
      const screen=[mask[4],mask[3]];
      wall(g,screen,base+.105,screen.map(v=>at(v)-rail-lid+.093),lobby,screen,false);
      ifcTerrace(g,ring,face,w,base,kit,u=>high(.5+u/w)-rail-lid);
    } else {
      // The back corners have a slanted field of horizontal aluminium
      // louvres. Shorten each blade where it meets the inclined fascia.
      for(let y=base+.312;y<Math.max(h0,h1)-rail-lid;y+=.622){
        const trim=y+rail+lid;
        const joint=h0===h1 ? 0:Math.max(0,Math.min(1,(trim-h0)/(h1-h0)));
        const left=h0<trim ? joint:0, right=h1<trim ? joint:1;
        if((right-left)*w>.146){
          panel(g,face,[(right-left)*w,.274,.322],[w*((right+left)/2-.5),y,.059],blade);
        }
      }
    }
    g.beam(face(-w/2,h0-rail-.05,.056),face(w/2,h1-rail-.05,.056),.162,steel);
    if(!terrace)g.beam(face(-w/2,h0-rail-lid+.15,.133),face(w/2,h1-rail-lid+.15,.133),.093,lamps);
    for(let j=0;j<steps;j++){
      const u=w*(j/steps-.5),height=high(j/steps);
      const start=fins ? base:height-rail-lid;
      panel(g,face,[fins?.102:.061,height-start,.213],[u,(height+start)/2,.174],steel);
    }
    g.beam(face(-w/2,h0,-.018),face(w/2,h1,-.018),.078,steel);
    // Translucent balustrade on the thin lip, supported at the panel seams.
    const bottom=Math.min(h0,h1)-rail;
    const shape=new THREE.PlaneGeometry(w,rail);
    const p=shape.getAttribute('position');
    for(let j=0;j<p.count;j++){
      const u=p.getX(j);
      p.setXYZ(j,u,bottom+p.getY(j)+rail/2+(high(.5+u/w)-Math.min(h0,h1)),.061);
    }
    onFace(g,face,shape,clear);
  }

  // Building maintenance units sit in rectangular tracks. The booms are
  // parked above the kerbs, with counterweights, a hoist and a short jib.
  const wells:Plan[]=[];
  for(const k of [-1,1]) {
    const f=localFace(k*(north?3.96:1.71),k*(north?10.09:12.23),
      (north?.389:-.275)+(k===1?Math.PI:0));
    const h=(u:number,v:number)=>at(planPoint(f,u,v))-rail;
    const opening:Plan=[[-8.61,-1.856],[8.61,-1.856],[8.61,1.856],[-8.61,1.856]]
      .map(([x,v])=>planPoint(f,x,v));
    wells.push(opening);
    const floor=Math.min(...opening.map(at))-rail-1.56;
    g.extrude({points:opening},floor-.136,.171,shadow);
    wall(g,opening,floor,opening.map(at).map(y=>y-rail-.163),blade);
    for(const s of [-1,1]){
      panel(g,f,[16.84,.195,.19],[0,floor+.113,s*.948],steel);
      g.beam(f(-8.64,h(-8.64,s*1.863),s*1.863),f(8.64,h(8.64,s*1.863),s*1.863),.169,steel);
    }
    const u=2.06, bearing=h(u,0)+1.65;
    panel(g,f,[3.91,.544,2.63],[u,floor+.453,0],blade);
    panel(g,f,[1.776,bearing-floor-.68,1.72],[u,(bearing+floor+.68)/2,0],metal);
    g.add(new THREE.CylinderGeometry(.782,.81,.39,14),steel,f(u,bearing,0));
    panel(g,f,[1.89,.95,1.17],[u+2.87,bearing+.141,0],metal);
    g.beam(f(u+2.3,bearing+.362,0),f(-6.81,bearing+1.688,.39),.474,steel,.65);
    g.beam(f(u-.53,bearing-.81,0),f(-1.95,bearing+.731,.177),.143,steel);
    for(let j=0;j<9;j++){
      panel(g,f,[.128,.174,.628],[1.59-.935*j,bearing+.732+j*.13,.092+j*.038],blade);
    }
    panel(g,f,[.968,.399,.777],[-6.603,bearing+1.51,.362],metal);
    g.beam(f(-6.707,bearing+1.49,.391),f(-6.707,bearing+.471,.391),.069,shadow);
    panel(g,f,[1.45,.168,.816],[-6.707,bearing+.457,.391],steel);
  }
  slopingDeck(g,cap,wells,slab,lid,kit.sheet);
}

function ifcTerrace(g:CityGeometry,ring:Plan,face:Face,w:number,y:number,kit:RoofKit,soffit:(u:number)=>number) {
  const {steel,clear,lamps,ivory,bronze,warm,shadow}=kit;
  const lower=y+.128;
  g.extrude({points:ring.slice(3,6)},lower-.074,.157,bronze);
  for(let i=3;i<=4;i++){
    const a=ring[i],b=ring[i+1],L=length(a,b),side=front(b,a);
    wall(g,[b,a],lower+.045,lower+1.78,clear,undefined,false);
    for(let j=0;j<L;j+=1.487) {
      panel(g,side,[.074,1.77,.085],[j-L/2,lower+.901,.018],steel);
    }
    for(const h of [.153,1.824])panel(g,side,[L,.084,.099],[0,lower+h,0],steel);
    panel(g,side,[L,.06,.105],[0,lower+.179,-.061],lamps);
  }
  const n=Math.round(w/2.17);
  for(let j=0;j<n;j++){
    const u=w*(j/n-.5),h=soffit(u)-lower+.04;
    panel(g,face,[.126,h,.158],[u,lower+h/2,.091],steel);
  }
  for(const u of [-6.1,5.25,10.57]) {
    const height=soffit(u)-lower+.061;
    panel(g,face,[.32,height,.374],[u,lower+height/2,.131],kit.metal);
    panel(g,face,[.532,.209,.523],[u,lower+.154,.129],bronze);
  }
  g.beam(face(-w/2,soffit(-w/2)-.128,.245),face(w/2,soffit(w/2)-.128,.245),.086,warm);
  // Short tier leading to the bar, with small pairs of upholstered seats.
  panel(g,face,[15.81,.27,.956],[0,lower+.187,.684],bronze);
  panel(g,face,[15.81,.075,.083],[0,lower+.283,1.165],warm);
  for(const [u,d,dir] of [[-4.7,1.86,-1],[-.41,2.62,1],[4.51,3.3,-1],[8.9,2.19,1]]){
    panel(g,face,[1.81,.362,.684],[u,lower+.296,d],shadow);
    panel(g,face,[1.84,.155,.716],[u,lower+.528,d],ivory);
    panel(g,face,[1.84,.495,.141],[u,lower+.707,d+dir*.315],ivory);
    for(const s of [-1,1]){
      panel(g,face,[.127,.322,.661],[u+s*.879,lower+.661,d],ivory);
      panel(g,face,[.582,.309,.186],[u+s*.314,lower+.786,d+dir*.111],bronze);
    }
    panel(g,face,[.014,.165,.654],[u,lower+.537,d],bronze);
    g.add(new THREE.CylinderGeometry(.363,.363,.097,12),bronze,face(u,lower+.674,d-dir*.706));
    g.add(new THREE.CylinderGeometry(.071,.147,.57,10),steel,face(u,lower+.358,d-dir*.706));
  }
}
