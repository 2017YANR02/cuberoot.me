import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import { letters, trim, type Finish } from './space-shanghai-swfc-deck-kit';
import { serve } from './space-shanghai-swfc-deck-counter';

// The last SKY94 image on NINJYA8's site is an as-built photo. The
// curtains, lettering, palms and black sill differ from the early renders.
function screen(k: Studio, points: Point[], n: number) {
  const {m}=k;
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  function p(t: number, d: number): Point {
    const v=curve.getPointAt(t),a=curve.getTangentAt(t);
    return [v.x-d*a.z,v.z+d*a.x];
  }
  const band=(mat:Finish,y:number,h:number,w:number)=>{
    const front=samples(n,t=>p(t,-w/2)), back=samples(n,t=>p(t,w/2));
    k.slab(mat,[...front,...back.reverse()],y,h);
  };
  band(m.piano,.018,.737,.211);
  band(m.smoke,.754,.042,.235);
  band(m.piano,2.742,.163,.186);
  band(m.silver,2.731,.012,.147);
  const folds=Math.ceil(curve.getLength()/.183);
  k.strip(m.silk,folds*5,(u,high)=>{
    const [a,b]=p(u,.038*Math.cos(2*pi*u*folds));
    return [a,high?2.743:.794,b];
  });
  for(let i=0;i<n;i+=6) {
    const [x,z]=p((i+.5)/n,.049);
    k.rod(m.ink,[x,.781,z],[x,2.86,z],.022);
  }
}

function palm(k: Studio, x: number, z: number, height: number) {
  const {m,add}=k;
  // Folded individual leaves attached to the arching stalks. No sprites.
  trim(k,m.piano,x,.285,z,.478,.57,.478);
  trim(k,m.smoke,x,.565,z,.491,.021,.491);
  trim(k,m.ink,x,.578,z,.445,.014,.445);
  k.place(x,0,z,0,()=>{
    for(let i=0;i<11;i++) {
      const q=2.39996*i,reach=.44+.28*(i%4)/3;
      const h=height*(1-.027*i);
      k.place(0,0,0,q,()=>{
        const stalk=(t:number):Point=>[.073+reach*t,.586+(h-.586)*t+.39*Math.sin(pi*t)];
        const pts=samples(6,t=>stalk(t));
        for(let j=1;j<pts.length;j++){
          const [a,b]=pts[j-1], [c,d]=pts[j];
          const l=Math.hypot(c-a,d-b);
          const g=new THREE.CylinderGeometry(.004,.006,l,4,1,true);
          add(m.leaf,g.rotateZ(-Math.atan2(c-a,d-b)),(a+c)/2,(b+d)/2,0);
        }
        for(let j=0;j<8;j++) {
          const t=.37+j*.087,[a,b]=stalk(t);
          const width=.232-.012*j;
          for(const s of both) {
            k.strip((i+j)%3 ? m.leaf:m.olive,2,(u,high)=>{
              const v=high?1:-1;
              const bend=.012+.025*Math.sin(pi*u)-.009*u;
              return [a+u*width+.5*bend*v,b+.093*u-.275*u*u+v*.023*(1-u),s*width*u];
            });
          }
        }
      });
    }
  });
}

function table(k:Studio,x:number,z:number,served:boolean) {
  const {m}=k;
  k.disc(m.smoke,x,.031,z,.254,.028,.254,.96,16);
  k.disc(m.silver,x,.364,z,.035,.663,.035,1,10);
  k.disc(m.piano,x,.701,z,.396,.051,.396,.993,24);
  k.disc(m.walnut,x,.731,z,.389,.011,.389,1,24);
  // Violet table lights are visible in the owner's 2010 evening photo.
  k.disc(m.silver,x+.132,.747,z,.049,.017,.049,1,10);
  k.disc(m.petal,x+.132,.794,z,.043,.082,.043,1.17,12);
  k.disc(m.glow,x+.132,.836,z,.043,.004,.043,1,12);
  if(!served) return;
  for(const s of both) {
    const a=x-.052,b=z+s*.207;
    k.disc(m.satin,a,.747,b,.083,.019,.083,1.14,12);
    k.turn(m.satin,a,.755,b,[[.029,0],[.042,.033],[.045,.074],
      [.04,.074],[.036,.057],[.012,.01]],1,12);
    k.disc(m.walnut,a,.819,b,.039,.003,.039,1,12);
    k.ring(m.satin,a-.045,.792,b,.018,.004,.022,true,8);
    k.rod(m.silver,[a-.05,.762,b+.052],[a+.083,.762,b+.052],.007);
  }
}

