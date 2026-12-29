import { MeshStandardMaterial, type Mesh } from 'three';
import { lampX, lampZ, lowLantern } from './space-bund-hsbc-layout';

const id = 'bund-heritage-20261226/hsbcDetails/Bund 12 ';
export const hsbcGlassKey = 'bund-hsbc-glass-v1';

// The two original materials use the standard illumination shader. Select
// the bank's registered finish before restoreBlenderMaterial installs the
// live cityNight uniform. Streaming replaces geometry on these same meshes.
export function applyHsbcGlass(mesh: Mesh) {
  const name = mesh.userData.spaceId;
  if (name !== id + 'entrance glazing' && name !== id + 'fanlight glazing') return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceRuntimeShader ||
    m.userData.spaceShaderKey !== 'shanghai-illumination-uniform-v1') return;
  // Isolate an imported material even if a later export shares it elsewhere.
  mesh.material = m.clone();
  mesh.material.userData.spaceShaderKey = hsbcGlassKey;
}

// The open leaf in https://www.meipian.cn/1udbwvuu reflects a pale stone
// pier through the bronze scrollwork. Trace the nearby plane only, using
// the course spacing in riverPortico. The same glass batch also serves
// the attic and wing windows, which must keep their original appearance.
export const hsbcGlassSurface = /* glsl */ `
#include <normal_fragment_maps>
vec3 gatePoint=hsbcAxes(hsbcPoint);
vec3 gateNormal=hsbcAxes(inverseTransformDirection(normal,viewMatrix));
vec3 gateEye=hsbcAxes(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
vec3 gateRay=reflect(-gateEye,gateNormal);
vec3 pier=gatePoint+gateRay*clamp((gatePoint.z-.23)/max(.06,-gateRay.z),0.,5.);
float joint=(pier.y-1.19)/.431;
float jointWidth=fwidth(joint);
if (abs(gatePoint.x)<7.75 && gatePoint.y>.42 && gatePoint.y<3.65) {
  float wall=smoothstep(1.41,2.19,abs(pier.x))*(1.-smoothstep(4.,4.88,abs(pier.x)));
  wall*=smoothstep(.08,.54,gatePoint.z)*smoothstep(.035,.31,-gateRay.z);
  wall*=smoothstep(-.84,.65,pier.y)*(1.-smoothstep(3.5,5.32,pier.y));
  float seam=1.-smoothstep(.006,.052+jointWidth,abs(fract(joint+.5)-.5));
  wall*=1.-.33*seam*(1.-smoothstep(.06,.44,jointWidth));
  float street=smoothstep(-.2,.81,gateRay.z);
  float sky=smoothstep(-.19,.37,gateRay.y);
  vec3 outside=mix(vec3(.022,.018,.013),vec3(.035,.05,.064),sky);
  vec3 shade=mix(vec3(.034,.029,.022),vec3(.016,.018,.02),sky);
  vec3 apron=vec3(sign(gatePoint.x)*${lampX},${(lowLantern+.406).toFixed(3)},${lampZ});
  float lantern=smoothstep(.91,.998,dot(gateRay,normalize(apron-gatePoint)));
  vec3 day=mix(shade,outside,street)+vec3(.372,.331,.275)*wall;
  vec3 night=vec3(1.,.61,.29)*(.043*wall+.119*lantern);
  totalEmissiveRadiance+=mix(day,night,hsbcNight);
  roughnessFactor=min(.34,roughnessFactor);
}
`;
