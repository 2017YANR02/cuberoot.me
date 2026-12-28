import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import type { Members } from './space-shanghai-tower-members';
import { type IC, signs, pi } from './space-shanghai-west-intercity-kit';
import { armchair } from './space-shanghai-west-intercity-fittings';

// The duvet is a single cloth surface. The long sides roll over the
// mattress and hang independently of the returns at the foot.
function duvet(k:IC,x:number,z:number) {
  const {m,g}=k;
  const fold=(u:number)=>Math.max(0,Math.min(1,u));
  const sample=(u:number,v:number):Vec3=>{
    const r=2*v-1,d=Math.abs(r),sx=fold((u-.889)/.111),sz=fold((d-.816)/.184);
    const fallX=1-Math.cos(pi*sx/2),fallZ=1-Math.cos(pi*sz/2);
    const side=Math.sign(r);
    const lint=.006*Math.sin(19*u+7*v)*Math.cos(17*v)+.004*Math.sin(7*u-21*v);
    const pleat=.013*Math.sin(57*u+d*2)+.008*Math.sin(92*u-d*4);
    const foot=.015*Math.cos(29*v+7*u)+.01*Math.sin(38*v-7*u);
    const X=x+.518+1.687*Math.min(.889,u)+.094*Math.sin(sx*pi/2)
      +fallX*(.081+foot*1.66)+sz*.024*Math.sin(4*u);
    const Z=z+side*(1.187*Math.min(.816,d)+.09*Math.sin(sz*pi/2)
      +fallZ*(.072+pleat*1.43))+.009*Math.sin(4*u+7*v);
    const Y=.734+lint+(.017*Math.cos(8*v)-.01)*u-.35*fallX-.386*fallZ
      +.289*fallX*fallZ+.023*Math.sin(14*u)*(sz+sx)+.019*Math.exp(-38*u);
    return [X,Y,Z];
  };
  const grid=(nx:number,nz:number,point:(u:number,v:number)=>Vec3)=>{
    const p:number[]=[],uv:number[]=[],ix:number[]=[];
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/nz;
      p.push(...point(u,v));uv.push(u,v);
      const a=j*(nx+1)+i,b=a+nx+1;
      if(i<nx&&j<nz)ix.push(a,b,b+1,a,b+1,a+1);
    }
    const cloth=new THREE.BufferGeometry();
    cloth.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    cloth.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    cloth.setIndex(ix);cloth.computeVertexNormals();
    g.add(cloth,m.linen.material);
  };
  grid(36,40,sample);
  grid(7,40,(u,v)=>{
    const [a,b,c]=sample(.17*u,v);
    return [a-.024,b+.012+.035*Math.sin(pi*(u*.82+.14)),c+.008*Math.sin(pi*v)];
  });
  for(const v of [0,1])m.linen.chain(Array.from({length:37},(_,i)=>sample(i/36,v)),.012,5);
  m.linen.chain(Array.from({length:41},(_,i)=>sample(1,i/40)),.012,5);
}

// Inflate each pillow around its stitched perimeter, pinch the centre seam
// and keep a slight lean against the upholstered headboard.
function pillow(k:IC,x:number,y:number,z:number,lean:number,w:number) {
  const {g,m}=k;
  const shape=new RoundedBoxGeometry(1,1,1,3,.231);
  const p=shape.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const u=2*p.getX(i),v=2*p.getY(i),t=2*p.getZ(i);
    const volume=.36+.656*(1-.71*v*v)*(1-.521*t*t);
    const gather=.007*Math.sin(18*t+4*v)*Math.abs(v)**3;
    p.setXYZ(i,u*.168*volume+gather,.283*v*(1-.05*t*t),.5*w*t*(1-.083*v*v));
  }
  shape.computeVertexNormals();
  shape.rotateZ(lean);
  g.add(shape,m.linen.material,[x,y,z]);
}

