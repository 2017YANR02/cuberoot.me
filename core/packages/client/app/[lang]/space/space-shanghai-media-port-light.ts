import { DataTexture, LinearFilter, LinearMipmapLinearFilter, type Material } from 'three';
import { exteriorFinish } from './space-shanghai-finishes';
import { gateField } from './space-shanghai-gate-m-field';
import { gateBeds, gateLamps, factoryAxis, pierXs, pierZ, conveyorFeet, glassZ, hallHalf } from './space-shanghai-gate-m-plan';
import { boxOffice, crossingAt, crossingLength, eastColumns, foyer, gardenBeds, lowerColumns, mediaOrigin, standards, wells } from './space-shanghai-media-port-plan';

export const portStoneKey='media-port-stone-v1';
export const portOakKey='media-port-oak-v1';

// RG stores contact and warm indirect light below the deck. BA stores the
// upper floor at the same XZ. Build lazily for the visible tile and sample
// once per pixel, without per-lamp shadow cameras or a city-wide render.
const width=816, height=824;
let shared:DataTexture|undefined;
let owners=0;
function field() {
  const data=new Uint8Array(width*height*4);
  function place(top:boolean,x:number,z:number,r:number,shade:number,lamp:number) {
    const u=(x+99)*2,v=(z+170)*2,d=2*r;
    for(let j=Math.max(0,Math.floor(v-d));j<Math.min(height,v+d);j++){
      for(let i=Math.max(0,Math.floor(u-d));i<Math.min(width,u+d);i++){
        const g=1-((i+.5-u)**2+(j+.5-v)**2)/(d*d);
        if(g<=0)continue;
        const index=(j*width+i)*4+(top?2:0);
        data[index]=Math.max(data[index],Math.round(255*shade*g*g));
        data[index+1]=Math.min(255,data[index+1]+Math.round(255*lamp*g*g*g));
      }
    }
  }
  for (const [x,z,r] of gardenBeds) {
    place(true,x,z,r*1.84,.97,.08);
    place(true,x,z,r+.85,.85,.37);
  }
  for(const [x,z] of standards) {
    place(true,x,z,.94,.96,0);
    place(true,x,z,5.63,0,.73);
  }
  for(const [x,z] of [...lowerColumns,...eastColumns]) {
    place(false,x,z,1.51,.93,0);
    place(false,x,z,5.1,0,.55);
  }
  for(const [x,z] of gateBeds) {
    place(false,x,z,2.09,.93,.133);
    place(false,x,z,4.75,.39,.05);
  }
  for(const [x,z] of gateLamps) {
    place(false,x,z,1.022,.86,0);
    place(false,x,z,6.1,0,.81);
  }
  const at=factoryAxis([[147.9,-68.3],[252.3,-52.4],[246.3,-12.8],[141.9,-28.6]],true);
  const splash=(u:number,v:number,r:number,shade:number,light:number)=>{
    const [x,,z]=at(u,0,v);
    place(false,x,z,r,shade,light);
  };
  for(const side of [-1,1]){
    for(const u of pierXs){
      splash(u,side*pierZ,1.483,.93,0);
      splash(u,side*(pierZ+.59),3.1,.11,.528);
    }
    for(let i=-51;i<=51;i+=1.5)splash(i,side*glassZ,5.28,.82,.191);
    for(let j=-15;j<=15;j+=1.5)splash(side*hallHalf,j,5.08,.72,.19);
  }
  for(const [x,z] of conveyorFeet)splash(x,z,1.29,.731,.188);
  for(let i=8.8;i<18;i+=1.22)splash(i,23.29,3.09,.731,.225);
  for(let i=-6;i<51;i+=2)splash(i,20.62,5.24,.32,.029);
  for(const ring of wells){
    for(const [x,z] of ring) {
      place(true,x,z,1.13,.39,.183);
      place(false,x,z,3.29,0,.152);
    }
  }
  for(const loop of [foyer,boxOffice]){
    let [a,b]=loop[loop.length-1];
    for(const [c,d] of loop) {
      const n=Math.ceil(Math.hypot(c-a,d-b)/1.49);
      for(let j=0;j<n;j++)place(loop===foyer,a+(c-a)*j/n,b+(d-b)*j/n,3.81,.62,.341);
      a=c;b=d;
    }
  }
  for(const dir of [-1,1]) for(const v of [-2.72,2.72]) {
    for(let u=1;u<16;u+=.92){
      const [x,z]=crossingAt(dir===1?u:crossingLength-u,v);
      place(true,x,z,1.32,.73,.19);
      place(true,x,z,3.1,.14,.136);
    }
  }
  gateField(place);
  const texture=new DataTexture(data,width,height);
  texture.generateMipmaps=true;
  texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter;
  texture.needsUpdate=true;
  return texture;
}
export function mediaPortStone(m:Material,oak=false) {
  const base=exteriorFinish(m,'terrace').onBeforeCompile;
  const key=oak?portOakKey:portStoneKey;
  m.userData.spaceShaderKey=key;
  m.customProgramCacheKey=()=>key;
  let tint:DataTexture|undefined;
  m.addEventListener('dispose',()=>{
    if(!tint)return;
    tint=undefined;
    if(--owners===0){shared?.dispose();shared=undefined;}
  });
  m.onBeforeCompile=(shader,renderer)=>{
    base.call(m,shader,renderer);
    if(!tint){tint=shared??=field();owners++;}
    shader.uniforms.mediaField={value:tint};
    // Plot caps use a triangle-local UV. Project every stone onto common
    // metre axes so the joints continue across the tessellation and steps.
    shader.vertexShader='varying vec3 mediaLocal;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      mediaLocal=(modelMatrix*vec4(position,1.)).xyz-vec3(${mediaOrigin[0]}.,-.65,${mediaOrigin[1]}.);
      kerbUV=${oak?'vec2(.41)':'mat2(.9886,-.15057,.15057,.9886)*mediaLocal.xz'};
    `);
    shader.fragmentShader='varying vec3 mediaLocal; uniform sampler2D mediaField;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 station=(mediaLocal.xz+vec2(99.,170.))/vec2(${width/2}.,${height/2}.);
        vec4 energyField=texture2D(mediaField,station);
        vec2 reflected=mix(energyField.xy,energyField.zw,smoothstep(1.,7.,mediaLocal.y));
        diffuseColor.rgb*=1.-.683*reflected.x;
        ${oak?`
        vec2 rel=mediaLocal.xz-vec2(279.4,56.3);
        vec2 st=mat2(-.41031,-.91195,.91195,-.41031)*rel;
        vec2 oak=st/vec2(.153,3.869);
        float oakFade=1.-smoothstep(.17,1.02,fwidth(oak.x));
        float board=floor(oak.x);
        oak.y+=board*.367;
        float end=kerbJoint(oak.y,.0013);
        float seam=kerbJoint(oak.x,.011);
        vec2 grain=vec2(st.x*62.+sin(st.y*2.4)*.1,st.y*.49);
        float stripe=.096*sin(grain.x)+.192*(kerbGrain(floor(grain))-.5);
        float tone=(kerbGrain(floor(oak))-.5)*.274;
        diffuseColor.rgb*=1.+oakFade*(tone+stripe-.67*seam-.38*end);
        roughnessFactor=clamp(.575+tone*.33*oakFade+.17*seam,.44,.82);
        `:`
        vec2 rows=kerbUV/vec2(3.624,3.648);
        vec2 onSite=vec2(kerbJoint(rows.x,.004),kerbJoint(rows.y,.004));
        float faceUp=smoothstep(.5,.85,kerbN.y);
        diffuseColor.rgb*=(1.-.23*max(onSite.x,onSite.y)*faceUp);
        float grainFade=1.-smoothstep(.008,.062,max(fwidth(kerbUV.x),fwidth(kerbUV.y)));
        float fines=kerbGrain(floor(kerbUV*64.))-.5;
        diffuseColor.rgb*=1.+.235*fines*grainFade;
        roughnessFactor=mix(roughnessFactor,.429+reflected.x*.135,smoothstep(.45,.96,kerbN.y));
        `}
      `).replace('#include <opaque_fragment>',`
        outgoingLight+=cityNight*mix(vec3(1.,.56,.272),vec3(.76,.66,.54),.2)
          *reflected.y*(.323-.069*reflected.x)*smoothstep(.45,.89,kerbN.y);
        #include <opaque_fragment>
      `);
  };
  return m;
}
