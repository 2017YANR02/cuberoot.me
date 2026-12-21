import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { onFace, panel, type Face } from './space-shanghai-block';

export const ADVERT_KEY='pudong-illuminated-signs-v1';

// Original artwork in UV space. Every display shares a single material,
// including the strings of warm points wrapped around the two round piers.
// The artwork is illustrative. Commercial creatives change frequently.
export function displaySurface(m:THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=ADVERT_KEY;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.vertexShader='varying vec2 advUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nadvUV=uv;');
    shader.fragmentShader=`
      varying vec2 advUV;
      float advHash(vec2 xy){
        vec3 a=fract(xy.yxx*vec3(.087,.317,.193));
        a+=dot(a,a.zxy+12.34);
        return fract(a.z*(a.x+a.y));
      }
      float advEdge(float q,float r){
        float aa=.0008+fwidth(q)*.5;
        return 1.-smoothstep(r-aa,r+aa,q);
      }
      float advBloom(vec2 v,float n){
        vec2 cell=floor(v);
        float r=advHash(cell+2.);
        vec2 z=fract(v)-.5+.23*vec2(r-.5,advHash(cell+5.)-.5);
        float angle=atan(z.y,z.x+.00001);
        float petal=length(z)*(.74+.14*cos(angle*5.+r*6.28));
        float edge=advEdge(petal,.245+.08*r);
        return edge*smoothstep(n,n+.1,r)*(.52+.46*(1.-smoothstep(.002,.299,petal)));
      }
      vec3 advArt(vec2 st,float index){
        vec2 q=st-.5;
        if(index<.5){
          float v=st.y-.11*sin(st.x*3.1+3.47*st.y);
          vec3 rose=mix(vec3(.97,.44,.535),vec3(.294,.176,.286),smoothstep(.1,1.,st.y));
          float water=sin(v*75.+1.47*sin(st.x*8.1+st.y*27.));
          rose=mix(rose,vec3(.047,.075,.133),.74*smoothstep(-.043,.097,v-.58));
          rose+=max(0.,water)*.088;
          float dawn=advEdge(length(q*vec2(.625,1.)-vec2(.153,.203)),.098);
          rose=mix(rose,vec3(1.,.51,.166),dawn);
          float leaves=smoothstep(.24,.44,abs(v-.473))+.46*abs(st.x-.42);
          float flowers=advBloom(st*vec2(6.,10.)+3.638,.895-.371*leaves);
          float clusters=advBloom(st*vec2(13.,21.)+1.18,.961-.183*leaves);
          return mix(rose,vec3(1.,.673,.766),min(1.,flowers+clusters));
        }
        if(index<1.5){
          vec2 p=mat2(.88,.475,-.475,.88)*vec2(q.x*.48,q.y-.091);
          float r=length(p*vec2(1.,.877));
          float glint=.53+.47*sin(atan(p.y,p.x+.001)*2.-.45);
          float silver=advEdge(abs(r-.154),.016)+.46*advEdge(abs(r-.123),.009);
          float brass=advEdge(abs(length((p-vec2(.029,-.042))*vec2(.71,1.))-.17),.009);
          vec3 ink=vec3(.023,.021,.027)+vec3(.127,.114,.095)*glint;
          ink+=silver*vec3(1.,.919,.78)*glint+brass*vec3(1.,.52,.161)*(1.-.61*glint);
          return mix(ink,vec3(.837,.794,.717),smoothstep(.35,.48,max(abs(q.x),abs(q.y))));
        }
        float sea=st.y+.074*sin(6.89*st.x+st.y*7.9)+.049*cos(st.x*8.6);
        vec3 jade=mix(vec3(.032,.154,.135),vec3(.61,.881,.746),smoothstep(.037,.92,sea));
        jade=mix(jade,vec3(.092,.36,.363),1.-smoothstep(.241,.249,sea));
        float line=fract(8.73*sea);
        jade+=exp(-18.*abs(line-.56))*vec3(.49,.21,.081);
        return mix(jade,vec3(1.,.522,.209),advEdge(length((st-vec2(.64,.7))*vec2(.533,1.)),.119));
      }
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float advIndex=floor(advUV.x*.5);
      vec2 advST=advUV-vec2(advIndex*2.,0.);
      vec3 advLight;
      if(advIndex>2.5){
        vec2 grid=advST*vec2(81.,256.);
        float resolved=1.-smoothstep(.24,1.6,max(fwidth(grid.x),fwidth(grid.y)));
        float on=step(.33,advHash(floor(grid)));
        float sparkle=advEdge(length(fract(grid)-.5),.232);
        advLight=vec3(1.,.695,.289)*cityNight*mix(.173,on*sparkle*1.465,resolved);
      }else{
        vec3 art=advArt(advST,advIndex);
        vec2 pitch=advST*vec2(173.,281.);
        float amount=1.-smoothstep(.21,1.07,max(fwidth(pitch.x),fwidth(pitch.y)));
        float diode=advEdge(length(fract(pitch)-.5),.454);
        advLight=art*(1.+(diode-.7)*.431*amount)*mix(.328,.693,cityNight);
        diffuseColor.rgb=art*.45;
      }
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=advLight;
    `);
  };
  m.customProgramCacheKey=()=>ADVERT_KEY;
  return m;
}

export function screen(g:CityGeometry,face:Face,u:number,y:number,w:number,h:number,d:number,
  frame:THREE.Material,display:THREE.Material,index=0) {
  panel(g,face,[w+.292,h+.295,.309],[u,y,d-.176],frame);
  const geo=new THREE.PlaneGeometry(w,h);
  geo.translate(u,y,d);
  const uv=geo.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+index*2);
  onFace(g,face,geo,display);
}
