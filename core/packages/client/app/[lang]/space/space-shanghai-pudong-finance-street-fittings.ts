import * as THREE from 'three';
import { avenueLamp, signalHead } from './space-shanghai-crossings';
import type { Point } from './space-shanghai-block';
import { along, pavement, sides, type Direction, type Road, type Streets } from './space-shanghai-pudong-finance-street-kit';

// The same LED luminaire as the existing Pudong approach. On the larger
// roads a lower, shorter lantern lights the footway on the reverse side.
export function lamp(k:Streets,r:Road,s:number,d:number,grade=pavement,high=true) {
  const centre=r.at(s,d),a=r.angle(s),toward=d<0?1:-1;
  const nx=-Math.sin(a)*toward,nz=Math.cos(a)*toward;
  const [x,,z]=k.p(centre,grade);
  const t=grade+(high?9.31:6.637),overhang=high?2.576:1.896;
  avenueLamp(k.civic,[x,grade,z,t,x+nx*overhang,t-.083,z+nz*overhang,nx,nz,.971,.356]);
  const {m,p,box}=k;
  for(const h of [.59,.682])box(m.silver,centre,a,grade+h,.199,.056,.20);
  if(!high)return;
  const f=(u:number)=>along(centre,a,0,-u*toward);
  m.frame.strut(p(centre,grade+4.727),p(f(.651),grade+5.188),.066,6);
  m.frame.strut(p(f(.651),grade+5.188),p(f(.992),grade+5.213),.06,6);
  box(m.dark,f(1.202),a,grade+5.19,.27,.106,.579);
  box(m.led,f(1.202),a,grade+5.125,.204,.04,.481);
}

export function signal(k:Streets,r:Road,s:number,d:number,grade=pavement) {
  const centre=r.at(s,d),a=r.angle(s),sign=d<0?1:-1;
  const nx=-Math.sin(a)*sign,nz=Math.cos(a)*sign;
  const [x,,z]=k.p(centre,grade),{m,p,box}=k;
  m.frame.strut(p(centre,grade-.12),p(centre,grade+3.131),.105,8);
  box(m.dark,centre,a,grade+.231,.17,.474,.19);
  signalHead(k.civic,[x+nx*.155,grade+2.578,z+nz*.155,nx,nz,.328,.786,.225,.233,2,
    x+nx*.097,grade+1.12,z+nz*.097]);
}

export function bollard(k:Streets,q:Point,y=pavement) {
  const {m,p}=k;
  m.frame.strut(p(q,y-.087),p(q,y+.094),.197,8);
  m.silver.strut(p(q,y+.076),p(q,y+.726),.137,9);
  m.dark.strut(p(q,y+.585),p(q,y+.69),.141,9);
  m.yellow.strut(p(q,y+.607),p(q,y+.674),.146,9);
  k.g.add(new THREE.CylinderGeometry(.066,.075,.046,9),m.frame.material,p(q,y+.738));
}

export function seat(k:Streets,centre:Point,a:number,y=pavement) {
  const {m,box,p}=k;
  const q=(x:number,v:number)=>along(centre,a,x,v);
  for(const side of sides){
    const u=side*.781;
    box(m.dark,q(u,0),a,y+.038,.163,.084,.514);
    box(m.frame,q(u,0),a,y+.248,.086,.383,.381);
    m.frame.strut(p(q(u,-.178),y+.346),p(q(u,-.361),y+.889),.069,4,.063);
    m.frame.strut(p(q(u,.179),y+.417),p(q(u,.179),y+.664),.047,6);
    m.silver.strut(p(q(u,.207),y+.664),p(q(u,-.255),y+.664),.047,6);
  }
  for(let j=-2;j<=2;j++)box(m.wood,q(0,j*.105),a,y+.468,1.939,.063,.089);
  for(let j=0;j<3;j++)box(m.wood,q(0,-.215-j*.034),a,y+.605+j*.124,1.949,.106,.065);
}

// The existing overpass site already owns the bus-stop flag and its name.
// This small cantilever sits behind that pavement, leaving its front open.
export function stopShade(k:Streets,q:Point,a:number,y:number) {
  const {m,box,p}=k,at=(u:number,d:number)=>along(q,a,u,d);
  for(const u of [-2.41,0,2.41]) {
    box(m.frame,at(u,-.768),a,y+1.411,.109,2.838,.157);
    box(m.dark,at(u,-.768),a,y+.156,.192,.462,.237);
    m.frame.strut(p(at(u,-.767),y+2.255),p(at(u,.281),y+2.813),.075,6);
    box(m.silver,at(u,.095),a,y+2.814,.113,.117,2.274);
  }
  for(const side of sides)seat(k,at(1.201*side,-.326),a,y);
  box(m.dark,at(0,.075),a,y+2.909,5.613,.107,2.236);
  for(let j=-9;j<=9;j++)box(m.silver,at(.297*j,.09),a,y+2.977,.256,.033,2.133);
  box(m.blue,at(0,1.162),a,y+2.859,5.604,.193,.068);
  for(const v of [-.416,.877])box(m.led,at(0,v),a,y+2.753,5.346,.066,.044);
  for(let j=0;j<3;j++)box(m.frame,at(0,-.767),a,y+1.034+j*.368,4.901,.063,.072);
}

