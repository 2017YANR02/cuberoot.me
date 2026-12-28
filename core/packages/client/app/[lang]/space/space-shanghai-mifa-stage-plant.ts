import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { galleryY, sides, type Stage } from './space-shanghai-mifa-stage-kit';

// The original east-end steam lines house the air supply. The large
// flanged blanks and the small open jet diffusers are separate fittings.
function pipework(k:Stage, side: number, upper: boolean) {
  const { m,box,tube,triangle } = k;
  const x=upper?10.49:11.39, y=upper?11.73:5.457, r=upper?.705:.816;
  const first=upper?2.07:1.45, last=upper?24.39:25.49;
  const on=(z:number,offset=0,h=0):Vec3=>[side*(x-offset),y+h,z];
  tube(m.oxide,on(first),on(last),r,18);
  for(const z of [first+.243,last-.687]) {
    for(let i=0;i<5;i++) {
      const d=z+.119*i;
      tube(i%2?m.russet:m.graphite,on(d),on(d+.078),r+.077,14);
    }
  }
  for(const d of [8.96,15.01,20.87]) {
    tube(m.russet,on(d-.051),on(d+.051),r+.038,14);
    box(m.graphite,side*x,y-r-.108,d,2*r+.181,.163,.212);
    for(const z of [-.113,.113]) {
      box(m.iron,side*x,y-r-.245,d+z,2*r+.191,.034,.054);
    }
    box(m.iron,side*(x+r+.042),y-.176,d,.101,r*1.84,.144);
  }

  const plate=(mat:Material,z:number,off:number,radius:number)=>{
    const center=on(z,off);
    const edge=(i:number):Vec3=>on(z+Math.cos(i*Math.PI/8)*radius,off,side*radius*Math.sin(i*Math.PI/8));
    for(let i=0;i<16;i++)triangle(mat,center,edge(i),edge(i+1));
  };
  for(const z of (upper?[6.38,12.95,19.11]:[5.43,11.24,15.89,21.88])) {
    tube(m.russet,on(z,r*.51),on(z,r+.362),r*.795,14,r*.842,true);
    tube(m.oxide,on(z,r+.324),on(z,r+.426),r*.937,16,r*.937,true);
    plate(m.cap,z,r+.431,r*.938);
    for(let i=0;i<13;i++) {
      const f=i*2*Math.PI/13;
      const cy=y+Math.cos(f)*r*.852, d=z+Math.sin(f)*r*.852;
      const s=side*(x-r-.463);
      // Square nuts against a broad weathered circular cap.
      box(m.russet,s,cy,d,.067,.056,.056);
    }
  }

  if (!upper) {
    for(const z of [2.82,3.83,6.65,7.59,9.53,10.19,12.51,13.52,14.63,17.35,18.37,19.42,20.43,23.12,24.11]) {
      const a=on(z,.45,.349), b=on(z,.879,.691), c=on(z,.963,.756);
      tube(m.oxide,a,b,.173,9,.25,true);
      tube(m.cap,b,c,.25,9,.242,true);
      tube(m.shadow,on(z,.864,.68),on(z,.943,.742),.211,9);
    }
    // Folded supports re-use the old bracket centres on the side wall.
    for(const d of [2.21,7.717,13.678,19.94,24.53]) {
      box(m.iron,side*x,4.492,d,2.102,.117,.231);
      k.beam(m.graphite,[side*12.443,4.163,d],[side*10.42,4.437,d],.137,.107);
    }
  } else {
    for(const d of [3.48,8.96,15.01,20.87,23.33]) {
      for(const shift of [-.781,.781])box(m.iron,side*(x+shift),13.12,d,.049,3.71,.051);
    }
  }
}

function lamp(k:Stage, x:number,h:number,d:number, shift:number, reach:number, live:boolean) {
  const {m,tube,box}=k;
  const at=(t:number):Vec3=>[x+shift*t,h-.51*t,d+reach*t];
  box(m.graphite,x,h+.122,d,.077,.34,.093);
  tube(m.iron,at(.005),at(.894),.158,7,.213,true);
  tube(m.graphite,at(.873),at(1),.214,7,.197,true);
  tube(live?m.lens:m.shadow,at(.915),at(.954),.177,7);
}

