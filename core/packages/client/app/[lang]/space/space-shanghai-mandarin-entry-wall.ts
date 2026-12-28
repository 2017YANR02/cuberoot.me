import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { avenueTree } from './space-shanghai-avenue';
import { front, lettering, onFace, planPoint, wordmark, type Face } from './space-shanghai-block';
import { signFace as f, type Arrival } from './space-shanghai-mandarin-entry-frame';

// The black lettering is on the stone water wall at the turn into the drive,
// independent of the gold inscription already on the south gallery.
const face = -2.146;
function fanMark({ m }: Arrival) {
  const x = -2.471, y = 1.212;
  const point = (a: number, r: number, d: number) =>
    f(x+Math.sin(a)*r, y+Math.cos(a)*r, face+d);
  for (let i=-5; i<=5; i++) {
    const a = i*.231, l = a-.11, r = a+.11;
    const h = .917-.026*Math.abs(i);
    const lo = point(a,.21,.119), top = point(a,h,.127);
    const p = point(l,.237,.061), q = point(l,h-.029,.061);
    const s = point(r,.237,.061), t = point(r,h-.029,.061);
    m.ink.quad(p,lo,top,q);
    m.ink.quad(lo,s,t,top);
    m.ink.quad(q,top,point(a,h,.025),point(l,h-.029,.025));
    m.ink.quad(top,t,point(r,h-.029,.025),point(a,h,.025));
    m.ink.strut(point(a,.024,.055),point(a,h-.035,.133),.023,6);
    for (const edge of [l,r]) m.ink.strut(point(edge,.237,.06),point(edge,h-.035,.06),.015,5);
  }
  m.ink.strut(f(x,y,face-.019),f(x,y,face+.141),.071,12);
  for (const a of [-.693,0,.693]) {
    m.ink.strut(point(a,.513,-.01),point(a,.513,.091),.063,6);
  }
}

const washers = [-6.4,-4.2,-2.4,0,2.4,4.2,6.4];