const roads = {
  dong:['东城路','DONGCHENG RD'], ring:['陆家嘴环路','LUJIAZUI RING RD'],
  pudong:['浦东南路','S PUDONG RD'], jin:['金洲街','JINZHOU ST'],
  yin:['银洲街','YINZHOU ST'], yincheng:['银城中路','M YINCHENG RD'],
} as const;

// Flat reflective ink avoids hundreds of unnecessary extruded bevels.
// Reject the collinear wedges left by triangulating the original outlines.
function print(k:Streets,centre:Point,angle:number,y:number,text:string,w:number,h:number){
  for(const c of text)if(!k.font.data.glyphs[c])throw Error('Street sign glyph '+c);
  const geo=new THREE.ShapeGeometry(k.font.generateShapes(text,1),2);
  geo.computeBoundingBox();
  const size=geo.boundingBox!.getSize(new THREE.Vector3());
  geo.center().scale(w/size.x,h/size.y,1);
  const pos=geo.getAttribute('position'),ix=geo.index!.array;
  const point=(i:number)=>k.p(along(centre,angle,pos.getX(i),.045),y+pos.getY(i));
  for(let i=0;i<ix.length;i+=3) {
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    const area=(pos.getX(b)-pos.getX(a))*(pos.getY(c)-pos.getY(a))-(pos.getY(b)-pos.getY(a))*(pos.getX(c)-pos.getX(a));
    if(Math.abs(area)>1.5e-7)k.m.ink.triangle(point(a),point(b),point(c));
  }
  geo.dispose();
}

export function sign(k:Streets,point:Point,angle:number,name:keyof typeof roads,grade=pavement) {
  const {m,p,box}=k;
  const [zh,en]=roads[name],h=grade+2.806;
  m.frame.strut(p(point,grade-.124),p(point,h-.295),.119,9);
  box(m.dark,point,angle,grade+.29,.175,.596,.175);
  box(m.silver,point,angle,h-.338,.217,.132,.105);
  box(m.ink,point,angle,h,2.393,.647,.067);
  box(m.blue,point,angle,h,2.342,.598,.079);
  for(const side of sides) {
    const a=side>0?angle:angle+Math.PI;
    print(k,point,a,h+.075,zh,zh.length>4?1.532:1.121,.252);
    print(k,point,a,h-.156,en,Math.min(en.length*.076,1.414),.107);
    const north=Math.sin(a)>0,west=Math.cos(a)>0;
    const cardinal=Math.abs(Math.sin(a))>Math.abs(Math.cos(a))?(north?'NS':'SN'):(west?'WE':'EW');
    for(const d of sides){
      const c=along(point,a,d*.951);
      print(k,c,a,h+.068,cardinal[d<0?0:1],.109,.131);
      const corner=(u:number,v:number)=>p(along(c,a,d*u,.046),h+v);
      m.ink.quad(corner(-.098,-.105),corner(.041,-.105),corner(.041,-.076),corner(-.098,-.076));
      m.ink.triangle(corner(.037,-.152),corner(.126,-.091),corner(.037,-.028));
    }
  }
}

// Service cabinets on the ring carry a simplified skyline relief and
// screened vents. Position the doors along the footway rather than in it.
export function cabinet(k:Streets,q:Point,a:number,grade:number) {
  const {m,p,box}=k;
  const at=(u:number,v:number)=>along(q,a,u,v);
  box(m.kerb,q,a,grade+.089,1.664,.207,.773);
  box(m.frame,q,a,grade+.874,1.521,1.407,.662);
  box(m.dark,q,a,grade+1.597,1.588,.087,.725);
  for(const s of sides){
    box(m.blue,at(s*.377,.344),a,grade+.905,.729,1.295,.032);
    for(let j=0;j<7;j++)box(m.dark,at(s*.771,0),a,grade+.469+.061*j,.027,.029,.51);
    box(m.silver,at(s*.076,.382),a,grade+1.097,.045,.146,.067);
  }
  for(let j=0;j<17;j++){
    const u=-.68+j*.085,h=.071+.345*(.5+.5*Math.sin(2.721*j));
    const v=at(u,.371);
    box(m.silver,v,a,grade+.31+h*.5,.069,h,.012);
    if(j%4===2)m.ink.strut(p(v,grade+.31+h),p(v,grade+.491+h),.018);
  }
}

export function drain(k:Streets,r:Road,s:number,edge:number) {
  const sign=Math.sign(edge) as Direction;
  const c=r.at(s,edge-sign*.233),a=r.angle(s);
  const at=(u:number,v:number)=>along(c,a,u,v);
  k.flat(k.m.dark,at(-.421,0),at(.421,0),.376,.026);
  for(let j=-5;j<=5;j++)k.flat(k.m.frame,at(.074*j,-.179),at(.074*j,.179),.027,.031);
}

// A small brass inlay with twenty-four radial divisions and an eight-petal
// magnolia. The precise motif is estimated from the seasonal paving brief.
export function seasons(k:Streets,point:Point,y:number) {
  const {m,p}=k;
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,b=a+Math.PI/24;
    const q=(angle:number,r:number)=>along(point,angle,r);
    k.top(m.seam,q(a,.401),q(a,.437),q(b,.437),q(b,.401),y+.004);
    if(i%2===0)k.flat(m.yellow,q(a,.387),q(a,i%6?.339:.295),.023,y+.007);
    if(i%6===0)for(const side of sides)k.triangle(m.yellow,p(q(a,.042),y+.008),p(q(a+.276*side,.164),y+.008),p(q(a,.279),y+.008));
  }
}
