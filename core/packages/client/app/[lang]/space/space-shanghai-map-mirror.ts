import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { guardPlanarReflection } from './space-planar-reflections';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

export const MAP_MIRROR = 'pudong-glass-mirror-v1';

// The two LED mirror walls share one plane. In distant views the printed
// screen is still visible through the seven-layer river glass at dusk.
export function mirrorWall(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.userData.spaceShaderKey = MAP_MIRROR;
  m.customProgramCacheKey = () => MAP_MIRROR;
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    Object.assign(shader.uniforms, cityReflectionUniforms(m));
    const prefix = 'varying vec3 pdPoint,mpNorm; varying vec2 mpUV;\n';
    shader.vertexShader = prefix+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      mpUV=uv;
      pdPoint=(modelMatrix*vec4(position,1.)).xyz;
      mpNorm=normalize(mat3(modelMatrix)*normal);
    `);
    shader.fragmentShader = prefix+`
      float pdNoise(vec2 p){
        vec3 a=fract(p.xyx*vec3(.11,.19,.145));
        a+=dot(a,31.17+a.yzx);
        return fract(a.z*(a.x+a.y));
      }
    `+skylineShader+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(normalize(pdPoint-cameraPosition),normalize(mpNorm));
      vec3 hit=pdBuildings(ray);
      vec3 sky=mix(vec3(.119,.194,.265),vec3(.47,.631,.806),smoothstep(-.11,.47,ray.y));
      vec3 crest=mix(sky,vec3(.69,.725,.748)*hit.x,hit.z);
      float t=mpUV.x/53.;
      float a=mpUV.y/25.+.141*sin(6.77*t)+.13*cos(4.*t);
      float light=pow(.5+.5*sin(15.3*a-3.3*t),3.);
      float stroke=smoothstep(.927,.994,.5+.5*sin(142.*a+16.*sin(9.*t+a)));
      vec3 led=mix(vec3(.022,.089,.151),vec3(.106,.383,.604),light);
      led+=vec3(.83,.629,.343)*(.331*stroke+.14*light);
      vec3 image=mix(.62*crest,led+.32*hit.z*hit.y,cityNight);
      outgoingLight=.27*outgoingLight+image;
      #include <opaque_fragment>`);
  };
  return m;
}

// Use the actual backing geometry, including its gap at floor level. This
// survives moving the building in Blender. The near mirror is drawn only
// while the camera is in a hall. It is never fed back into the Huangpu.
export function installMuseumMirror(root: THREE.Object3D, narrow: boolean) {
  let source: THREE.Mesh | undefined;
  root.traverse(object => {
    if (object instanceof THREE.Mesh && object.material.userData?.spaceShaderKey===MAP_MIRROR) source=object;
  });
  if (!source) return;
  const mesh = source;
  const g = mesh.geometry.clone() as THREE.BufferGeometry;
  g.computeBoundingBox();
  const centre = g.boundingBox!.getCenter(new THREE.Vector3());
  const normal = new THREE.Vector3().fromBufferAttribute(g.attributes.normal,0).normalize();
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  g.translate(-centre.x,-centre.y,-centre.z).applyQuaternion(rotation.clone().invert());
  g.computeBoundingBox();
  const size=narrow?512:1024;
  const reflector=new Reflector(g,{textureWidth:size,textureHeight:size,multisample:0,
    clipBias:.00023,color:0x707980});
  reflector.name='MAP interior reflection';
  reflector.userData.spaceRuntime='interior-reflection';
  reflector.position.copy(centre).addScaledVector(normal,.022);
  reflector.quaternion.copy(rotation);
  reflector.visible=false;
  mesh.add(reflector);
  guardPlanarReflection(reflector,[mesh]);
  const eye=new THREE.Vector3();
  const half=g.boundingBox!.max;
  return {
    update(camera: THREE.Camera) {
      camera.getWorldPosition(eye);
      reflector.worldToLocal(eye);
      reflector.visible=eye.z>.011 && eye.z<5.528 && Math.abs(eye.x)<half.x+.239 && Math.abs(eye.y)<half.y+.061;
    },
    dispose() {
      reflector.removeFromParent();
      reflector.dispose();
      g.dispose();
    },
  };
}
