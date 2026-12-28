import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ceiling, ground, PI, signs, type Kit, type Mat } from './space-shanghai-bund-27-hall-kit';

export const eastWing=9.04, westWing=12.825, leftEnd=-8.86, rightEnd=6.94, width=2.35;

// The key turns around the bullnose of the stair. Map the tesserae to a
// radial strip there and to straight ribbons along the rest of the walls.
function fret(k:Kit,f:Face,w:number,h:number,back:Mat,ink:Mat,curved=false) {
  const {rect}=k;
  const n=Math.max(1,Math.round(w/(h*1.32))),p=w/n,t=h/10;
  const step=curved?h*.61:Infinity;
  rect(f,w/2,0,0,w,h,back,step);
  for(const s of signs)rect(f,w/2,s*(h/2-.3*t),.0022,w,.6*t,ink,step);
  // Two counter-running square hooks separated by one dark tessera.
  const strokes=[[0,0,7,1],[6,1,1,6],[2,6,4,1],[2,4,1,2],[0,2,5,1],[0,3,1,4],[4,3,1,2]];
  for(let i=0;i<n;i++)for(const [a,b,q,r] of strokes)
    rect(f,p*(i+(a+q/2)/8),t*(b+r/2-3.5),.0025,q*p/8,r*t,ink,step);
}

export function paving(k:Kit) {
  const {north,south,deck,m,axis}=k;
  deck(-width,width,4.846,eastWing,ground,m.floor,.435);
  deck(leftEnd,rightEnd,eastWing,westWing,ground,m.floor,.476);
  deck(north,south,westWing,16.621,ground,m.floor,.412);
  const key=(x:number,z:number,a:number,b:number)=>{
    const w=Math.hypot(a-x,b-z),u=(a-x)/w,v=(b-z)/w;
    fret(k,(t,p,h=0)=>[x+t*u+p*v,ground+.0034+h,z+t*v-p*u],w,.192,m.black,m.cream);
  };
  const a=width-.212,b=eastWing+.212,c=westWing-.212;
  for(const s of signs){
    const end=s<0?leftEnd+.19:rightEnd-.19;
    key(s*a,5.174,s*a,b-.096);
    key(s*a-s*.096,b,end-s*.097,b);
    key(end,b-.095,end,c+.095);
    key(end-s*.096,c,(s<0?north:south)-s*.12,c);
  }
  key(south-.212,c+.095,south-.212,14.444);
  // Stone nosing starts at d=14.73. Leave a margin for the projecting lip.
  const center:Point=[axis+.186,15.652],radius=1.106;
  key(south-.117,center[1]-radius,center[0],center[1]-radius);
  const turn:Face=(u,v,y=0)=>{
    const angle=u/radius,r=radius-v;
    return [center[0]-r*Math.sin(angle),ground+.0034+y,center[1]-r*Math.cos(angle)];
  };
  fret(k,turn,PI*radius/2,.192,m.black,m.cream,true);
  key(center[0]-radius,center[1],center[0]-radius,16.284);
  key(north+.212,c+.095,north+.212,16.284);
  key(north+.116,16.381,center[0]-radius+.096,16.381);
}

export function cornice(k:Kit,f:Face,w:number,h:number,ornate=false) {
  const {m,panel}=k;
  const trim=(level:number,t:number,d:number,mat:Mat)=>
    panel(f,0,h-level,d/2-.01,w,t,d,mat);
  trim(.054,.112,.162,m.cream);
  trim(.135,.06,.127,m.plaster);
  trim(.181,.039,.093,m.shade);
  trim(.323,.254,.063,m.plaster);
  trim(.465,.046,.082,m.cream);
  trim(.516,.053,.049,m.wall);
  if(ornate)fret(k,(u,y,z=0)=>f(u-w/2,h-.318+y,.057+z),w,.149,m.shade,m.plaster);
}

export function pier(k:Kit,x:number,z:number) {
  const {m,box,panel,rect}=k;
  box(x,1.948,z,.563,3.356,.638,m.wall);
  box(x,.439,z,.633,.316,.703,m.black);
  for(const [h,d,t] of [[.609,.59,.036],[3.379,.593,.058],[3.451,.631,.087],
    [3.574,.678,.164],[3.701,.732,.096],[3.774,.786,.051],[3.897,.872,.196]])
    box(x,h,z,d,t,d+.075,h===3.574?m.shade:m.wall);
  for(let i=0;i<4;i++){
    const a=PI*i/2, dx=Math.sin(a),dz=Math.cos(a);
    const w=i%2?.638:.563,d=i%2?.2815:.319;
    const f:Face=(u,y,v=0)=>[x+u*dz+(v+d)*dx,y,z-u*dx+(v+d)*dz];
    rect(f,0,1.964,.002,w-.149,2.411,m.shade);
    rect(f,0,1.958,.006,w-.187,2.368,m.pale,.49);
    for(const s of signs){
      panel(f,s*(w/2-.061),1.982,.012,.117,2.637,.049,m.wall);
      panel(f,s*(w/2-.12),1.941,.009,.018,2.375,.029,m.pale);
      panel(f,s*(w/2-.083),3.13,.031,.16,.107,.037,m.pale);
    }
    panel(f,0,3.096,.016,w-.225,.048,.042,m.shade);
    panel(f,0,.761,.014,w-.226,.064,.059,m.pale);
  }
}

