import type { Pose, Skeleton } from './motion-types.ts';
import type { Side } from './types.ts';
import * as THREE from 'three';
import { productMath } from './product_math.ts';

const math = productMath(THREE);
// xyz and w for the rotation and dual part, plus the uniform scale of each
// joint. The artist's thumb scale survives independently of wrist scale.
const definitions = `
  uniform vec4 jointQ[26];
  uniform vec4 jointD[26];
  uniform float jointSize[26];
  uniform vec4 segments[15];
  attribute float nail;
  attribute vec4 jointIds;
  attribute vec4 influence;
  vec3 handRotate(vec4 q,vec3 v){
    return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);
  }
`;
const skin = `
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
// Soft studio lighting using the same view-relative light directions as the film.
// A separate nail response and skin relief share the colour texture and draw call.
const varyings = `
  varying vec3 surfaceNormal;
  varying vec3 toEye;
  varying vec4 restAndNail;
  varying float occlusion;
`;
const geometryStage =
  skin +
  `
  vec3 transformed=handRotate(qr,position*handScale)+shift;
  vec3 world=(modelMatrix*vec4(transformed,1.0)).xyz;
  surfaceNormal=normalMatrix*objectNormal;
  toEye=-(modelViewMatrix*vec4(transformed,1.0)).xyz;
  restAndNail=vec4(position*1000.,nail);
  // Soft contact darkening where fingers face the cube or each other.
  vec3 gap=max(abs(world)-vec3(.36),vec3(0.0));
  float toward=dot(normalize(surfaceNormal),-(mat3(viewMatrix)*world)/max(.001,length(world)));
  float cubeShade=(1.0-smoothstep(.0,.18,length(gap)))*smoothstep(-.52,.86,toward);
  float nearby=0.;
  for(int i=0;i<15;i++){
    vec3 d=segments[i].xyz-transformed;
    float dist2=dot(d,d)+.000001;
    float facing=max(0.,dot(d,objectNormal)*inversesqrt(dist2));
    nearby+=facing*min(1.,segments[i].w/dist2)*(1.-smoothstep(.0005,.0036,dist2));
  }
  occlusion=(1.-.39*cubeShade)*(1.-.44*nearby/(.55+nearby));
`;
const lightStage = `
  vec3 N0=normalize(surfaceNormal),V=normalize(toEye);
  float isNail=restAndNail.w;
  vec3 p=restAndNail.xyz;
  // Bind-space grain fades before it becomes subpixel. Bound the surface
  // gradient so foreshortening or deep flexion cannot create spiky normals.
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float fade=(1.-isNail)*(1.-smoothstep(.08,.26,footprint));
  vec3 phase=vec3(dot(p,vec3(8.4,13.7,4.2)),dot(p,vec3(-10.9,7.2,9.8)),dot(p,vec3(7.7,-4.1,12.9)));
  vec3 wave=sin(phase+1.57*sin(phase.zxy*.47+phase.yzx*.23));
  float grain=(wave.x*wave.y+.48*wave.z)*fade;
  vec3 albedo=diffuseColor.rgb*(1.+.027*grain);
  float height=.0031*dot(diffuseColor.rgb,vec3(.28,.58,.14));
  vec3 dx=-dFdx(toEye),dy=-dFdy(toEye);
  vec3 a=cross(dy,N0),b=cross(N0,dx);
  float det=dot(dx,a);
  vec3 slope=(dFdx(height)*a+dFdy(height)*b)*sign(det)/max(abs(det),1.e-10);
  slope*=inversesqrt(1.+100.*dot(slope,slope));
  vec3 N=normalize(N0-(1.-isNail)*slope);
  vec3 L=normalize(vec3(-.66,.95,1.04));
  vec3 F=normalize(vec3(.97,.21,.53));
  vec3 R=normalize(vec3(.23,.72,-.84));
  vec3 wrap=vec3(.32,.19,.12);
  vec3 key=max(vec3(0.),(dot(N,L)+wrap)/(1.0+wrap));
  vec3 fill=max(vec3(0.),(dot(N,F)+wrap)/(1.0+wrap));
  vec3 rim=max(vec3(0.),(dot(N,R)+wrap)/(1.0+wrap));
  vec3 ambient=mix(vec3(.235,.198,.177),vec3(.255,.283,.34),.5+.5*N0.y);
  vec3 diffuseLight=ambient+vec3(.87,.81,.77)*key+vec3(.37,.44,.53)*fill+vec3(.65,.72,.78)*rim;
  float power=mix(28.-grain*3.,69.,isNail);
  float shine=pow(max(0.,dot(N,normalize(L+V))),power);
  float side=pow(max(0.,dot(N,normalize(F+V))),power*.76);
  float back=pow(max(0.,dot(N,normalize(R+V))),power*.73);
  float edge=pow(1.-clamp(dot(N0,V),0.,1.),4.);
  vec3 gloss=mix(.069,.185,isNail)*(shine*vec3(1.,.92,.88)+side*vec3(.29,.39,.44)+back*vec3(.51,.61,.68));
  vec3 lit=(albedo*diffuseLight+gloss+edge*vec3(.05,.069,.085))*occlusion*.91;
  // Roll off bright knuckles gently.
  vec3 hot=max(vec3(0.),lit-.62);
  vec3 outgoingLight=min(vec3(.62),lit)+.38*(1.-exp(-hot/.38));
