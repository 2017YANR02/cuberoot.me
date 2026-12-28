import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {
  corners, front, length, panel, planPoint, ribbon, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';

export function guardRail(g:CityGeometry,face:Face,w:number,y:number,glass:THREE.Material,steel:THREE.Material,
  d=-.25,h=1.116) {
  const n=Math.ceil(w/2.47);
  panel(g,face,[w,.068,.073],[0,y+h,d],steel);
  panel(g,face,[w,.133,.117],[0,y+.083,d],steel);
  for(let i=0;i<n;i++)panel(g,face,[.054,h,.061],[(i/n-.5)*w,y+h/2,d],steel);
  wall(g,[planPoint(face,w/2,d),planPoint(face,-w/2,d)],y+.104,y+h-.032,glass,undefined,false);
}

// Keep the profile fixed to the actual plan. At convex corners a trim line
// can follow the arc while each pane and door leaf retains a flat surface.
export function segmentedFace(line:Plan,at:number):Face {
  const steps=[0];
  for(let i=1;i<line.length;i++)steps.push(steps[i-1]+length(line[i-1],line[i]));
  const span=steps[steps.length-1];
  const point=(s:number)=>{
    const t=THREE.MathUtils.clamp(s,0,span);
    let j=1;
    while(j<steps.length-1&&steps[j]<t)j++;
    const face=front(line[j-1],line[j]);
    return face(.5*(steps[j-1]+steps[j])-t,0);
  };
  return (u,y,d=0)=>{
    const t=steps[at]-u;
    const [x,,z]=point(t);
    const [xa,,za]=point(t-.64),[xb,,zb]=point(t+.64);
    const l=Math.hypot(xb-xa,zb-za)||1;
    return [x+d*(zb-za)/l,y,z-d*(xb-xa)/l];
  };
}

export type Vestibule=Record<'steel'|'dark'|'lamps'|'clear'|'door',THREE.Material>;

export function entrance(g:CityGeometry,face:Face,base:number,width:number,n:number,
  height:number,depth:number,kit:Vestibule,solid?:THREE.Material,openBay = -1) {
  const {steel,dark,clear,lamps,door}=kit;
  const eave=height+.488;
  const step=width/n;
  const points:Plan=[],outer:Plan=[];
  const edge:Vec3[]=[];
  for(let i=0;i<=n;i++) {
    const u=step*(i-n*.5);
    points.push(planPoint(face,u-step*.61,.076),planPoint(face,u,.076));
    outer.push(planPoint(face,u-step*.61,depth),planPoint(face,u,depth));
    edge.push(face(u-step*.61,base+eave,depth),face(u,base+eave,depth));
    panel(g,face,[.138,height+.159,.293],[u,base+(height+.102)/2,.253],steel);
    if(i===n)break;
    const left=u+step*.5,h=base+height-.047;
    for(const side of [-1,1]){
      const s=left+side*step*.25;
      // An open pair keeps its lintel, jambs and both canopy rafters.
      if (i !== openBay) {
        const tangent=front(planPoint(face,s+step*.25),planPoint(face,s-step*.25));
        panel(g,tangent,[step*.5-.06,height-.051,.135],[0,base+height*.5,.23],door);
        panel(g,tangent,[step*.5-.06,.158,.096],[0,base+.122,.324],steel);
        panel(g,tangent,[.047,1.345,.064],[-side*step*.162,base+1.3,.387],steel);
        panel(g,tangent,[.05,height,.086],[-side*step*.236,base+height*.5,.31],dark);
        panel(g,tangent,[step*.5,.033,.09],[0,base+1.041,.327],steel);
      }
      g.beam(face(s,h+.404,.116),face(s,h+.404,depth),.107,steel,.18);
    }
    panel(g,face,[step,.199,.25],[left,h,.276],dark);
    panel(g,face,[step*.78,.062,.19],[left,h+.153,.23],lamps);
  }
  for(const d of [.076,depth]){
    const p=planPoint(face,.5*width+step*.61,d);
    if(d===depth){outer.push(p);edge.push([p[0],base+eave,p[1]]);}
    else points.push(p);
  }
  g.extrude({points:corners([...points,...outer.reverse()])},base+eave-.103,.199,solid??clear);
  for(let i=1;i<edge.length;i++) {
    g.beam(edge[i-1],edge[i],.146,steel,.223);
    if(solid)g.beam(edge[i-1].map((v,k)=>k===1?v-.113:v) as Vec3,
      edge[i].map((v,k)=>k===1?v-.113:v) as Vec3,.037,lamps,.037);
  }
}

// Open strips and cladding, including a return in plan if depth varies.
export function foldedScreen(g:CityGeometry,face:Face,w:number,lo:number,hi:number,pitch:number,
  d:number,metal:THREE.Material,tip:THREE.Material) {
  const n=Math.max(2,Math.round(w/pitch));
  const a:Vec3[]=[],b:Vec3[]=[];
  for(let i=0;i<=n;i++) {
    const u=w*(.5-i/n);
    const out=d+(i%2 ? .199:0);
    a.push(face(u,lo,out));
    b.push(face(u,hi,out));
    if(i%2)g.beam(a[i],b[i],.062,tip,.066);
  }
  ribbon(g,a,b,metal);
}

export function alongEdge(a:Point,b:Point):Face {
  const heading=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const c=Math.cos(heading),s=Math.sin(heading);
  return (u,y,d=0)=>[a[0]+c*u-s*d,y,a[1]+s*u+c*d];
}
