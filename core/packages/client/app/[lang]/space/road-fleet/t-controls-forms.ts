import * as THREE from 'three';
import { place } from '../cybercab/interior-forms';
import type { XYZ } from './kit';

export const tractorWheel={hub:[0,1.99,.15] as XYZ,rake:-.74,radius:.211,grip:.016};

// Seats and wheel share one leather map. Its first 112 columns wrap the
// 100 mm section of the rim, leaving a guard band on either side of the cut.
function upholstery() {
  const w=512,h=96,cut=112,texels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const grain=(x*47+y*29+x*y*5)%13-6;
    let shade=179+grain;
    if(x<cut) {
      // Slanted cross-stitching on the inner face of the hand grip.
      const across=Math.abs(x-47);
      if(across<2) shade=90;
      if(across<=5 && (y+across)%8<2) shade=238;
      if(across===5 && (y+across)%8<3) shade=85;
    } else {
      const edge=Math.min(x-cut,w-1-x),join=Math.abs(edge-79);
      if(join<2) shade=94;
      else if((join===4 || join===8) && y%8<6) shade=236;
      else if(edge>89) {
        // The pulled seam curves slightly across each padded centre panel.
        const row=(y+Math.round(8*((edge-200)/111)**2))%h;
        const hole=(x+(y&4?2:0))%4===0 && y%4===0;
        const crease=Math.min(row,h-row);
        shade=hole?87:202+grain-Math.max(0,6-crease)*7;
        if(crease===1) shade=136;
      }
    }
    const offset=4*(w*y+x);
    texels[offset]=shade; texels[offset+1]=shade*.895;
    texels[offset+2]=shade*.77; texels[offset+3]=255;
  }
  const map=new THREE.DataTexture(texels,w,h);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return {
    material:new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0006,roughness:.64}),
    gripU:(u:number)=>(5+u*(cut-10))/w,
    padU:(u:number)=>(cut+4+u*(w-cut-8))/w,
  };
}

export function trim() {
  const finish=(color:number,roughness=.54)=>new THREE.MeshStandardMaterial({color,roughness});
  return {
    hide:upholstery(),
    sand:finish(0xac9881), stone:finish(0xcdb99d), umber:finish(0x756452),
    leather:finish(0xb19c85,.62), seam:finish(0xead7bb,.74),
    orange:finish(0xff8007,.41), red:finish(0xc22a24,.45),
  };
}
export type Trim=ReturnType<typeof trim>;

export function pivot(parent:THREE.Object3D,at:XYZ,tilt=0,yaw=0,roll=0) {
  const group=new THREE.Group();
  group.position.set(...at);
  group.rotation.set(tilt,yaw,roll,'YXZ');
  parent.add(group);
  return group;
}

export function pin(parent:THREE.Object3D,mat:THREE.Material,a:XYZ,b:XYZ,r:number,n=12,end=r) {
  const start=new THREE.Vector3(...a), shaft=new THREE.Vector3(...b).sub(start);
  const mesh=place(parent,mat,new THREE.CylinderGeometry(end,r,shaft.length(),n),
    start.addScaledVector(shaft,.5).toArray());
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),shaft.normalize());
  return mesh;
}

// Successive horizontal sections of a moulding, from the bottom up. Fractional
// exponents move the shoulders towards a soft rectangle. Use 1 for round parts.
export type Section=[y:number,width:number,depth:number,x?:number,z?:number];
export function shell(parent:THREE.Object3D,mat:THREE.Material,rows:Section[],n:number,power=.48) {
  const vertices:number[]=[],uv:number[]=[],index:number[]=[];
  const curve=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v)<1e-10?0:Math.abs(v),power);
  rows.forEach(([y,w,d,x=0,z=0],i)=>{
    for(let j=0;j<n;j++) {
      const a=j*Math.PI*2/n, vx=curve(Math.cos(a)), vz=curve(Math.sin(a));
      vertices.push(x+vx*w/2,y,z+vz*d/2);
      uv.push(.5+vx*.5,y);
      if(!i) continue;
      const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;
      index.push(p,p+n,q,q,p+n,q+n);
    }
  });
  // Duplicate the end perimeter for a sharp parting line at the flat cap.
  for(const row of [0,rows.length-1]) {
    const start=vertices.length/3;
    for(let j=0;j<n;j++) {
      const offset=(n*row+j)*3;
      vertices.push(vertices[offset],vertices[offset+1],vertices[offset+2]);
      uv.push(vertices[offset],vertices[offset+2]);
      if(j>1) index.push(start,start+(row?j:j-1),start+(row?j-1:j));
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return place(parent,mat,g,[0,0,0]);
}
