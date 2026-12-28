
import { L, axis, ellipse, field, mix, pi, tau, type OrbitKit } from './space-shanghai-west-orbit-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

const floor=L+.026;
const ceiling=floor+3.126;
const near=10.895,far=11.928;

function leaves(k:OrbitKit,u:number,v:number,height:number){
  const {m,batch,drum}=k;
  drum(u,v,floor,floor+.435,.145,m.bronze,12,.208);
  drum(u,v,floor+.431,floor+.449,.198,m.slate,12);
  for(let i=0;i<4;i++){
    const a=i*2.34;
    const branch=(t:number):Vec3=>[
      u+.245*t*t*Math.cos(a),floor+.42+t*(height-.102*i),v+.217*t*t*Math.sin(a)];
    batch(m.walnut).chain([branch(0),branch(.434),branch(1)],.021);
    for(let j=0;j<8;j++){
      const [x,h,z]=branch(.517+j*.067);
      const theta=a+j*2.453;
      const leaf=(w:number,d:number,y:number):Vec3=>[
        x+w*Math.cos(theta)-d*Math.sin(theta),h+y,z+w*Math.sin(theta)+d*Math.cos(theta)];
      const mid=leaf(.293,0,.087),tip=leaf(.449,0,-.023);
      const p=leaf(0,0,0),q=leaf(.251,-.085,.061),r=leaf(.217,.085,.061);
      batch(i%2?m.moss:m.jade).quad(p,r,mid,q);
      batch(m.moss).quad(q,mid,r,tip);
    }
  }
}

function tea(k:OrbitKit){
  const {m,box,drum,batch}=k;
  const x=3.075,z=10.173;
  box(x,floor+.749,z,2.353,.092,.798,m.walnut);
  for(const s of [-1,1]){
    box(x+.967*s,floor+.354,z,.133,.708,.686,m.walnut);
    for(const i of [-1,1]){
      const u=x+.51*i,v=z+s*.658;
      box(u,floor+.429,v,.462,.041,.457,m.walnut);
      for(const side of [-1,1]){
        box(u+.209*side,floor+.212,v-s*.184,.038,.424,.041,m.walnut);
        box(u+.208*side,floor+.446,v+s*.196,.043,.892,.043,m.walnut);
        batch(m.walnut).chain([[u+.203*side,floor+.851,v+s*.197],
          [u+.21*side,floor+.673,v+s*.127],[u+.217*side,floor+.606,v-s*.167]],.036);
      }
      const rail=field(8).map((j):Vec3=>[
        u+.478*(j/7-.5),floor+.879+.047*Math.sin(j*pi/7),v+s*(.192+.051*Math.sin(j*pi/7))]);
      batch(m.walnut).chain(rail,.059,6);
      box(u,floor+.682,v+s*.219,.116,.467,.032,m.walnut);
    }
  }
  box(x,floor+.803,z,1.769,.028,.207,m.slate);
  for(let i=-3;i<=3;i++){
    const u=x+i*.191;
    drum(u,z,floor+.817,floor+.835,.079,m.pearl,10);
    drum(u,z,floor+.835,floor+.899,.032,m.jade,10,.054);
    k.band(m.scrim,floor+.901,.041,.055,10,u,z);
    drum(u,z,floor+.898,floor+.902,.04,m.bronze,10);
  }
  const pot=x+.779;
  drum(pot,z,floor+.817,floor+.958,.061,m.pearl,12,.086);
  drum(pot,z,floor+.956,floor+.981,.078,m.pearl,12,.042);
  drum(pot,z,floor+.979,floor+.996,.018,m.brass,7);
  batch(m.pearl).strut([pot-.064,floor+.896,z],[pot-.142,floor+.972,z],.034,7);
  batch(m.brass).chain([[pot+.023,floor+.915,z],[pot+.151,floor+.931,z],[pot+.123,floor+.979,z],[pot+.049,floor+.961,z]],.012);
  leaves(k,4.337,9.153,1.346);
  // The frame is kept plain. No photographs or artwork textures are used.
  box(4.762,floor+1.603,10.636,.069,1.483,1.441,m.bronze);
  box(4.723,floor+1.603,10.636,.024,1.405,1.365,m.pearl);
}

