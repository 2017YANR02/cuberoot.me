import * as THREE from 'three';
import { both, pi, seq, type Finish, type Frame, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';
import type { Point } from './space-shanghai-block';

// Radius-height profiles run counterclockwise. Close the two radial ends
// separately to retain the crease at the return of an upholstered seat.
function sweep(k: Room,f: Frame,profile: Point[],lo:number,hi:number,n:number,mat:Finish) {
  k.grid(n,profile.length,(i,j)=>{
    const a=lo+i*(hi-lo)/n,[r,y]=profile[j%profile.length];
    return f.at(r*Math.sin(a),y,r*Math.cos(a));
  },mat);
  for(const s of both) {
    const curve=profile.map(([r,y])=>new THREE.Vector2(-r*s,y));
    const cap=new THREE.ShapeGeometry(new THREE.Shape(curve));
    f.add(cap.rotateY((s<0?lo:hi)+s*pi/2),0,0,0,mat);
  }
}

// Seats and tall stools face -Z in their own frame. An open swept back
// and a sloping pair of rear legs leave a gap above the cushion.
export function chair(k:Room,f:Frame,seat:Finish,large=false) {
  const {g,m}=k;
  for(const s of both) {
    g.beam(f.at(s*.236,.003,-.208),f.at(s*.195,.424,-.166),.036,m.lacquer);
    g.beam(f.at(s*.196,.003,.186),f.at(s*.156,.741,.226),.038,m.lacquer,.042);
    if(large) {
      g.beam(f.at(s*.247,.389,-.133),f.at(s*.251,.627,-.153),.027,m.bronze);
      g.beam(f.at(s*.251,.627,-.163),f.at(s*.257,.641,.168),.039,m.lacquer,.047);
    }
  }
  f.add(new THREE.CylinderGeometry(.259,.238,.07,9).scale(1.04,1,.949),0,.404,-.01,m.lacquer);
  f.add(new THREE.CylinderGeometry(.245,.269,.093,10).scale(1.021,1,.936),0,.474,-.012,seat);
  const h=large?.949:.886;
  sweep(k,f,[[.244,.626],[.307,.619],[.333,h-.027],[.313,h],[.258,h-.016],[.239,h-.064]],-1.13,1.13,6,seat);
  if(large) {
    k.grid(7,1,(i,j)=>{
      const a=i*2.264/7-1.132;
      return f.at(.336*Math.sin(a),h+j*.015-.071,.336*Math.cos(a));
    },m.bronze);
  }
}

// A crescent set into each river bay. Individual cushions articulate the
// sweep, leaving a narrow welt between them. The outer shell is timber.
export function crescent(k:Room,f:Frame) {
  const {m,g}=k;
  const span=1.409;
  sweep(k,f,[[.726,.003],[1.297,.003],[1.297,.393],[.692,.393]],-span,span,17,m.lacquer);
  sweep(k,f,[[1.182,.276],[1.345,.284],[1.396,.921],[1.358,.985],[1.267,.996]],-span,span,18,m.mint);
  for(const i of seq(7)) {
    const a=-span+span*2*i/7+.008,b=-span+span*2*(i+1)/7-.008;
    sweep(k,f,[[.684,.354],[1.203,.371],[1.196,.485],[.758,.513],[.683,.497],[.646,.438]],a,b,3,m.mint);
    sweep(k,f,[[1.078,.463],[1.218,.435],[1.3,.934],[1.254,.994],[1.171,.984],[1.122,.905]],a,b,3,m.mint);
  }
  for(const s of both) {
    const a=span*s;
    g.beam(f.at(.72*Math.sin(a),.514,.72*Math.cos(a)),f.at(1.261*Math.sin(a),.517,1.261*Math.cos(a)),.057,m.gold);
    const pillow=new THREE.SphereGeometry(1,8,5).scale(.258,.232,.106).rotateZ(-.19*s).rotateY(.938*s);
    f.add(pillow,.821*s,.686,.598,s<0?m.teal:m.cream);
  }
}

// The entrance lounge gained a two-seat sofa in the 2020 renovation.
export function banquette(k:Room,f:Frame,count:number,width:number,cloth:Finish) {
  const {m}=k;
  f.box(0,.163,0,width-.124,.321,.587,m.lacquer);
  f.box(0,.32,0,width,.096,.713,m.plum);
  f.box(0,.273,.36,width-.086,.024,.018,m.bronze);
  f.box(0,.65,-.291,width,.75,.184,m.lacquer);
  for(const i of seq(count)) {
    const t=width/count,x=(i+.5-count/2)*t;
    f.add(new THREE.CylinderGeometry(.5,.497,.151,10).scale(t*1.109,1,.689),x,.413,.07,cloth);
    f.add(new THREE.BoxGeometry(t-.014,.646,.149).rotateX(-.157),x,.754,-.14,cloth);
    for(const s of both) {
      const cushion=new THREE.SphereGeometry(.5,6,4).scale(t*.52,.614,.203).rotateX(-.168);
      f.add(cushion,x+s*t*.241,.759,-.084,cloth);
    }
  }
  for(const s of both) {
    f.box((width/2-.032)*s,.529,.042,.098,.332,.662,cloth);
    f.box((width/2-.032)*s,.696,.042,.108,.034,.641,m.plum);
  }
}

export function highStool(k:Room,f:Frame) {
  const {g,m}=k;
  for (const s of both) {
    for(const t of both)g.beam(f.at(s*.23,.003,t*.217),f.at(s*.184,.734,t*.18),.024,m.steel);
    f.box(s*.211,.279,0,.027,.026,.406,m.steel);
    f.box(0,.278,s*.202,.422,.027,.033,m.steel);
    g.beam(f.at(s*.18,.73,.174),f.at(s*.181,1.284,.223),.024,m.steel);
    g.beam(f.at(.176*s,1.007,.207),f.at(0,1.248,.239),.024,m.bronze);
    g.beam(f.at(.176*s,1.007,.207),f.at(0,.795,.181),.024,m.bronze);
  }
  f.add(new THREE.CylinderGeometry(.23,.242,.103,9).scale(1.024,1,.971),0,.775,-.013,m.teal);
  f.box(0,1.289,.22,.417,.047,.057,m.steel);
  f.box(0,1.148,.228,.379,.091,.053,m.teal);
}
