import { localFace, panel } from './space-shanghai-block';
import { axis } from './space-shanghai-jin-mao-base-arrival';
import { court, pair, tau, type Arcade } from './space-shanghai-jin-mao-base-kit';
import type { Vec3 } from './space-state';

// The chairs in the 2010 J-Life photograph have a single upholstered
// shell, dipping from a curved back to two low rolled arms.
function chair(k: Arcade, x: number, z: number, angle: number, red: boolean) {
  const { m, stock, disc } = k;
  const f=localFace(x,z,angle), y=court+.012;
  const cover=red ? m.port : m.cocoa;
  const skin=stock(cover);
  disc(m.bronze,x,y+.067,z,.299,.134,10);
  disc(cover,x,y+.223,z,.363,.233,14,.408);
  const [a,,b]=f(0,0,.059);
  // One cushion with shared rings. Separate capped cylinders would put
  // coincident fans inside the welt, one inverted on top of the other.
  const pad=(j:number,h:number,r:number):Vec3=>[a+r*Math.sin(tau*j/14),y+h,b-r*Math.cos(tau*j/14)];
  const profile=[[.308,.312],[.436,.324],[.469,.302]];
  for (let j=0;j<14;j++) {
    for (let i=1;i<profile.length;i++) {
      const [v,r]=profile[i-1], [w,s]=profile[i];
      skin.quad(pad(j,v,r),pad(j,w,s),pad(j+1,w,s),pad(j+1,v,r));
    }
    skin.triangle([a,y+.472,b],pad(j+1,.469,.302),pad(j,.469,.302));
  }
  const ring=(i:number):Vec3[]=>{
    const t=4.64*(i/14-.5), c=Math.cos(t), s=Math.sin(t);
    const h=.587+.234*((1+c)*.5)**1.38;
    return [[.372,.136],[.439,.313],[.457,h-.045],[.416,h],[.352,h-.005],
      [.307,h-.048],[.316,.378],[.315,.216]].map(([r,v])=>f(s*r,y+v,-c*r));
  };
  let p=ring(0);
  for (let i=1;i<=14;i++) {
    const q=ring(i);
    for (let j=0;j<p.length;j++) {
      const n=(j+1)%p.length;
      skin.quad(p[j],p[n],q[n],q[j],i/8,j/7,(i+1)/8,(j+1)/7);
    }
    // Close both cut ends from a centre point on the radial section.
    for (const [a,sign] of [[p,i===1?-1:0],[q,i===14?1:0]] as const) {
      if (!sign) continue;
      const center:Vec3=[(a[1][0]+a[6][0])/2,y+.4,(a[1][2]+a[6][2])/2];
      for (let j=0;j<a.length;j++) {
        const n=(j+1)%a.length;
        skin.triangle(center,a[sign===1?j:n],a[sign===1?n:j]);
      }
    }
    p=q;
  }
}

function group(k: Arcade, x: number, z: number, i: number) {
  const { g, m, rod, box, disc } = k;
  const y=court+.012, coffee=y+.588;
  const t=i*1.627+.227;
  const n=[3,2,4,2,4,3,4,3,2][i];
  box(m.oak,x,court+.002,z,3.946,.02,3.796);
  for (const sign of pair) {
    rod(m.walnut,[x-1.91,y+.001,z+sign*1.841],[x+1.91,y+.001,z+sign*1.841],.029,4,.003);
    rod(m.walnut,[x+sign*1.91,y+.001,z-1.837],[x+sign*1.91,y+.001,z+1.837],.029,4,.003);
  }
  for (let j=0;j<n;j++) {
    const angle=t+j*tau/n;
    const r=.976+.08*Math.sin(i+2*j);
    chair(k,x+r*Math.sin(angle),z-r*Math.cos(angle),angle+.109*Math.cos(i+5*j),(i*3+j)%4===1);
  }
  disc(m.step,x,y+.021,z,.289,.042,12,.24);
  disc(m.bronze,x,y+.301,z,.046,.547,8);
  if (i%3===0) {
    disc(m.walnut,x,coffee-.042,z,.468,.041,16);
    disc(m.oak,x,coffee-.014,z,.451,.028,16);
  } else {
    const f=localFace(x,z,t);
    panel(g,f,[.774,.041,.779],[0,coffee-.042,0],m.walnut);
    panel(g,f,[.761,.028,.761],[0,coffee-.014,0],m.oak);
  }
  // A few occupied tables have one or two mugs, saucers and a folded menu.
  for (let j=0;j<i%3;j++) {
    const a=x+.178*Math.cos(t+j*Math.PI),b=z+.178*Math.sin(t+j*Math.PI);
    disc(m.chalk,a,coffee+.006,b,.087,.012,10);
    disc(m.chalk,a,coffee+.064,b,.036,.103,9,.047);
    disc(m.walnut,a,coffee+.116,b,.038,.003,9);
    const f=localFace(a,b,t+.36);
    k.stock(m.chalk).chain([f(.044,coffee+.091),f(.077,coffee+.083),
      f(.076,coffee+.046),f(.037,coffee+.027)],.01);
  }
  if (i%2===0) {
    const f=localFace(x,z,t+.139);
    panel(g,f,[.134,.012,.207],[0,coffee+.006,.135],m.chalk);
    panel(g,f,[.14,.005,.208],[0,coffee+.014,.135],m.port);
  }
}

