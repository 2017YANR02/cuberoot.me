import { Mesh, type Group, type Material } from 'three';

const name = "Centre d'Art Rodin ";
const id = 'riverfront-20261226/authored/pudong/expoFrance/';
const illumination = 'shanghai-illumination-uniform-v1';
const bound = new WeakSet<Material>();

// The opal walls are backlit at night, behind the detached white screen.
// The paired pools start at the existing perimeter fixtures, alternating
// along 16 bays on the long sides and 14 on the returns. Width and falloff
// are inferred from the view across the pool and the dusk aerial.
// https://dimg04.c-ctrip.com/images/0100a12000qpwwoh53E8C_W_750_0.jpg?proc=autoorient
// https://news.ifeng.com/c/8l7p990jB4N
function wash(material: Material, reveal: boolean) {
  if (bound.has(material)) return;
  bound.add(material);
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader,renderer) => {
    compile.call(material,shader,renderer);
    if (!shader.uniforms.cityNight) return;
    shader.uniforms.rodinReveal = { value: reveal };
    const channel = 'varying vec3 rodinPanel;\n';
    shader.vertexShader = channel+shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat2 rodinPlan=mat2(.978106,.208108,-.208108,.978106);
      vec2 rodinP=rodinPlan*position.xz;
      vec2 rodinN=rodinPlan*normal.xz;
      bool rodinLong=abs(rodinN.y)>abs(rodinN.x);
      float rodinBay=rodinLong ? sign(rodinP.y)*rodinP.x*(16./64.36)+8.
                               : -sign(rodinP.x)*rodinP.y*(14./58.22)+7.;
      float rodinFront=rodinLong ? sign(rodinP.y)*rodinN.y : sign(rodinP.x)*rodinN.x;
      rodinPanel=vec3(rodinBay,position.y,max(0.,rodinFront));
    `);
    shader.fragmentShader = channel+'uniform bool rodinReveal;\n'+shader.fragmentShader
      .replace('#include <lights_physical_fragment>', `
        float rodinY=rodinPanel.y;
        float rodinRise=clamp((rodinY-4.71)/12.16,0.,1.);
        float rodinWash;
        if (rodinReveal) {
          rodinWash=.153*smoothstep(.3,5.2,rodinY)*(1.-smoothstep(17.,20.4,rodinY));
        } else {
          float rodinOffset=2.*abs(fract(.5*rodinPanel.x-.25)-.5);
          float rodinBeam=rodinOffset/(.217+1.1*rodinRise);
          float rodinFlux=.28+.27*rodinRise+.43*exp(-rodinBeam*rodinBeam)*(1.-.81*rodinRise);
          rodinWash=rodinFlux*rodinPanel.z*(1.-smoothstep(16.25,16.91,rodinY));
        }
        vec3 rodinHue=mix(vec3(1.,.55,.29),vec3(1.,.74,.53),rodinRise);
        totalEmissiveRadiance+=cityNight*rodinHue*rodinWash;
        #include <lights_physical_fragment>
      `);
  };
  material.customProgramCacheKey = () => key+'-rodin-south-wash-v1';
  material.needsUpdate = true;
}

function enqueue(m: Material, label: string, finishes: (()=>void)[]) {
  if (label===name+'Opal rainscreen') finishes.push(()=>wash(m,false));
  else if (label===name+'Lattice reveals') finishes.push(()=>wash(m,true));
}

// Blender restores its material programs after traversal. Wrap the restored
// compiler, retaining the authored shader ID and the live cityNight uniform.
export function applyExpoFranceLighting(mesh: Mesh, finishes: (()=>void)[]) {
  const m = mesh.material;
  if (Array.isArray(m) || m.userData.spaceShaderKey!==illumination) return;
  const full = m.userData.spaceMaterialId;
  if (typeof full==='string' && full.startsWith(id)) enqueue(m,full.slice(id.length),finishes);
}

// The district preview has exact part names and a site key but no Blender
// IDs. Without a worker the factory identifies its program via the cache key.
export function applyExpoFranceBootstrap(parent: Group) {
  const site = parent.children.find(o=>o.userData.spacePudongSite==='expoFrance');
  if (!site) return;
  const finishes: (()=>void)[] = [];
  for (const mesh of site.children) {
    if (!(mesh instanceof Mesh)) continue;
    const m = mesh.material;
    if (Array.isArray(m)) continue;
    if (m.userData.spaceMaterialId!==undefined) applyExpoFranceLighting(mesh,finishes);
    else if ((m.userData.spaceShaderKey ?? m.customProgramCacheKey())===illumination) enqueue(m,m.name,finishes);
  }
  for (const finish of finishes) finish();
}
