import * as THREE from 'three';
import {productMath} from './product_math.js';

const math=productMath(THREE);
// xyz and w for the rotation and dual part, plus the uniform scale of each
// joint. The artist's thumb scale survives independently of wrist scale.
const definitions=`
  uniform vec4 jointQ[26];
  uniform vec4 jointD[26];
  uniform float jointSize[26];
  attribute vec4 jointIds;
  attribute vec4 influence;
  vec3 handRotate(vec4 q,vec3 v){
    return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);
  }
`;
const skin=`
  ivec4 ids=ivec4(jointIds);
  vec4 reference=jointQ[ids.x];
  vec4 qr=vec4(0.0),qd=vec4(0.0);
  float handScale=0.0;
  for(int k=0;k<4;k++){
    int id=ids[k];
    vec4 q=jointQ[id];
    float weight=dot(q,reference)<0.0?-influence[k]:influence[k];
    qr+=weight*q;
    qd+=weight*jointD[id];
    handScale+=influence[k]*jointSize[id];
  }
  float invLength=inversesqrt(max(dot(qr,qr),0.0000001));
  qr*=invLength;
  qd*=invLength;
  vec3 shift=2.0*(qr.w*qd.xyz-qd.w*qr.xyz+cross(qr.xyz,qd.xyz));
  vec3 objectNormal=handRotate(qr,normal);
`;
const shoulder=new THREE.Vector3(-.003,-.016,-.004);
const forearmAxis=new THREE.Vector3(-.035,-1,-.012).normalize();
function forearm(parent,root,side){
  // Aim the forearm a little toward a loose elbow target in Blender space.
  const local=new THREE.Matrix4().multiplyMatrices(root,parent).invert();
  const aim=new THREE.Vector3(side==='R'?3.53:-3.53,-2.14,-1.72)
    .applyMatrix4(local).sub(shoulder).normalize();
  const q=new THREE.Quaternion().setFromUnitVectors(forearmAxis,aim);
  q.slerp(new THREE.Quaternion(),.64);
  const m=new THREE.Matrix4().makeRotationFromQuaternion(q);
  m.setPosition(shoulder.clone().sub(shoulder.clone().applyQuaternion(q)));
  return m.premultiply(parent);
}

export function makeHand(geometry,texture,skeleton,side){
  const rig=math.rigInfo(skeleton.sides[side]),names=Object.keys(rig.rest);
  if(names.length!==25)throw Error('Invalid pose channels');
  const [x,y,z]=skeleton.coordinate_system.center;
  const toViewer=new THREE.Matrix4().set(1,0,0,-x, 0,0,1,-z, 0,-1,0,y, 0,0,0,1);
  const real=new Float32Array(26*4),dual=new Float32Array(26*4),size=new Float32Array(26);
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:.55});
  material.onBeforeCompile=shader=>{
    shader.uniforms.jointQ={value:real};
    shader.uniforms.jointD={value:dual};
    shader.uniforms.jointSize={value:size};
    shader.vertexShader=definitions+shader.vertexShader
      .replace('#include <beginnormal_vertex>',skin)
      .replace('#include <begin_vertex>','vec3 transformed=handRotate(qr,position*handScale)+shift;');
  };
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.matrixAutoUpdate=false;

  function update(pose){
    const {root,bones}=math.forward(pose,rig);
    let wrist;
    for(let j=0;j<26;j++){
      const name=names[j];
      const matrix=j<25?bones[name].multiply(rig.inverse[name]):forearm(wrist,root,side);
      if(j===0)wrist=matrix;
      const t=math.dual(matrix);
      real.set(t.q,j*4);
      dual.set(t.d,j*4);
      const a=t.scale.elements;
      size[j]=(a[0]+a[4]+a[8])/3;
    }
    mesh.matrix.multiplyMatrices(toViewer,root);
    mesh.matrixWorldNeedsUpdate=true;
  }
  return {mesh,update};
}
