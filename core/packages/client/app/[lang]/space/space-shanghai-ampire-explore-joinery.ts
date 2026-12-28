import * as THREE from 'three';
import { localFace, onFace, ribbon, type Face, type Point } from './space-shanghai-block';
import { pi, sides, type AmpireRoom, type Mat } from './space-shanghai-ampire-explore-kit';
import type { Vec3 } from './space-state';

// Raised rectangles and recessed fields on the white double doors. A
// four-sided mitred profile keeps the reveals sharp at walking distance.
export function bevel(k:AmpireRoom,f:Face,mat:Mat,cx:number,cy:number,z:number,
  w:number,h:number,size:number,height:number) {
  const loop=(v:number,d:number)=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
    .map(([a,b])=>f(cx+a*(w/2-v),cy+b*(h/2-v),z+d));
  ribbon(k.g,loop(size,height),loop(0,0),mat);
}

export function swingDoor(k:AmpireRoom,f:Face,y:number,width:number,open:boolean,wood=false) {
  const {m,g,part,flat}=k;
  const trim=wood?m.dark:m.chalk,field=wood?m.claret:m.plaster;
  const body=2.546,top=3.21,half=width/2-.077;
  for (const s of sides) {
    part(f,trim,s*(half+.071),y+top/2,0,.145,top,.266);
    part(f,trim,s*(half+.136),y+top/2,.137,.041,top+.028,.082);
    part(f,trim,s*(half+.063),y+top/2,.164,.05,top,.029);
    const [ax,,az]=f(s*half,y,.023);
    const point=f(s*half+1,y,.023);
    // Open leaves rest on the side of the adjoining room, with their
    // entire thickness outside the central 1.2 m walking lane.
    const leaf=localFace(ax,az,Math.atan2(point[2]-az,point[0]-ax)-(open?s*1.49:0));
    const c=-s*half/2;
    part(leaf,field,c,y+body/2,0,half-.012,body-.023,.07);
    for (const [b,h] of [[.345,.414],[.971,.625],[1.675,.466],[2.214,.368]]) {
      const w=half-.198;
      bevel(k,leaf,trim,c,y+b,.036,w+.071,h+.058,.039,.026);
      part(leaf,trim,c,y+b,.049,w-.041,h-.047,.034);
      if (open) part(leaf,trim,c,y+b,-.039,w-.057,h-.041,.019);
    }
    const hand=leaf(-s*(half-.083),y+1.105,.089);
    g.add(new THREE.SphereGeometry(.046,7,4),m.ink,hand);
    part(leaf,m.ink,-s*(half-.083),y+1.105,.055,.043,.171,.054);
    for (const h of [.245,1.364,2.236]) part(leaf,m.brass,0,y+h,0,.034,.124,.097);
  }
  for (const [h,d,w] of [[body,.088,.327],[top,.085,.293],[top+.063,.063,.395]])
    part(f,trim,0,y+h,0,width+.209,d,w);
  for (const s of [-1,0,1]) part(f,trim,s*half/2,y+(top+body)/2,.022,s?.036:.071,top-body,.073);
  part(f,trim,0,y+(top+body)/2,.02,2*half,.033,.072);
  flat(f,open?m.glass:m.linen,0,y+(top+body)/2,-.019,2*half,top-body-.057);
}

// Rectangular walls with a real floor-to-transom void. If the opening is
// offset, the two end sections are intentionally different lengths.
export function doorway(k:AmpireRoom,f:Face,y:number,h:number,start:number,end:number,w:number,
  thick:number,mat:Mat) {
  const {part}=k;
  for (const [a,b] of [[start,-w/2],[w/2,end]])
    part(f,mat,(a+b)/2,y+h/2,0,b-a,h,thick);
  part(f,mat,0,y+(3.214+h)/2,0,w,h-3.214,thick);
}

export function pendant(k:AmpireRoom,x:number,y:number,z:number,drop:number,r=.223) {
  const {cylinder,m,ellipse,bounce}=k;
  cylinder(m.brass,x,y-.038,z,.111,.082,10);
  cylinder(m.brass,x,y-drop/2,z,.013,drop,8);
  cylinder(m.ink,x,y-drop+.027,z,.101,.063,12);
  ellipse(m.glow,x,y-drop-r*.674,z,r,r*.798,r,13);
  cylinder(m.brass,x,y-drop-1.435*r,z,.04,.031,9);
  bounce(x,y-drop-r*1.52,z,1.24,2.79);
}

export function bench(k:AmpireRoom,f:Face,y:number,w:number,d=.532) {
  const {m,part,cushion}=k;
  for (const s of sides) for (const t of sides)
    part(f,m.ink,s*(w/2-.102),y+.147,t*(d/2-.072),.027,.294,.027);
  part(f,m.ink,0,y+.284,0,w-.081,.041,d-.048);
  cushion(f,m.leather,0,y+.392,0,w,.192,d,.047);
}

export function readingLamp(k:AmpireRoom,at:Vec3,r=.129) {
  const {m,cylinder,g,bounce}=k;
  const [x,y,z]=at;
  cylinder(m.ink,x,y+.016,z,r*.684,.032,10);
  cylinder(m.brass,x,y+.164,z,.012,.307,8);
  const shell=new THREE.SphereGeometry(r,10,4,0,2*pi,0,pi/2).scale(1,.931,1);
  g.add(shell,m.ink,[x,y+.302,z]);
  g.add(new THREE.CircleGeometry(.968*r,10).rotateX(pi/2),m.glow,[x,y+.303,z]);
  bounce(x,y+.291,z,1.347,.875);
}

export function plaque(k:AmpireRoom,f:Face,label:string,u:number,h:number,z:number,w:number,mat:Mat) {
  if (![...label].every(c=>k.font.data.glyphs[c])) throw new Error('Check the Ampire inscription');
  const geo=new THREE.ShapeGeometry(k.font.generateShapes(label,1),2);
  geo.computeBoundingBox();
  const bounds=geo.boundingBox!;
  const factor=w/(bounds.max.x-bounds.min.x);
  geo.center().scale(factor,factor,1);
  onFace(k.g,f,geo.translate(u,h,z),mat);
}

export function picture(k:AmpireRoom,f:Face,u:number,h:number,z:number,w:number,t:number) {
  const {m,part,flat,skin}=k;
  part(f,m.dark,u,h,z,w,t,.047);
  flat(f,m.paper,u,h,z+.024,w-.054,t-.052);
  const point=(x:number,v:number):Point=>[u+x*w,h+v*t];
  // An original ink study for the temporary display, not a reproduction
  // of any specific auction lot.
  for(const [i,material] of [m.jade,m.blue,m.claret].entries()) {
    const a=i*.083;
    skin(f,material,[point(-.407,-.123-a),point(-.276,.117-a),point(-.035,.26-1.57*a),
      point(.176,.084-a),point(.308,.153-a),point(.407,-.097-a),point(.407,-.33),
      point(-.407,-.33)],z+.026+i*.002);
  }
  const round=new THREE.CircleGeometry(w*.049,10).translate(u+w*.204,h+t*.282,z+.027);
  onFace(k.g,f,round,m.red);
}
