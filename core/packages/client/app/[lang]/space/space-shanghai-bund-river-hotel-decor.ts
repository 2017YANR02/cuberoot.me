import * as THREE from 'three';
import { localFace, onFace, planPoint, type Face } from './space-shanghai-block';
import { pair, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import type { Vec3 } from './space-state';

export function turn(f: Face,x: number,z: number,angle: number) {
  const p=planPoint(f,x,z),q=planPoint(f,x+1,z);
  return localFace(...p,Math.atan2(q[1]-p[1],q[0]-p[0])+angle);
}

export function flower(k: RiverHotel,f: Face,[x,y,z]: Vec3,r: number,red=false) {
  const {m,globe,disc,g}=k;
  disc(f(x,y+r*.595,z),r*.491,r*1.19,m.gold,10,.704*r);
  globe(f(x,y+r*.716,z),r*.719,m.fern,[1,.708,1]);
  for (let i=0;i<7;i++) {
    const a=i*2.398;
    const u=x+r*Math.cos(a)*(i%2?1:.62),v=z+r*Math.sin(a)*(i%2?1:.62),h=y+r*(2.03+.173*(i%3));
    g.beam(f(x,y+r*.942,z),f(u,h,v),r*.036,m.fern);
    const shape=new THREE.IcosahedronGeometry(r*.48,0).scale(.417,1,.273).rotateZ(a).rotateY(a);
    g.add(shape,m.fern,f(.36*x+.64*u,y+r*1.66,.36*z+.64*v));
    globe(f(u,h,v),r*(i%3?.329:.4),red?m.red:m.silk,[1,.833,1]);
  }
}

export function chair(k: RiverHotel,f: Face,y: number,restaurant=false) {
  const {m,g,box}=k;
  const cover=restaurant?m.nero:m.teal;
  const sides=restaurant?.244:.215, h=restaurant?.873:.927;
  box(f,[sides*2+.037,.103,.456],[0,y+.436,0],cover);
  for(const d of pair) {
    g.beam(f(d*sides,y+.003,-.203),f(d*(sides-.045),y+.428,-.164),.032,m.wood,.034);
    g.beam(f(d*sides,y+.003,.196),f(d*(sides-.011),y+h,.236),.033,m.wood,.036);
    if (!restaurant) {
      box(f,[.038,.044,.411],[d*sides,y+.639,.049],m.wood);
      box(f,[.027,.185,.027],[d*sides,y+.541,-.118],m.gold);
    }
  }
  if (!restaurant) box(f,[.352,.044,.497],[0,y+.369,0],m.wood);
  const back = new THREE.BoxGeometry(sides*2,.388,.062,3,1,1);
  const p=back.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),v=x/sides;
    const sag=restaurant?-.049:.061;
    p.setXYZ(i,x,p.getY(i)+sag*v*v,p.getZ(i)-v*v*.047);
  }
  onFace(g,f,back.rotateX(.11).translate(0,y+.718,.269),cover);
  k.shadow(f(0,y,0),.415,.412);
}

// Low-relief colour studies for the two lobby paintings and lift lobby.
// Flat panels retain the framing and palette without importing photographs.
export function painting(k: RiverHotel, f: Face, [x,y,z]: Vec3, w: number, h: number, warm=false) {
  const {g,m,box,flat}=k;
  box(f,[w+.079,h+.079,.076],[x,y,z],m.wood);
  box(f,[w,h,.032],[x,y,z+.043],m.gold);
  flat(f,w-.057,h-.066,[x,y,z+.063],m.ivory);
  flat(f,w*.87,h*.898,[x,y,z+.071],warm?m.red:m.blue);
  const hues=warm?[m.teak,m.wood,m.red,m.gold,m.nero,m.silk]:[m.teal,m.nero,m.silver,m.wood,m.gold,m.silk];
  const [u,,v]=f(x,y,z), seed=.618*u+v*.477;
  for(let j=0;j<29;j++){
    const a=j*2.392+seed+.184*Math.sin(j*seed), r=.308*Math.sqrt((j+.08)/29);
    const dx=Math.cos(a)*w*r, dy=Math.sin(a)*h*r;
    const shape=new THREE.CircleGeometry(.117,6);
    onFace(g,f,shape.scale(w*(.49+.113*(j%4)),h*(.29+.098*(j%3)),1)
      .rotateZ(1.18*Math.sin(a*2)).translate(x+dx,y+dy,z+.075+.0006*j),hues[j%6]);
  }
}

