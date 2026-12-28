import { cornice, galleryX, halfX, halfZ, pair, pi, sequence, type Frame, type Gallery, type Mat } from './space-shanghai-bund-28-gallery-kit';
import type { Vec3 } from './space-state';

function drop(f:Frame,mat:Mat,x:number,y:number,z:number,r:number,h:number) {
  const girdle:Vec3[]=[[x+r,y,z],[x,y,z+r],[x-r,y,z],[x,y,z-r]];
  for(let i=0;i<4;i++){
    const a=girdle[i],b=girdle[(i+1)%4];
    f.facet(mat,a,b,[x,y-h*.65,z]);
    f.facet(mat,b,a,[x,y+h*.35,z]);
  }
}

function chandelier(k:Gallery) {
  const {m}=k;
  const f=k.frame();
  f.spin(m.brass,0,0,0,[[.009,2.503],[.041,2.529],[.146,2.561],[.217,2.651],[.235,2.68],
    [.178,2.731],[.124,2.797],[.044,2.891],[.029,3.423],[.098,3.548],[.125,3.574],[.039,3.586],
    [.032,3.648],[.149,3.713],[.15,3.754]],16);
  f.spin(m.crystal,0,0,0,[[.039,2.826],[.148,2.933],[.099,3.037],[.057,3.197],[.129,3.264],[.117,3.303],
    [.041,3.373]],14);
  for (let i=0;i<10;i++) {
    const t=f.at(0,0,0,2*pi*i/10);
    const outer=i%2===0 ? .713:.59, h=i%2===0?2.811:2.957;
    const branch:Vec3[]=[[0,2.686,.151],[0,2.821,.286],[0,2.868,.377],
      [0,2.797,.473],[0,2.675,outer-.081],[0,2.678,outer-.037],[0,h,outer]];
    t.tube(m.crystal,branch,.019,6,false,[1,0,0]);
    t.spin(m.brass,0,h,outer,[[.016,-.05],[.063,-.023],[.092,-.011],[.096,.002],
      [.032,.021],[.027,.076],[.039,.093]],9);
    t.spin(m.opal,0,h,outer,[[.024,.093],[.033,.151],[.026,.184],[.004,.228]],8);
    t.tube(m.brass,[[0,2.553,.131],[0,2.271,.151]],.0037,4,false);
    for(let j=0;j<5;j++) drop(t,m.crystal,0,2.506-.046*j,.135+.003*j,.019,.04);
    drop(t,m.crystal,0,2.243,.151,.032,.073);
    const arc:Vec3[]=sequence(7,0,1).map(v=>[
      0,3.289*(1-v)+(h-.052)*v-.236*Math.sin(pi*v),.125+(outer-.125)*v,
    ]);
    t.tube(m.brass,arc,.0038,4,false,[1,0,0]);
    for(const [,y,z] of arc)drop(t,m.crystal,0,y,z,.016,.036);
    for (const side of pair) {
      t.tube(m.brass,[[side*.072,h,outer],[side*.076,h-.081,outer]],.0038,4,false);
      drop(t,m.crystal,side*.076,h-.096,outer,.028,.064);
    }
  }
  k.light(0,3.268,0,1.21);
  for(const side of pair) k.light(side*.464,3.033,0,.421);
}

