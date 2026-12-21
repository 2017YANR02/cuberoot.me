import type * as THREE from 'three';

// The warm light grazes the stone piers above the cornice. The main
// cladding is a stack of large cut panels with straight joints.
export function hotelStone(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.userData.spaceShaderKey = 'pudong-hotel-stone-v1';
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    shader.vertexShader = 'varying vec3 hwPos,hwNormal;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhwPos=position;hwNormal=normal;');
    shader.fragmentShader = `
      varying vec3 hwPos,hwNormal;
      float hwLine(float x, float w) {
        float dx=max(.0001,fwidth(x));
        return min(w/dx,clamp(.5+(.5*w-abs(fract(x+.5)-.5))/dx,0.,1.))*(1.-smoothstep(.3,.86,dx));
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float hwH=hwPos.y;
      float hwU=dot(vec2(hwNormal.z,-hwNormal.x),hwPos.xz);
      vec2 hwST=vec2(hwU/1.46,(hwH-17.96)/1.68);
      float hwJoint=max(hwLine(hwST.x,.022),hwLine(hwST.y,.026));
      float hwFleck=fract(sin(dot(floor(hwST),vec2(34.558,89.6631)))*5931.183);
      diffuseColor.rgb*=(1.-.21*hwJoint+(.115*hwFleck-.057)*(1.-smoothstep(.3,.9,fwidth(hwST.y))));
      diffuseColor.rgb*=.84+.16*smoothstep(0.,.89,hwH);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float hwFalloff=exp(-.29*max(0.,hwH-88.7))*smoothstep(88.,88.87,hwH);
      float hwCove=exp(-.36*max(0.,hwH-3.))*smoothstep(2.37,3.3,hwH);
      float hwTower=1.-smoothstep(28.,36.,length(hwPos.xz));
      vec2 hwLocal=vec2(dot(hwPos.xz,vec2(.89415,-.44776)),dot(hwPos.xz,vec2(.44776,.89415)));
      float hwWash=exp(-.048*max(0.,hwH-18.))*smoothstep(17.9,18.9,hwH);
      float hwUplight=abs(abs(hwLocal.x)-19.95);
      float hwPier=exp(-.19*pow(hwUplight,2.))*smoothstep(17.2,18.28,abs(hwLocal.y));
      float hwFront=exp(-.014*hwLocal.y*hwLocal.y)*smoothstep(24.88,25.41,abs(hwLocal.x));
      float hwCrown=1.02*hwFalloff+.043*smoothstep(88.,89.,hwH);
      float hwBounce=hwWash*(.044+.52*hwPier+.29*hwFront);
      totalEmissiveRadiance+=cityNight*vec3(1.,.54,.2)*((hwCrown+hwBounce)*hwTower+.032*hwCove)*(1.-.26*hwJoint);
    `);
  };
  m.customProgramCacheKey = () => 'pudong-hotel-stone-v1';
  return m;
}

// Per-room UVs retain their integer address across exports. A narrow fold,
// a curtain gap and a dark line under the reveal remain legible close up.
export const guestroomShader = `
  vec2 rm=fract(pdCell);
  float rmSide=abs(rm.x-.5);
  float rmEdge=1.-smoothstep(.0,.059,min(min(rm.x,1.-rm.x),min(rm.y,1.-rm.y)));
  float rmGap=mix(.008,.381,smoothstep(.35,.85,pdSheet))+.038*(rm.y-.5);
  float rmFold=.78+.13*cos(rm.x*81.+pdSuite*3.+rm.y*.43)+.065*sin(rm.x*117.);
  float rmCurtain=smoothstep(rmGap-.02,rmGap+.02,rmSide);
  float rmDraw=clamp(mix(.56,rmCurtain,pdSharp),0.,1.);
  vec3 rmCream=vec3(.87,.8,.7)*.69*mix(.81,rmFold,pdSharp);
  vec3 rmDay=mix(diffuseColor.rgb,rmCream*(.87+.24*pdSuite),rmDraw*.84);
  diffuseColor.rgb=rmDay*(1.-pdSharp*.21*rmEdge);
  float rmOn=smoothstep(.43,.58,pdSheet)*(.49+.51*pdSuite);
  vec3 rmNight=mix(vec3(1.,.46,.127),vec3(1.,.77,.406),pdWarm);
  float rmSconce=.13*exp(-24.*length((rm-vec2(.289,.46))*vec2(1.,.64)));
  pdLight=rmNight*(.012+(.379+.163*rmDraw+rmSconce)*rmOn)*(.76+.24*rmFold)*(1.-.39*rmEdge);
`;

// Small area lights are integrated with the receiving surface. Positions
// are expressed in the same local metres as the actual luminaires.
export function ballroomLights(m: THREE.Material, paving = false) {
  const compile=m.onBeforeCompile, previous=m.customProgramCacheKey();
  m.userData.spaceShaderKey=paving?'pudong-arrivals-v1':'pudong-ballroom-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    const varying='varying vec3 foyerPos;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        foyerPos=vec3(dot(position.xz,vec2(.894153,-.447759)),position.y,dot(position.xz,vec2(.447759,.894153)));
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float foX=foyerPos.x, foV=foyerPos.z, foY=foyerPos.y;
      ${paving?`
      float foLantern=exp(-.19*pow(min(abs(foV-45.83),abs(foV-55.72)),2.));
      float foLane=foLantern*step(60.,foX)*step(foX,145.)*(.8+.2*cos(.987*foX));
      float foEntry=exp(-.031*(foV-32.)*(foV-32.))*step(104.,foX)*step(foX,131.);
      float foGate=exp(-.031*(foX-26.)*(foX-26.))*step(33.,foV)*step(foV,60.);
      totalEmissiveRadiance+=vec3(1.,.591,.244)*cityNight*(.087*foLane+.059*foEntry+.068*foGate);
      `:`
      float foArch=exp(-.61*clamp(foY-6.,0.,15.))*smoothstep(5.47,6.19,foY);
      float foAxis=min(abs(foV-47.),min(abs(foV-56.77),abs(foV-36.59)));
      float foPost=exp(-.65*foAxis*foAxis)*foArch;
      float foCove=exp(-.74*abs(foY-16.82))*(.58+.41*cos(foV*2.));
      float foMatch=smoothstep(48.,49.,foX)*(1.-smoothstep(50.5,51.9,foX))*step(28.,foV);
      float foPorch=exp(-.31*abs(foY-.7))*step(132.,foX);
      float foHall=exp(-.62*abs(foY-5.31))*step(28.,foV)*step(foX,48.)*step(21.3,foX);
      totalEmissiveRadiance+=cityNight*vec3(1.,.555,.204)*
        ((.72*foPost+.065*foArch+.127*foCove)*foMatch+.157*foPorch+.052*foHall);
      `}
    `);
  };
  m.customProgramCacheKey=()=>previous+'-ballroom-'+paving;
  return m;
}
