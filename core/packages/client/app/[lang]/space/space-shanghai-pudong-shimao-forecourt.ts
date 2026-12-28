import { front, length } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import type { Members } from './space-shanghai-tower-members';
import { at, ground, pi, plaza, polar, range, ring, sides, type Frame, type Tower } from './space-shanghai-pudong-shimao-kit';

function circle(k: Tower) {
  const {m,entry:e,tree:[x,z]}=k;
  const p=k.frame().sub(x,z);
  // Leave the outside of the old circular path free of furniture. Only the
  // apron between the tangent points is extended underneath the canopy.
  const [u,,v]=e.f(0,0), [a,,b]=e.f(1,0);
  const tx=(x-u)*(a-u)+(z-v)*(b-v), tz=(z-v)*(a-u)-(x-u)*(b-v);
  const curve=range(55).map(i=>polar(tx,tz,11.04,-.658+i*(pi+1.316)/54));
  const paving=[[-15,-4],[-7,-1.38],[7,-1.37],[12,-2.63],[11,2.58],
    ...curve,[-14,3.31]].map(([xx,zz])=>e.point(xx,zz));
  k.slab(m.court,paving,-.027,plaza,[ring(x,z,4.27,72)]);
  const bed=(mat: Members,inside: number,outside: number,h: number) => {
    for(let i=0;i<72;i++) {
      const l=i*pi/36,r=(i+1)*pi/36;
      const q=(t:number,d:number)=>at(polar(x,z,d,t),plaza+h);
      mat.quad(q(l,inside),q(r,inside),q(r,outside),q(l,outside));
    }
  };
  bed(m.bronze,2.756,4.263,.01);
  bed(m.gold,2.72,2.76,.021);
  bed(m.gold,4.218,4.273,.022);
  for(let i=0;i<8;i++) bed(m.frame,2.795+i*.181,2.81+i*.181,.012);
  // The ring has three drainage axes and flush nozzles around its edge.
  // The plaza is shown in its dry state, as in the entrance photographs.
  for(let i=0;i<72;i++) {
    const r=p.sub(0,0,i*pi/36);
    r.box(m.frame,3.49,plaza+.015,0,1.461,.009,i%24===0?.085:.016);
    if(i%3!==0) continue;
    r.round(m.bronze,4.395,plaza+.006,0,.095,.019,.095,8);
    r.round(m.frame,4.395,plaza+.019,0,.048,.012,.048,8);
  }
  p.round(m.bark,0,plaza-.028,0,2.73,.078,2.73,45);

  tree(k.g,[x,plaza+.002,z],12.42,3.14,m.bark.material,m.leaf.material);
  for(let i=0;i<7;i++) {
    const t=p.sub(0,0,2.397*i);
    t.rod(m.bark,[.07,plaza+.455,0],[.825+.177*Math.sin(i),plaza+.017,0],.164,7);
    t.rod(m.bark,[.083,2.67+.17*i,0],[.568+.2*Math.cos(i),6.241+.28*i,.1],.171,7);
  }
  // Low basal shoots distinguish the ginkgo from the clipped park trees.
  for(let j=0;j<19;j++) {
    const t=p.sub(0,0,j*2.403), high=1.09+.246*(j%7);
    const d=.5+.043*(j%8);
    t.rod(m.bark,[.129,plaza,.023],[d,high,0],.044,4);
    for(let i=0;i<7;i++) {
      const fan=t.sub(d,0,i*2.423), h=high-.066*i;
      const mat=(i+j)%4?m.green:m.lime;
      const root=fan.f(-.036,h,0), mid=fan.f(.258,h+.083,.006);
      const tip=fan.f(.436,h+.137,0);
      const l=fan.f(.332,h+.087,-.17), r=fan.f(.339,h+.086,.161);
      mat.quad(l,root,mid,tip);
      mat.quad(r,tip,mid,root);
    }
  }
}