function ceilingTrim(k:Gallery) {
  const {m,frame}=k;
  const f=frame();
  const w=halfX-.534,d=halfZ-.543,top=3.751;
  f.flat(m.ivory,0,top,0,2*w,2*d,.37,true);
  const outline=(x:number,z:number,h:number):Vec3[]=>[[-x,h,-z],[x,h,-z],[x,h,z],[-x,h,z]];
  const loops=[outline(halfX,halfZ,cornice),outline(w-.051,d-.051,cornice),outline(w-.051,d-.051,cornice+.072),
    outline(w-.042,d-.042,cornice+.084),outline(w-.042,d-.042,top-.051),outline(w,d,top)];
  for(let i=1;i<loops.length;i++)f.join(i%2?m.ivory:m.plaster,loops[i-1],loops[i]);
  for (let i=0;i<4;i++) {
    const x=i%2?halfZ:halfX,z=i%2?w:d;
    const wall=frame(0,0,0,i*pi/2).at(0,0,-z+.043);
    wall.wall(m.lead,0,3.565,.003,2.864,.116);
    for(const v of [3.523,3.548,3.575,3.601])wall.wall(m.plaster,0,v,.008,2.891,.008);
    for(const u of sequence(8,-1.432,1.432))wall.wall(m.plaster,u,3.565,.009,.009,.145);
    for(const s of pair){
      const a=s*(x-.956);
      wall.spin(m.shade,a,0,-.328,[[.073,cornice-.008],[.071,cornice+.011]],10);
      wall.spin(m.opal,a,0,-.328,[[.003,cornice-.009],[.062,cornice-.009],[.063,cornice+.002]],10);
      k.light(...wall.point(a,cornice-.042,-.328),.098);
    }
  }
  // Stepped circular mouldings, interrupted by the four radial bands.
  for(const r of [1.087,1.937,2.603]){
    for(let quadrant=0;quadrant<4;quadrant++){
      const a=quadrant*pi/2;
      const margin=Math.asin(.139/r);
      const arc=sequence(17,a+margin,a+pi/2-margin);
      const row=(s:number,h:number):Vec3[]=>arc.map(t=>[(r+s)*Math.cos(t),h,(r+s)*Math.sin(t)]);
      const profile=[row(-.039,top),row(-.039,top-.042),row(-.018,top-.068),row(.036,top-.068),row(.044,top-.052),row(.044,top)];
      for(let j=1;j<profile.length;j++)f.join(j===3?m.ivory:m.plaster,profile[j],profile[j-1],false);
    }
  }
  for(let i=0;i<4;i++) {
    const t=frame(0,0,0,i*pi/2);
    const reach=i%2?w:d;
    t.box(m.ivory,0,top-.04,(reach+1.075)/2,.282,.082,reach-1.075);
    for(const s of pair) {
      t.box(m.plaster,s*.118,top-.079,(reach+1.094)/2,.028,.027,reach-1.094);
      t.box(m.plaster,s*.995,top-.04,reach-.182,1.712,.067,.057);
      t.box(m.plaster,s*1.823,top-.038,(reach+1.834)/2,.05,.064,reach-1.832);
    }
  }
}

function bowl(k:Gallery,z:number) {
  const {m}=k;
  const f=k.frame(galleryX,0,z);
  f.spin(m.bronze,0,0,0,[[.019,3.026],[.051,3.046],[.021,3.085],[.012,3.277],
    [.031,3.316],[.074,3.348],[.075,cornice]],10);
  f.spin(m.opal,0,0,0,[[.019,2.524],[.119,2.547],[.208,2.603],[.265,2.681],[.277,2.721]],16);
  f.spin(m.bronze,0,0,0,[[.006,2.478],[.025,2.497],[.041,2.513],[.038,2.536]],9);
  f.spin(m.brass,0,0,0,[[.252,2.693],[.28,2.703],[.285,2.737],[.27,2.746],[.248,2.74]],16);
  for(let i=0;i<12;i++) {
    const t=f.at(0,0,0,i*pi/6);
    drop(t,m.bronze,0,2.754,.267,.021,.066);
    if(i%4===0)t.tube(m.brass,[[0,2.764,.259],[0,2.925,.124],[0,3.069,.022]],.008,5);
  }
  k.light(galleryX,2.426,z,.891);
  k.light(galleryX,2.918,z,.455);
}

export function ceiling(k:Gallery) {
  ceilingTrim(k);
  chandelier(k);
  for (const z of [-1.736,2.533,6.695])bowl(k,z);
}
