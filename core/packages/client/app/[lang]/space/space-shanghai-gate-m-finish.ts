import type { Material } from 'three';
import { siloFrame, siloSurface } from './space-shanghai-gate-m-silo-light';

// Keep the original concrete grain, the horizontal formwork and two types
// of folded metal on a common metric grid, even after a Blender round trip.
// Box filtering across a pixel avoids crawling seams on the distant bank.
const styles=['board','enamel','seam','flute','silo','hopper','screen'] as const;
export const gateSkin=(key:string)=>styles.find(style=>key==='gate-m-'+style+'-v1');
export function gateFinish(m:Material,style:typeof styles[number]){
  const compile=m.onBeforeCompile;
  const silo=style==='silo'||style==='hopper'||style==='screen';
  if(style==='screen'){
    m.transparent=true;
    m.opacity=.56;
    m.depthWrite=false;
  }
  m.userData.spaceShaderKey='gate-m-'+style+'-v1';
  m.customProgramCacheKey=()=>silo?'gate-m-silo-v1':'gate-m-metric-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.gateStyle={value:styles.indexOf(style)};
    shader.vertexShader='varying vec3 gateCoord,gateNorm;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${silo?siloFrame:`
      vec3 wpGate=(modelMatrix*vec4(position,1.)).xyz-vec3(-3602.9,-.65,10159.46);
      const mat2 gmAxis=mat2(.9886,-.15057,.15057,.9886);`}
      gateCoord=vec3(gmAxis*wpGate.xz,wpGate.y);
      vec3 nmGate=mat3(modelMatrix)*normal;
      gateNorm=vec3(gmAxis*nmGate.xz,nmGate.y);
    `);
    shader.fragmentShader=`
      varying vec3 gateCoord,gateNorm;
      uniform int gateStyle;
      float gmSeed(vec2 v) {
        vec3 q=fract(v.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float gmGrain(vec2 v) {
        vec2 p=floor(v),f=fract(v);
        f=f*f*(3.-2.*f);
        return mix(mix(gmSeed(p),gmSeed(p+vec2(1.,0.)),f.x),
                   mix(gmSeed(p+vec2(0.,1.)),gmSeed(p+1.),f.x),f.y)-.5;
      }
      float gmSeam(float u,float w) {
        float width=max(fwidth(u),.0001);
        float dx=abs(fract(u+.5)-.5);
        return mix(w,(min(w*.5,dx+width*.5)-min(w*.5,max(-w*.5,dx-width*.5)))/width,1.-smoothstep(.28,.94,width));
      }
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',silo?siloSurface:`
      #include <roughnessmap_fragment>
      vec3 nGate=abs(normalize(gateNorm));
      vec2 gw= nGate.z>.68? gateCoord.xy : vec2(nGate.x>nGate.y?gateCoord.y:gateCoord.x,gateCoord.z);
      vec2 fwGate=fwidth(gw);
      float distGate=max(fwGate.x,fwGate.y);
      if(gateStyle==0) {
        vec2 uvGate=gw/vec2(2.44,.612);
        float board=gmSeed(floor(uvGate));
        float wear=gmGrain(gw*vec2(3.4,.36))*.127+gmGrain(gw*1.1)*.14;
        float pore=gmGrain(gw*51.)*(1.-smoothstep(.005,.03,distGate));
        float joint=max(gmSeam(uvGate.x,.0038),gmSeam(uvGate.y,.013));
        float stain=exp(-max(0.,gateCoord.z-.12)*1.68);
        float dirt=(1.-board)*.061+stain*(.266+wear*.4)+joint*.29;
        diffuseColor.rgb*=vec3(1.+wear+.232*pore-dirt)*(1.-stain*vec3(.043,.025,0.));
        roughnessFactor=clamp(.83+wear+pore*.17,.59,.963);
      } else if (gateStyle==1) {
        float lock=gmSeam(gw.x/1.19,.009);
        diffuseColor.rgb*=.959+.061*gmSeed(vec2(floor(gw.x/1.19),0.))-.36*lock;
        roughnessFactor+=.205*lock;
      } else {
        float spacing=gateStyle==2?.393:.183;
        float u=gw.x/spacing;
        float channel=gmSeam(u,gateStyle==2?.069:.185);
        float glint=gmSeam(u+.067,.058);
        float bevel=cos(u*6.283185)*(1.-smoothstep(.125,.83,fwidth(u)));
        diffuseColor.rgb*=1.-.32*channel+.154*glint+.048*bevel;
        roughnessFactor=clamp(roughnessFactor+.15*channel-.06*bevel,.15,.981);
      }
    `);
  };
  return m;
}