export function branches(k: RiverHotel, [x,y,z]: Vec3, height: number) {
  const {m,g,disc}=k;
  disc([x,y+.176,z],.118,.352,m.nero,12,.162);
  for(let i=0;i<5;i++) {
    const a=i*2.437,dx=height*.361*Math.cos(a),dz=.232*Math.sin(a);
    const elbow:Vec3=[x+.52*dx,y+.502*height,z+.59*dz];
    const tip:Vec3=[x+dx,y+height*(.80+.052*i),z+dz];
    g.beam([x,y+.262,z],elbow,.011,m.teak);
    g.beam(elbow,tip,.007,m.wood);
    const fork:Vec3=[x+dx*.3,y+height*.862,z+dz*1.427];
    g.beam(elbow,fork,.006,m.teak);
    // Narrow leaves follow a drooping spray, with a separate pair on
    // each of the upper shoots. Keep the bare tips above the foliage.
    for(let j=0;j<8;j++) {
      const upper=j>4, start=upper?fork:elbow;
      const tilt=upper?.878+j*.072:1.337+.276*j;
      const yaw=j*2.394+a;
      const size=(upper?.098:.157)*(.927+.143*Math.cos(i+2*j));
      const leaf=new THREE.OctahedronGeometry(1).scale(.279*size,size,.065*size)
        .translate(0,.887*size,0).rotateZ(tilt).rotateY(yaw);
      g.add(leaf,m.fern,start);
    }
  }
}

export function shade(k: RiverHotel,at: Vec3,h: number) {
  const {m,disc,light}=k;
  const [x,y,z]=at;
  disc([x,y+.021,z],.136,.042,m.gold);
  disc([x,y+h/2,z],.019,h,m.gold,8);
  disc([x,y+h-.064,z],.211,.298,m.silk,16,.163);
  disc([x,y+h-.19,z],.195,.045,m.bulb,16);
  disc([x,y+h+.12,z],.044,.064,m.gold,8);
  light([x,y+h-.19,z]);
}

export function pendant(k: RiverHotel,[x,y,z]: Vec3,drop: number,r=.312) {
  const {m,disc,light}=k;
  disc([x,y-drop/2,z],.012,drop,m.gold,6);
  disc([x,y-drop,z],r,.152,m.bulb,18);
  disc([x,y-drop+.094,z],r+.01,.035,m.gold,18);
  disc([x,y-drop-.098,z],r*.755,.047,m.wood,16);
  disc([x,y-drop-.127,z],r*.627,.034,m.bulb,16);
  light([x,y-drop-.173,z]);
}

export function loungeSeat(k: RiverHotel, f: Face, y: number, w: number, mat=k.m.silk) {
  const {m,g,round}=k;
  round(f,[w,.186,.796],[0,y+.399,0],mat,.069);
  round(f,[w,.628,.144],[0,y+.663,.341],mat,.044,.134);
  for(const d of pair) {
    for(const v of pair) g.beam(f(d*(w/2-.075),y,.321*v),f(d*(w/2-.124),y+.367,v*.253),.043,m.wood);
    g.beam(f(d*(w/2-.022),y+.623,-.237),f(d*(w/2-.022),y+.667,.314),.045,m.teak,.064);
    g.beam(f(d*(w/2-.022),y+.356,-.162),f(d*(w/2-.022),y+.629,-.198),.045,m.teak);
  }
  k.shadow(f(0,y,0),w*.624,.53);
}

