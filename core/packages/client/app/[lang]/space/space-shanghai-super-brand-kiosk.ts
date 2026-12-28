import { localFace } from './space-shanghai-block';
import { both, levels } from './space-shanghai-super-brand-plan';
import type { Atrium } from './space-shanghai-super-brand-kit';
import type { Vec3 } from './space-state';

const y=levels[0];

// A small freestanding concession among the round columns. The counter
// and its canopy return around a real service gap on the far side.
function counter(k:Atrium) {
  const {m,drum,circle,pane,rect}=k;
  const x=12.83,z=-3.63;
  const p=(i:number,r:number,h:number):Vec3=>{
    const a=(i+1)*Math.PI/12;
    return [x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
  };
  for(let j=0;j<22;j++){
    const wrap=(mat:typeof m.timber,r:number,h:number,s:number,t:number)=>{
      mat.quad(p(j,r,h),p(j,s,t),p(j+1,s,t),p(j+1,r,h));
    };
    wrap(m.gold,1.859,.021,1.874,.18);
    wrap(m.timber,1.86,.18,1.968,.943);
    wrap(m.warm,1.993,.874,1.996,.926);
    wrap(m.charcoal,2.014,.943,2.016,1.033);
    wrap(m.stone,2.016,1.033,1.285,1.033);
    wrap(m.metal,1.285,1.027,1.285,.017);
    m.gold.strut(p(j,1.866,.18),p(j,1.974,.941),.035);
    if(j%4===0){
      m.metal.strut(p(j,1.346,.973),p(j,1.346,3.093),.077);
      m.warm.strut(p(j,1.346,2.529),p(j,1.346,2.786),.143,6);
    }
  }
  for(const j of [0,22]){
    m.timber.quad(p(j,1.29,.019),p(j,1.862,.019),p(j,1.969,1.026),p(j,1.29,1.026));
  }
  // Recessed underside, bronze lip and continuous opal strip.
  drum(m.timber,x,z,y+3.107,.253,2.32,2.392,24);
  drum(m.red,x,z,y+3.184,.089,2.37,2.419,24,true);
  circle(m.gold,x,z,y+3.076,2.36,.099,24);
  circle(m.lamp,x,z,y+3.069,2.239,.249,24);
  circle(m.paint,x,z,y+3.092,1.984,.646,24);
  for(let j=0;j<5;j++){
    const t=(j+5.5)*Math.PI/12;
    const f=localFace(x,z,t-Math.PI/2);
    rect(m.metal,f,[0,y+1.093,1.619],[.37,.118,.571]);
    for(const s of both){
      const [u,,v]=f(0,y+1.14,1.612+s*.127);
      drum(j%2?m.taupe:m.warm,u,v,y+1.152,.19,.092,.112,8);
      drum(m.paint,u,v,y+1.348,.027,.113,.111,8);
    }
    pane(m.glass,f,-.243,.243,y+1.041,y+1.559,1.939);
    rect(m.glass,f,[0,y+1.567,1.624],[.401,.025,.663]);
    pane(m.paint,f,-.076,.076,y+.965,y+1.03,2.022);
  }
}

// Polished inlays lead to the lift-side seating. The floor is a single
// continuous slab. These arcs do not mask openings or change the grade.
export function courtDetails(k:Atrium) {
  const {m,drum,circle}=k;
  circle(m.gold,1.64,-1.184,y+.009,7.192,.089,52);
  circle(m.charcoal,1.64,-1.184,y+.008,6.718,.147,52);
  for(const [x,z] of [[-5.824,-9.452],[9.462,10.778]]){
    drum(m.charcoal,x,z,y+.014,.279,1.254,1.264,16);
    drum(m.timber,x,z,y+.283,.093,1.44,1.459,16,true);
    drum(m.plum,x,z,y+.376,.148,1.446,1.401,16);
    drum(m.soffit,x,z,y+.519,.389,.756,.771,16,true);
    drum(m.plum,x,z,y+.908,.135,.791,.742,16);
  }
  counter(k);
}
