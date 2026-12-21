import type { Material } from 'three';

// The luminous strips describe washed areas of curtain wall and steel,
// including a broad upright on BOCOM. They have no solid daytime face
// and must not cast a second shadow across the mullions below.
export const OUTLINE_LIGHT='pudong-outline-light-v1';
export function outlineLight(m:Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=OUTLINE_LIGHT;
  m.customProgramCacheKey=()=>OUTLINE_LIGHT;
  m.transparent=true;
  m.depthWrite=false;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      diffuseColor.a*=smoothstep(.021,.915,cityNight);
      #include <opaque_fragment>`);
  };
  return m;
}