function bedding(k:IC) {
  const {m,box,soft,drum}=k;
  const x=25.705,z=13.542;
  box(m.walnut,x+1.031,.153,z,2.126,.302,1.984);
  soft(m.taupe,x+1.036,.394,z,2.152,.202,2.01,.073);
  soft(m.linen,x+1.04,.576,z,2.121,.256,1.987,.097);
  duvet(k,x,z);
  for(const d of signs) {
    pillow(k,x+.141,.891,z+d*.493,.231,.966);
    pillow(k,x+.407,.878,z+d*.446,.363,.879);
    const pos=z+d*1.407;
    drum(m.black,26.028,.098,pos,.248,.182,.241,18);
    drum(m.oak,26.028,.453,pos,.282,.167,.282,24);
    drum(m.bronze,26.028,.542,pos,.267,.016,.267,24);
    for (const j of signs) for (const l of signs)
      m.black.strut([26.028+j*.166,.011,pos+l*.167],[26.028+j*.166,.376,pos+l*.167],.022,6);
    // Bedside control bank and the tapered opal sconces.
    box(m.black,25.621,.663,pos,.045,.147,.524);
    for(let i=0;i<5;i++) box(i===4?m.lamp:m.steel,25.649,.666,pos-.196+i*.096,.014,.079,.079);
    m.brass.strut([25.593,.903,pos],[25.859,.903,pos],.033,7);
    drum(m.brass,25.838,1.059,pos,.019,.328,.019,8);
    drum(m.lamp,25.838,1.317,pos,.168,.266,.088,14);
    drum(m.brass,25.838,1.46,pos,.022,.032,.022,8);
    box(m.black,25.654,1.122,z+d*.778,.048,.183,.081);
    m.brass.strut([25.677,1.148,z+d*.786],[25.789,1.094,z+d*.77],.033,6);
  }
  for (const dx of signs) for (const dz of signs)
    soft(m.taupe,25.596,.892+dx*.386,z+dz*.567,.127,.759,1.122,.029);
  box(m.amber,25.518,1.681,z,.032,.044,2.241);
  box(m.black,25.552,.51,z,.113,.187,3.466);
  box(m.amber,25.572,.382,z,.035,.027,3.421);
}

export function drape(k:IC,x:number,z:number,w:number,yaw:number,height=2.751) {
  const at=(u:number,y:number,d:number):Vec3=>[x+Math.cos(yaw)*u-Math.sin(yaw)*d,y,z+Math.sin(yaw)*u+Math.cos(yaw)*d];
  for(let j=0;j<2;j++) {
    const surf=j===0?k.m.taupe:k.m.linen;
    const width=j===0?w:w*.712;
    const count=j?36:27;
    const f=(i:number,up:boolean)=>{
      const t=i/count;
      const station=width*(t-.5)*(up?.84:1)+(j===1?.811*w:0);
      return at(station,up?height:.018+.011*Math.cos(9*t),.069*Math.sin(36*t+.35*(up?1:0))+.053*j);
    };
    for(let i=0;i<count;i++)surf.quad(f(i,false),f(i,true),f(i+1,true),f(i+1,false));
  }
}

export function television(k:IC,x:number,y:number,z:number,w:number,yaw:number,stand=false) {
  const {m,box}=k;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,h:number,d:number):Vec3=>[x+c*u-d*s,y+h,z+s*u+d*c];
  const h=w*.5625;
  box(m.black,...at(0,0,0),w,h,.072,yaw);
  box(m.shadow,...at(0,0,.041),w-.037,h-.036,.017,yaw);
  box(m.red,...at(.429*w,-.487*h,.042),.013,.009,.016,yaw);
  if(stand) {
    const base=at(0,-y+.024,-.053);
    k.drum(m.steel,...base,.236,.04,.234,20);
    k.drum(m.steel,...at(0,-y/2,-.075),.036,y,.036,10);
    box(m.black,...at(0,.011,-.074),.313,.16,.074,yaw);
  }
}

function rug(k:IC,b:Members,x:number,z:number,w:number,d:number) {
  const {m,box}=k;
  box(m.taupe,x,.009,z,w,.018,d);
  box(b,x,.02,z,w-.182,.011,d-.182);
  for (const sign of signs) {
    box(m.ash,x+sign*(w/2-.137),.027,z,.009,.004,d-.286);
    box(m.ash,x,.027,z+sign*(d/2-.137),w-.284,.004,.009);
  }
  // Woven checks in the exposed parts of the bedside rug.
  for(let i=0;i<23;i++)for(let j=0;j<21;j++){
    const u=-w/2+.195+(w-.39)*i/22,v=-d/2+.195+(d-.39)*j/20;
    if(u<.54&&Math.abs(v)<.955)continue;
    const x0=x+u,z0=z+v;
    m.taupe.quad([x0-.026,.028,z0-.038],[x0-.026,.028,z0+.038],[x0+.026,.028,z0+.038],[x0+.026,.028,z0-.038]);
  }
}

export function bedroom(k:IC) {
  const {m,box}=k;
  rug(k,m.walnut,27.148,13.557,3.183,3.222);
  bedding(k);
  armchair(k,m.graphite,29.057,.002,15.012,-2.54,.974);
  k.soft(m.graphite,28.428,.258,14.776,.684,.401,.507,.105,-.521);
  television(k,29.534,1.204,13.141,1.304,pi/2,true);
  drape(k,25.722,15.79,.511,0);
  drape(k,29.724,15.79,.458,pi);
  drape(k,29.831,15.471,.38,-pi/2);
  drape(k,30.013,11.479,.37,pi/2);
  for(const i of signs)box(m.black,25.494,2.422,13.541+i*.833,.011,.652,.012);
}
