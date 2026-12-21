import type { Material } from 'three';

export const EYE_JADE='shanghai-tower-cast-v1';
export const EYE_BRASS='shanghai-tower-gilt-v1';

// Model the local pools of light in the enclosed damper chamber. The moulded
// glass is illuminated from its edges and the gilt plinth reflects the ribs.
export function eyeMaterial(m: Material, jade: boolean) {
  const compile=m.onBeforeCompile;
  const key=jade?EYE_JADE:EYE_BRASS;
  m.userData.spaceShaderKey=key;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    const varyings='varying vec3 eyePos,eyeNormal,eyeWorld;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      eyePos=position-vec3(0.,583.44,0.);
      eyeNormal=normalize(mat3(modelMatrix)*normal);
      eyeWorld=(modelMatrix*vec4(position,1.)).xyz;
    `);
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 en=normalize(eyeNormal);
      vec3 eyeDir=normalize(cameraPosition-eyeWorld);
      vec3 reflectedDir=reflect(-eyeDir,en);
      float grazing=pow(1.-clamp(abs(dot(eyeDir,en)),0.,1.),2.);
      float r=length(eyePos.xz);
      float phi=atan(eyePos.z,eyePos.x+.00002);
      float lightAz=atan(reflectedDir.z,reflectedDir.x+.00002);
      float striae=.5+.5*cos(120.*lightAz);
      float edge=pow(max(0.,sin(lightAz*7.+1.4)*sin(reflectedDir.y*17.2)),8.);
      ${jade?`
        float keyLamp=.5+.5*dot(en,normalize(vec3(-.571,.717,.33)));
        float attenuation=.262+.628*smoothstep(.24,1.94,r);
        float ice=.422+.296*keyLamp+.194*striae*grazing+.25*grazing;
        float stipple=fract(sin(dot(floor(eyePos*152.),vec3(5.44,1.921,3.09)))*738.14);
        vec3 body=mix(vec3(.388,.352,.272),vec3(1.11,1.065,.796),keyLamp);
        body+=vec3(.303,.489,.514)*grazing;
        float foot=.657*exp(-max(0.,eyePos.y)*2.4);
        outgoingLight=.11*outgoingLight+body*ice*attenuation*(.954+.093*stipple)
          +vec3(1.,.739,.404)*foot+vec3(.747,.866,1.)*edge*.32;
      `:`
        float rings=.5+.47*sin(48.*r+1.538*cos(phi*6.));
        float polish=.375+.17*rings+.16*striae+.078*cos(4.*phi);
        float glint=.71+1.26*pow(max(cos(lightAz*4.),0.),14.)+.41*edge;
        vec3 brass=vec3(.884,.471,.142)*polish*glint+edge*vec3(.96,.81,.63);
        float upLight=.15+.823*max(0.,en.y)+.13*grazing;
        outgoingLight=.187*outgoingLight+brass*upLight;
      `}
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=>key;
  return m;
}
