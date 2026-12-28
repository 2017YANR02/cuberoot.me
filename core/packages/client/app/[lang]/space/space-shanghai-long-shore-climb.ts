import * as THREE from 'three';
import type { Members } from './space-shanghai-tower-members';
import { offset } from './space-xuhui-kit';
import { grade } from './space-shanghai-long-shore-survey';
import { level } from './space-shanghai-long-shore-walk';
import { type Shore, up } from './space-shanghai-long-shore-kit';
import type { Vec3 } from './space-state';

// The artificial rock folds around the piers below the southern end of
// the former conveyor. The openings through the rock are real passageways.
export function climbing(q:Shore) {
  const {m,box,fill,trees}=q;
  const t=-Math.atan(.123);
  const at=(x:number,v:number)=>offset(131.386,240.068,t,x,(v-240.068)*1.00754);
  const pt=(x:number,h:number,v:number)=>up(at(x,v),h);
  const floor=grade+.163;
  box(m.plank,...pt(.3,.238,254.1),16.2,.084,73.99,t);
  box(m.coping,...pt(.3,.319,254.1),14.88,.108,72.43,t);
  const colors=[m.dark,m.coping,m.girder,m.yellow,m.oxide,m.pane,m.green];
  const rnd=()=>trees.random();
  // Sample the actual triangular facets. Each small hold is attached
  // to its own slope, without billboards or runtime textures.
  function face(b:Members,a:Vec3,c:Vec3,d:Vec3,density=1.68) {
    b.triangle(a,c,d);
    if(!density)return;
    const A=new THREE.Vector3(...a),U=new THREE.Vector3(...c).sub(A),V=new THREE.Vector3(...d).sub(A);
    const N=U.clone().cross(V),n=Math.round(.5*N.length()*density);
    const X=U.clone().normalize(),Y=N.normalize().clone().cross(X);
    for(let i=0;i<n;i++) {
      const k=.053+.894*Math.sqrt(rnd()), j=.057+.883*rnd();
      const P=A.clone().addScaledVector(U,k*j).addScaledVector(V,k*(1-j));
      // Keep the climbing field below four metres even where the
      // higher steel fascia continues up to the conveyor deck.
      if(P.y>floor+3.91)continue;
      const r=.043+Math.pow(rnd(),4)*.093;
      const f=(x:number,y:number,z:number):Vec3=>P.clone().addScaledVector(X,x*r)
        .addScaledVector(Y,y*r).addScaledVector(N,z*r).toArray();
      const material=colors[Math.floor(rnd()*colors.length)];
      const cap=f(.14,.131,.89);
      const base=[f(-1.19,.339,-.035),f(-.14,-.932,-.035),f(1.318,.246,-.035),f(.337,.89,-.035)];
      const lip=[f(-.846,.166,.534),f(-.035,-.753,.629),f(.918,.236,.584),f(.196,.671,.621)];
      for(let j=0;j<4;j++){
        material.quad(base[j],base[(j+1)%4],lip[(j+1)%4],lip[j]);
        material.triangle(lip[j],lip[(j+1)%4],cap);
      }
    }
  }
  const piers=[220.6,233.6,246.8,260.4,273.6,286.87];
  for(const [i,v] of piers.entries()) {
    const s=i%2?1:-1;
    const cap=(z:number)=>level(z)-.337;
    const lintel=(z:number)=>Math.min(3.438,level(z)-1.67);
    const top=(z:number)=>Math.min(3.989,cap(z)-.422);
    const h=lintel(v);
    const l=v-(i===0?2.18:4.12),r=v+(i===5?1.7:3.87);
    const terminus=i===5;
    for(const side of [-1,1]){
      const point=(z:number,x:number,y:number)=>pt(side*x,y,z);
      const tri=(b:Members,a:Vec3,c:Vec3,d:Vec3)=>side===1?face(b,a,c,d):face(b,a,d,c);
      const a=point(l+.25,1.812,floor), b=point(r-.29,1.862,floor);
      const c=point(l-.17,2.71,lintel(l)), d=point(r+.16,2.582,lintel(r));
      const e=point(v+.478*s,3.18,h*.587);
      const f=point(v-.4*s,2.26,top(v));
      const g=point(l,2.35,cap(l)),j=point(r,2.35,cap(r));
      const k=point(v+s*.3,2.38,cap(v));
      tri(m.salt,a,e,b);
      tri(i===2?m.green:m.ash,a,c,e);
      tri(i%3===0?m.coral:m.girder,b,e,d);
      tri(i%2?m.coral:m.ash,c,f,e);
      tri(i%2?m.salt:m.coral,d,e,f);
      tri(m.coral,c,g,f);
      tri(m.coral,d,f,j);
      tri(m.girder,f,g,k);
      tri(m.girder,f,k,j);
      if(!terminus) {
        const end=piers[i+1]-4.12;
        const p=point(end-.17,2.71,lintel(end)),q=point(end,2.35,cap(end));
        const o=point((r+end)*.5,2.816,(cap(r)+lintel(end))*.5);
        tri(m.coral,d,j,o);
        tri(m.girder,o,j,q);
        tri(m.coral,o,q,p);
        tri(i%2?m.green:m.ash,d,o,p);
      }
    }
    for(const side of [-1,1]) {
      const z=side===1?r:l;
      const foot=z+(side===1?-.29:.25),k=z+(side===1?.16:-.17);
      const w=side===1?1.862:1.812,x=side===1?2.582:2.71;
      m.green.quad(pt(-side*w,floor,foot),pt(side*w,floor,foot),
        pt(side*x,lintel(z),k),pt(-side*x,lintel(z),k));
      if(i===0&&side<0||terminus&&side>0) {
        m.coral.quad(pt(-side*x,lintel(z),k),pt(side*x,lintel(z),k),
          pt(side*2.35,cap(z),z),pt(-side*2.35,cap(z),z));
      }
    }
    if(!terminus){
      const z=piers[i+1]-4.12;
      m.girder.quad(pt(-2.582,lintel(r),r+.16),pt(2.582,lintel(r),r+.16),
        pt(2.71,lintel(z),z-.17),pt(-2.71,lintel(z),z-.17));
      m.opal.strut(pt(-1.29,(lintel(r)+lintel(z))*.5-.073,(z+r)*.5),
        pt(1.29,(lintel(r)+lintel(z))*.5-.073,(z+r)*.5),.064);
    }
  }
  // Hanging timber training board, yellow bars and its padded stem.
  box(m.coping,...pt(4.58,1.097,222.83),.702,1.524,.727,t);
  m.girder.strut(pt(4.58,1.763,222.83),pt(1.9,5.85,222.83),.412);
  for(let j=0;j<19;j++) {
    const v=222.83,h=1.716+j*.179,w=1.143+j*.063;
    box(m.tie,...pt(4.58,h,v),w,.163,2.157,t);
    if(j%2) m.yellow.strut(pt(4.58+w*.5+.036,h,v-.772),pt(4.58+w*.5+.036,h,v+.772),.083,7);
  }
  // Single freestanding boulder rotated about a low corner.
  const patch=[at(8.85,263.5),at(16.4,263.5),at(16.4,271.12),at(8.85,271.12)];
  fill(m.turf,patch,.288,.198);
  const axes=new THREE.Euler(.708,.068,-.793);
  const vertices:Vec3[]=[];
  // Sink the lowest corner exactly 30 mm into the grass. The extent
  // depends on the rotation, so avoid a floating tip after adjustments.
  const rotation=new THREE.Matrix4().makeRotationFromEuler(axes).elements;
  const cy=.258+1.602*(Math.abs(rotation[1])+Math.abs(rotation[5])+Math.abs(rotation[9]));
  for(let i=0;i<8;i++){
    const v=new THREE.Vector3(i&1?1:-1,i&2?1:-1,i&4?1:-1).multiplyScalar(1.602).applyEuler(axes);
    vertices.push(pt(12.63+v.x,cy+v.y,267.24+v.z));
  }
  const sides:[Members,number,number,number,number][]=[
    [m.girder,0,4,6,2],[m.girder,1,3,7,5],[m.green,0,1,5,4],
    [m.coral,2,6,7,3],[m.green,0,2,3,1],[m.green,4,5,7,6],
  ];
  for(const [mat,a,b,c,d] of sides){
    face(mat,vertices[a],vertices[b],vertices[c],1.1);
    face(mat,vertices[c],vertices[d],vertices[a],1.1);
  }
}
