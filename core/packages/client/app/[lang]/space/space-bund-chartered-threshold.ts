import { MeshStandardMaterial, type Mesh } from 'three';
import { hallHeading } from './space-bund-chartered-hall-finish';

// The marble vestibule is 3.60 by 3.75 m. Project onto the existing two
// pairs of columns, directory and ceiling lamps in windLobby. The former
// full-length bright streaks never stopped at the column bases at night.
// https://m.thepaper.cn/baijiahao_16900417
const vestibule = /* glsl */ `
if (chN.y>.99 && abs(chP.y)<.001 && abs(chP.x)<1.801 && chP.z>=1.249 && chP.z<=5.001) {
  vec2 ray=-chEye.xz/max(.04,chEye.y);
  vec2 p=chP.xz+.035*vec2(chFog-.5,chSpeck);
  // Nearest point along the upward reflection ray to each of four shafts.
  vec4 x=vec4(-1.479,1.479,-1.479,1.479)-p.x;
  vec4 z=vec4(1.652,1.652,4.558,4.558)-p.y;
  vec4 h=clamp((x*ray.x+z*ray.y)/max(.0001,dot(ray,ray)),.26,3.95);
  vec4 dx=x-h*ray.x,dz=z-h*ray.y;
  vec4 distance2=dx*dx+dz*dz;
  float r2=min(min(distance2.x,distance2.y),min(distance2.z,distance2.w));
  float column=1.-smoothstep(.007,.078,r2);
  // The street opening and the warm transverse doorway face each other.
  float outwards=step(ray.y,0.);
  float doorH=mix(5.-p.y,p.y-1.25,outwards)/max(.001,abs(ray.y));
  float doorX=p.x+doorH*ray.x;
  float aperture=(1.-smoothstep(1.11,1.38,abs(doorX)))*
    (1.-smoothstep(2.74,3.17,doorH-outwards))*(1.-column);
  vec3 outside=mix(vec3(.109,.121,.132),vec3(.009,.007,.005),cityNight);
  vec3 doorway=mix(vec3(.044,.031,.019),outside,outwards);
  float signH=(1.65-sign(ray.x)*p.x)/max(.001,abs(ray.x));
  float agate=(1.-smoothstep(.81,1.04,abs(p.y+signH*ray.y-3.108)))*
    (1.-smoothstep(.84,1.2,abs(signH-1.44)))*(1.-column);
  vec2 ceiling=p+ray*4.18;
  float spot=chPool(vec2(ceiling.x,abs(ceiling.y-3.1205)-.9105)*4.8);
  float joint=max(chLine(chP.x/.6,.002),chLine((chP.z-1.25)/.9375,.002));
  chSheen=(.63+.51*chEdge+.19*chFog)*(doorway*aperture+
    vec3(.048,.036,.026)*column+vec3(.071,.018,.006)*agate+
    vec3(.174,.121,.068)*spot+vec3(.018,.016,.014)*chEdge)*(1.-.48*joint);
}
`;

// The cast-iron backing, six rosettes and the bronze surrounds also
// occur on the shopfronts. Only light the open leaves under the two original
// lamps at ±810 mm, not the retail grilles or the street plaques.
const threshold = /* glsl */ `
const vec2 south18=vec2(${Math.cos(hallHeading).toFixed(10)},${Math.sin(hallHeading).toFixed(10)});
vec2 entry18=vec2(dot(bhP.xz,south18),dot(bhP.xz,vec2(-south18.y,south18.x)));
if (abs(entry18.x)<1.414 && entry18.y>-.24 && entry18.y<1.247 && bhP.y<4.05) {
  float u=abs(entry18.x);
  if (abs(bhP.y-.022)<.001 && bhNormal.y>.99) {
    float edge=smoothstep(1.05,1.27,u);
    float rib=.5+.5*cos(entry18.y*261.799);
    rib=mix(rib,.5,smoothstep(.003,.016,bhPixel));
    float sun=(1.-cityNight)*(1.-smoothstep(-.06,.94,entry18.y));
    totalEmissiveRadiance+=vec3(.017,.014,.012)*(.52+.72*rib+.42*sun)*(1.-.76*edge);
  } else if (u>.97) {
    vec3 toLamp=vec3(sign(entry18.x)*.81-entry18.x,3.994-bhP.y,.768-entry18.y);
    vec3 n=vec3(dot(bhNormal.xz,south18),bhNormal.y,dot(bhNormal.xz,vec2(-south18.y,south18.x)));
    float wash=max(.0,dot(n,normalize(toLamp)))/(1.+.38*dot(toLamp,toLamp));
    float sky=(1.-cityNight)*max(.0,-n.z);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.79,.59)*(.135+.94*wash+.19*sky);
  }
}
`;

const base = 'bund-heritage-20261226/';
const floor = base + 'charteredHall/Bund 18 Hall black marble';
const metals = new Set(['cast grilles', 'antique bronze', 'iron oxide'].map(name =>
  base + 'charteredBuilding/Bund 18 ' + name));

function applyCharteredFinish(material: MeshStandardMaterial, marble: boolean) {
  const suffix = marble ? '-chartered-vestibule-v1' : '-chartered-door-v1';
  const program = material.customProgramCacheKey();
  if (program.includes(suffix)) return;
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    const marker = '#include <emissivemap_fragment>';
    if (!shader.uniforms.cityNight || !(marble ? shader.uniforms.hall18Role : shader.uniforms.bhRole)) return;
    shader.fragmentShader = shader.fragmentShader.replace(marker, marker + '\n' + (marble ? vestibule : threshold));
  };
  material.customProgramCacheKey = () => program + suffix;
}

// Queue once per matching GLB mesh, after the original factory has restored
// its exposure, baked occlusion, heritage finish and live night uniform.
export function queueCharteredFinish(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId, marble = id === floor;
  if (!marble && !metals.has(id)) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceRuntimeShader ||
    m.userData.spaceMaterialId !== id ||
    m.userData.spaceShaderKey !== (marble ? 'bund-chartered-hall-marble-v1' : 'bund-heritage-bronze-v1')) return;
  finishes.push(() => applyCharteredFinish(m, marble));
}
