import * as T from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Spa } from './space-shanghai-mandarin-spa-kit';

// Fold a thin leaf or a petal across its midrib. The two-sided leaf finish
// keeps the reverse visible without an overlapping duplicate surface.
export function blade(k: Spa, mat: T.Material, x: number, y: number, z: number,
  azimuth: number, rise: number, length: number, width: number, bend = 0) {
  const c=Math.cos(azimuth),s=Math.sin(azimuth);
  const points: number[]=[];
  for (const [u,w,t] of [[0,0,0],[.49,-1,-.18],[.58,0,.29],[.49,1,-.18],[1,0,0]]) {
    const d=length*u;
    points.push(x+d*c-w*s*width, y+rise*u+width*t+bend*u*(1-u), z+d*s+w*c*width);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,.49,0,.58,.5,.49,1,1,.5],2));
  geo.setIndex([0,1,2, 0,2,3, 2,1,4, 2,4,3]);
  geo.computeVertexNormals();
  k.add(mat,geo);
}

export function orchid(k: Spa, x: number, y: number, z: number, h: number) {
  const { m }=k;
  const r=.071+.047*h;
  k.turn(m.pearl,x,y,z,[[.72*r,0],[.79*r,.018],[r,h*.495],[.98*r,h*.51],[.86*r,h*.51],[.84*r,h*.476]],1,12);
  k.disc(m.smoke,x,y+.469*h,z,.85*r,.018);
  for (let j=0; j<7; ++j) {
    const a=2.34*j;
    blade(k,j%2?m.leaf:m.bud,x,y+h*.49,z,a,h*(.07+.048*Math.sin(j)),h*.266,.047,.39*h);
  }
  for (const s of both) {
    const u=.185*s*h, top=y+h*(.96+s*.075);
    k.tube(m.leaf,[[x,y+.48*h,z],[x+u*.29,y+.71*h,z],[x+u,top,z+.041],
      [x+u*1.56,top-.044,z+.069]],.0047,7);
    for (let i=0; i<3; ++i) {
      const a=x+u*(.86+.327*i), b=top-.025*(i-1)**2, c=z+.031+.02*i;
      const tilt=.51*i*s;
      for (let j=0; j<5; ++j) {
        const t=2*pi*j/5+tilt;
        k.ball(m.pearl,a+.028*Math.cos(t),b+.031*Math.sin(t),c,.034,.021,.009,6,.22,t);
      }
      k.ball(m.runner,a,b,c+.012,.016,.012,.016,6);
    }
  }
}

export function tea(k: Spa, x: number, y: number, z: number) {
  const { m, box }=k;
  k.place(x,y,z,0,() => {
    box(m.walnut,0,.009,0,.369,.018,.234);
    for (const s of both) {
      box(m.gilt,0,.026,.112*s,.37,.019,.01);
      box(m.walnut,.18*s,.026,0,.01,.02,.21);
      k.disc(m.pearl,.115*s,.026,.046,.051,.011);
      k.turn(m.pearl,.115*s,.031,.046,[[.023,0],[.041,.038],[.039,.041],[.035,.036],[.026,.015]],1,10);
      k.disc(m.walnut,.115*s,.051,.046,.03,.004);
    }
    k.turn(m.pearl,0,.02,-.026,[[.044,0],[.069,.034],[.071,.071],[.052,.096],
      [.035,.102],[.044,.106],[.039,.116],[.011,.124],[.008,.136]],1,14);
    k.tube(m.pearl,[[.054,.055,-.026],[.094,.059,-.025],[.106,.105,-.028],[.127,.113,-.026]],.011,7);
    k.tube(m.pearl,[[-.044,.109,-.026],[-.102,.11,-.026],[-.117,.066,-.026],[-.064,.042,-.026]],.009,8);
  });
}

export function towels(k: Spa, count: number, x: number, y: number, z: number) {
  for (let j=0; j<count; ++j) {
    k.box(k.m.linen,x,y+.036+j*.069,z,.415,.067,.312,.028);
    k.box(k.m.runner,x,y+.036+j*.069,z+.154,.389,.008,.01);
  }
}

export function bottle(k: Spa, x: number, y: number, z: number, j: number) {
  const mat=[k.m.pearl,k.m.walnut,k.m.stoneware,k.m.linen][j%4];
  const h=[.157,.091,.13,.22][j%4],r=j%4===1?.041:.03;
  k.disc(mat,x,y+h*.425,z,r,.85*h,r,1,8);
  k.disc(k.m.gilt,x,y+h*.92,z,r*.71,.158*h,r*.71,1,8);
  if (j%4!==0) k.box(k.m.plaster,x,y+h*.463,z+r,.038,h*.31,.003);
}
