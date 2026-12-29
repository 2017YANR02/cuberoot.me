import { MeshStandardMaterial, Vector3, type Mesh } from 'three';

// The same CC0 tree atlas is used outside Xuhui. Keep the adjustment
// local to these four Blender materials and leave the shared maps alone.
const mature = new Set(['alibaba-xz-20260912/leaves', 'alibaba-xuhui-y-20260912/terrace planting']);
const young = new Set(['alibaba-xz-20260912/new-leaves', 'alibaba-xuhui-y-20260912/young leaves']);

export function applyXuhui26Canopy(mesh: Mesh) {
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceRuntimeShader) return;
  const id = m.userData.spaceMaterialId;
  const fresh = young.has(id);
  if (!fresh && !mature.has(id)) return;

  // Median visible sRGB in the source atlas is (32,44,12). Black under
  // transparent texels darkens the little leaves further in lower mips.
  // Recover the covered fraction and lift only the diffuse reflectance.
  // Keep the original normals, shadows and time-of-day illumination.
  const tint = fresh ? new Vector3(.75,.79,.305) : new Vector3(.565,.685,.417);
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.xhCanopyTint = { value:tint };
    shader.fragmentShader = 'uniform vec3 xhCanopyTint;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
        vec3 xhLeaf = diffuseColor.rgb / max(diffuseColor.a,.38);
        diffuseColor.rgb = vec3(.041,.065,.015) + xhCanopyTint*sqrt(clamp(xhLeaf,0.,.85));
      #endif`);
  };
  m.customProgramCacheKey = () => key + '-xuhui-canopy-v1';
  m.alphaTest = .29;
  m.userData.spaceRuntimeShader = true;
  m.needsUpdate = true;
}