function wine(k:OrbitKit){
  const {m,g,plate,strip,box,drum}=k;
  const x=-3.05;
  box(x,floor+.296,9.361,1.862,.412,.696,m.bronze);
  box(x,floor+.643,9.103,1.854,.396,.184,m.bronze);
  for(let i=-1;i<=1;i++)box(x+i*.597,floor+.495,9.424,.578,.129,.528,m.slate);
  for(const [u,v,a,mat] of [[-4.245,10.623,pi,m.walnut],[-3.546,11.828,pi*.66,m.hide]] as const){
    drum(u,v,floor,floor+.358,.288,m.bronze,12,.396);
    drum(u,v,floor+.354,floor+.446,.398,mat,18);
    for(const side of [-1,1]){
      const outer=side>0?.433:.358;
      const round=(t:number,h:number):Vec3=>{
        const b=a+3.239*(t-.5);
        return [u+Math.cos(b)*outer,floor+h,v+Math.sin(b)*outer];
      };
      strip(mat,14,t=>[round(t,.258),round(t,.604+.206*Math.sin(t*pi))],side<0);
    }
    const lid=(t:number,r:number):Vec3=>[u+Math.cos(a+3.239*(t-.5))*r,
      floor+.604+.206*Math.sin(t*pi),v+Math.sin(a+3.239*(t-.5))*r];
    strip(mat,14,t=>[lid(t,.433),lid(t,.358)]);
  }
  // Three separately supported lobes form the stone-topped coffee table.
  for(let i=0;i<3;i++){
    const a=i*tau/3,u=x+.268*Math.cos(a),v=10.553+.296*Math.sin(a),h=.281+.062*i;
    const top:Plan=field(24).map(j=>{
      const a=j*tau/24,r=.376+.047*Math.sin(a*5+i);
      return [u+r*Math.cos(a),v+r*Math.sin(a)*.75];
    });
    drum(u,v,floor,floor+h,.089,m.brass,12,.225);
    g.extrude({points:top},floor+h-.008,.037,m.hide);
    plate(top,floor+h+.032,m.jade);
  }
  leaves(k,-4.326,9.267,1.13);
  drum(-1.791,9.553,floor,floor+.847,.033,m.brass,9);
  drum(-1.791,9.553,floor+.814,floor+.915,.22,m.scrim,16,.127);
}

