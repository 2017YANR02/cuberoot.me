import * as THREE from 'three';
import { onFace, planPoint, wall, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, door, frame, grade, level, oblong, pi, run, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';
import { monogram } from './space-shanghai-qiantan-waldorf-decks';
import { fittings } from './space-shanghai-qiantan-waldorf-fitout';
import { podium } from './space-shanghai-qiantan-waldorf-podium';

function structure(k: Waldorf) {
  const {north,m,g,plate}=k;
  const top=level(3)-.54, a=frame(north,0,grade,0);
  const {drum,rod,oval,box}=fittings(k,a);
  // Seven forked supports in two rows. Shear their circular sections so
  // the bearings actually meet the flat transfer slab along a level line.
  const post=(x:number,z:number)=>{
    const fork=2.61, height=top-grade-fork;
    drum(m.ivory,[x,fork/2,z],.773,fork,.593,16,.824);
    drum(m.sill,[x,.122,z],.627,.248,.632,16,.849);
    for(const d of both) {
      const dx=2.745*d;
      const branch=new THREE.CylinderGeometry(.655,.536,height+.1,14).scale(1,1,.887);
      const p=branch.getAttribute('position');
      for (let j=0;j<p.count;j++) {
        const t=p.getY(j)/height+.5;
        p.setX(j,p.getX(j)+dx*(.071+.929*t));
      }
      onFace(g,a,branch.translate(x,fork+height/2,z),m.ivory);
      drum(m.sill,[x+dx,top-grade-.058,z],.788,.123,.737,16,.91);
    }
  };
  for(const x of [24.4,40.6,56.8,73]) post(x,3.16);
  for(const x of [22.4,50,65.8]) post(x,11.22);
  for(let i=0;i<6;i++) {
    const z=1.38+i*2.54;
    box(m.bronze,[47.68,top-grade-.011,z],[48.2,.036,.042]);
    for(let j=0;j<10;j++) {
      const x=25.84+j*4.8;
      if ((i+j)%2===1) drum(m.opal,[x,top-grade-.032,z],.121,.046,.121,8);
    }
  }
  // Planted traffic island, polished black water table and a single
  // multi-stem tree centred on the circular end of the drive.
  const island=oblong(a,53.16,3.16,31.46,5.54,2.7);
  plate(m.bronze,island,grade+.246,.246);
  plate(m.leaves,oblong(a,55.65,3.16,25.59,5.22,2.5),grade+.653,.428);
  drum(m.bronze,[40.6,.357,3.16],2.612,.22,2.557,27);
  drum(m.water,[40.6,.463,3.16],2.554,.042,2.55,27);
  for(let j=0;j<16;j++){
    const x=44.92+j*1.4,z=3.16+1.14*Math.sin(j*1.52);
    oval(j%3?m.leaves:m.lime,[x,.687,z],[1.134,.59+.18*Math.sin(j),1.14],7);
  }
  for(const x of [26.2,45.29,62.22]){
    const z=3.02,h=x===26.2?3.37:2.43;
    drum(m.bronze,[x,.231,z],.947,.464,1,12);
    rod(m.timber,[x,.391,z],[x+.21,h,z+.12],.16,true);
    for(let j=0;j<6;j++) {
      const b=2.418*j,v=1.526-.083*j;
      const tip:Vec3=[x+Math.cos(b)*v,h+1.112+.255*j,z+Math.sin(b)*v];
      rod(m.timber,[x+.16,h-.33,z+.087],tip,.073);
      oval(j%2===0?m.leaves:m.lime,tip,[1.377,.81,1.27],8);
    }
  }
}

function gardenGate(k:Waldorf, f:Face) {
  const {g,m}=k;
  const {box,drum,lamp}=fittings(k,f);
  // Stone wings narrow from the drop-off into the sheltered garden.
  for(const side of both) {
    const a=run(11,t=>planPoint(f,side*(3.44+3.73*(1-Math.cos(t*pi/2))),3.35+3.62*Math.sin(t*pi/2)));
    const b=run(11,t=>planPoint(f,side*(4.01+3.25*(1-Math.cos(t*pi/2))),3.35+3.23*Math.sin(t*pi/2)));
    k.plate(m.hull,[...a,...b.slice().reverse()],grade+4.48,4.484);
    for(let i=0;i<11;i++){
      const [x,z]=a[i];
      g.beam([x,grade+.244,z],[x,grade+4.067,z],.019,m.sill);
    }
    const x=side*3.356;
    drum(m.bronze,[x,2.17,3.2],.323,4.34,.323,16);
    lamp(x,1.93,3.542,.984,.095);
    box(m.bronze,[side*7.452,2.23,6.77],[.478,4.46,.59]);
    box(m.gold,[side*7.451,2.27,7.07],[.12,3.32,.04]);
    const joint=run(11,t=>planPoint(f,side*(7.17-3.742*Math.cos(t*pi/2)),3.35+3.632*Math.sin(t*pi/2)));
    if (side>0) joint.reverse();
    for(let i=0;i<6;i++) {
      const y=grade+.622+i*.626;
      wall(g,joint,y,y+.014,m.sill,undefined,false);
    }
  }
  k.plate(m.hull,oblong(f,0,4.792,15.32,4.68,.697,5),grade+4.585,.379);
  box(m.gold,[0,4.193,4.891],[7.038,.064,3.85]);
  box(m.line,[0,4.157,6.735],[6.834,.029,.051]);
  box(m.line,[0,4.151,3.028],[6.837,.03,.051]);
  for(const side of both) {
    const x=side*9.421;
    box(m.leaves,[x,1.29,5.318],[3.625,2.512,2.464]);
    for (let i=0;i<5;i++) {
      const crown=new THREE.IcosahedronGeometry(.609).scale(.91,.587+.121*Math.sin(i),1.193);
      g.add(crown,i%3?m.leaves:m.lime,f(x+(i-2)*.687,2.462,5.704));
    }
    box(m.bronze,[x,.36,6.257],[3.738,.73,.826]);
    box(m.line,[x,.746,6.588],[3.618,.032,.055]);
  }
}

function portal(k:Waldorf, f:Face) {
  const {m,g}=k;
  const {arch,box,doorLeaf,pot,lamp}=fittings(k,f);
  // A pair of projecting shop awnings flank the deeper double door.
  // The outer bronze leaves and the internal glazed screen stand open.
  arch(m.ivory,0,0,.118,4.236,5.218,.82,4.01,3.906,.617);
  for(const side of both) {
    const x=side*3.16;
    arch(m.ivory,x,0,.118,2.078,5.218,.82,1.88,3.906,.611);
    box(m.hull,[side*4.801,2.606,.093],[1.21,5.214,.748]);
    box(m.bronze,[x,3.703,-.265],[2.041,1.325,.182]);
    box(m.bronze,[side*2.105,1.77,-.156],[.319,3.51,.261]);
    doorLeaf(x-.46,0,-.066,.918,3.115,0);
    doorLeaf(x+.46,0,-.066,.918,3.115,0);
    doorLeaf(side*1.455,0,-.066,.832,3.126,0);
    fittings(k,frame(f,side*1.011,0,.437,-side*pi/2)).doorLeaf(0,0,0,.989,3.106,side);
    box(m.bronze,[side*2.103,1.62,.539],[.081,.064,.167]);
    lamp(side*2.103,1.62,.629,.779,.09);
    box(m.linen,[x,3.454,1.069],[1.917,.044,1.36],0,.196);
    box(m.linen,[x,3.196,1.738],[1.918,.28,.036]);
    monogram(k,frame(f,x,3.19,1.762),.132,m.bronze);
    for(const s of both) g.beam(f(x+s*.91,3.66,.415),f(x+s*.91,3.281,1.749),.029,m.bronze);
    pot(side*3.826,0,1.064,1.43);
    pot(side*4.884,0,.872,.92);
  }
  box(m.bronze,[-4.676,1.599,.488],[.593,.257,.052]);
  monogram(k,frame(f,-4.676,1.603,.518),.137,m.gold);
  box(m.bronze,[0,3.859,-.255],[4.011,1.493,.185]);
  box(m.bronze,[0,3.125,-.039],[3.894,.108,.141]);
  box(m.bronze,[0,.016,1.479],[3.96,.032,2.843]);
  // The raised inlay follows the mat, with positive extrusion facing up.
  const mat:Face=(x,y,h=0)=>f(x,.033+h,1.594-y);
  monogram(k,mat,.58,m.gold);
}

export function arrival(k: Waldorf) {
  podium(k);
  structure(k);
  const front=frame(k.north,door,grade,16.2,pi);
  gardenGate(k,front);
  portal(k,front);
}
