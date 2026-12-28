import * as THREE from 'three';
import { move, pair, seq } from './space-bund-indochine-kit';
import type { Face, Point } from './space-shanghai-block';
import { ribbon } from './space-shanghai-block';
import type { Gallery } from './space-shanghai-bund-29-gallery-kit';

function planter(k:Gallery,f:Face,large:boolean,seed:number) {
  const {m,g,profile,place}=k;
  const h=large?.592:.449, r=large?.261:.183;
  const base:Point[]=[[.62,0],[.68,.038],[.672,.086]];
  for(const j of seq(7)) {
    const y=.099+j*.117,a=.68+j*.042;
    base.push([a,y],[a+.05,y+.047],[a+.049,y+.088]);
  }
  base.push([1,.945],[.994,1],[.902,.987],[.865,.893]);
  profile(f,base.map(([u,y])=>[r*u,h*y]),[0,0,0],m.leather,16);
  place(f,new THREE.CircleGeometry(r*.87,16).rotateX(-Math.PI/2),[0,.912*h,0],m.dark);
  const count=large?11:21;
  for(const i of seq(count)) {
    const a=i*2.39996+seed,t=i/count,spread=large?.21+.451*t:.19+.321*t;
    const l=large?2.16-1.218*t:1.089-.717*t;
    const w=large?.176-.039*t:.033+.011*t;
    const leaf=move(f,0,0,a);
    const path=(u:number)=>{
      const x=.041*Math.sin(a+u*2.32),y=.9*h+l*u;
      const z=spread*(.13+.87*u*u);
      return [x,y-(large?.186:.541)*t*u*u*u,z];
    };
    const [x,y,z]=path(.392);
    const [u,v,d]=path(0);
    k.beam(leaf,[u,v,d],[x,y,z],large?.014:.008,m.green);
    const row=(offset:number)=>seq(7).map(j=>{
      const q=.392+.608*j/6;
      const [x,y,z]=path(q);
      const width=(.048+Math.sin(Math.PI*j/6)**(large?.65:.85))*w;
      return leaf(x+offset*width,y+offset*.135*width,z-Math.abs(offset)*width*(.32+.18*Math.cos(a)));
    });
    const centre=row(0);
    for(const sign of pair) {
      const outer=row(sign);
      ribbon(g,sign>0?outer:centre,sign>0?centre:outer,(i+seed)%4<1.161?m.jade:m.green);
    }
  }
}

export function greenery(k:Gallery,f:Face) {
  // Distinct upright leaves at the reception end and thin cascading
  // leaves along the north aisle in the view towards the west doors.
  for(const [i,[x,d]] of [[3.562,20.689],[-3.64,12.123],[-3.665,25.236],
    [-3.58,29.779],[3.465,30.841]].entries()) {
    planter(k,move(f,x,d),i===0 || i===4,i*.61+.123);
  }
}

export function flowers(k:Gallery,f:Face,y:number,hand:number) {
  const {m,g,profile,place,beam}=k;
  profile(f,[[.086,0],[.117,.018],[.129,.073],[.126,.166],[.11,.204],
    [.113,.223],[.094,.225],[.086,.197]],[0,y,0],m.white,16);
  place(f,new THREE.CircleGeometry(.092,12).rotateX(-Math.PI/2),[0,y+.201,0],m.green);
  for(const j of seq(3)) {
    const x=hand*(j-1)*.091,z=j===1?.067:-.009,h=.239+(j===1?.032:0);
    beam(f,[0,y+.179,0],[x,y+h,z],.009,m.green);
    k.oval(f,x,y+h+.017,z,.078,.052,.072,m.jade,7);
    for(const i of seq(14)) {
      const a=i*2.39996+j, b=Math.sqrt((i+.14)/14);
      const u=x+.084*b*Math.cos(a),v=z+.081*b*Math.sin(a);
      const t=y+h+.064*(1-b*b);
      const mat=j===2?(i%3?m.jade:m.petal):i%5===4?m.white:m.petal;
      place(f,new THREE.IcosahedronGeometry(.029).scale(1.08,.91,.99).rotateY(a),[u,t,v],mat);
    }
  }
  for(const sign of pair) {
    const stem=move(f,0,0,hand*.47+sign*1.47);
    const h=y+.406+.012*sign;
    beam(stem,[0,y+.207,0],[0,h,.101],.005,m.green,true);
    for(const j of seq(4)) {
      const petal=move(stem,0,.101,j*Math.PI/2+.447);
      const axis=(s:number)=>[petal(.003*s,h,0),petal(.021*s,h+.042,.023),
        petal(.02*s,h+.071,.061),petal(.001*s,h+.077,.097)];
      const a=axis(1),b=axis(-1);
      ribbon(g,a,b,m.shade);
    }
    k.oval(stem,0,h+.033,.099,.009,.037,.011,m.petal,6);
  }
}
