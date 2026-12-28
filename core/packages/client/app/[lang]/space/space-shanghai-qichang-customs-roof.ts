import type { Material } from 'three';
import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { court, depth, east, faces, ground, half, levels, north, south, west, type Customs } from './space-shanghai-qichang-customs-kit';

function stringCourse(k:Customs,y:number,m:Material,section:Point[]) {
  const parts=k.batch(m);
  for(const f of faces){
    const length=f===north||f===south?half:depth;
    const p=(s:number,j:number)=>f(s*(length+section[j][0]),section[j][1]+y,section[j][0]);
    for(let j=1;j<section.length;j++){
      parts.quad(p(-1,j-1),p(1,j-1),p(1,j),p(-1,j),y+section[j-1][1],-length,y+section[j][1],length);
    }
  }
}

function decks(k:Customs){
  const {m,slab,box,turn}=k;
  slab(m.granite,-half,half,.054,ground,-depth,depth);
  for(let i=1;i<4;i++){
    const y=levels[i];
    const ceiling=k.batch(m.plaster);
    for(const [z0,z1] of [[-depth,-6.11],[-6.11,-2.368],[-2.368,depth]]){
      ceiling.quad([-half,y-.172,z1],[-half,y-.172,z0],[half,y-.172,z0],[half,y-.172,z1]);
    }
    k.batch(m.granite).quad([-half,y,-depth],[-half,y,depth],[half,y,depth],[half,y,-depth]);
    stringCourse(k,y,m.brick,[[0,-.172],[0,0]]);
    if(i<3){
      stringCourse(k,y,m.rubbed,[[0,-.279],[.067,-.258],[.091,-.191],[.147,-.186],[.162,-.122]]);
      stringCourse(k,y,m.coping,[[.162,-.122],[.222,-.091],[.234,-.024],[.234,.004],[0,.004]]);
    }
    // Frosted lights under the gallery soffits and projecting bronze
    // washers on the envelope, modelled without any per-frame lights.
    for(const [x,z] of [[-8.371,-7.527],[-4.77,-7.527],[-1.615,-7.527],[1.615,-7.527],[4.77,-7.527],[8.018,-7.527],[-8.371,-4.393]]){
      turn(m.handle,x,z,[[.074,y-.249],[.121,y-.216],[.119,y-.17]],8);
      turn(m.opal,x,z,[[0,y-.394],[.091,y-.359],[.118,y-.29],[.095,y-.241]],8);
    }
    for(const x of [-9.42,-6.48,-3.204,0,3.204,6.48,9.42])
      box(m.coping,north,x-.036,x+.036,y-.407,y-.17,-3.09,-.546,'ends');
    if(i===3)continue;
    for(const [f,slots] of [[north,[-9.79,-3.247,3.247,9.79]],[west,[-8.81,-2.689,.041,8.709]],
        [east,[-7.722,-1.075,5.877]],[south,[-9.39,-5.739,-1.68,1.83,5.206,8.884]]] as const){
      for(const u of slots){
        box(m.metal,f,u-.071,u+.071,y-.005,y+.096,.059,.176);
        box(m.opal,f,u-.053,u+.053,y+.097,y+.106,.085,.155,'skin');
      }
    }
  }
  stringCourse(k,12.295,m.rubbed,[[0,-.215],[.111,-.163],[.161,-.163],[.161,-.084],[.129,-.041],[.129,.146]]);
  stringCourse(k,12.295,m.key,[[.124,.144],[.179,.152],[.234,.225],[.285,.236],[.285,.309]]);
  stringCourse(k,12.295,m.metal,[[.285,.309],[.306,.325],[.323,.458],[-.034,.458]]);
  for(const f of [north,west]){
    const n=f===north?78:35;
    const start=f===north?-9.603:-8.77,end=f===north?9.603:-.063;
    for(let i=0;i<n;i++){
      const u=start+(end-start)*(i+.5)/n;
      box(m.rubbed,f,u-.073,u+.073,12.044,12.151,-.004,.121,'bed');
    }
  }
}

function leadwork(k:Customs) {
  const {m,box,strut}=k;
  for(const [f,u] of [[south,.288],[east,-8.863],[west,8.845],[west,-8.903],[north,-9.968]] as const){
    const d=.287;
    strut(m.metal,f(u,court,d),f(u,12.711,d),.104,8);
    for(const y of [1.188,3.414,4.753,7.662,8.867,11.896]){
      strut(m.metal,f(u,y-.042,d),f(u,y+.042,d),.143,8);
      box(m.metal,f,u-.026,u+.026,y-.024,y+.024,-.011,d);
    }
    strut(m.metal,f(u,12.579,d),f(u,12.721,.152),.154,7);
  }
  for(const x of [-5.474,-2.942]){
    for(const y of [2.957,4.523,6.714]){
      box(m.shade,south,x-.047,x+.047,y,y+.315,-.007,.012,'bed');
    }
  }
}

