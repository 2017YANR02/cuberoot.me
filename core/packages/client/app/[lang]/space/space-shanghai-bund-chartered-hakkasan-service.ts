import * as THREE from 'three';
import { both, pi, seq, type Frame, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';
import type { Vec3 } from './space-state';

export function votive(k:Room,[x,y,z]:Vec3) {
  const {cone,disc,bounce,m}=k;
  cone([x,y+.047,z],.045,.094,m.red,.054,8,true);
  disc([x,y+.084,z],.048,m.amberGlow,8);
  cone([x,y+.108,z],.011,.045,m.lamp,.003,5);
  bounce(x,y+.139,z,.132);
}

export function goblet(k:Room,[x,y,z]:Vec3,coupe=false) {
  const {disc,spin,cone,m}=k;
  disc([x,y+.002,z],.04,m.steel,8);
  cone([x,y+.046,z],.005,.09,m.steel,.004,5,true);
  if(coupe) {
    spin([x,y,z],[[.004,.088],[.056,.134],[.061,.166]],m.crystal,9);
    disc([x,y+.153,z],.058,m.amber,9);
    k.add(new THREE.CircleGeometry(.024,8).rotateY(-.2),[x+.051,y+.167,z+.018],m.red);
  } else {
    spin([x,y,z],[[.004,.089],[.042,.12],[.034,.203]],m.crystal,7);
  }
}

// Approach each place from outside the table, looking in along -Z.
// The plate, standing napkin and chopsticks share the same place axis.
export function setting(k:Room,f:Frame,r:number,top:number,tea=false) {
  const {spin,disc,m,cone}=k;
  const at=(x:number,y:number,z:number)=>f.at(x,top+y,r-z);
  spin(at(0,0,.18),[[.139,.021],[.093,.004]],m.china,10);
  disc(at(0,.004,.18),.094,m.china,10);
  f.add(new THREE.PlaneGeometry(.135,.209).rotateX(-pi/2),0,top+.023,r-.18,m.napkin);
  f.add(new THREE.PlaneGeometry(.135,.024).rotateX(-pi/2),0,top+.024,r-.144,m.blue);
  for(const s of both) {
    const fold=new THREE.PlaneGeometry(.105,.172).rotateX(-pi/2+s*.893);
    f.add(fold,0,top+.091,r-.182+s*.054,m.napkin);
    const stick=new THREE.CylinderGeometry(.004,.002,.234,4,1,true).rotateX(pi/2-.038);
    f.add(stick,.168+s*.009,top+.015,r-.165,m.lacquer);
  }
  f.box(.168,top+.01,r-.232,.049,.013,.021,m.gold);
  goblet(k,at(-.153,0,.273));
  if(tea) {
    const p=at(.144,0,.337);
    cone([p[0],p[1]+.034,p[2]],.032,.066,m.china,.045,9,true);
    disc([p[0],p[1]+.058,p[2]],.043,m.amber,9);
    f.add(new THREE.CylinderGeometry(.029,.029,.012,7).scale(1,1,1.57),-.166,top+.011,r-.136,m.china);
    f.add(new THREE.BoxGeometry(.024,.016,.117).rotateX(-.06),-.166,top+.018,r-.072,m.china);
  }
}

export function teapot(k:Room,f:Frame,y:number) {
  const {m,spin,cone}=k;
  spin(f.at(0,y,0),[[.063,.003],[.102,.041],[.107,.091],[.079,.132],[.064,.135]],m.china,14);
  cone(f.at(0,y+.142,0),.072,.021,m.mint,.035,13);
  cone(f.at(0,y+.166,0),.016,.026,m.gold,.014,9);
  f.add(new THREE.TorusGeometry(.063,.011,5,12,pi).rotateZ(pi/2),-.096,y+.076,0,m.china);
  f.add(new THREE.CylinderGeometry(.017,.038,.142,8,1,true).rotateZ(-.777),.131,y+.107,0,m.china);
}

export function basket(k:Room,[x,y,z]:Vec3,kind:number) {
  const {disc,m,cone,add}=k;
  cone([x,y+.038,z],.145,.076,m.bamboo,.147,17,true);
  disc([x,y+.051,z],.147,m.bamboo,17);
  for(const h of [.012,.069])cone([x,y+h,z],.149,.011,m.plum,.149,16,true);
  for(const i of seq(3)) {
    const a=2*pi*i/3+kind*.277;
    const u=x+.071*Math.sin(a),v=z+.071*Math.cos(a);
    const dumpling=new THREE.SphereGeometry(.049,8,4).scale(1.025,.801,.763).rotateY(a);
    add(dumpling,[u,y+.082,v],kind===1?m.mint:m.china);
    if(kind===0) {
      for(const j of [-1,0,1]) {
        const pleat=new THREE.SphereGeometry(.011,5,3).scale(.731,.922,1.491).rotateY(a);
        add(pleat,[u+.016*j*Math.cos(a),y+.117,v-.016*j*Math.sin(a)],m.china);
      }
    } else add(new THREE.OctahedronGeometry(.012),[u,y+.122,v],kind===1?m.amber:m.red);
  }
}

// Pink orchids appear both as single sprays and as larger arrangements in
// the private room. Use thin stalks and domed petals, never billboarded.
export function flowers(k:Room,[x,y,z]:Vec3,large=false) {
  const {m,spin,g,add}=k,scale=large?1.83:1;
  spin([x,y,z],[[.038*scale,.003],[.064*scale,.093*scale],[.027*scale,.165*scale]],m.blue,9);
  for(const i of seq(large?7:3)) {
    const a=i*2.4,d=scale*(.126-.032*(i%3)),h=scale*(.347+.034*(i%4));
    const u=x+d*Math.sin(a),v=z+d*Math.cos(a);
    g.beam([x,y+.098*scale,z],[u,y+h,v],.006*scale,m.leaf);
    const leaf=new THREE.OctahedronGeometry(.045*scale).scale(.59,1.743,.19).rotateX(.84).rotateY(a);
    add(leaf,[x+.072*scale*Math.sin(a),y+.204*scale,z+.072*scale*Math.cos(a)],m.leaf);
    for(const j of seq(5)) {
      const t=.438*j*pi,r=.024*scale;
      const petal=new THREE.OctahedronGeometry(r).scale(.941,.416,1.445).rotateX(-.34).rotateY(t);
      add(petal,[u+r*Math.sin(t),y+h+.008*scale,v+r*Math.cos(t)],i%4===3?m.china:m.red);
    }
    add(new THREE.OctahedronGeometry(.013*scale),[u,y+h+.014*scale,v],m.amberGlow);
  }
}

export function plant(k:Room,x:number,z:number) {
  const {m,cone,disc,grid,g}=k;
  cone([x,.248,z],.172,.495,m.lacquer,.237,12);
  cone([x,.473,z],.243,.038,m.bronze,.241,12,true);
  disc([x,.499,z],.236,m.plum);
  for(const i of seq(15)) {
    const a=2.399*i,w=.075+.011*(i%3),h=.95+.174*(i%6);
    const d=.579-.064*(i%5),u=Math.sin(a),v=Math.cos(a);
    g.beam([x,.373,z],[x+.429*d*u,h-.084,z+.429*d*v],.014,m.leaf);
    for(const s of both)grid(2,3,(b,j)=>{
      const t=j/3,r=d*(.39+.61*t),wide=w*(b-1)*(.11+.89*Math.sin(t*pi));
      return [x+u*r+wide*v,h-.14+.491*Math.sin(t*1.933)-.086*t-.043*Math.abs(b-1)+s*.003,z+v*r-wide*u];
    },i%5===0?m.teal:m.leaf,s<0);
  }
}
