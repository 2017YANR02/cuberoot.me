import type * as THREE from 'three';

// The same planting treatment works on the long flower troughs hanging
// outside the Pearl Ring and on the individual petals of the traffic island.
// Use position in metres so the leaf size survives bends, corners and slopes.
export const BED_KEY = 'pudong-planting-v1';

export function bedding(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.userData.spaceShaderKey = BED_KEY;
  m.customProgramCacheKey = () => BED_KEY;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.vertexShader = 'varying vec3 bedP;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n bedP=position;');
    shader.fragmentShader = `
      varying vec3 bedP;
      float gardenHash(vec3 v) {
        v=fract(v*.1031);
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float gardenNoise(vec3 p) {
        vec3 q=floor(p);
        vec3 t=smoothstep(vec3(0.),vec3(1.),fract(p));
        vec3 d=vec3(0.,1.,0.);
        return mix(mix(mix(gardenHash(q),gardenHash(q+d.yxx),t.x),
                       mix(gardenHash(q+d.xyx),gardenHash(q+d.yyx),t.x),t.y),
                   mix(mix(gardenHash(q+d.xxy),gardenHash(q+d.yxy),t.x),
                       mix(gardenHash(q+d.xyy),gardenHash(q+1.),t.x),t.y),t.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float patchSize=max(length(dFdx(bedP)),length(dFdy(bedP)));
      float coarse=mix(gardenNoise(bedP*3.2),.5,smoothstep(.13,.64,patchSize));
      float fine=mix(gardenNoise(bedP*18.),.5,smoothstep(.029,.126,patchSize));
      float canopy=coarse*.54+fine*.46;
      float openFlower=smoothstep(.08,.33,canopy);
      diffuseColor.rgb=mix(vec3(.027,.064,.011),diffuseColor.rgb,openFlower)
        *(.66+.74*smoothstep(.18,.76,canopy));
    `);
  };
  return m;
}
