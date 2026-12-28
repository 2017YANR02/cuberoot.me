import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, pair, pi, tools, type Finish, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

// The central installation has 45 separate magnolia petals and six pairs
// of wings. The static model holds the six mechanisms at different phases.
export function crystalTree(k: ShangriLa,f: Face) {
  const {m}=k,{solid,rod,orb,drum}=tools(k,f);
  const limb=(a:Vec3,b:Vec3,r0:number,r1:number,mat:Finish=m.oak)=>{
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const axis=end.clone().sub(start);
    const geo=new THREE.CylinderGeometry(r1,r0,axis.length()+.014,7,1,false);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
    solid(mat,start.lerp(end,.5).toArray(),geo);
  };
  function blossom(x:number,y:number,z:number,a:number) {
    const {solid,orb}=tools(k,at(f,x,y,z,a));
    for(let j=0;j<3;j++) {
      // A narrow stem opens into a canted, cupped, faceted crystal petal.
      const geo=new THREE.SphereGeometry(1,9,7);
      const attr=geo.getAttribute('position'), size=.88+.21*Math.sin(a*3+j*5);
      for(let i=0;i<attr.count;i++) {
        const u=attr.getX(i), t=(attr.getY(i)+1)*.5, depth=attr.getZ(i);
        attr.setXYZ(i,size*(.109*u*(.82+.39*t)+.041*t*t),t*.332*size,
          size*(.032*depth+.159*t*t+.034*u*u));
      }
      geo.computeVertexNormals();
      solid(m.pink,[0,0,0],geo.rotateX(.12+j*.07).rotateY(2*j*pi/3));
    }
    orb(m.light,[0,.085,0],[.044,.071,.044],6);
  }
  drum(m.dark,[0,.097,0],1.223,.194,1.239,32);
  drum(m.champagne,[0,.199,0],1.196,.038,1.218,32);
  drum(m.marble,[0,.312,0],1.161,.202,1.194,32);
  drum(m.plant,[0,.433,0],1.095,.06,1.099,32);
  for(let i=0;i<38;i++) {
    const a=i*2.398,r=.993*Math.sqrt((i+.1)/38);
    orb(i%5?m.meadow:m.ivory,[r*Math.cos(a),.491+.027*Math.sin(i),r*Math.sin(a)],[.148,.113,.167],6);
  }
  const stem: Vec3[]=[[0,.405,0],[.127,1.032,.048],[-.044,1.793,.117],[.226,2.454,.015],
    [.174,3.035,.129],[.426,3.863,.104],[.331,4.469,-.081],[.543,5.199,-.242]];
  for(let i=1;i<stem.length;i++)limb(stem[i-1],stem[i],.223-.026*i,.197-.024*i);
  for(let i=0;i<15;i++) {
    const a=i*2.397+.213, h=2.97+.175*i, r=2.61-.097*i+.47*Math.cos(i*.87);
    const radial=(d:number,y:number,offset=0):Vec3=>[r*d*Math.cos(a+offset),y,r*d*Math.sin(a+offset)];
    const start=stem[1+Math.floor(i/3)];
    const elbow=radial(.48,start[1]+(h-start[1])*.46,.148);
    const tip=radial(.798,start[1]+(h-start[1])*.9,-.075);
    const flower=radial(1,h);
    limb(start,elbow,.107-i*.003,.066-i*.002);
    limb(elbow,tip,.071-i*.002,.038-i*.001);
    limb(tip,flower,.033,.014,m.champagne);
    const twig=radial(.839,h+.124,.239);
    limb(elbow,twig,.036,.012,m.champagne);
    orb(m.light,twig,[.044,.052,.041],7);
    blossom(...flower,a);
  }
  for(let j=0;j<6;j++) {
    const a=j*2*pi/6+.23,r=2.82+.47*Math.sin(j*1.92);
    const x=r*Math.cos(a),z=r*Math.sin(a),y=4.173+.77*Math.sin(2.39*j)+.137*j;
    const wing=tools(k,at(f,x,y,z,a+.31));
    rod(m.metal,[x,y,z],[x,7.867,z],.009);
    wing.drum(m.champagne,[0,.041,0],.045,.133,.035,9);
    wing.orb(m.ivory,[0,0,.052],[.072,.078,.195],9);
    wing.orb(m.ivory,[.004,.057,.22],[.058,.064,.066],7);
    wing.rod(m.champagne,[0,.057,.255],[0,.051,.32],.023);
    const slope=.127+.659*Math.sin(j*1.41);
    for(const s of pair) {
      for(let q=0;q<8;q++) {
        const len=.457-.017*q, ang=(q-2.61)*.154;
        const mid:Vec3=[s*(.071+Math.cos(ang)*Math.cos(slope)*len*.5),
          Math.sin(slope)*len*.5+.041*Math.sin(ang),.014-Math.sin(ang)*len*.5-.013*q];
        const leaf=new THREE.SphereGeometry(1,6,4).scale(len*.582,.022,.054);
        wing.solid(q%3===0?m.cotton:m.ivory,mid,leaf.rotateZ(s*slope).rotateY(s*ang));
      }
    }
  }
}
