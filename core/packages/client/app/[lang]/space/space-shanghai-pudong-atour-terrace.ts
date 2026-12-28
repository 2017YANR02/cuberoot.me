import * as THREE from 'three';
import { localFace, roundedPlan } from './space-shanghai-block';
import { garden, guestX, guestZ, room, roomWidth, type Hotel, type Fittings } from './space-shanghai-pudong-atour-kit';

function pool(k:Fittings) {
  const {m,extrude,add}=k;
  // The garden room gallery shows a small inflatable paddling pool on
  // the broader patio. Three separate air chambers and an open inner tub.
  const x=1.148,z=2.432;
  const profile=roundedPlan(localFace(x,z,0),.671,1.106,6.85,36);
  const path=new THREE.CatmullRomCurve3(profile.map(([u,v])=>new THREE.Vector3(u,0,v)),true);
  for(let i=0;i<3;i++) {
    add(m.sage,new THREE.TubeGeometry(path,48,.105,7,true),0,.162+.186*i,0);
  }
  for(const y of [.061,.626]) {
    add(m.pane,new THREE.TubeGeometry(path,48,.044,6,true),0,y,0);
  }
  const inside=roundedPlan(localFace(x,z,0),.591,1.026,6.84,32);
  const rim=new THREE.CatmullRomCurve3(inside.map(([u,v])=>new THREE.Vector3(u,0,v)),true);
  add(m.linen,new THREE.TubeGeometry(rim,44,.063,6,true),0,.571,0);
  extrude(m.tile,inside,.004,.061);
  // A shallow, quiet water surface under the white lip. It shares the
  // fixed clear glazing and introduces no independent reflection pass.
  const water=roundedPlan(localFace(x,z,0),.576,1.014,6.61,32);
  extrude(m.glass,water,.292,.019);
}

function chair(k:Fittings) {
  const {m,disc,rod,add}=k;
  const x=3.264,z=1.586;
  disc(m.midnight,.256,.064,x,.449,z,16);
  for(const s of [-1,1]) for(const t of [-1,1]) {
    rod(m.frame,[x+s*.204,.007,z+.204*t],[x+s*.159,.446,z+.159*t],.025,true);
  }
  // Woven fan of rods opening from the front edge to the back.
  const rails:THREE.Vector3[]=[];
  for(let i=0;i<=22;i++) {
    const angle=-1.395+i*3.33/22;
    const c=Math.cos(angle),s=Math.sin(angle);
    const y=.653+.191*Math.cos((i-11)*.133);
    const u=x+.318*c,v=z-.314*s;
    rod(m.frame,[x+.222*c,.469,z-.222*s],[u,y,v],.012);
    rails.push(new THREE.Vector3(u,y,v));
  }
  add(m.midnight,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rails),24,.022,5),0,0,0);
}

export function terrace(h:Hotel) {
  const k=room(h,guestX,garden+.025,guestZ),{m,add,box,rod,orb,disc}=k;
  const w=roomWidth,d=4.102;
  box(m.path,w,.025,d,w*.5,-.0125,d*.5);
  for(let i=0;i<=6;i++) box(m.stone,.006,.004,d-.086,w*i/6,.0005,d/2);
  for(let i=1;i<=5;i++) box(m.stone,w-.087,.003,.006,w*.5,.0004,d*i/6);
  box(m.stucco,.148,2.198,d,w-.073,1.09,d/2);
  box(m.frame,.159,.029,d+.008,w-.073,2.193,d/2);
  for(let j=1;j<4;j++) box(m.path,.012,.014,d-.093,w-.149,j*.559,d/2);
  for(const side of [0,1]) {
    const length=side ? d:w;
    const f=side ? room(h,guestX+.093,garden+.025,guestZ+d/2,Math.PI/2):
      room(h,guestX+w/2,garden+.025,guestZ+d-.093);
    f.box(m.stone,length,.348,.204,0,.171,0);
    f.box(m.wall,length+.018,.049,.224,0,.363,0);
    for(let j=0;j<23;j++) f.box(m.wall,.033,1.672,.046,(j-11)*(length-.202)/22,1.201,0);
    f.box(m.wall,length,.051,.057,0,2.041,0);
    f.box(m.warm,length-.104,.019,.031,0,.394,.029);
  }
  // Planter along the northern and western edges, with staggered stems.
  box(m.stucco,.205,.342,d-.239,.299,.173,d/2);
  box(m.stucco,w-.57,.334,.242,w/2+.103,.169,d-.321);
  for(let j=0;j<24;j++) {
    const x=j<12?.292:.546+(j-12)*.264;
    const z=j<12?.268+j*.309:d-.308;
    const height=.777+.661*Math.sin(1.76*j+.163)**2;
    rod(m.twig,[x,.338,z],[x,height,z],.017);
    for(let l=0;l<3;l++) {
      const a=1.713*j+2.44*l;
      for(let side=0;side<3;side++) {
        const t=a+side*2.094;
        const leaf=new THREE.ConeGeometry(.058,.227,3).scale(.819,1,.434).rotateZ(-.659).rotateY(-t);
        add((j+l+side)%4?m.leaf:m.sage,leaf,x+.054*Math.cos(t),height-.116*l+.024,z+.054*Math.sin(t));
      }
    }
  }
  pool(k);
  chair(k);
  k.table(2.99,0,2.529,.366,m.midnight);
  k.flowers(3.074,.733,2.628,1.07);
  disc(m.tile,.131,.028,2.881,.747,2.425);
  for(let j=0;j<5;j++) orb(j===1?m.sage:m.citrus,.046,.045,.045,2.883+.075*Math.cos(j*1.256),.8,2.426+.069*Math.sin(j*1.256));
  // Lower, framed planted screens continue along the setback roof.
  for(let j=0;j<5;j++) {
    const f=room(h,guestX+w+2.048+j*4.16,garden,guestZ);
    f.box(m.stucco,4.151,.529,.328,0,.264,2.862);
    f.box(m.stucco,.122,1.866,2.911,2.021,.93,1.455);
    f.box(m.wall,4.13,.041,.054,0,1.873,2.871);
    f.box(m.warm,4.087,.025,.028,0,.516,3.032);
    for(let i=0;i<23;i++) f.box(m.wall,.026,1.338,.041,(i-11)*.181,1.195,2.871);
    for(let i=0;i<6;i++) f.orb((j+i)%3?m.leaf:m.sage,.382,.346+.159*Math.sin(i*6.91),.185,i*.679-1.696,.738,2.881);
  }
}