function hip(k:Customs){
  const {m,batch,strut}=k;
  const x=half+.313,z=depth+.313,h=12.759,r=14.322,ridge=5.617;
  const nw:Vec3=[-x,h,-z],ne:Vec3=[x,h,-z],sw:Vec3=[-x,h,z],se:Vec3=[x,h,z];
  const l:Vec3=[-ridge,r,0],p:Vec3=[ridge,r,0];
  const roof=batch(m.roof);
  roof.quad(nw,l,p,ne,0,0,x*2,z);
  roof.quad(se,p,l,sw,0,0,x*2,z);
  roof.triangle(nw,sw,l,0,0,0,2*z,x-ridge,z);
  roof.triangle(se,ne,p,0,0,0,2*z,x-ridge,z);
  for(const [a,b] of [[nw,l],[ne,p],[sw,l],[se,p],[l,p]])strut(m.roof,a,b,.088,6);
  // Tight grey sheet seams taper into the two hips. The flat fold is
  // only several millimetres high, so use a narrow, inclined strip.
  const edges=batch(m.metal);
  for(const sign of [-1,1]){
    for(let j=-54;j<=54;j++){
      const u=j*.188,ratio=Math.min(1,(x-Math.abs(u))/(x-ridge));
      const end=z*(1-ratio),high=h+(r-h)*ratio;
      const a:Vec3=[u-.009,h+.0035,z*sign],b:Vec3=[u+.009,h+.0035,z*sign];
      const e:Vec3=[u-.009,high+.0035,end*sign],d:Vec3=[u+.009,high+.0035,end*sign];
      if(sign>0)edges.quad(a,b,d,e);else edges.quad(b,a,e,d);
    }
    for(let j=-48;j<=48;j++){
      const u=j*.188,t=1-Math.abs(u)/z,q=x-(x-ridge)*t,y=h+(r-h)*t;
      const a:Vec3=[x*sign,h+.004,u-.009],b:Vec3=[x*sign,h+.004,u+.009];
      const e:Vec3=[q*sign,y+.004,u-.009],d:Vec3=[q*sign,y+.004,u+.009];
      if(sign>0)edges.quad(a,e,d,b);else edges.quad(b,d,e,a);
    }
  }
  for(const u of [3.307,5.367]){
    k.slab(m.brick,u-.39,u+.39,13.635,15.161,-2.803,-1.748);
    k.slab(m.clay,u-.426,u+.426,15.076,15.153,-2.841,-1.71);
    k.slab(m.granite,u-.465,u+.465,15.148,15.272,-2.873,-1.677);
    k.slab(m.shade,u-.337,u+.337,15.272,15.278,-2.772,-1.768);
  }
}

function dormer(k:Customs,f:Face,front:number,back:number,w:number,h:number,ridge:number) {
  const {m,box,batch,strut}=k;
  const side=f===west;
  const finish=side?m.wood:m.plaster,wall=batch(finish);
  box(finish,f,-w,w,12.853,h,back,front);
  wall.triangle(f(-w,h,front),f(w,h,front),f(0,ridge,front));
  wall.triangle(f(w,h,back),f(-w,h,back),f(0,ridge,back));
  const roof=batch(m.roof);
  for(const sign of [-1,1]){
    const a=f(0,ridge+.037,front+.126),b=f(0,ridge+.037,back-.087);
    const c=f(sign*(w+.118),h-.012,back-.087),d=f(sign*(w+.118),h-.012,front+.126);
    if(sign===1)roof.quad(a,d,c,b);else roof.quad(a,b,c,d);
    strut(m.roof,a,d,.137,4,.152);
    strut(m.metal,d,c,.081);
  }
  if(side){
    for(let j=0;j<12;j++){
      const y=h+(ridge-h)*(j+.5)/12,x=w*(1-(j+.47)/12);
      box(m.joint,f,-x,x,y-.011,y+.011,front,front+.026,'bed');
    }
    return;
  }
  box(m.shade,f,-1.057,1.057,13.102,14.403,front-.005,front+.021,'bed');
  box(m.silk,f,-1.002,1.002,13.129,14.368,front+.023,front+.034,'skin');
  box(m.glass,f,-1.002,1.002,13.129,14.368,front+.037,front+.046,'skin');
  for(const x of [-1,-.5,0,.5,1])box(m.wood,f,x-.036,x+.036,13.126,14.394,front+.017,front+.117,'bed');
  for(const y of [13.149,13.528,13.947,14.367])box(m.wood,f,-1.035,1.035,y-.031,y+.031,front+.079,front+.127,'bed');
}

export function roof(k:Customs) {
  decks(k);
  leadwork(k);
  hip(k);
  dormer(k,north,-.664,-7.342,1.866,14.603,15.232);
  dormer(k,west,-1.226,-4.811,3.311,13.702,15.062);
}
