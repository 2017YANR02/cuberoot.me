import type { Material } from 'three';
import { factoryGrade } from './space-shanghai-gate-m-plan';
import { mediaOrigin } from './space-shanghai-media-port-plan';
import { gardens } from './space-shanghai-gate-m-porch-plan';

// One shared shader for the two covered entrances. A dim skylight at the
// perimeter, the door reveal and the lights under the canopy should remain
// visible even in bright daylight. Accumulate them in linear colour.
export const foyerKey='gate-m-portico-v1';
const offset=[mediaOrigin[0],factoryGrade-.65,mediaOrigin[1]].map(v=>v.toFixed(5));
const pools=gardens.map(([x,z,w,d])=>`poolDistance(p.xz, vec4(${x},${z},${w},${d}))`)
  .reduce((a,b)=>`min(${a},${b})`);
export function foyerLight(mat:Material){
  const base=mat.onBeforeCompile;
  mat.userData.spaceShaderKey=foyerKey;
  mat.customProgramCacheKey=()=>foyerKey;
  mat.onBeforeCompile=(shader,renderer)=>{
    base.call(mat,shader,renderer);
    shader.vertexShader='varying vec3 courtPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      courtPosition=(modelMatrix*vec4(position,1.)).xyz-vec3(${offset});
    `);
    shader.fragmentShader=`
      varying vec3 courtPosition;
      float poolDistance(vec2 q,vec4 bed){
        return (length((q-bed.xy)/bed.zw)-1.)*min(bed.z,bed.w);
      }
      float squareSpot(vec2 a){return exp(-dot(a,a));}
      float smallMarks(float z,float r){
        float w=max(.001,fwidth(z));
        return 1.-smoothstep(max(.0,r-w),r+w,abs(fract(z+.5)-.5));
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      bool east=courtPosition.x>143.;
      vec2 axis=east?normalize(vec2(10.,-19.1)):normalize(vec2(-14.7,38.9));
      vec2 origin=east?vec2(164.,73.25):vec2(122.25,74.85);
      vec2 dz=vec2(-axis.y,axis.x);
      vec2 localPt=courtPosition.xz-origin;
      vec3 p=vec3(dot(axis,localPt),courtPosition.y,dot(dz,localPt));
      vec3 viewRay=normalize(courtPosition+vec3(${offset})-cameraPosition);
      float daylight=1.-cityNight;
      float nearRim=max(.0,p.y);
      vec3 daylightTint=vec3(1.,.916,.847);
      vec3 lightTint=vec3(1.,.793,.585);
      if(east){
        float x=abs(p.x);
        float edge=min(abs(x-2.83),abs(x-1.194));
        float shadow=1.-.34*exp(-7.*edge-1.6*abs(p.z))-.28*exp(-7.9*nearRim-.7*max(0.,p.z));
        float wall=exp(-abs(p.z+6.807)*.89);
        float inner=smoothstep(.0,.867,-p.z);
        float line=.42+.59*exp(-.635*abs(p.y-2.926))+.31*wall;
        float soffit=smoothstep(3.15,3.29,p.y);
        float trim=(1.-smoothstep(2.729,3.21,x))*(1.-inner);
        vec2 lamp=vec2((p.x-.272)/.544,(p.z-.718)/.814);
        float sheen=squareSpot((fract(lamp+.5)-.5)*3.3)*(1.-smoothstep(.29,1.,fwidth(lamp.y)));
        float glint=soffit*sheen*trim*(1.-smoothstep(1.943,2.169,x))*smoothstep(.293,.703,p.z);
        float occ=clamp(shadow+.106*inner,.34,1.);
        vec3 wash=mix(daylightTint,lightTint,.467+inner*.53);
        float lit=line*(.585+inner*.164)+.268*trim+.084*(1.-soffit)+.447*glint;
        float floorFade=1.-smoothstep(.0,.058,p.y);
        float dip=max(.05,-viewRay.y);
        vec2 hit=p.xz+vec2(dot(viewRay.xz,axis),dot(viewRay.xz,dz))*3.27/dip;
        float reflected=squareSpot(hit/vec2(2.827,4.112));
        lit+=.242*reflected*floorFade;
        outgoingLight=outgoingLight*(.47+.314*daylight)*occ+diffuse*wash*(lit-.264*cityNight)*occ;
        outgoingLight+=lightTint*(.094*reflected*floorFade+.033*trim*exp(-edge*6.));
        vec2 alignRay=vec2(dot(viewRay.xz,axis),dot(viewRay.xz,dz));
        vec2 ceiling=p.xz+alignRay*max(0.,3.27-p.y)/max(.039,viewRay.y)*vec2(1.,-1.);
        float highlight=squareSpot((ceiling-vec2(0.,1.907))/vec2(2.417,1.323))*smoothstep(.08,.2,viewRay.y);
        float panelBand=smoothstep(1.124,1.242,x)*(1.-smoothstep(2.47,2.64,x))*exp(-abs(p.z+.28)*4.18);
        float ref=smoothstep(.0,.63,.55+.468*sin(8.3*alignRay.x+2.194*p.x))*exp(-abs(1.797-p.y)*.492);
        outgoingLight+=panelBand*(daylightTint*highlight*.221+daylight*vec3(.144,.173,.192)*ref);
        outgoingLight+=.091*daylight*floorFade*ref;
      }else{
        float bed=${pools};
        float nearWall=exp(-.44*abs(p.z+12.78));
        float rim=mix(.297,.831,smoothstep(-10.,.25,p.z));
        float baseGlow=squareSpot((p.xz-vec2(5.,-12.3))/vec2(4.9,6.1));
        float head=clamp(p.y*.258,0.,1.);
        float strip=squareSpot(vec2(.783*mod(p.x+1.413,2.826)-1.107,.947*mod(p.z+1.258,2.376)-1.13));
        float bounce=.142+.369*nearWall+.16*rim+.204*strip+.37*baseGlow;
        float damp=1.-.39*exp(-abs(bed)*3.29)-.237*exp(-abs(p.z+12.786)*4.1);
        float shade=smoothstep(.01,.5,p.y);
        float down=mix(.213,.077,smoothstep(.5,1.,head));
        vec3 localLight=daylightTint*bounce*mix(.592,1.,daylight)+lightTint*(.04+down);
        float joint=smallMarks(p.x/.078,.092)*(1.-smoothstep(.224,1.,fwidth(p.x/.078)));
        float col=1.-smoothstep(.83,1.3,bed+.91);
        float edgeGlow=smoothstep(.0,.5,abs(dot(normalize(normal),normalize(vViewPosition))));
        outgoingLight=(outgoingLight*(.69+.137*daylight)+diffuse*localLight)*mix(damp,1.,shade)
          *mix(1.,.37+.416*edgeGlow+.141*strip,shade*col);
        if(p.y>4.225)outgoingLight=(outgoingLight+.043*daylightTint*(rim+baseGlow))*(1.-.53*joint);
        if(p.y<.065){
          vec2 plane=p.xz+vec2(dot(viewRay.xz,axis),dot(viewRay.xz,dz))*4.236/max(.043,-viewRay.y);
          float aperture=squareSpot((plane-vec2(4.82,-13.5))/vec2(3.782,4.666));
          outgoingLight+=(.076*aperture+.04*rim*daylight)*lightTint;
        }
      }
      #include <opaque_fragment>
    `);
  };
  return mat;
}
