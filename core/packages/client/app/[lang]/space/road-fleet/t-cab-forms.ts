import * as THREE from 'three';
import { block, place } from '../cybercab/interior-forms';
import { samples, skin } from '../cybercab/shell-surface';
import type { RoadKit, XYZ } from './kit';

export const sides = [-1,1] as const;
export type Side = typeof sides[number];
export type CabForms = ReturnType<typeof cabForms>;
type Group = THREE.Group;
type Material = THREE.Material;

// U runs from sill to header in each pane. The upper, shaded edge and
// black ceramic border stay aligned even on the swept door cut-out.
function cabGlass(k:RoadKit) {
  const pane=k.glass;
  const n=128, data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const h=i/(n-1), margin=Math.min(i,j,n-1-i,n-1-j);
    const shade=1-.48*THREE.MathUtils.smoothstep(h,.83,1);
    const tint=shade*(margin<2?.22:margin<4?.63:1);
    data.set([187*tint,219*tint,223*tint,255],(j*n+i)*4);
  }
  const map=new THREE.DataTexture(data,n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  pane.map=map;
  return pane;
}

export function mount(parent:Group, point:XYZ) {
  const group=new THREE.Group();
  group.position.set(...point);
  parent.add(group);
  return group;
}

// Build in body coordinates, even when the leaf has an inclined hinge.
export function joint(parent:Group, point:XYZ) {
  const pivot=mount(parent,point);
  const leaf=mount(pivot,[-point[0],-point[1],-point[2]]);
  return {pivot,leaf};
}

// The sweep has two independent curvatures and a finite wall thickness.
// Keep a hard normal break along the four edges of the returned lip.
export function panel(parent:Group, mat:Material, along:number[], across:number[],
  at:(u:number,v:number,face:number)=>XYZ) {
  function cover(u:number[],v:number[],fn:typeof at) {
    for (const w of [0,1]) {
      const p=fn(u[0],v[0],w), q=fn(u[0],v[0],1-w);
      skin(parent,mat,u.map(a=>v.map(b=>fn(a,b,w))),[p[0]-q[0],p[1]-q[1],p[2]-q[2]]);
    }
  }
  const edge=(a:number[],w:number)=>a[w*(a.length-1)];
  cover(along,across,at);
  cover(along,[0,1],(u,w,v)=>at(u,edge(across,v),w));
  cover(across,[0,1],(v,w,u)=>at(edge(along,u),v,w));
}

export function cabForms(k:RoadKit) {
  const {ride}=k;
  const pane=cabGlass(k);
  const finish=(color:number,roughness:number,metalness=0,emissive=0,intensity=0)=>
    new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:intensity});
  const liner=finish(0xcdb99d,.84);
  const trim=finish(0xac9881,.72);
  const graphite=finish(0x363a40,.56,.08);
  const silver=finish(0xb6cedd,.12,.68,0x506473,.25);
  const white=finish(0xdfeffe,.20,.23,0xf3faff,.45);
  const rearWork=white.clone();
  const amber=finish(0xff7912,.26,.09,0xff6506,.34);
  const red=finish(0xc80716,.22,.12,0xff0014,.3);
  const beacon=finish(0xff8618,.23,.11,0xff7404,.45);
  const box=(group:Group,mat:Material,p:XYZ,d:XYZ,r=0)=>block(group,mat,p,d,ride?0:r);
  function rod(group:Group,mat:Material,a:XYZ,b:XYZ,r:number,tip=r,n=ride?6:14) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const mesh=place(group,mat,new THREE.CylinderGeometry(tip,r,delta.length(),n),a);
    mesh.position.lerp(end,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    return mesh;
  }
  function rail(group:Group,mat:Material,p:XYZ[],r:number) {
    const curve=new THREE.CatmullRomCurve3(p.map(point=>new THREE.Vector3(...point)));
    const segments=ride?p.length-1:Math.max(8,p.length*2);
    return place(group,mat,new THREE.TubeGeometry(curve,segments,r,ride?5:9),[0,0,0]);
  }
  function bulb(group:Group,mat:Material,p:XYZ,r:XYZ) {
    const mesh=place(group,mat,new THREE.SphereGeometry(1,ride?9:20,ride?4:10),p);
    mesh.scale.set(...r);
    return mesh;
  }
  // Local +Z faces the field. A shallow lens sits proud of the rubber rim.
  function lamp(group:Group,p:XYZ,yaw:number,pitch:number,scale=1,lens=white) {
    const body=mount(group,p);
    body.rotation.set(pitch,yaw,0,'YXZ');
    body.scale.setScalar(scale);
    const shell=rod(body,k.black,[0,0,-.067],[0,0,0],.056,.063,ride?10:24);
    shell.scale.x=1.64;
    if (ride) {
      rod(body,lens,[0,0,-.001],[0,0,.008],.05,.046,10).scale.x=1.65;
      return;
    }
    rod(body,k.alloy,[0,0,.001],[0,0,.006],.052,.050,24).scale.x=1.65;
    bulb(body,lens,[0,0,.005],[.078,.047,.012]);
    for (const x of samples(-.052,.052,5)) {
      const half=.041*Math.sqrt(1-(x/.075)**2);
      rod(body,silver,[x,-half,.014],[x,half,.014],.0016,.0016,5);
    }
  }
  // Split, convex marker lenses share a single dark surround. The
  // tail-light version reserves the larger lower section for braking.
  function marker(group:Group,front:boolean) {
    const rx=front?.049:.116,ry=front?.082:.06,rz=front?.034:.022;
    const rim=rod(group,k.black,[0,0,-.041],[0,0,0],ry+.014,ry+.008,ride?14:28);
    rim.scale.x=(rx+.008)/(ry+.008);
    const seam=front?Math.PI/2:Math.acos(.165);
    for(const top of [true,false]) {
      const a=top?0:seam+.015, b=top?seam-.015:Math.PI;
      const lens=new THREE.SphereGeometry(1,ride?8:24,ride?3:9,0,Math.PI,a,b-a);
      const points=lens.getAttribute('position');
      for(let i=0;i<points.count;i++) {
        const x=points.getX(i),z=points.getZ(i);
        const rib=ride?0:.0014*z*Math.cos(16*x*Math.PI);
        points.setXYZ(i,rx*x,ry*points.getY(i),rz*z+rib);
      }
      lens.computeVertexNormals();
      group.add(new THREE.Mesh(lens,top?amber:front?white:red));
    }
    rod(group,k.rubber,[-rx,ry*Math.cos(seam),.001],[rx,ry*Math.cos(seam),.001],.002);
  }
  return {k,ride,pane,trim,liner,graphite,silver,white,rearWork,amber,red,beacon,box,rod,rail,bulb,lamp,marker};
}