`;
const shoulder = new THREE.Vector3(-0.003, -0.016, -0.004);
const forearmAxis = new THREE.Vector3(-0.035, -1, -0.012).normalize();
function forearm(parent: THREE.Matrix4, root: THREE.Matrix4, side: Side) {
  // Aim the forearm a little toward a loose elbow target in Blender space.
  const local = new THREE.Matrix4().multiplyMatrices(root, parent).invert();
  const aim = new THREE.Vector3(side === 'R' ? 3.53 : -3.53, -2.14, -1.72)
    .applyMatrix4(local)
    .sub(shoulder)
    .normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(forearmAxis, aim);
  q.slerp(new THREE.Quaternion(), 0.64);
  const m = new THREE.Matrix4().makeRotationFromQuaternion(q);
  m.setPosition(shoulder.clone().sub(shoulder.clone().applyQuaternion(q)));
  return m.premultiply(parent);
}

export function makeHand(geometry: THREE.BufferGeometry, texture: THREE.Texture, skeleton: Skeleton, side: Side) {
  const rig = math.rigInfo(skeleton.sides[side]),
    names = Object.keys(rig.rest);
  if (names.length !== 25) throw Error('Invalid pose channels');
  const [x, y, z] = skeleton.coordinate_system.center;
  const toViewer = new THREE.Matrix4().set(1, 0, 0, -x, 0, 0, 1, -z, 0, -1, 0, y, 0, 0, 0, 1);
  const real = new Float32Array(26 * 4),
    dual = new Float32Array(26 * 4),
    size = new Float32Array(26);
  // One sphere per phalanx for a smooth, pose-dependent approximation
  // of how much ambient light nearby fingers block. Store squared radii.
  const segments = new Float32Array(15 * 4);
  const radii = [
    0.013, 0.012, 0.01, 0.011, 0.009, 0.008, 0.011, 0.009, 0.008, 0.01, 0.009, 0.008, 0.009, 0.008, 0.007,
  ];
  for (let i = 0; i < 15; i++) segments[4 * i + 3] = radii[i] * radii[i];
  const material = new THREE.MeshBasicMaterial({ map: texture });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.segments = { value: segments };
    shader.uniforms.jointQ = { value: real };
    shader.uniforms.jointD = { value: dual };
    shader.uniforms.jointSize = { value: size };
    shader.vertexShader =
      definitions + varyings + shader.vertexShader.replace('#include <begin_vertex>', geometryStage);
    shader.fragmentShader =
      varyings +
      (shader.fragmentShader || '').replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', lightStage);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;

  function update(pose: Pose) {
    const { root, bones } = math.forward(pose, rig);
    for (let i = 0; i < 15; i++) {
      const id = 1 + 5 * Math.floor(i / 3) + (i % 3);
      const a = bones[names[id]].elements,
        b = bones[names[id + 1]].elements;
      for (let k = 0; k < 3; k++) segments[4 * i + k] = 0.5 * (a[12 + k] + b[12 + k]);
    }
    let wrist!: THREE.Matrix4;
    for (let j = 0; j < 26; j++) {
      const name = names[j];
      const matrix = j < 25 ? bones[name].multiply(rig.inverse[name]) : forearm(wrist, root, side);
      if (j === 0) wrist = matrix;
      const t = math.dual(matrix);
      real.set(t.q, j * 4);
      dual.set(t.d, j * 4);
      const a = t.scale.elements;
      size[j] = (a[0] + a[4] + a[8]) / 3;
    }
    mesh.matrix.multiplyMatrices(toViewer, root);
    mesh.matrixWorldNeedsUpdate = true;
  }
  return { mesh, update };
}