function drum(k: Tower) {
  const {m,entry:f}=k, sill=ground;
  const cap=sill+2.867;
  for(const q of sides) {
    // The two banks of curved glass stop on either side of an open
    // two-metre channel. No invisible plane runs across the entrance.
    for(let j=0;j<12;j++) {
      const a=(j/12-.5)*1.86+(q===1?0:pi), b=a+1.86/12;
      const at=(angle:number,r:number,h:number)=>f.f(r*Math.cos(angle),h,r*Math.sin(angle));
      const arc=(mat:Members,r:number,base:number,h:number)=>
        mat.quad(at(a,r,base),at(a,r,base+h),at(b,r,base+h),at(b,r,base));
      arc(m.clear,1.736,sill+.046,2.80);
      arc(m.bronze,1.748,sill+.006,.068);
      arc(m.ivory,1.739,sill+.969,.092);
      arc(m.bronze,1.745,cap-.032,.125);
    }
    for (const a of [-.93,0,.93]) {
      f.round(m.bronze,q*1.737*Math.cos(a),sill+1.462,1.737*Math.sin(a),.046,2.922,.046,8);
    }
    // Sliding panels are parked behind the fixed side leaves.
    f.pane(m.clear,Math.min(q*1.11,q*1.71),Math.max(q*1.11,q*1.71),sill+.012,cap-.057,-.27);
    f.box(m.bronze,q*1.112,sill+1.42,-.277,.051,2.83,.085);
    f.box(m.ivory,q*1.415,sill+1.027,-.28,.555,.118,.036);
    for(const d of [1.789,2.886]) f.box(m.bronze,q*d,sill+1.518,-.012,.104,3.051,.183);
    const leaf=f.sub(q*2.34,0);
    leaf.pane(m.clear,-.527,.527,sill+.027,sill+2.826,.018);
    leaf.box(m.ivory,0,sill+1.049,.023,1.026,.11,.018);
    leaf.box(m.bronze,0,sill+.063,.012,1.041,.091,.103);
    leaf.box(m.bronze,0,sill+2.862,0,1.036,.092,.104);
    leaf.rod(m.steel,[q*.287,sill+.785,.085],[q*.287,sill+1.429,.085],.039);
    f.box(m.bronze,q*3.022,sill+1.737,.023,.216,3.498,.689);
  }
  f.box(m.bronze,0,sill+3.212,0,5.982,.553,.284);
  f.round(m.bronze,0,cap+.137,0,1.816,.337,1.816,36);
  f.round(m.frame,0,cap-.019,0,1.733,.065,1.733,36);
  for(let i=0;i<8;i++) {
    const [x,z]=polar(0,0,1.193,i*pi/4);
    f.round(m.light,x,cap-.056,z,.065,.017,.065,8);
  }
  f.round(m.mat,0,sill-.001,0,1.739,.021,1.739,36);
  f.box(m.mat,0,sill-.018,1.83,5.805,.046,3.425);
}

function canopy(k: Tower) {
  const {m,entry:e}=k;
  // Fritted panes span from individual steel fins under a single head.
  const h=ground+3.65;
  const zAt=(x:number)=>.11-39+Math.sqrt(39*39-x*x);
  for(let i=-6;i<=6;i++) {
    const x=i*1.306, z=zAt(x);
    e.box(m.bronze,x,h-.033,z+1.492,.074,.137,3.137);
    if(i%2===0) {
      e.rod(m.steel,[x,h+.086,z+2.763],[x,h+2.419,z-.011],.047,6);
      e.box(m.bronze,x,h+2.396,z,.164,.205,.197);
    }
    if(i===6) break;
    const nx=x+1.306,nz=zAt(nx);
    const edge=(x:number,z:number,r:number)=>e.f(x,h+r,z+3.052);
    m.clear.quad(e.f(x,h+.059,z-.031),e.f(x,h+.059,z+3.012),
      e.f(nx,h+.059,nz+3.012),e.f(nx,h+.059,nz-.031));
    m.bronze.quad(edge(nx,nz,-.09),edge(nx,nz,.079),edge(x,z,.079),edge(x,z,-.09));
    m.light.strut(edge(x,z,-.095),edge(nx,nz,-.095),.028);
  }
}

function driveway(k: Tower, f: Frame) {
  const {m}=k;
  const w=length(k.base[40],k.base[44]);
  f.box(m.court,0,plaza-.119,1.84,12.512,.238,4.56);
  f.box(m.mat,0,ground-.019,.392,5.6,.045,2.65);
  f.box(m.bronze,0,ground+3.978,1.137,11.86,.199,2.579);
  f.box(m.bevel,0,ground+3.858,1.206,11.677,.068,2.289);
  f.box(m.light,0,ground+3.799,2.244,11.485,.046,.054);
  f.box(m.bronze,0,ground+3.286,.022,w,.48,.219);
  for(const q of sides) {
    const side=f.sub(q*(w/4+.63),0);
    side.pane(m.clear,-w/4+.63,w/4-.63,ground,ground+3.073,0);
    side.box(m.ivory,0,ground+1.054,.016,w/2-1.26,.122,.018);
    side.box(m.bronze,0,ground+.044,.003,w/2-1.26,.076,.124);
    f.box(m.bronze,q*1.251,ground+1.536,0,.102,3.071,.167);
    f.box(m.bronze,q*w/2,ground+1.764,.078,.267,3.517,.579);
    f.rod(m.steel,[q*1.429,ground+.851,.083],[q*1.429,ground+1.552,.083],.045);
  }
}

export function forecourt(k: Tower) {
  circle(k);
  drum(k);
  canopy(k);
  driveway(k,k.frame(front(k.base[40],k.base[44])));
}
