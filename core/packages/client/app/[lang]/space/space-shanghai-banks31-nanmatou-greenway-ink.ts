import { ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// x runs across the stencil, y along its direction of travel. Both axes
// reverse on the opposite lane. The wheels face along the arrow of travel.
export type Stencil=(x:number,y:number)=>Vec3;
const white='wayfinding';
function stroke(p:Plot,at:Stencil,path:Plan,w:number) {
  for (let j=1;j<path.length;j++) {
    const [x,y]=path[j-1],[u,v]=path[j];
    const scale=w/(2*Math.hypot(u-x,v-y)),a=(v-y)*scale,b=(x-u)*scale;
    p.quad(white,at(x+a,y+b),at(u+a,v+b),at(u-a,v-b),at(x-a,y-b));
  }
}
function disc(p:Plot,at:Stencil,x:number,y:number,r:number,inside=0,n=14) {
  const ring=(j:number,d:number)=>at(x+Math.cos(j*2*Math.PI/n)*d,y+Math.sin(j*2*Math.PI/n)*d);
  for (let j=0;j<n;j++) {
    if (inside) p.quad(white,ring(j,inside),ring(j,r),ring(j+1,r),ring(j+1,inside));
    else p.tri(white,at(x,y),ring(j,r),ring(j+1,r));
  }
}

function rider(p:Plot,at:Stencil) {
  for (const x of [-.164,.164]) disc(p,at,x,.131,.121,.094);
  stroke(p,at,[[-.165,.132],[-.071,.287],[.097,.287],[-.012,.131],[-.165,.131]],.032);
  stroke(p,at,[[-.012,.131],[-.089,.354]],.028);
  stroke(p,at,[[-.138,.354],[-.031,.354]],.034);
  stroke(p,at,[[.164,.131],[.061,.387],[.159,.387]],.034);
}

function jogger(p:Plot,at:Stencil) {
  disc(p,at,.097,.601,.081);
  stroke(p,at,[[.059,.51],[-.078,.269]],.118);
  stroke(p,at,[[-.044,.257],[.124,.197],[.081,-.012]],.079);
  stroke(p,at,[[-.08,.293],[-.194,.12],[-.354,.158]],.076);
  stroke(p,at,[[-.012,.457],[-.159,.452],[-.252,.351]],.058);
  stroke(p,at,[[.034,.452],[.148,.351],[.263,.401]],.063);
}

// Flatten the same sign subset as the bus-stop legends onto the pavement.
// Reject near-collinear font ears before mapping them into city axes.
export function typeOnGround(p:Plot,font:Font,at:Stencil,text:string,w:number,h:number,y:number,paint=white) {
  const ink=new ShapeGeometry(font.generateShapes(text,1),2);
  ink.computeBoundingBox();
  const {min,max}=ink.boundingBox!;
  const pos=ink.getAttribute('position'), ix=ink.index!;
  const x=(j:number)=>((pos.getX(j)-min.x)/(max.x-min.x)-.5)*w;
  const t=(j:number)=>((pos.getY(j)-min.y)/(max.y-min.y)-.5)*h+y;
  for (let i=0;i<ix.count;i+=3) {
    const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);
    const u=x(b)-x(a),v=t(b)-t(a),m=x(c)-x(a),n=t(c)-t(a);
    if (u*n-v*m<=.000044*Math.max(Math.hypot(u,v),Math.hypot(m,n),Math.hypot(u-m,v-n))) continue;
    p.tri(paint,at(x(a),t(a)),at(x(b),t(b)),at(x(c),t(c)));
  }
  ink.dispose();
}

export function pathMark(p:Plot,font:Font,at:Stencil,ride:boolean) {
  if (ride) rider(p,at);
  else jogger(p,at);
  const w=ride?.574:.868;
  typeOnGround(p,font,at,ride?'CYCLING':'JOGGING',w,ride?.127:.192,-.131);
  typeOnGround(p,font,at,ride?'骑行道':'跑步道',w,ride?.224:.319,ride?-.371:-.459);
}
