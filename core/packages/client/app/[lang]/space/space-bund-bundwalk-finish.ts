import type { Material } from 'three';
import { bundWestLamps } from './space-bund-avenues-sites';
import { bundSignalLamps } from './space-bund-avenues-signs-sites';

export const walkAnchor: [number,number] = [-1280,1536];
const finishes = ['flag','margin','kerb','enamel','tactile','warning','ridge','grate','joint'] as const;
export type WalkFinish = typeof finishes[number];
const key = (role: WalkFinish) => 'bund-walk-' + role + '-v1';
export function bundWalkRole(id: string) {
  return finishes.find(role => key(role) === id);
}

// The light poles are irregularly spaced, particularly at the large junctions.
// Search the sorted stations by z, then evaluate the local elliptic footprints.
// All batches share the same lookup and program, with no extra light objects.
const lights = [...bundWestLamps, ...bundSignalLamps.west].map(({x,z,slope}) => {
  const c = 1 / Math.hypot(1, slope), s = c * slope;
  return [x - walkAnchor[0] - 1.15*c, z - walkAnchor[1] + 1.15*s, c, s];
}).sort((a,b) => a[1] - b[1]);
// The pools of warm light on the flagstones come from the illuminated
// ground floors. Centres follow the public doors and the outside noses of
// the wider stairs. The last two numbers are the two falloff radii in metres.
const localPool = ([x,z,a,b]: number[]) => [x-walkAnchor[0],z-walkAnchor[1],a,b];
const thresholds = [
  [-1295,1106.6,4.6,7.5],[-1281.7,1153.9,4.2,6.2],[-1281.8,1177.45,4.8,7.2],
  [-1287.7,1232.95,5.5,8.2],[-1293.65,1267.55,4.5,6.5],[-1300.9,1294.5,5.4,7.9],
  [-1303.5,1326.25,6,9.7],[-1311.5,1367,6.8,9],[-1313.85,1415.6,4.8,7.1],
  [-1311.8,1445.75,5.9,8.6],[-1306.7,1474.35,4,6.8],[-1303.1,1496.45,4.2,6.2],
  [-1299.6,1534.4,5.2,7.6],[-1294.15,1568.25,4.3,6.2],[-1289.5,1593.55,4.3,6.3],
  [-1287.4,1643.3,5.6,8.3],[-1271.3,1715.5,6.6,14.5],[-1259.5,1780.3,5,7.2],
  [-1240.35,1813.85,4.2,6.5],[-1228.35,1853.15,5,7.5],[-1209.25,1882.75,4.4,6.1],
  [-1193.65,1906.85,4.8,5.3],[-1184.097,1919.557,5,6],[-1168.25,1953.4,6.4,9.8],[-1156.78,1990.9,5.7,8.5],
  [-1170.42,2016.76,7.4,4.8],
].map(localPool);
// At Beijing and Guangdong roads the main entrance and the riverside
// entrance can be at almost the same latitude but on different streets.
const sideDoors = [
  [-1317.315,1187.3,5.3,2.25],[-1395.969,1200.777,8.6,2.8],
  [-1232.3,1905.9,4.6,3],[-1227.173,1915.747,5.7,4.6],
].map(localPool);
function closest(rows: number[][], first = 0, last = rows.length - 1): string {
  if (first === last) return 'vec4(' + rows[first].map(k => k.toFixed(5)).join(',') + ')';
  const i = Math.floor((first+last)*.5);
  const a = rows[i], b = rows[i+1];
  const split = ((a[1]+b[1])*.5).toFixed(4);
  // Nearby lamp pools may touch. Split along their common perpendicular
  // to keep the pavement brightness continuous across the join.
  const test = rows===lights && b[1]-a[1]<17 && b[1]>a[1]
    ? 'p.y+(p.x-('+((a[0]+b[0])*.5).toFixed(4)+'))*'+((b[0]-a[0])/(b[1]-a[1])).toFixed(5)
    : 'p.y';
  return '(' + test + '<' + split + '?' + closest(rows,first,i) + ':' + closest(rows,i+1,last) + ')';
}

const anchor = 'vec2('+walkAnchor.map(v=>v.toFixed(1)).join(',')+')';
const varyings = 'varying vec2 bwUV, bwSurface;\n';
const utils = /* glsl */ `
uniform int bwFinish;
uniform float bwNight;
${finishes.map((name,i) => 'const int bw_'+name+'='+i+';').join('\n')}
float bwHash(vec2 p) {
  vec3 a=fract(p.xyx*vec3(.103,.1131,.1373));
  a+=dot(a,a.yzx+31.42);
  return fract((a.x+a.y)*a.z);
}
float bwNoise(vec2 uv) {
  vec2 i=floor(uv), f=fract(uv);
  f=f*f*(3.-2.*f);
  return mix(mix(bwHash(i),bwHash(i+vec2(1.,0.)),f.x),
     mix(bwHash(i+vec2(0.,1.)),bwHash(i+1.),f.x),f.y);
}
float bwJoint(float u, float halfWidth, float px) {
  float d=abs(fract(u+.5)-.5);
  return min(1.,2.*halfWidth/px)*(1.-smoothstep(halfWidth-.52*px,halfWidth+.52*px,d));
}
vec3 bwPool(vec2 p) {
  vec4 lamp=${closest(lights)};
  vec2 q=p-lamp.xy;
  vec2 d=vec2(dot(q,lamp.wz)/8.5,dot(q,vec2(-lamp.z,lamp.w))/5.5);
  float w=max(0.,1.-dot(d,d));
  // The two pedestrian fixtures on Nanjing Road cast across the diagonal
  // boundary between the buff and grey granite. Match the adjacent shader.
  vec2 world=p+${anchor};
  float corner=0.;
  if (abs(world.y-1395.)<12.) {
    vec2 a=(world-vec2(-1317.61,1398.73))/7.2;
    vec2 b=(world-vec2(-1307.730536,1390.85427))/7.2;
    vec2 u=max(vec2(0.),1.-vec2(dot(a,a),dot(b,b)));
    corner=dot(u,u);
  }
  vec4 door=${closest(thresholds)};
  vec2 t=(p-door.xy)/door.zw;
  vec4 side=${closest(sideDoors)};
  vec2 v=(p-side.xy)/side.zw;
  float e=max(0.,1.-min(dot(t,t),dot(v,v)));
  return vec3(.085,.0646,.0442)*(w*w+corner)+vec3(.082,.041,.014)*e*e;
}
`;