// Cut real square recesses. Dentils alternate on each angled return,
// with independently shadowed mouldings at the rim and the inner step.
export function coffers(k:Kit,x0:number,x1:number,z0:number,z1:number,nx:number,nz:number,h=ceiling) {
  const {m,quad}=k,dx=(x1-x0)/nx,dz=(z1-z0)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x=x0+(i+.5)*dx, z=z0+(j+.5)*dz;
    for(let side=0;side<4;side++){
      const a=PI*side/2, c=Math.cos(a),s=Math.sin(a);
      const r=(side%2?dx:dz)/2,w=(side%2?dz:dx)/2;
      const point=(u:number,v:number,y:number):Vec3=>[x+u*c+(r-v)*s,h+y,z-u*s+(r-v)*c];
      const lip=(v:number,y:number,q:number,b:number,mat:Mat)=>{
        quad(mat,point(q-w,q,b),point(w-q,q,b),point(w-v,v,y),point(v-w,v,y));
      };
      lip(0,0,.116,0,m.plaster);
      lip(.116,0,.143,.029,m.cream);
      lip(.143,.029,.143,.117,m.shade);
      lip(.143,.117,.177,.117,m.cream);
      lip(.177,.117,.209,.165,m.plaster);
      const teeth=8,spacing=(2*w-.292)/teeth;
      for(let t=0;t<teeth;t++){
        const u=(t+.5-teeth/2)*spacing,l=u-spacing*.245,r=u+spacing*.245;
        quad(m.plaster,point(l,.157,.114),point(r,.157,.114),point(r,.157,.037),point(l,.157,.037));
        quad(m.cream,point(l,.157,.037),point(r,.157,.037),point(r,.143,.037),point(l,.143,.037));
      }
    }
    const f:Face=(u,v,d=0)=>[x+u,h+d,z+v];
    k.rect(f,0,0,.165,dx-.418,dz-.418,m.plaster);
  }
}

// Turned central finial, curved radial branches and two levels of opal
// shades. Diffuse spill is baked into UV0, no scene lights are created.
export function chandelier(k:Kit,x:number,z:number,h:number,scale=1,count=8) {
  const {turn,tube,g,m,sources}=k;
  const base=h-1.075*scale;
  turn(x,h,z,[[.012,-.081],[.067,-.069],[.085,-.038],[.155,-.035],[.16,.016],[.072,.03],[.072,.165]],m.bronze,14);
  g.beam([x,h-.032,z],[x,base+.172*scale,z],.023*scale,m.copper,.023*scale,true);
  const shape=(dx:number,dz:number,y:number,path:Point[],mat:Mat,n=10)=>
    turn(x+dx*scale,base+y*scale,z+dz*scale,path.map(([r,t])=>[scale*r,scale*t]),mat,n);
  shape(0,0,0,[[.009,-.163],[.052,-.102],[.047,-.078],[.117,-.04],[.155,.047],[.103,.087],[.095,.127],
    [.054,.171],[.076,.238],[.031,.346],[.102,.438],[.069,.493],[.02,.603]],m.copper,12);
  shape(0,0,0,[[.152,.026],[.158,.044],[.104,.06],[.1,.101],[.119,.111]],m.brass,12);
  shape(0,0,.387,[[.019,0],[.061,.023],[.077,.063],[.073,.112],[.029,.117]],m.brass);
  const bowl:Point[]=[[.021,0],[.114,.047],[.133,.109],[.117,.151],[.064,.182],[.012,.185]];
  for(let i=0;i<count;i++){
    const a=2*PI*i/count+.37,dx=Math.cos(a),dz=Math.sin(a);
    const raised=i%2===0 && count>5;
    const r=raised?.344:.473,v=raised?.391:.232;
    const p=(radius:number,y:number):Vec3=>[x+dx*radius*scale,base+y*scale,z+dz*radius*scale];
    tube([p(.078,.082),p(.204,.126),p(r-.043,v-.143),p(r,v-.087),p(r,v)],.019*scale,m.copper,9,5);
    tube([p(.115,.12),p(.198,.021),p(.247,.011),p(.269,.048),p(.242,.074)],.009*scale,m.brass,6,4);
    shape(r*dx,r*dz,v-.048,[[.018,0],[.074,.027],[.073,.049],[.028,.065]],m.bronze,8);
    shape(r*dx,r*dz,v,bowl,m.opal,8);
    if(!raised){
      const [u,py,b]=p(r*.71,-.025);
      g.beam([u,py+.095*scale,b],[u,py-.041*scale,b],.009,m.brass);
      turn(u,py-.085*scale,b,[[.003,-.012],[.027,.038],[.017,.077],[.003,.082]],m.cream,5);
    }
  }
  for(const [dy,power] of [[.354,.481],[.768,.184],[-.328,.21]])
    sources.push({x,y:base+dy*scale,z,power:power*scale});
}
