import type { Vec3 } from './space-state';
import { between, front, length, localFace, offsetPoint, planPoint, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, both, steps, type BankKit } from './space-bund-russo-kit';

// Keep the skew of the Jiujiang Road and service-lane elevations through
// the roof hips. A constant inset leaves parallel top and bottom eaves.
export function bankRoof(k: BankKit, plan: Plan, street: Face) {
  const {g,m,box,flat,solid,edge,rib,cornice} = k;
  const wrapped=[plan[plan.length-1],...plan,plan[0]];
  const inset=(d:number) => plan.map((_,i)=>offsetPoint(wrapped,i+1,d));
  const line = (p: Plan,y: number): Vec3[] => [...p,p[0]].map(([x,z])=>[x,y,z]);
  function trim(profile: Plan, mat=m.trim) {
    for(let j=1;j<profile.length;j++){
      const [y0,d0]=profile[j-1], [y1,d1]=profile[j];
      ribbon(g,line(inset(-d0),y0),line(inset(-d1),y1),mat);
    }
  }
  // Continuous sill courses, fascia, shadow gap and projecting cornice.
  trim([[3.779,-.144],[3.779,.084],[3.864,.131],[3.905,.223],[3.962,.229]],m.block);
  trim([[3.962,.229],[3.968,.353],[4.218,.353],[4.248,.422],[4.302,.422],[4.302,-.49]],m.stone);
  trim([[15.087,-.401],[15.087,.341],[15.244,.341],[15.323,.436],
    [15.385,.436],[15.398,.337],[15.517,.337],[15.573,.455],[15.656,.455]],m.trim);
  trim([[15.656,.455],[15.67,.255],[16.72,.255],[16.75,.29],[16.836,.29]],m.stone);
  trim([[16.836,.29],[16.907,.451],[16.987,.451],[17.014,.349],
    [17.104,.349],[17.174,.523],[17.272,.523]],m.trim);
  trim([[17.272,.523],[17.313,.296],[17.659,.296],[17.659,1.048]],m.inset);
  trim([[17.659,1.048],[17.771,1.048],[17.818,.994],[17.923,1.123],[18.063,1.156],
    [18.104,1.234],[18.183,1.234],[18.183,-.586],[18.01,-.586]],m.trim);

  // The roof is standing seam grey sheet metal on both slopes. The photo
  // from across the river shows a square hipped monitor with five lights.
  function slope(lo: Plan, bottom: number, hi: Plan, top: number, pitch: number) {
    ribbon(g,line(lo,bottom),line(hi,top),m.roof);
    for(const i of steps(4)){
      const j=(i+1)%4;
      const a=lo[i], b=lo[j], c=hi[i], d=hi[j], w=length(a,b);
      const dx=(b[0]-a[0])/w, dz=(b[1]-a[1])/w;
      const proj=([x,z]:Point)=>(x-a[0])*dx+(z-a[1])*dz;
      const s0=proj(c), s1=proj(d);
      const n=Math.round(w/pitch);
      for(let h=1;h<n;h++){
        const s=w*h/n;
        const side=s<s0 ? a : b;
        const rise=s<s0 ? s/s0 : s>s1 ? (w-s)/(w-s1) : 1;
        const u=between(a,b,s/w);
        const v=rise===1 ? between(c,d,(s-s0)/(s1-s0)) : between(side,s<s0?c:d,rise);
        const run = (q:number,y:number): Vec3[] => [
          [u[0]+dx*q,bottom+y,u[1]+dz*q],[v[0]+dx*q,bottom+(top-bottom)*rise+y,v[1]+dz*q],
        ];
        ribbon(g,run(0,.038),run(-.018,.004),m.seam);
        ribbon(g,run(.018,.004),run(0,.038),m.seam);
      }
      g.beam([a[0],bottom+.035,a[1]],[c[0],top+.048,c[1]],.122,m.seam);
    }
  }
  // Front and south aerial photographs show five windows on each
  // exposed face of a nearly square lantern. Pull both ends of the long
  // parcel in further than the sides, keeping the hip surfaces planar.
  const lantern=(d:number):Plan=>{
    const ring=inset(d);
    const [originX,originZ]=planPoint(street,0), [shiftX,shiftZ]=planPoint(street,1.299);
    return ring.map((a,i)=>{
      const b=ring[3-i], c=ring[i%2===0 ? i+1 : i-1];
      const clearance=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/length(a,c);
      const [x,z]=between(a,b,(i<2 ? 2.763 : 3.548)/clearance);
      return [x+shiftX-originX,z+shiftZ-originZ];
    });
  };
  const base=inset(.91), top=lantern(12.016);
  g.extrude({points:inset(.374)},17.793,.428,m.roof);
  slope(base,18.188,top,21.342,.566);
  const pavilion=lantern(11.938);
  g.extrude({points:pavilion},21.19,3.435,m.block);
  for(const i of steps(4)){
    const a=pavilion[i], b=pavilion[(i+1)%4], w=length(a,b), f=front(a,b);
    const count=5, pitch=w/count;
    for(let n=0;n<count;n++){
      const x=pitch*(n-(count-1)/2);
      box(f,x,22.972,.022,pitch*.821,1.648,.043,m.inset);
      flat(f,x,22.971,.056,pitch*.745,1.484,n%4===2?m.blue:m.dark);
      box(f,x,22.968,.093,.084,1.543,.093,m.frame);
      box(f,x,23.437,.09,pitch*.767,.082,.11,m.frame);
      box(f,x,22.141,.081,pitch*.853,.121,.194,m.trim);
      if(n>0)box(f,x-pitch/2,22.93,.079,.113,3.314,.21,m.stone);
    }
    box(f,0,24.38,.108,w,.183,.285,m.seam);
    box(f,0,24.544,.118,w+.47,.172,.548,m.frame);
  }
  const centre=between(between(pavilion[0],pavilion[1],.5),between(pavilion[2],pavilion[3],.5),.5);
  const eave=lantern(11.515), peak=eave.map(p=>between(centre,p,.023));
  slope(eave,24.568,peak,26.707,.388);
  g.extrude({points:peak},26.663,.075,m.seam);
  const finial=localFace(centre[0],centre[1],0);
  k.turned(finial,0,0,[[.238,26.656],[.222,26.774],[.132,26.792],[.124,26.929],
    [.212,27.013],[.267,27.167],[.224,27.307],[.123,27.411],[.179,27.512],
    [.171,27.625],[.093,27.699],[.126,27.799],[.085,27.91],[.016,27.948]],m.frame,10);
  box(finial,0,28.323,0,.021,.821,.021,m.frame);

  function service(x: number, z: number, w: number, d: number, y: number) {
    const h=y-18.31;
    box(street,x,18.31+h/2,z,w,h,d,m.ashlar);
    box(street,x,y,z,w+.218,.164,d+.218,m.stone);
    box(street,x,y+.128,z,w-.196,.12,d-.19,m.seam);
    for(const s of both){
      for(const dy of [.297,1.036]){
        box(street,x,y+dy,z+s*d/2,w,.041,.046,m.frame);
        box(street,x+s*w/2,y+dy,z,.046,.041,d,m.frame);
      }
      for(const i of steps(6)) {
        box(street,x+(i/5-.5)*w,y+.59,z+s*d/2,.052,.914,.049,m.frame);
        if(i!==0&&i!==5)box(street,x+s*w/2,y+.59,z+(i/5-.5)*d,.049,.914,.052,m.frame);
      }
    }
  }
  // North access enclosure, south air intake with a folded elbow and
  // the narrow dormer behind the flag. The far-side runs are estimates.
  service(12.546,-19.414,5.721,4.942,22.149);
  box(street,13.291,22.968,-20.072,2.754,1.379,2.193,m.stone);
  box(street,13.291,23.649,-20.072,2.845,.119,2.284,m.trim);
  for(const s of both)for(const i of steps(21)){
    box(street,12.546+(i-10)*.263,22.754,-19.414+s*2.471,.022,.863,.024,m.frame);
  }
  box(street,-15.64,19.728,-22.7,3.17,2.799,2.624,m.stone);
  box(street,-15.64,21.123,-22.7,3.28,.139,2.796,m.seam);
  const intake:Plan=[[-11.917,19.633],[-11.917,21.114],[-12.015,21.449],[-12.324,21.674],
    [-12.629,21.757],[-15.263,21.757],[-15.263,21.347],[-12.741,21.347],
    [-12.456,21.233],[-12.371,21.041],[-12.371,19.633]];
  solid(street,intake,-23.137,.857,m.roof);
  box(street,-15.772,21.645,-22.7,1.139,.917,1.314,m.roof);
  for(const x of [-16.091,-15.41,-13.856,-12.701])
    box(street,x,21.552,-22.7,.071,x<-15?1.259:.474,x<-15?1.373:.916,m.seam);
  for(const x of [-13.512,-12.936])box(street,x,20.484,-22.7,.104,1.815,.117,m.seam);
  box(street,-.436,19.933,-4.371,1.976,2.883,3.481,m.roof);
  box(street,-.436,21.367,-4.371,2.114,.118,3.589,m.seam);
  box(street,-.436,20.188,-2.605,1.543,2.207,.136,m.frame);
  for(const i of steps(15))box(street,-.436,19.215+i*.138,-2.532,1.475,.058,.051,m.seam);

  // Plain coping along the three return elevations. At the Bund there
  // are six quarter-circle acroteria, flanking tablets and a stepped axis.
  for (const i of steps(4)){
    const a=plan[i], b=plan[(i+1)%4], f=front(a,b), w=length(a,b);
    const east=i===0;
    const y=east?19.178:18.823;
    box(f,0,(y+18.108)/2,-.183,w,y-18.108,.417,east?m.coping:m.stone);
    box(f,0,y,-.165,w+.074,.145,.502,east?m.coping:m.trim);
    const n=Math.round(w/.93);
    for(const j of steps(n))box(f,(j-(n-1)/2)*w/n,y+.333,-.317,.024,.608,.025,m.iron);
    for(const dy of [.163,.574])box(f,0,y+dy,-.317,w,.028,.03,m.iron);
    const brackets = Math.round(w/.738);
    for(const j of steps(brackets)){
      const x=(j-(brackets-1)/2)*w/brackets;
      box(f,x,17.546,.641,.301,.258,.714,m.stone);
      if(east)box(f,x,17.413,.622,.229,.088,.62,m.trim);
    }
    if(east){
      for(const j of steps(22))flat(f,(j-10.5)*w/22,18.681,.029,.019,.821,m.inset);
      for(const j of steps(n))for(const a of [-3,-2,-1,1,2,3]){
        const x=(j-(n-1)/2+a/7)*w/n;
        flat(f,x,y+.363,-.313,.021,.408,m.iron);
      }
    }
  }
  for(const s of both) {
    const x=s*12.736;
    box(street,x,19.499,-.094,3.594,1.324,.853,m.coping);
    cornice(street,x,20.022,-.672,3.943,.328,1.117,m.coping);
    solid(street,[[x-1.711,20.31],[x,21.009],[x+1.711,20.31]],-.536,.932,m.coping);
    box(street,x,19.756,.367,2.674,.177,.222,m.trim);
    for(const a of both) {
      box(street,x+a*1.127,19.484,.384,.465,.523,.245,m.stone);
      for(const i of [-1,0,1])box(street,x+a*1.127+i*.146,19.19,.392,.111,.141,.151,m.trim);
    }
    for(const [centre,sign] of [[3.054,1],[8.619,-1],[16.867,1]]) {
      const x=centre*s, corner=x+s*sign*.293;
      const start=sign*s===1 ? 0 : Math.PI/2;
      const rim=arc(corner,19.502,.694,.702,8,start,start+Math.PI/2);
      const fan: Plan = [[corner,19.502],...rim];
      box(street,x,19.283,-.128,.864,.459,.664,m.stone);
      solid(street,fan,-.381,.505,m.coping);
      edge(street,rim,.169,arc(corner,19.502,.607,.612,8,start,start+Math.PI/2),.141,m.trim);
      for(const j of [1,2,3])rib(street,[[corner,19.502],rim[j*2]],.132,.042,m.trim);
    }
  }
  box(street,0,19.414,-.216,3.591,.664,.714,m.stone);
  box(street,0,19.774,-.272,2.214,.853,.836,m.stone);
  box(street,0,20.226,-.243,1.319,.614,.736,m.stone);
  box(street,0,19.831,.164,1.78,.418,.091,m.inset);
  box(street,0,19.764,.214,1.611,.319,.103,m.stone);
  const mast=planPoint(street,0,-.906);
  g.box([.68,2.347,.686],[mast[0],19.353,mast[1]],m.stone);
  return street(0,20.48,-.906);
}
