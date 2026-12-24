import type * as THREE from 'three';

// Tiny, original monochrome studies for the gallery. Each mounted print
// supplies its own frame number in the integer part of the U coordinate.
export function broadwayPrints(m: THREE.Material, key: string) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=key;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    const varying='varying vec2 bmPrint;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbmPrint=uv;');
    shader.fragmentShader=varying+`
      float bmSilver(vec2 xy) {
        vec3 p=fract(xy.xyx*vec3(.1051,.1037,.0933));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 uvbm=fract(bmPrint);
      float serial=floor(bmPrint.x);
      float film=bmSilver(floor(uvbm*vec2(169.,94.))+serial);
      float shore=.153+.064*mod(serial,4.);
      float y=uvbm.y-shore;
      bool water=y<0.;
      float x=uvbm.x+(water?(film-.5)*.177:0.);
      y=abs(y);
      float shade=.67+.296*(1.-y)+.054*sin(x*15.+serial+sin(y*6.));
      for (int i=0; i<2; i++) {
        float city=x*(16.+float(i)*4.+mod(serial,7.))+serial*5.;
        float roof=.083+bmSilver(vec2(floor(city),serial))*(.427-.211*float(i));
        if (y<roof) {
          float slots=step(.28,fract(city*3.))*step(.41,fract(y*23.));
          shade=.53-.287*float(i)+.15*bmSilver(vec2(floor(city),serial+2.))-.16*slots;
        }
      }
      float feature=mod(serial,3.);
      if (feature<.5) {
        float t=abs(x-.5+.165*sin(serial));
        float width=.343-.074*floor(clamp((y-.317)/.082,0.,3.));
        if (y<.7 && t<width) {
          float sash=step(.32,fract(t*25.))*step(.44,fract(y*16.));
          shade=.59-.379*sash-.17*step(.116,t);
        }
      } else if (feature<1.5) {
        float truss=abs(fract(8.*x)-.5)*.151;
        if (abs(y-.079-truss)<.011 || abs(y-.157+truss)<.011 || abs(y-.168)<.012
            || abs(y-.066)<.019 || (y<.067 && abs(fract(x*2.+.5)-.5)<.043)) shade=.081;
      } else {
        float tower=abs(x-.413+.19*cos(serial*1.71));
        if (tower<.091 && y<.504) shade=.473-.296*step(.013,mod(tower,.022));
        if (tower<.059 && y<.568 && y>.5) shade=.288;
        if (tower<.019 && y<.655) shade=.191;
      }
      if (water) shade=.39+.395*shade;
      shade+=.217*(film-.5)-.16*dot(uvbm-.5,uvbm-.5);
      diffuseColor.rgb*=max(.062,shade)*vec3(.981,.933,.841);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*.456;
    `);
  };
  m.customProgramCacheKey=()=>key;
  return m;
}
