import * as THREE from 'three';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

// Clear self-supporting glass and shallow reflecting pools share the
// neighbouring skyline lookup, without an extra planar reflection pass.
function reflectedSurface(m: THREE.Material, water: boolean, room = false) {
  const compile=m.onBeforeCompile;
  const key=water?'pudong-glass-pool-v1':room?'bund-regent-clear-v1':'pudong-glass-structural-v1';
  m.userData.spaceShaderKey=key;
  if(!water){
    m.side=THREE.DoubleSide;
    m.transparent=true;
    m.opacity=.24;
    m.depthWrite=false;
  }
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    Object.assign(shader.uniforms,cityReflectionUniforms(m));
    // A second curtain shader already supplies the image behind these
    // exterior panes. Preserve grazing highlights and attenuate only the
    // additional reflected window lamps in the outer sheet.
    const lined = /^Crystal Plaza T[1-3] Low iron outer glass$/.test(m.name);
    if (!water && !room) shader.uniforms.pdLampGain = { value: lined ? .22 : 1 };
    const varyings='varying vec3 pdPoint, pdNormal;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      pdPoint=(modelMatrix*vec4(position,1.)).xyz;
      pdNormal=normalize(mat3(modelMatrix)*normal);
    `);
    shader.fragmentShader=varyings+`
      ${water || room ? '' : 'uniform float pdLampGain;'}
      float pdNoise(vec2 xy){
        vec3 a=fract(xy.yxx*vec3(.087,.317,.193));
        a+=dot(a,a.zyx+43.91);
        return fract(a.z*(a.x+a.y));
      }
      ${skylineShader}
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 paneEye=normalize(cameraPosition-pdPoint);
      vec3 paneN=normalize(pdNormal);
      ${water?`
        float alongWave=dot(pdPoint.xz,vec2(.689,.71));
        float wave=sin(7.34*alongWave)*sin(3.85*pdPoint.z);
        paneN=normalize(paneN+vec3(wave*.012,0.,sin(4.3*pdPoint.x+.4*wave)*.008));
      `:''}
      vec3 paneRay=reflect(-paneEye,paneN);
      vec3 paneCity=pdBuildings(paneRay);
      // The distant skyline lookup sees through a hotel wall behind the
      // viewer. Fade it out when looking through nearby clear glass, while
      // retaining the sky, Fresnel highlights and long-range river view.
      ${room?`
        float outside=smoothstep(8.,31.,distance(cameraPosition,pdPoint));
        paneCity.z*=outside;
      `:''}
      float paneFresnel=pow(1.-clamp(abs(dot(paneN,paneEye)),0.,1.),3.1);
      float highSky=smoothstep(-.14,.38,paneRay.y);
      float paneShade=mix(.71+highSky*.51,paneCity.x,paneCity.z);
      diffuseColor.rgb*=.44+.56*paneShade;
      ${water?'':'diffuseColor.a=clamp(.155+.19*paneCity.z+.511*paneFresnel,.16,.84);'}
      ${room?'diffuseColor.a=mix(.079+.377*paneFresnel,diffuseColor.a,outside);':''}
    `).replace('#include <opaque_fragment>',`
      float sheen=.124+.23*paneFresnel;
      vec3 daySky=mix(vec3(.34,.35,.32),vec3(.38,.63,.84),highSky);
      // The skyline lookup describes distant buildings. At arm's length
      // through a railing it misses the slab, soffit and balcony behind
      // the observer. Keep a weak reflection, including the grazing sheen.
      float lampImage=paneCity.y*paneCity.z;
      ${water?'':`lampImage*=mix(.081+.224*paneFresnel,1.,smoothstep(3.5,22.,distance(cameraPosition,pdPoint)));`}
      ${water || room ? '' : 'lampImage*=mix(pdLampGain,1.,paneFresnel);'}
      vec3 refracted=(1.-cityNight)*daySky*sheen*paneShade+cityNight*(vec3(.023,.034,.043)+lampImage*vec3(.79,.667,.469));
      outgoingLight*=.24+.69*clamp(paneShade,.0,1.);
      outgoingLight+=refracted;
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=>key;
  return m;
}

export const architecturalGlass=(m:THREE.Material)=>reflectedSurface(m,false);
export const regentGlass=(m:THREE.Material)=>reflectedSurface(m,false,true);
export const reflectivePool=(m:THREE.Material)=>reflectedSurface(m,true);
