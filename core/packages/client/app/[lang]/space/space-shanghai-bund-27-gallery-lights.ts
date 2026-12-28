import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { corridor, cos, east, flat, limit, middle, PI, pitch, signs, sin, top,
  type Kit, type Mat } from './space-shanghai-bund-27-gallery-kit';

function pendant(k:Kit,f:Face,x:number,h:number,d:number,w:number,t:number) {
  const lo=f(x,h-t,d),hi=f(x,h,d);
  for(let j=0;j<4;j++){
    const p=(i:number)=>f(x+w*cos(i*PI/2),h-t*.667,d+w*sin(i*PI/2));
    k.tri(k.m.prism,lo,p(j),p(j+1));
    k.tri(k.m.prism,hi,p(j+1),p(j));
  }
}

function flame(k:Kit,f:Face,x:number,h:number,z:number,q:number) {
  const {m,lathe}=k;
  lathe(f,x,z,[[.021*q,h-.044*q],[.072*q,h],[.026*q,h+.016*q],[.023*q,h+.128*q]],m.gold,6);
  lathe(f,x,z,[[.022*q,h+.113*q],[.046*q,h+.146*q],[.032*q,h+.201*q],[0,h+.261*q]],m.bulb,6);
}

export function sconce(k:Kit,f:Face,x:number,y:number){
  const {m,trim,rail}=k;
  trim(f,x,y,.018,.113,.302,.126,m.base,true);
  trim(f,x,y,.143,.073,.237,.034,m.gold);
  for(const s of signs) {
    rail([f(x,y-.046,.149),f(x+s*.069,y-.128,.217),f(x+s*.145,y-.097,.286),f(x+s*.155,y+.035,.304)],.021,m.gold);
    flame(k,f,x+s*.155,y+.041,.304,.914);
    pendant(k,f,x+s*.155,y-.084,.276,.026,.107);
  }
  const [u,v,d]=f(x,y+.112,.351);
  k.sources.push({x:u,y:v,z:d,power:.237});
}

// Three crystal baskets appear on the east elevation of the main room in
// the present club photograph. The central drops hang lower than the ring.
function chandelier(k:Kit,x:number,d:number,q:number,grand:boolean) {
  const {lathe,m,rail}=k;
  const y=top-q*1.014,axis=east(x,d);
  const radial=(r:number,h:number,a:number):Vec3=>axis(q*r*cos(a),y+q*h,q*r*sin(a));
  const metal=(pts:[number,number][],mat:Mat,n=12)=>
    lathe(axis,0,0,pts.map(([r,h])=>[r*q,y+h*q]),mat,n);
  metal([[.013,.658],[.061,.677],[.032,.724],[.022,.782],[.154,.812],
    [.188,.876],[.23,.916],[.215,1.022]],m.gold);
  metal([[.074,-.338],[.291,-.247],[.367,-.187],[.421,-.073],
    [.439,.043],[.254,.187],[.09,.351],[.064,.721]],m.base);
  for(const [r,h,n] of [[.441,-.043,grand?18:12],[.338,-.187,grand?14:10],[.207,-.294,10]]){
    metal([[r-.045,h-.039],[r,h],[r+.007,h+.035]],m.gold,n);
    for(let i=0;i<n;i++){
      const a=2*PI*(i+.17)/n;
      pendant(k,axis,q*r*cos(a),y+q*(h+.014),q*r*sin(a),q*.052,q*(.124+(i%2)*.059));
    }
  }
  pendant(k,axis,0,y-.264*q,0,q*.131,q*.317);
  const count=grand?8:6;
  for(let j=0;j<count;j++) {
    const a=2*PI*(j+.291)/count,p=(r:number,h:number)=>radial(r,h,a);
    rail([p(.312,.081),p(.451,.012),p(.605,-.019),p(.681,.061),p(.678,.184)],q*.024,m.gold);
    rail([p(.043,.68),p(.103,.478),p(.219,.275),p(.426,.164),p(.577,.139),p(.666,.093)],q*.015,m.prism);
    flame(k,axis,q*.678*cos(a),y+q*.193,q*.678*sin(a),q);
    if(grand) {
      pendant(k,axis,q*.594*cos(a),y-q*.018,q*.594*sin(a),q*.043,q*.17);
      const chain:Vec3[]=[];
      for(let i=0;i<=4;i++)chain.push(radial(.677,.153-.144*sin(i*PI/4),a+i*PI/2/count));
      rail(chain,q*.015,m.gold,3);
    }
  }
  k.sources.push({x,y:y-.523*q,z:d,power:.47*q},{x,y:y+.326*q,z:d,power:.473*q});
  for(const s of signs)
    k.sources.push({x:x+.598*s*q,y:y+.296*q,z:d,power:.179*q});
}

export function lights(k:Kit){
  for(const j of [-2,-1,0,1,2]){
    const x=j*pitch;
    chandelier(k,Math.abs(j)<2?x*.861:x,middle,Math.abs(j)<2?1.039:.821,Math.abs(j)<2);
    const z=(corridor+limit)/2;
    k.lathe(flat,x,z,[[.04,top-.638],[.237,top-.539],[.251,top-.397],[.021,top-.339]],k.m.bulb,10);
    k.lathe(flat,x,z,[[0,top-.703],[.069,top-.661],[.058,top-.61]],k.m.gold,8);
    k.lathe(flat,x,z,[[.252,top-.48],[.265,top-.442],[.25,top-.389],[.024,top-.329],
      [.024,top-.076],[.154,top-.039],[.143,top+.003]],k.m.base,10);
    k.sources.push({x,y:top-.718,z,power:.439});
  }
}