function rig(k:Stage) {
  const {m,box,beam}=k;
  // Lattice girders, twin suspension cables and focusing lights.
  // The stage fly bars sit below the deeper, original transverse chords.
  for (const [d,h] of [[-8.43,10.46],[-4.417,10.641],[-.66,10.826],[4.334,12.21],[13.62,12.21],[21.956,12.5]]) {
    const full=d>0, w=full?8.55:9.366;
    for(const dz of [-.194,.194]) {
      for (const dh of [0,.543])box(m.graphite,0,h+dh,d+dz,2*w,.058,.071);
      for(let i=0;i<16;i++) {
        const a=-w+i*w/8, b=a+w/8;
        beam(m.iron,[a,h+(i%2?.526:.017),d+dz],[b,h+(i%2?.017:.526),d+dz],.042,.052);
      }
    }
    for(let j=-4;j<=4;j++) {
      const x=j*w/4;
      box(m.iron,x,h+.269,d,.063,.548,.362);
      if(j%2===0)box(m.metal,x,(h+15.63)/2,d,.021,14.61-h,.021);
      lamp(k,j*1.72,h-.29,d+.041,-j*.053,full?-.349:.239,(j+Math.round(d))%3!==0);
    }
    if (full) {
      for (const hand of sides) {
        box(m.iron,0,h+1.448,d+.38*hand,2*w,.052,.052);
        for (let i=-7;i<=7;i++) box(m.graphite,i*1.19,h+1.002,d+.38*hand,.035,.931,.035);
      }
      box(m.iron,0,h+.559,d,2*w,.043,.778);
    }
  }
  for(const d of [-10.032,1.769,13.57,25.407]) {
    for(const y of [13.913,14.966])box(m.iron,0,y,d,24.94,.089,.202);
    for(let i=0;i<16;i++) {
      const a=(i-8)*1.55,b=a+1.55;
      beam(m.graphite,[a,i%2?14.953:13.929,d],[b,i%2?13.929:14.953,d],.097,.109);
    }
  }
  for(const x of [-7.75,-3.871,0,3.871,7.75]) {
    box(m.iron,x,14.776,9.83,.169,.173,42.62);
    for (const d of [5.15,11.91,18.62]) {
      for (const j of [-1,0,1])box(m.lens,x+j*.162,14.669,d,.114,.053,.116);
    }
  }
}

export function plant(k:Stage) {
  const {m,tube,box,beam}=k;
  for(const side of sides) {
    pipework(k,side,false);
    pipework(k,side,true);
    // Paired follow-spots are parked on the front return of the gallery.
    const x=9.39*side, z=3.954, y=galleryY+1.46;
    tube(m.iron,[x,galleryY+.008,z],[x,y-.15,z],.058,8);
    for (const dz of [-.299,.299]) beam(m.graphite,[x,galleryY+.45,z],[x,galleryY+.025,z+dz],.048);
    box(m.iron,x,y-.178,z,.41,.094,.375);
    tube(m.shadow,[x+side*.39,y+.13,z+.345],[x-side*.33,y-.051,z-.366],.211,10,.174);
    tube(m.graphite,[x-side*.313,y-.044,z-.361],[x-side*.55,y-.12,z-.592],.179,10,.245);
    tube(m.metal,[x-side*.511,y-.102,z-.588],[x-side*.56,y-.122,z-.605],.155,10);
    // The small line of ducts in each stage wing turns out behind the legs.
    tube(m.russet,[side*11.65,4.396,-10.79],[side*11.65,4.396,-1.958],.421,12);
    for (let i=0;i<8;i++) {
      const d=-10.36+1.11*i;
      tube(m.graphite,[side*11.33,4.4,d],[side*10.854,4.4,d],.213,9,.279,true);
      tube(m.shadow,[side*10.98,4.4,d],[side*10.899,4.4,d],.235,9);
    }
  }
  rig(k);
}
