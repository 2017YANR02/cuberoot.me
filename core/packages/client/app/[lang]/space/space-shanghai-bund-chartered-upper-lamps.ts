import * as THREE from 'three';
import { both, height, pi, seq, type Room } from './space-shanghai-bund-chartered-upper-kit';
import type { Vec3 } from './space-state';

// The host table has separate wire-hung globes at varying drops. Model the
// silvered equator, cap, individual crystal discs and the lamp behind them.
function globe(k: Room,x: number,z: number,y: number,r: number,phase: number,ceiling=height) {
  const { g,m,disk,cup,add,light }=k;
  disk([x,ceiling-.006,z],.075,m.gilt,8,false);
  g.beam([x,ceiling,z],[x,y+r*.92,z],.009,m.ash);
  cup([x,y+r*.926,z],r*.174,.064,m.gilt,r*.12,8);
  add(new THREE.SphereGeometry(r*.95,9,5),[x,y,z],m.glass);
  add(new THREE.IcosahedronGeometry(r*.418),[x,y,z],m.bulb);
  // Faceted saucers follow the sphere. Thin rings let the reflected
  // colour of the columns show through instead of a glowing white ball.
  for(const band of [-1,0,1]) {
    const radius=r*(band?.757:1),dy=r*.615*band,n=band?6:8;
    cup([x,y+dy,z],radius,.017,m.gilt,radius,n,true);
    for(const i of seq(n)) {
      const a=2*pi*i/n+phase+band*.417;
      const at:Vec3=[x+Math.sin(a)*radius,y+dy,z+Math.cos(a)*radius];
      const mat=(i+band)%3===0?m.opal:m.nickel;
      const disc=new THREE.CircleGeometry(r*.218,6).rotateX(-band*.648);
      add(disc,at,mat,-a);
    }
  }
  light(x,y-r-.073,z,.663);
}

function chandelier(k: Room,x: number,z: number) {
  const { m,disk,g,lathe,cup,add,light }=k;
  const ring=(a: number,r: number,h: number):Vec3=>[x+r*Math.sin(a),h,z+r*Math.cos(a)];
  disk([x,height-.006,z],.345,m.wall,24,false);
  disk([x,height-.013,z],.179,m.gilt,20,false);
  lathe([x,0,z],[[.09,2.261],[.173,2.309],[.252,2.469],[.098,2.567],[.026,2.918],[.102,3.091],[.126,3.239]],m.gilt,12);
  cup([x,2.455,z],.649,.039,m.nickel,.659,24,true);
  cup([x,2.482,z],.666,.018,m.gilt,.669,24,true);
  for (const i of seq(12)) {
    const a=i*pi/6;
    const c=ring(a,.661,2.562);
    g.beam(ring(a,.093,2.505),ring(a,.473,2.317),.021,m.gilt);
    g.beam(ring(a,.468,2.317),ring(a,.661,2.498),.024,m.gilt);
    if(!(i%3))g.beam(ring(a,.071,3.056),ring(a,.66,2.479),.011,m.nickel);
    cup(ring(a,.661,2.513),.034,.071,m.gilt,.07,8);
    cup(c,.043,.103,m.opal,.032,7);
    add(new THREE.OctahedronGeometry(.04).scale(.82,1.91,.82),ring(a,.661,2.675),m.bulb);
    for(const s of both) {
      const angle=a+s*.115;
      g.beam(ring(angle,.656,2.461),ring(angle,.636,2.368),.009,m.nickel);
      const y=2.295+.029*s;
      add(new THREE.OctahedronGeometry(.049).scale(.677,1.752,.809),ring(angle,.637,y),i%2?m.opal:m.glass);
      g.beam(ring(angle,.513,2.357),ring(angle,.115,2.181),.011,m.nickel);
      for(const j of [0,1,2]) {
        const p=ring(angle,.169+.139*j,2.195+j*.063);
        add(new THREE.OctahedronGeometry(.042).scale(1,1.438,.875),p,(i+j)%3?m.glass:m.nickel);
      }
    }
  }
  add(new THREE.OctahedronGeometry(.109).scale(.744,1.225,.744),[x,2.151,z],m.opal);
  light(x,2.003,z,1.621);
}

export function diningLights(k: Room) {
  chandelier(k,0,6.785);
  for(const [x,z,y,r] of [
    [-.188,11.395,2.548,.241],[.219,12.048,2.326,.291],[-.238,12.637,2.505,.276],
    [.146,13.361,2.435,.349],[-.285,14.082,2.608,.183],[.19,14.61,2.277,.278],
    [-.143,15.327,2.503,.337],[.211,16.087,2.613,.232],[-.202,16.772,2.387,.32],
    [.133,17.437,2.529,.227],[-.119,17.982,2.337,.229],
  ]) globe(k,x,z,y,r,z,z===14.61?3.012:height);
  for (const [x,z] of [[-5.25,6.743],[5.25,6.743],[-5.19,11.863],[5.19,11.863],[5.19,16.542]]) {
    globe(k,x,z,2.438,.341,x);
  }
  for(const i of seq(4)) globe(k,11.408+i*.375,7.137+i*3.872,2.413,.32,i);
}
