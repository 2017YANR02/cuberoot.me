import { CylinderGeometry } from 'three';

import { localFace } from './space-shanghai-block';
import { pi, sides, type Kit, type Paint } from './space-shanghai-rui-yuan-kit';

// Small furniture faces its local +Z. Table and chair feet touch the
// finished floor rather than the bottom of the structural slab.
export function chair(k: Kit, x: number, y: number, z: number, angle: number, fabric: Paint, arms = false) {
  const { box,m,beam } = k;
  const at = localFace(x,z,angle);
  const w = arms ? .707 : .498;
  const d = arms ? .634 : .471;
  const h = arms ? .429 : .449;
  const r = w/2-.057;
  for (const s of sides) {
    for (const t of sides) {
      beam(m.wood, at(s*r,y+.005,t*d*.432),at(s*r*.92,y+h-.066,t*d*.36),.04,.042);
    }
    if (arms) {
      beam(m.brass,at(s*r,y+.35,.19),at(s*r,y+.644,.255),.032,.039,6);
      beam(m.brass,at(s*r,y+.64,.255),at(s*r,y+.656,-.251),.036,.045,6);
      beam(fabric,at(s*r,y+.66,.186),at(s*r,y+.673,-.21),.061,.058);
    }
  }
  box(fabric,x,y+h-.059,z,w,.139,d,.039,angle);
  box(fabric,...at(0,y+.632,-d*.48),w-.014,.546,.094,arms?.043:0,angle,-.127);
}

export function plant(k: Kit, x: number, y: number, z: number, h: number, pot: Paint) {
  const { m,batch,disc,beam } = k;
  disc(pot,x,y+.132*h,z,.126*h,.26*h,.095*h,10);
  disc(m.dark,x,y+.266*h,z,.113*h,.017*h,.113*h,10);
  for (let j=0;j<5;j++) {
    const t=2.39996*j;
    const a=x+.168*h*Math.cos(t), b=z+.168*h*Math.sin(t), v=y+(.96-j*.084)*h;
    beam(m.wood,[x,y+.26*h,z],[a,v,b],h*.012);
    for(let i=0;i<10;i++) {
      const u=t+i*2.39996, f=.52+i*.051;
      const l=.176*h*Math.cos(u), d=.176*h*Math.sin(u);
      const px=x+(a-x)*f, pz=z+(b-z)*f, py=v-(v-y)*.613*(1-f);
      const leaf=batch((i+j)%4===0?m.lawn:m.hedge);
      const p=[px,py,pz] as [number,number,number];
      const q=[px+l,py+.013*h,pz+d] as [number,number,number];
      const c=[px+.54*l,py+.065*h,pz+.54*d] as [number,number,number];
      for (const s of sides) {
        const edge=[c[0]-s*d*.255,c[1]-.029*h,c[2]+s*l*.255] as [number,number,number];
        if(s>0) { leaf.triangle(p,edge,c); leaf.triangle(c,edge,q); }
        else { leaf.triangle(p,c,edge); leaf.triangle(c,q,edge); }
      }
    }
  }
}

export function lamp(k: Kit, x: number, y: number, z: number, scale = 1) {
  const { m,disc }=k;
  disc(m.dark,x,y+.021*scale,z,.144*scale,.041*scale);
  disc(m.brass,x,y+.236*scale,z,.023*scale,.404*scale,.037*scale,8);
  for(let i=0;i<4;i++) disc(m.brass,x,y+(.103+i*.069)*scale,z,.042*scale,.012*scale,.039*scale,10);
  disc(m.lamp,x,y+.492*scale,z,.132*scale,.227*scale,.168*scale,16);
}

export function book(k: Kit, x: number, y: number, z: number, mat: Paint, turn=0) {
  const at=localFace(x,z,turn);
  k.box(k.m.linen,x,y+.018,z,.185,.027,.264,0,turn);
  for(const h of [.002,.034]) k.box(mat,x,y+h,z,.197,.004,.271,0,turn);
  k.box(mat,...at(-.094,y+.018),.008,.03,.266,0,turn);
  k.box(k.m.brass,...at(0,y+.0367,-.055),.126,.002,.012,0,turn);
}

export function trolley(k: Kit, x: number, y: number, z: number, angle: number) {
  const { m,box,disc,beam }=k;
  const at=localFace(x,z,angle);
  box(m.brass,x,y+.163,z,1.034,.062,.637,.03,angle);
  box(m.red,x,y+.211,z,.981,.05,.58,.021,angle);
  for (const s of sides) {
    for (const t of sides) {
      const p=at(s*.409,y+.074,t*.237);
      k.g.add(new CylinderGeometry(.072,.072,.038,10).rotateZ(pi/2).rotateY(-angle),m.dark,p);
      beam(m.brass,at(s*.463,y+.17,t*.232),at(s*.463,y+.5,0),.032,.032,6);
    }
    beam(m.brass,at(s*.463,y+.184,0),at(s*.463,y+1.382,0),.043,.043,8);
  }
  k.batch(m.brass).chain(Array.from({length:13},(_,i)=>at(.463*Math.cos(pi*i/12),y+1.382+.407*Math.sin(pi*i/12))),.044,8);
  beam(m.brass,at(-.309,y+1.68,0),at(.309,y+1.68,0),.031,.031,6);
  disc(m.brass,x,y+1.81,z,.024,.089);
  k.oval(m.brass,x,y+1.9,z,.051,.053,.051,8);
}