function planter(k: Arcade, x: number, z: number) {
  const { m, disc } = k;
  disc(m.bronze,x,court+.049,z,.392,.098,16);
  disc(m.walnut,x,court+.386,z,.375,.586,16,.53);
  disc(m.brass,x,court+.683,z,.545,.051,16);
  disc(m.cocoa,x,court+.71,z,.494,.02,16);
}

// Fold the leaf blades about their rachis, then taper both leaflets
// towards the tip. Split tips keep the outline legible in profile.
function palm(k: Arcade, x: number, z: number, height: number, phase: number) {
  const { m, rod, stock }=k;
  planter(k,x,z);
  const stem:Vec3[]=[];
  for (let j=0;j<=7;j++) {
    const u=j/7;
    const p:Vec3=[x+.236*Math.sin(3*u+phase),court+.704+(height-.704)*u,z+.197*Math.sin(4*u+phase)];
    if (j>0) {
      rod(m.walnut,stem[j-1],p,.205-.062*u,7);
      rod(m.oak,p,[p[0],p[1]-.036,p[2]],.216-.062*u,7);
    }
    stem.push(p);
  }
  const [a,h,b]=stem[7];
  for (let i=0;i<19;i++) {
    const az=phase+i*2.39996,c=Math.cos(az),s=Math.sin(az);
    const length=1.11+.47*Math.sin(i*.313+phase)+.31*(i%3);
    const arch=1.937+.574*Math.cos(i+phase)+(i%4)*.182;
    const p=(u:number,v=0,d=0):Vec3=>[
      a+c*length*u-s*v,h+arch*u-2.884*u*u+d,b+s*length*u+c*v,
    ];
    const blade=stock(i%5===1?m.sage:m.leaf);
    for (let j=0;j<6;j++) {
      const u=j/6,v=(j+1)/6,w=.186*Math.sin(Math.PI*(u+v)/2);
      rod(m.leaf,p(u),p(v),.019);
      for (const side of pair) blade.quad(p(u),p(v),p(v+.066,side*w*.696,-w),
        p(u+.109,side*w,-w*.38),u,0,v,.185);
    }
  }
}

function floweringTree(k: Arcade) {
  const { m, rod, orb } = k;
  const x=-2.344,z=axis,y=court+.704;
  planter(k,x,z);
  const trunk:Vec3[]=[[x,y,z],[x+.033,y+.454,z-.08],[x-.05,y+.749,z+.179],[x+.09,y+1.018,z+.05]];
  for (let i=1;i<trunk.length;i++) rod(m.walnut,trunk[i-1],trunk[i],.199-.033*i,7);
  // Intentionally irregular branching. It is the seasonal arrangement
  // visible on the owner's photograph between the two upper landings.
  for (let b=0;b<13;b++) {
    const [a,h,c]=trunk[b%3+1],t=b*2.39996;
    const reach=.683+.74*Math.sin(t*.37)**2;
    const at=(u:number,turn=0):Vec3=>[
      a+.79*reach*Math.cos(t+turn)*u,
      h+u*(y+1.217+.525*Math.cos(t*.436)**2-h)+.241*Math.sin(u*4.97),
      c+reach*Math.sin(t+turn)*u,
    ];
    rod(m.walnut,at(0),at(.457),.071,6);
    for (const d of [-1,0,1]) {
      const tip=at(1+.057*d,.208*d);
      rod(m.walnut,at(.457),tip,.029,5);
      for (let j=1;j<=4;j++) {
        const q=j/4,a=at(.457);
        const u=.113+.061*Math.cos(j+b-2*d)**2;
        const e:Vec3=[a[0]*(1-q)+q*tip[0],a[1]*(1-q)+q*tip[1],a[2]*(1-q)+q*tip[2]];
        orb(m.petal,e[0],e[1],e[2],u,.784*u,1.017*u);
        if ((j+b+d)%2) orb(m.chalk,e[0]+.061,e[1]+.061,e[2]+.041,.081,.053,.067);
      }
    }
  }
}

export function salon(k: Arcade) {
  let i=0;
  for (const z of [-2.091,-8.208,-13.152]) for (const x of [-32.147,-26.82,-21.542]) group(k,x,z,i++);
  palm(k,-34.651,-15.457,4.296,.47);
  palm(k,-18.614,-5.775,3.31,2.16);
  palm(k,-30.346,.972,3.672,3.49);
  floweringTree(k);
}
