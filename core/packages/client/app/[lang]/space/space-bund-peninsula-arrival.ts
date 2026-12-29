import { MeshDepthMaterial, MeshStandardMaterial, type Material, type Mesh } from 'three';
import { canopy } from './space-bund-peninsula-finish';

const prefix = 'bund-heritage-20261226/peninsulaBund/The Peninsula Shanghai ';
const parts = new Map<string, ['lights' | 'stone' | 'pine', string]>([
  [prefix + 'amber cornice lights', ['lights', 'shanghai-illumination-uniform-v1']],
  [prefix + 'green serge', ['lights', 'shanghai-illumination-uniform-v1']],
  [prefix + 'fluted cornices', ['stone', 'bund-heritage-trim-v1']],
  [prefix + 'topiary', ['pine', 'bund-waitanyuan-bed-v1']],
  [prefix + 'box and bamboo tips', ['pine', 'bund-waitanyuan-bed-v1']],
]);
const bound = new WeakSet<MeshStandardMaterial>();
const origin = `vec3(${canopy.x},0.,${canopy.z})`;

// Clip the two pines above the pots. Their innermost sprays cross the
// cheeks and forelegs of the sculptures. The colour and shadow passes
// have to bend the same vertices, including when a stream tile replaces
// the geometry on the original mesh.
const prune = /* glsl */ `
float gardenScale(vec3 p) {
  vec3 q=p-${origin};
  float x=abs(q.x);
  if(x>5.638 && x<7.172 && q.z>.067 && q.z<2.246 && q.y>.963 && q.y<2.55)
    return mix(.49,1.,smoothstep(2.106,2.55,q.y));
  return 1.;
}
`;
function trimPines(vertex: string) {
  return prune + vertex.replace('#include <begin_vertex>', /* glsl */ `
    #include <begin_vertex>
    float trimFactor=gardenScale(position);
    if(trimFactor<1.) {
      float stem=sign(position.x-(${canopy.x}))*7.172+(${canopy.x});
      transformed.x=mix(stem,position.x,trimFactor);
    }
  `);
}

// Frosted chevrons at the front and along both returns. The original
// three metal strips still project from the bottom of each folded pane.
// https://www.hshgroup.com/en/our-businesses/hotels/the-peninsula-shanghai
const flutes = /* glsl */ `
float span=abs(portico.x);
if(portico.y>4.19 && portico.y<5.22 && span<9.02 && portico.z>0. && portico.z<13.36) {
  bool front=portico.z>13.24;
  float u=front?(span-4.047)/${(canopy.half - 4.047) / 10}:portico.z/${canopy.projection / 25};
  float v=5.209-portico.y;
  float side=abs(fract(u)-.5);
  float slope=v+.132*side/.463;
  float beam=exp(-12.*side*side-4.45*v);
  float lip=1.-smoothstep(.013,.078,v);
  float vein=cos(72.6*slope)*(1.-smoothstep(.011,.048,fwidth(slope)));
  float frost=(.49+.38*smoothstep(.14,.78,slope)-.45*side+.093*vein)*(1.-.69*lip);
  vec3 lamp=vec3(1.,.479,.126)*beam;
  diffuseColor.rgb*=.582+.326*frost;
  vec3 pearl=vec3(.907,.765,.596)*frost;
  totalEmissiveRadiance=mix(.264*pearl+.186*lamp,.718*pearl+1.764*lamp,cityNight);
} else if(span<6.32 && portico.y>3.14 && portico.y<3.8 &&
          abs(portico.z+(span<1.6?.663:.867))<.01 && inverseTransformDirection(normal,viewMatrix).z>.9) {
  // The recessed green lintels catch the edge of the daylight beyond
  // the roof. The open doors and the brass fretwork remain in front.
  float band=smoothstep(3.173,3.236,portico.y)*(1.-smoothstep(3.25,3.676,portico.y));
  vec3 glaze=vec3(.057,.091,.073)*(.295+.705*band);
  totalEmissiveRadiance+=glaze*(1.-.91*cityNight);
}
#include <lights_physical_fragment>
`;

// Raking light reaches the pale carved stone below the bronze canopy.
// Keep the fluted cornices elsewhere in this same material batch intact.
const stone = /* glsl */ `
if(abs(abs(portico.x)-6.101)<.555 && portico.y>.168 && portico.y<2.162 &&
   portico.z>.44 && portico.z<1.635) {
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  float beam=max(0.,dot(n,normalize(vec3(.257,.729,.581))));
  float shade=.46+.54*max(n.z,0.);
  float crest=smoothstep(1.237,2.016,portico.y);
  diffuseColor.rgb*=vec3(1.062,1.186,1.362);
  vec3 marble=mix(vec3(.207,.201,.188),vec3(.617,.522,.349),cityNight);
  totalEmissiveRadiance+=marble*(shade*.384+beam*(.507+.48*crest));
}
#include <lights_physical_fragment>
`;

export function arrivalFinish(mat: Material, part: 'lights' | 'stone') {
  const compile = mat.onBeforeCompile, program = mat.customProgramCacheKey();
  const suffix = '-peninsula-entrance-' + part + '-v1';
  if (program.endsWith(suffix)) return mat;
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    const varying = 'varying vec3 portico;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nportico=position-' + origin + ';');
    // Apply after the city's ordinary illumination to avoid adding the
    // original constant lamp output on top of the new graduated flutes.
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <lights_physical_fragment>',
      part === 'lights' ? flutes : stone);
  };
  mat.customProgramCacheKey = () => program + suffix;
  return mat;
}

export function queuePeninsulaFinish(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  const role = parts.get(id);
  if (!role) return;
  const [part, shaderKey] = role, original = mesh.material;
  if (!(original instanceof MeshStandardMaterial) || bound.has(original) ||
    original.userData.spaceMaterialId !== id || original.userData.spaceShaderKey !== shaderKey ||
    original.userData.spaceRuntimeShader || (part === 'pine' && mesh.customDepthMaterial)) return;
  const mat = original.clone();
  bound.add(mat);
  mesh.material = mat;
  finishes.push(() => {
    if (part !== 'pine') {
      arrivalFinish(mat, part);
      return;
    }
    const compile = mat.onBeforeCompile, program = mat.customProgramCacheKey();
    const suffix = '-peninsula-entrance-pine-v1';
    if (program.endsWith(suffix)) return;
    // The city's sun and architectural spotlights both use depth shadows.
    const depth = new MeshDepthMaterial();
    depth.onBeforeCompile = shader => { shader.vertexShader = trimPines(shader.vertexShader); };
    depth.customProgramCacheKey = () => 'depth' + suffix;
    mesh.customDepthMaterial = depth;
    mat.addEventListener('dispose', () => depth.dispose());
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer);
      shader.vertexShader = trimPines(shader.vertexShader).replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal.x/=gardenScale(position);');
    };
    mat.customProgramCacheKey = () => program + suffix;
  });
}
