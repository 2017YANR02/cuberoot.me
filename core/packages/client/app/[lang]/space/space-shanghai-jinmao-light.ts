import type { Material } from 'three';

export const ATRIUM_COVE='jinmao-atrium-cove-v1';
export const ATRIUM_CARS='jinmao-atrium-mirror-v1';

// Hotel corridors stay lit in daylight. On the convex bronze lift bank,
// intersect the reflected view direction with the 10.88 m gallery wall to
// locate the opposite coves. This needs no extra camera or render target.
export function galleryLight(m:Material,mirror=false) {
  const compile=m.onBeforeCompile,key=mirror?ATRIUM_CARS:ATRIUM_COVE;
  m.userData.spaceShaderKey=key;
  m.customProgramCacheKey=()=>key;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('diffuse*cityNight*cityIllumination',
      'diffuse*mix(0.865,1.,cityNight)*cityIllumination');
    if(!mirror)return;
    const varyings='varying vec3 galleryWorld,galleryN;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      galleryWorld=(modelMatrix*vec4(position,1.)).xyz;
      galleryN=normalize(mat3(modelMatrix)*normal);`);
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(normalize(galleryWorld-cameraPosition), normalize(galleryN));
      vec2 o=galleryWorld.xz-vec2(218.,1796.);
      float a=max(.0001,dot(r.xz,r.xz));
      float b=dot(o,r.xz);
      float hit=(-b+sqrt(max(b*b-a*(dot(o,o)-118.3744),0.)))/a;
      vec3 target=galleryWorld+r*hit;
      float level=(target.y-238.25)/3.2;
      float dy=max(.012,fwidth(level));
      float band=abs(fract(level+.5)-.5);
      float light=1.-smoothstep(.013,.033+dy,band);
      float inside=smoothstep(-.21,.03,level)*(1.-smoothstep(27.03,27.21,level));
      float mirror=inside*(1.-smoothstep(.23,.65,dy));
      vec3 reflection=vec3(.96,.57,.22)*(light*.53+.09*(1.-smoothstep(.08,.14+dy,band)));
      outgoingLight+=reflection*mirror;
      #include <opaque_fragment>`);
  };
  return m;
}
