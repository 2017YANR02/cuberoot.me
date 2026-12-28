import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

const role = 'loggia';
type Finish = typeof role;
const keyFor = (value: Finish) => 'bund-merchants-' + value + '-v1';

export function merchantsRole(key: string): Finish | undefined {
  return key === keyFor(role) ? role : undefined;
}

// The two sheltered walls are illuminated from the gallery floor. The
// Shanghai housing authority's night photograph shows bright amber pools
// between the doors, fading towards the ceiling under the outer cornice.
export function merchantsFinish<T extends Material>(m: T, value: Finish): T {
  heritageFinish(m, 'brick');
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-' + keyFor(value);
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.merchantsNight = shader.uniforms.cityNight ?? { value: 0 };
    const varying = 'varying vec3 merchantsWall;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 facadeAxis=vec2(-.30511119,-.95231673);
      merchantsWall=vec3(dot(position.xz,facadeAxis),position.y-.21,dot(position.xz,vec2(-facadeAxis.y,facadeAxis.x)));
    `);
    shader.fragmentShader = varying + 'uniform float merchantsNight;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float cmAcross=abs(merchantsWall.x);
        float cmUpper=step(9.,merchantsWall.y);
        float cmHeight=max(0.,merchantsWall.y-mix(4.83,9.412,cmUpper));
        float cmGrain=.29+2.08*diffuseColor.r;
        if (merchantsWall.z < -1.) {
          float cmHead=mix(3.909,3.2,cmUpper);
          float cmPier=min(min(abs(cmAcross-1.761),abs(cmAcross-5.248)),abs(cmAcross-8.044));
          float cmCone=cmPier/(.35+.229*cmHeight);
          float cmPool=exp(-cmCone*cmCone)/(1.+.348*cmHeight);
          float cmFalloff=1.-smoothstep(.31*cmHead,cmHead,cmHeight);
          float cmBrightness=.123+.29*cmFalloff+cmPool*(.297+.974*cmFalloff);
          totalEmissiveRadiance+=merchantsNight*vec3(1.,.271,.043)*cmBrightness*cmGrain;
        } else {
          // The upper floor projects beyond the lower spotlights. Pick up
          // the smaller uplights at the foot of its four brick piers.
          float cmAxis=min(abs(cmAcross-5.856),abs(cmAcross-10.277));
          float cmBeam=cmAxis/(.054+.16*cmHeight);
          float cmLight=smoothstep(.15,.217,merchantsWall.z)*exp(-cmBeam*cmBeam)/(1.+3.74*cmHeight);
          totalEmissiveRadiance+=merchantsNight*vec3(.774,.33,.111)*cmLight*cmGrain;
        }
      `);
  };
  m.userData.spaceShaderKey = keyFor(value);
  m.customProgramCacheKey = () => program;
  return m;
}