// Two small rooms between the hall and the large river-facing boardroom.
// Leave a full-height door in each timber lining of the axial passage.
function rooms(k:OrbitKit){
  const {m,plate,box,strip,batch}=k;
  for(const sign of [-1,1]){
    const face=(t:number,off:number,h:number):Vec3=>[
      sign*(1.157+3.698*t),floor+h,9.168-.816*t*t+off];
    const plan:Plan=field(17).map(i=>{
      const [u,,v]=face(i/16,0,0);
      return [u,v];
    });
    plan.push([4.855*sign,12.463],[1.157*sign,12.463]);
    plate(plan,floor,sign>0?m.travertine:m.fabric);
    plate(plan,ceiling,m.plaster,true);
    strip(sign>0?m.groove:m.walnut,16,t=>[face(t,0,0),face(t,0,4.011)],sign>0);
    strip(m.warm,16,t=>[face(t,.018,2.954),face(t,.117,2.954)],sign>0);
    strip(m.brass,16,t=>[face(t,.011,.013),face(t,.011,.384)],sign>0);
    if(sign>0)for(let i=0;i<31;i++){
      const t=(i+.434)/31;
      batch(m.walnut).strut(face(t,.055,.372),face(t,.055,2.964),.045,4,.083);
    }
    box(4.859*sign,floor+1.984,10.405,.134,3.976,4.121,m.groove);
    box(3.02*sign,floor+1.991,12.389,3.732,3.982,.073,m.mist);
    for(const [a,b,h] of [[9.133,near,0],[near,far,2.451],[far,12.573,0]]){
      box(sign*1.18,floor+(3.998+h)/2,(a+b)/2,.207,3.998-h,b-a,m.walnut);
      if(h)continue;
      const n=Math.ceil((b-a)/.057);
      for(let j=0;j<n;j++){
        const v=mix(a,b,(j+.478)/n);
        box(sign*1.059,floor+1.707,v,.043,3.414,.024,m.bronze);
      }
    }
    for(const v of [near,far])box(sign*1.169,floor+1.228,v,.266,2.456,.063,m.brass);
    box(sign*1.169,floor+2.455,(near+far)/2,.273,.064,far-near+.063,m.brass);
    box(sign*1.052,floor+3.353,10.86,.046,.035,3.107,m.warm);
  }
  box(0,floor+3.437,10.875,2.187,.183,3.171,m.plaster);
  // Fine outline of the stepped gate towards Tushan Bay.
  const gate:Vec3[]=[[-1.108,floor+2.693,9.231],[-.761,floor+2.693,9.231],
    [-.735,floor+2.78,9.231],[0,floor+2.927,9.231],[.735,floor+2.78,9.231],
    [.761,floor+2.693,9.231],[1.108,floor+2.693,9.231]];
  batch(m.brass).chain(gate,.046);
  for(const s of [-1,1])box(s*1.048,floor+1.337,9.231,.053,2.674,.071,m.brass);
  for(const v of [10.05,11.552]){
    k.drum(0,v,floor+3.302,floor+3.363,.073,m.bronze,9);
    k.drum(0,v,floor+3.295,floor+3.305,.042,m.light,9);
  }
  tea(k);
  wine(k);
}

function basin(k:OrbitKit) {
  const {m,plate,band,strip,drum,box}=k;
  const u=-8.648,v=8.721,r=1.793;
  const circle=(t:number,d:number,h:number):Vec3=>{
    const [x,z]=axis(mix(-.278,4.378,t),r+d);
    return [u+x,floor+h,v+z];
  };
  plate(ellipse(u,v,r,r,36),floor,m.slate);
  plate(ellipse(u,v,r,r,36),ceiling+.054,m.mist,true);
  strip(m.travertine,32,t=>[circle(t,0,3.447),circle(t,0,0)]);
  for(let i=0;i<18;i++){
    if(i===5||i===6||i===12||i===13)continue;
    const t=(i+.5)/18,a=mix(-.278,4.378,t);
    const [x,,z]=circle(t,-.095,0);
    const [ax,,az]=circle(i/18,-.105,0);
    box(ax,floor+1.558,az,.223,3.116,.029,m.walnut,a-.129);
    for(let j=0;j<3;j++){
      const h=.067+.983*j+.208*Math.sin(i*4.729+j)**2;
      box(x,floor+h,z,.225,.03,.443,m.walnut,a);
      if((i+j)%3===0)continue;
      const top=floor+h+.233+.305*Math.cos(2.403*i+j)**2;
      drum(x,z,floor+h+.015,top,.056,m.scrim,8);
      drum(x,z,top-.019,top+.071,.065,m.glass,8);
    }
  }
  drum(u,v,floor,floor+.859,.646,m.pearl,40,.671);
  drum(u,v,floor+.841,floor+.886,.682,m.pearl,40);
  band(m.mist,floor+.89,.626,.68,40,u,v);
  plate(ellipse(u,v,.628,.628,40),floor+.889,m.glass);
  for(let i=1;i<=5;i++)band(m.scrim,floor+.892,i*.101,i*.101+.006,28,u+i*.007,v);
  drum(u,v,ceiling-.22,ceiling+.061,.733,m.slate,32);
  drum(u,v,ceiling-.225,ceiling-.197,.621,m.light,32);
  band(m.steel,ceiling+.049,.84,1.296,40,u,v,true);
}

export function privateRooms(k:OrbitKit){
  rooms(k);
  basin(k);
}