// Upholstered bucket chair with a curved return, continuous welt and sled.
function chair(k:Studio,x:number,z:number,heading:number) {
  const {m,place}=k;
  place(x,0,z,heading,()=>{
    for(const s of both) {
      k.rod(m.silver,[s*.235,.028,-.241],[s*.235,.028,.244],.019);
      for(const v of both) k.rod(m.silver,[s*.235,.028,v*.242],[s*.207,.399,v*.206],.019);
    }
    k.disc(m.piano,0,.403,0,.288,.077,.273,1,16);
    k.disc(m.cabernet,0,.457,.021,.283,.068,.267,.962,16);
    const back=(t:number,outer:boolean,h:number):[number,number,number]=>{
      const a=1.04+(2*pi-2.08)*t;
      const r=(outer ? .312 : .267)+h*.04;
      return [Math.sin(a)*r,.404+h*(.246-.178*Math.cos(a)),Math.cos(a)*r*.909];
    };
    k.strip(m.piano,18,(t,high)=>back(t,true,high?1:0));
    k.strip(m.cabernet,18,(t,high)=>back(1-t,false,high?1:0));
    k.strip(m.piano,18,(t,high)=>back(1-t,high,1));
    k.tube(m.cabernet,samples(18,t=>back(t,false,1)),.007,18);
    for(const t of [0,1]) k.strip(m.piano,1,(a,high)=>back(t,high===!!t,a));
  });
}

export function cafe(k: Studio, font: Font) {
  const { m }=k;
  // Near the pantry, on the SE side. Keep the entire NW vista and the
  // centre aisle free. Owner's arrangement in June 2010, placement estimated.
  const entrance=-7.51,front=4.22;
  const left:Point[]=[[-13.69,5.49],[-12.46,4.72],[-10.55,4.83],[-8.99,4.32],[-8.41,front]];
  const right:Point[]=[[-6.61,front],[-5.84,4.31],[-3.61,4.32],[-2.035,5.13],
    [-1.801,7.03],[-2.24,9.74],[-1.742,11.08],[-1.715,12.59]];
  const floor:Point[]=[];
  for(const controls of [left,right]) {
    const q=new THREE.CatmullRomCurve3(controls.map(([x,z])=>new THREE.Vector3(x,0,z)));
    floor.push(...samples<Point>(29,t=>{const p=q.getPointAt(t);return [p.x,p.z]}));
  }
  floor.push([-1.715,13.31],[-13.691,13.31]);
  k.slab(m.ochre,floor,.001,.016);
  screen(k,left,31);
  screen(k,right,56);
  trim(k,m.piano,entrance,2.697,front,1.802,.417,.185);
  trim(k,m.silver,entrance,.013,front,1.793,.026,.214);
  trim(k,m.glow,entrance,.026,front-.04,1.62,.004,.038);
  for(const s of both)trim(k,m.piano,entrance+.879*s,1.256,front,.054,2.483,.183);
  letters(k,font,'SKY',m.glow,entrance+.115,2.743,front-.095,.17,.468,pi);
  letters(k,font,'94',m.glow,entrance-.261,2.653,front-.095,.17,.274,pi);
  for (const [x,z,h] of [[-10.99,4.23,2.068],[-8.67,3.801,2.389],[-5.09,3.865,1.957]])
    palm(k,x,z,h);
  serve(k);
  for (const [i,[x,z]] of [[-9.561,10.892],[-7.107,11.435],[-3.303,11.27],
    [-4.14,8.227],[-8.94,6.218],[-3.865,5.8]].entries()) {
    table(k,x,z,i===0 || i===3);
    const along=i===0 || i===1;
    for (const s of both) {
      const a=along?s*.773:0,b=along?0:s*.769;
      chair(k,x+a,z+b,Math.atan2(a,-b)+.114*s);
    }
  }
}