const grain = /* glsl */ `
#include <color_fragment>
vec2 bwPixel=max(fwidth(bwUV),vec2(.00001));
float bwFoot=max(bwPixel.x,bwPixel.y);
float bwRock=bwNoise(bwUV*2.8)*.44+bwNoise(bwUV*12.)*.32+bwNoise(bwUV*38.)*.24;
float bwSand=(bwHash(floor(bwUV*328.))-.5)*(1.-smoothstep(.001,.009,bwFoot));
float bwRelief=0.;
float bwGloss=0.;
if (bwFinish==bw_flag || bwFinish==bw_margin) {
  // Perpendicular, staggered courses, with a more regular darker border.
  vec2 size=bwFinish==bw_flag ? vec2(.30,.60) : vec2(.60,.30);
  vec2 p=bwUV/size, pixel=bwPixel/size;
  p.y+=bwFinish==bw_flag ? .5*mod(floor(p.x),2.) : 0.;
  float colour=bwHash(floor(p))-.5;
  float fine=1.-smoothstep(.45,1.5,max(pixel.x,pixel.y));
  float joint=max(bwJoint(p.x,.002/size.x,pixel.x),bwJoint(p.y,.002/size.y,pixel.y));
  float seam=max(bwJoint(p.x,.0055/size.x,pixel.x),bwJoint(p.y,.0055/size.y,pixel.y));
  diffuseColor.rgb*=1.+fine*(colour*.21+.038*vec3(colour,0.,-colour));
  diffuseColor.rgb*=1.-fine*(.41*joint+.103*seam);
  bwRelief=-(joint*.0018+seam*.00035)*fine;
  bwGloss=colour*.11+joint*.04;
} else if (bwFinish==bw_kerb || bwFinish==bw_enamel) {
  float seam=bwJoint(bwUV.x,.004,bwPixel.x);
  float wear=smoothstep(.64,.79,bwRock+.11*bwSand);
  if(bwFinish==bw_enamel) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.248,.239,.211),wear*.76);
  diffuseColor.rgb*=1.-.63*seam;
  bwRelief=-seam*.0021-wear*.00044;
} else if (bwFinish==bw_tactile || bwFinish==bw_warning || bwFinish==bw_ridge) {
  float joint=bwJoint(bwUV.x/.3,.008,bwPixel.x/.3);
  diffuseColor.rgb*=1.-joint*.44;
  if(bwFinish==bw_warning) {
    vec2 t=fract(bwUV/.072)-.5;
    float warning=1.-smoothstep(.153,.217,length(t));
    float detail=1.-smoothstep(.011,.039,bwFoot);
    diffuseColor.rgb*=1.+.14*detail*warning;
    bwRelief=warning*detail*.0039;
  } else if(bwFinish==bw_ridge) {
    float cut=bwJoint(bwUV.x/.3,.047,bwPixel.x/.3);
    diffuseColor.rgb*=1.-.18*cut;
    bwRelief=-cut*.0021;
  }
}
diffuseColor.rgb*=1.+(bwRock-.5)*.21+.243*bwSand;
bwRelief+=(bwRock-.5)*.00105+.00029*bwSand;
`;

// Perturb in the fragment tangent plane. Derivatives follow the real kerb
// slopes and returns, and fade out once individual joints are subpixel.
const bevel = /* glsl */ `
#include <normal_fragment_maps>
vec3 bwDx=dFdx(-vViewPosition), bwDy=dFdy(-vViewPosition);
vec3 bwR1=cross(bwDy,normal), bwR2=cross(normal,bwDx);
float bwArea=dot(bwDx,bwR1);
vec3 bwD=sign(bwArea)*(dFdx(bwRelief)*bwR1+dFdy(bwRelief)*bwR2);
normal=normalize(normal-clamp(bwD/max(.00000001,abs(bwArea)),vec3(-.34),vec3(.34)));
`;

export function bundWalkFinish<T extends Material>(m: T, role: WalkFinish) {
  const compile = m.onBeforeCompile, program = m.customProgramCacheKey() + '-bund-walk-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.bwNight = shader.uniforms.cityNight ?? {value: 0};
    shader.uniforms.bwFinish = {value: finishes.indexOf(role)};
    // The adjoining Asia Building pavement shares this program but has its
    // own anchor. Keep the light footprints fixed in the Shanghai frame.
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       bwUV=uv; bwSurface=(modelMatrix*vec4(position,1.)).xz-${anchor};`);
    shader.fragmentShader = varyings + utils + shader.fragmentShader
      .replace('#include <color_fragment>',grain)
      .replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+bwGloss, .32, 1.);')
      .replace('#include <normal_fragment_maps>',bevel)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if (bwNight>0.) totalEmissiveRadiance+=bwNight*bwPool(bwSurface)*clamp(diffuseColor.rgb*3.4,.06,1.);
      `);
  };
  m.userData.spaceShaderKey = key(role);
  m.customProgramCacheKey = () => program;
  return m;
}
