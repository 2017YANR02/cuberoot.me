import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type Crown = [...base: Vec3, clear:number, crownHeight:number, major:number, minor:number, yaw:number, kind:number, seed?:number];
const up=new THREE.Vector3(0,1,0);
const corners=[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];

// Street trees occupy measured planting slots, not the centres of park
// triangles. Elliptical crowns turn along the bank. Several broad, uneven
// forks give the tallow a different profile from the upright privet.
export function avenueTree(g: CityGeometry, row: Crown, bark: THREE.Material, leaves: THREE.Material) {
  const [x,y,z,clear,h,rx,rz,yaw,species]=row;
  const privet=species===1||species===7, tallow=species===2;
  const bamboo=species===3, willow=species===4, cedar=species===5, ginkgo=species===8;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  let seed=row[9]??Math.round(x*7931+z*3037+h*1019);
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const base=new THREE.Vector3(x,y,z);
  const point=(u:number,v:number,w:number)=>new THREE.Vector3(x+c*rx*u-s*rz*w,y+clear+h*v,z+s*rx*u+c*rz*w);
  const limb=(a:THREE.Vector3,b:THREE.Vector3,r:number,t:number,n:number)=>{
    const delta=b.clone().sub(a);
    const geo=new THREE.CylinderGeometry(t,r,delta.length(),n,1,true);
    g.add(geo,bark,a.clone().lerp(b,.5).toArray(),new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));
  };
  const fork=point((random()-.5)*.115,tallow?-.026:.052,(random()-.5)*.125);
  const girth=bamboo?.041:THREE.MathUtils.clamp((clear+h)*.022,.101,.254);
  limb(base.addScaledVector(up,-.368),fork,girth,girth*.634,7);
  const pos:number[]=[],normals:number[]=[],uv:number[]=[];
  const centre=point(0,.498,0);
  const clusters=privet?7:bamboo?5:cedar?12:8;
  if (cedar) limb(fork,point(0,.986,0),girth*.68,.057,6);
  for(let i=0;i<clusters;i++){
    const a=i*2.39996+.37*random()+yaw;
    const level=(i+.137)/clusters;
    const v=bamboo?.21+.66*level:cedar?.063+.85*level:willow?.41+.416*level:.218+level*.567;
    const spread=cedar?.848*(1-level):ginkgo?.325+level*.402:bamboo?.427:willow?.796:privet?.427:.598;
    const radial=(i===clusters-1?.115:spread)*(.89+.247*random());
    const elbow=point(Math.cos(a)*radial*.614,v*(cedar?.96:.57),Math.sin(a)*radial*.614);
    const end=point(Math.cos(a)*radial,v,Math.sin(a)*radial);
    if (bamboo) {
      const stem=point(.248*Math.cos(a),-.043,.248*Math.sin(a));
      stem.y=y-.104;
      limb(stem,elbow,.034,.025,5);
    } else limb(cedar?point(0,v*.88,0):fork,elbow,girth*.451,girth*.259,4);
    limb(elbow,end,girth*.281,girth*.085,3);
    const n=privet?12:10;
    for(let j=0;j<n;j++){
      const t=j*2.4+random()*.59;
      const lift=(j+random())/n;
      const ray=new THREE.Vector3(Math.cos(t),lift*2.25-.87,Math.sin(t)).normalize();
      const anchor=end.clone().addScaledVector(ray,rx*(.12+.171*random()));
      const drooping=willow && i<clusters-1 && j>=2;
      const long=ray.clone().addScaledVector(up,drooping?-3.9:bamboo?1.42:cedar?.07:privet?.628:.407).normalize();
      if(drooping)anchor.y-=h*(.134+.214*random());
      const across=new THREE.Vector3(-Math.sin(t),.61*(random()-.5),Math.cos(t)).normalize();
      const size=rx*(drooping?.84:cedar?.469-level*.214:bamboo?.79:privet?.529:.463)*(.862+random()*.286);
      const width=size*(drooping?.315:bamboo?.27:.454);
      const normal=anchor.clone().sub(centre).addScaledVector(up,h*.126).normalize();
      for(const [u,w] of corners){
        const p=anchor.clone().addScaledVector(long,w*size).addScaledVector(across,u*width);
        // Bind the foliage to its planting envelope, including climbing
        // planted slopes. Leave the pavement below the branching clear.
        const height=(p.y-y-clear)/h;
        p.y=y+clear+h*(height<0?height*.34:height>1?1+(height-1)*.25:height);
        pos.push(p.x,p.y,p.z);
        normals.push(normal.x,normal.y,normal.z);
        uv.push(u<0?.002:.445,w<0?.995:.005);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.add(geometry,leaves);
}
