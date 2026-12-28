import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { centralBays, loggiaLevels, pairedBays, pairedRadius } from './space-bund-merchants-layout';

const role = 'loggia';
type Finish = typeof role;
const keyFor = (value: Finish) => 'bund-merchants-' + value + '-v1';

export function merchantsRole(key: string): Finish | undefined {
  return key === keyFor(role) ? role : undefined;
}

// Wedge-shaped red bricks wrap over the heads and into the soffits.
// Use the real opening radius and the same 78 mm pitch as the flat wall.
// https://sghimages.shobserver.com/img/catch/2023/01/08/04780e52-c69b-4f52-bd7b-6f8b6a0b2f55.jpg
const archBond = /* glsl */ `
  float cmRise=merchantsWall.y-mix(${loggiaLevels[0].spring},${loggiaLevels[1].spring},cmUpper);
  if (cmRise>=0. && cmPixel<.102) {
    float cmCentre=cmAcross<${centralBays[2] / 2}?0.:
      cmAcross<5.?${centralBays[2]}:cmAcross<${(pairedBays[0] + pairedBays[1]) / 2}?${pairedBays[0]}:${pairedBays[1]};
    float cmSpan=cmAcross-cmCentre;
    float cmRadius=cmAcross<5.?mix(${loggiaLevels[0].niche},${loggiaLevels[1].niche},cmUpper):${pairedRadius};
    float cmDistance=length(vec2(cmSpan,cmRise))-cmRadius;
    // The rear reveals sit 267 mm behind the arch. Do not change the
    // ordinary horizontal courses visible through the central niches.
    if (cmDistance>-.024 && cmDistance<.189 && merchantsWall.z>-2.63) {
      float cmBricks=2.*floor(1.570796*(cmRadius+.058)/.078)+1.;
      float cmAngle=atan(cmRise,cmSpan)*cmBricks*.3183099;
      float cmJoint=abs(fract(cmAngle+.5)-.5);
      float cmPx=max(.0001,cmPixel/.078);
      float cmMortar=clamp(.5+(.044-cmJoint)/cmPx,0.,min(1.,.088/cmPx));
      float cmSeed=fract(floor(cmAngle)*.61803+cmCentre*.375);
      vec3 cmBrick=diffuse*(.906+.224*cmSeed)*(1.-.16*cmMortar);
      vec3 cmRing=mix(cmBrick,vec3(.254,.192,.139),.66*cmMortar);
      diffuseColor.rgb=mix(diffuseColor.rgb,cmRing,1.-smoothstep(.034,.102,cmPixel));
    }
  }
`;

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
        vec3 cmFoot=fwidth(merchantsWall);
        float cmPixel=max(cmFoot.x,max(cmFoot.y,cmFoot.z));
        if (merchantsWall.z < -1.) {
          ${archBond}
          float cmGrain=.29+2.08*diffuseColor.r;
          float cmHead=mix(3.909,3.2,cmUpper);
          float cmPier=min(min(abs(cmAcross-1.761),abs(cmAcross-5.248)),abs(cmAcross-8.044));
          float cmCone=cmPier/(.35+.229*cmHeight);
          float cmPool=exp(-cmCone*cmCone)/(1.+.348*cmHeight);
          float cmFalloff=1.-smoothstep(.31*cmHead,cmHead,cmHeight);
          float cmBrightness=.123+.29*cmFalloff+cmPool*(.297+.974*cmFalloff);
          float cmReturn=.57+.43*smoothstep(-2.76,-2.34,merchantsWall.z);
          vec3 cmDay=vec3(.115,.128,.148)*diffuseColor.rgb;
          vec3 cmNight=vec3(1.,.257,.038)*cmBrightness*cmGrain;
          totalEmissiveRadiance+=mix(cmDay,cmNight,merchantsNight)*cmReturn;
        } else {
          // The upper floor projects beyond the lower spotlights. Pick up
          // the smaller uplights at the foot of its four brick piers.
          float cmAxis=min(abs(cmAcross-5.856),abs(cmAcross-10.277));
          float cmBeam=cmAxis/(.054+.16*cmHeight);
          float cmLight=smoothstep(.15,.217,merchantsWall.z)*exp(-cmBeam*cmBeam)/(1.+3.74*cmHeight);
          totalEmissiveRadiance+=merchantsNight*vec3(.774,.33,.111)*cmLight*(.29+2.08*diffuseColor.r);
        }
      `);
  };
  m.userData.spaceShaderKey = keyFor(value);
  m.customProgramCacheKey = () => program;
  return m;
}