function waterfall({ g, box, m }: Arrival) {
  box(f,m.bronze,[0,1.431,face-.291],[15.22,2.79,.456]);
  for (let row = 0; row < 6; row++) {
    const y = .507+row*.417;
    // Narrow slots along the trough wash the stone in separate cones.
    // Sample the light profile on the front face of each horizontal course.
    const course = new THREE.BoxGeometry(15.284,.403,.098,64).translate(0,y,face-.049);
    const { position, normal, uv } = course.attributes;
    for (let i=0; i<uv.count; i++) {
      const x=position.getX(i), h=position.getY(i);
      const width=.252+.343*h;
      const light = washers.reduce((v,spot)=>v+Math.exp(-(((x-spot)/width)**2)),0);
      const wash = Math.max(0,normal.getZ(i))*.84*light*Math.exp(-.547*h);
      uv.setXY(i,.971,wash);
    }
    onFace(g,f,course,m.wall.material);
    box(f,m.wet,[0,y+.19,face-.005],[15.271,.013,.025]);
  }
  box(f,m.wall,[0,2.849,face-.229],[15.386,.116,.765]);
  box(f,m.steel,[0,2.773,face+.051],[15.256,.051,.096]);
  // Water clings to each polished course. The sparse glints disperse
  // at successive joints and cease around the cast letters.
  let state = 1862;
  const noise = () => ((state = (Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for (let i=0; i<207; i++) {
    const x = (noise()-.5)*15.1;
    const depth = face+.016+.011*noise();
    const length = Math.abs(x)<3.36 ? 1 : 1+Math.floor(6*noise());
    const width = .003+.007*noise();
    for (let j=0; j<length; j++) {
      const h=2.748-j*.417-.073*noise(), end=h-.121-.271*noise();
      const start=x+.026*noise(), tip=start+.022*(noise()-.5);
      const r=width*(.51+noise());
      const film = noise()<.81 ? m.laminate : m.wet;
      film.quad(f(tip-r,end,depth),f(tip+r,end,depth),
        f(start+.51*r,h,depth),f(start-.51*r,h,depth));
    }
  }
  // An open slot catches the water behind the low granite upstand.
  box(f,m.bronze,[0,.184,face+.324],[15.625,.313,.731]);
  box(f,m.wet,[0,.351,face+.317],[15.367,.033,.624]);
  box(f,m.wall,[0,.296,face+.683],[15.653,.389,.149]);
  for (const x of [-7.744,7.744]) box(f,m.wall,[x,.29,face+.091],[.136,.42,1.09]);
  for (const x of washers) {
    box(f,m.bronze,[x,.378,face+.542],[.467,.057,.095]);
    box(f,m.lamp,[x,.406,face+.527],[.405,.021,.038]);
  }
}

// Layers of clipped planting in front of the wall and on the inside bend.
// Use the shared leaf atlas only on sprays, with opaque crowns at eye level.
function hedge({ g, m }: Arrival, axis: Face, start: number, end: number, z: number, radius: number) {
  const count = Math.ceil((end-start)/radius);
  for (let i=0; i<count; i++) {
    const x = start+(i+.5)*(end-start)/count;
    const h = radius*(.706+.192*Math.sin(i*38.27));
    const p = axis(x,.085+h*.482,z+.045*Math.cos(129.21*i));
    g.add(new THREE.DodecahedronGeometry(1).scale(radius*.956,h,radius*.79)
      .rotateY(i*19.738), m.pine.material, p);
    for (let j=0; j<4; j++) {
      const u=x+radius*.739*Math.sin(i*3.62+j*2.1);
      const v=z+radius*.58*Math.cos(i*4.66+j*2.1);
      const y=.035+h*(1.26+.241*Math.sin(j*5.62+i*2.61));
      const width=radius*(.31+j*.049);
      m.foliage.quad(axis(u-width,y*.713,v),axis(u-width*.825,y+.225,v-.12),
        axis(u+width*.721,y+.225,v+.14),axis(u+width,y*.713,v),.002,.99,.445,.002);
    }
  }
}

function bamboo(site: Arrival) {
  const { g, box, m } = site;
  // The two existing rows of low garden trees retain their spacing.
  // Taller crowns behind the wall overhang the individual bamboo beds.
  for (const [u,d,height,radius] of [[-8.36,-5.78,5.67,2.85],[-3.74,-4.73,4.98,2.69],
    [.13,-8.27,5.47,2.31],[5.36,-5.44,5.15,2.467],[9.579,-6.714,6.29,3.32]]) {
    const [x,z] = planPoint(f,u,d);
    avenueTree(g,[x,.073,z,3.14,height,radius,radius*.82,u*.67,6],m.bark.material,m.needles.material);
  }
  for (const side of [-1,1]) {
    box(f,m.wall,[side*8.671,.209,-2.12],[1.743,.347,1.63]);
    box(f,m.bronze,[side*8.671,.377,-2.12],[1.624,.046,1.539]);
    for (let j=0;j<6;j++) {
      const [x,z] = planPoint(f,side*(8.223+j%3*.46),j<3?-2.396:-1.812);
      avenueTree(g,[x,.396,z,1.06,4.67+1.179*Math.sin(j*4.15+side),1.226,.921,.414*j,3],
        m.bark.material,m.foliage.material);
    }
    for (let i=0;i<16;i++) {
      const x = side*(8.039+i%7*.205), d = -1.581-Math.floor(i/7)*.395;
      const p = (h: number) => f(x+.082*h*Math.cos(i*17.42),h,d+.074*h*Math.sin(i*9.628));
      m.bark.strut(p(.391),p(3.77),.036,6);
      for (let k=0;k<6;k++) {
        const h = .68+.323*k+.088*Math.sin(i*2.59);
        m.bronze.strut(p(h),p(h+.025),.046,6);
      }
    }
    m.bark.strut(f(side*7.89,1.411,-1.433),f(side*9.574,1.411,-1.433),.046,6);
  }
}

export function waterWall(site: Arrival, font: Font) {
  waterfall(site);
  fanMark(site);
  wordmark(site.g, f, font, 'MANDARIN ORIENTAL', [.948,1.896,face-.002],4.484,.282,
    site.m.ink.material,{depth:.061, weight:0, spacing:.092, curveSegments:4});
  lettering(site.g, f, font, '文华东方酒店', [.948,1.417,face+.028],4.956,.351,site.m.ink.material,.064);
  bamboo(site);
  hedge(site, f,-11.08,11.08,-.953,.478);
  hedge(site, f,-11.04,11.04,-.371,.238);
  hedge(site, front([-15.5,-26.4],[-.4,-4.4]),-12.8,12.85,.732,.794);
}
