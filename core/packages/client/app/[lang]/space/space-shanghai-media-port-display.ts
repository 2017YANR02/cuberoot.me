import type { Material } from 'three';
import { gridFilter } from './space-shanghai-grid-filter';

// An original still for the four outdoor screens, not a copy of a broadcast.
// Author the image in screen UVs, so it stays attached at grazing angles.
// Real 640 mm cabinet seams remain visible nearby. Resolve their fill
// analytically: the LED pitch is subpixel even on most approach shots.
export const portScreenKey='media-port-panorama-v1';
export function portDisplay(material:Material) {
  const base=material.onBeforeCompile;
  material.userData.spaceShaderKey=portScreenKey;
  material.customProgramCacheKey=()=>portScreenKey;
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer);
    shader.vertexShader='varying vec2 portUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nportUV=uv;');
    shader.fragmentShader=gridFilter+`
      varying vec2 portUV;
      float ribbonEdge(float d, float radius) {
        float aa=max(.00045,fwidth(d)*.64);
        return 1.-smoothstep(radius-aa,radius+aa,abs(d));
      }
      vec3 westBundSkyline(vec2 uv) {
        vec2 p=vec2(uv.x,uv.y);
        float x=p.x;
        float skyY=abs(p.y-.253);
        vec3 navy=vec3(.006,.016,.063), cyan=vec3(.036,.56,.95), ice=vec3(.38,.873,1.);
        vec3 fire=vec3(1.,.323,.127);
        vec3 sky=mix(navy,vec3(.049,.13,.365),1.-smoothstep(.0,.74,skyY));
        sky+=vec3(.315,.119,.091)*exp(-length((p-vec2(.75,.358))*vec2(5.1,7.)));
        float b=(x-.74)*1.88;
        float r=length(vec2(b,skyY-.19));
        sky=mix(sky,vec3(1.,.659,.343),(1.-smoothstep(.086,.091,r))*.94);
        sky+=.5*fire*ribbonEdge(r-.127,.0013);
        // Two offset banks. The water repeats their silhouettes at a
        // reduced contrast and is cut by a short row of scan lines.
        for(int i=0;i<2;++i) {
          float f=float(i), u=x*(40.+f*12.)+f*23.126;
          float block=floor(u), a=fract(u);
          float h=.028+fract(sin(block*5.2)*1561.32)*(.06+.145*x);
          float t=smoothstep(h,h+.006,skyY);
          float lights=step(.59,fract(sin(dot(floor(vec2(a*3.+block*3.,skyY*89.)),vec2(5.3,1.5)))*104.37));
          lights*=1.-smoothstep(.12,.63,fwidth(u));
          vec3 glass=mix(vec3(.033,.108,.216),navy,f);
          sky=mix(glass+mix(cyan,fire,f)*lights*.145,sky,t);
        }
        float pole=abs(p.x-.525);
        float shaft=ribbonEdge(pole,.009-.007*skyY)*(1.-smoothstep(.45,.46,skyY));
        float sphere=length(vec2(pole*1.91,skyY-.31));
        sky=mix(sky,ice*.72,max(shaft,ribbonEdge(sphere,.035)));
        sky+=fire*ribbonEdge(sphere-.034,.004);
        if(p.y<.253)sky*=.42+.22*cos(p.y*446.);
        // Exposed arcs of light, separated at the horizon.
        for(int i=0;i<5;++i) {
          float k=float(i);
          float track=p.y-.098-.62*pow(abs(x-.63),1.49)-k*(.017+.034*(1.-x));
          sky+=mix(cyan,ice,k*.20)*ribbonEdge(track,.0013+k*.00049)*.72;
          sky+=cyan*.058*exp(-49.*abs(track));
        }
        return sky+vec3(.126,.207,.323)*ribbonEdge(p.y-.253,.004);
      }
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float seam=max(gridLine(portUV.x*50.,.008),gridLine(portUV.y*27.,.009));
        vec3 leds=westBundSkyline(portUV)*(1.-.38*seam);
        totalEmissiveRadiance=leds*mix(1.53,1.11,cityNight);
    `);
  };
  return material;
}
