import { MeshStandardMaterial, type Mesh } from 'three';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

// Four arched lights on the Bund. The street side, the dining room and
// all of the upper casements keep the original heritage window finish.
// https://commons.wikimedia.org/wiki/File:Nissin_Building_20250501.jpg
const glazing = /* glsl */ `
#include <emissivemap_fragment>
vec2 east=normalize(vec2(16.7,-11.3));
float upper=step(6.,bhP.y);
float recess=mix(.311,.529,upper);
if (pdAnchor.w>0. && dot(vViewPosition,vViewPosition)<104.*104. &&
    dot(bhNormal.xz,east)>.99 && bhP.y<9.45 && bhP.y>2.39 &&
    abs(dot(bhP.xz,east)+recess)<.012) {
  vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  vec3 hit=pdBuildings(ray);
  // The arched glass uses local metric UVs. Check the masonry opening
  // and the backs of the two stone dividers along the reflected ray.
  vec2 slope=vec2(dot(ray,bhT),ray.y)/max(.12,dot(ray.xz,east));
  vec2 p=vec2(bhUV.x,bhP.y-mix(4.108,7.594,upper));
  vec2 wall=p+recess*slope, bars=p+.146*slope;
  float r=mix(1.301,1.828,upper);
  float soffit=smoothstep(r-.086,r+.087,length(vec2(wall.x,max(0.,wall.y))));
  float blade=1.-smoothstep(.067,.15,abs(abs(bars.x)-mix(.716,.748,upper)));
  float transom=(1.-upper)*(1.-smoothstep(.066,.153,abs(bars.y-.134)));
  float stone=max(soffit,max(blade,transom));
  float distanceFade=1.-smoothstep(58.,104.,length(vViewPosition));
  // Only the north fanlight returns the pale sky above the far bank
  // in the morning photograph. The south fanlight is backed by drapes.
  float curtain=upper*step(dot(bhP,bhT),0.);
  float light=smoothstep(.092,.145,ray.y);
  vec3 sky=mix(vec3(.014,.017,.021),vec3(.216,.193,.158),light);
  vec3 wallTint=vec3(.022,.024,.026)*hit.x;
  wallTint+=vec3(.145,.122,.083)*light*(1.-smoothstep(.67,.96,hit.z));
  vec3 street=mix(sky,wallTint,hit.z)*mix(1.,.32,curtain);
  vec3 day=mix(street,vec3(.033,.03,.027),stone)*mix(.41,1.,upper);
  // The recessed lights have softer reflections than a curtain wall.
  float glow=hit.y/(1.+4.*hit.y);
  vec3 evening=bhGlow+vec3(.043,.029,.014)*glow*hit.z*(1.-stone);
  bhGlow=mix(bhGlow,mix(day,evening,bhNight),distanceFade);
  diffuseColor.rgb*=1.-.34*(1.-bhNight)*distanceFade;
}
`;

const id = 'bund-heritage-20261226/nissinBund/Nissin Building ';
const key = 'pudong-glass-nissin-arch-v1';

export function queueNissinWindows(mesh: Mesh, finishes: (() => void)[]) {
  const name = mesh.userData.spaceId;
  if (name !== id + 'deep reflections' && name !== id + 'river reflections') return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== name ||
    m.userData.spaceShaderKey !== 'bund-heritage-window-v1') return;
  finishes.push(() => {
    if (m.userData.spaceShaderKey === key) return;
    const compile = m.onBeforeCompile, program = m.customProgramCacheKey();
    // The two batches share one building origin in reflectCity. Request
    // that probe only after the ordinary heritage finish has been restored.
    m.userData.spaceShaderKey = key;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      if (!shader.uniforms.bhRole) return;
      Object.assign(shader.uniforms, cityReflectionUniforms(m));
      const point = 'varying vec3 pdPoint;\n';
      shader.vertexShader = point + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npdPoint=(modelMatrix*vec4(position,1.)).xyz;');
      const shared = '#include <common>\nfloat pdNoise(vec2 p){ return bhHash(p); }\n';
      shader.fragmentShader = point + shader.fragmentShader.replace('#include <common>', shared + skylineShader)
        .replace('#include <emissivemap_fragment>', glazing);
    };
    m.customProgramCacheKey = () => program + '-' + key;
  });
}
