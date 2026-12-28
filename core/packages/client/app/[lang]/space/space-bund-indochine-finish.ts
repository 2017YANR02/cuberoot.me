import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

// The material role is the only extra uniform. All finishes share
// the same program, including the heritage grain, BRDF and time binding.
const roles = {
  ashlar:'granite', cornice:'trim', shaft:'column', bronze:'bronze',
  plaster:'granite', teak:'wood', diffuser:'trim', lacquer:'bronze', membrane:'granite', channel:'bronze',
} as const;
type Surface = keyof typeof roles;
const keys = Object.keys(roles) as Surface[];
const keyFor = (role: Surface) => 'bund-indochine-' + role + '-v1';
export function indochineRole(key: string) {
  return keys.find(role => keyFor(role) === key);
}

const helpers = /* glsl */ `
uniform int ibRole;
${keys.map((key,i) => 'const int ib_'+key+'='+i+';').join('\n')}
// Local north, height, distance west from the centre of OSM edge 6.
vec3 ibBank(vec3 p) {
  const vec2 east=vec2(.999837715,.018015094);
  return vec3(dot(p.xz,vec2(east.y,-east.x)),p.y,-dot(p.xz,east));
}
float ibPool(float d,float w) {
  float u=d/w;
  return exp(-u*u);
}
float ibBeam(float d,float lift,float spread) {
  float h=max(lift,0.);
  return smoothstep(-.164,.043,lift)*ibPool(d,.106+spread*h)/(1.+.41*h);
}
`;

const light = /* glsl */ `
#include <roughnessmap_fragment>
{
  vec3 p=ibBank(bhP), n=ibBank(bhNormal);
  float u=abs(p.x), h=p.y, a=abs(p.z-16.537);
  bool hall=p.z>1.74 && p.z<28.43 && h<10. && u<10.694;
  if (ibRole==ib_channel) {
    bhGlow=diffuseColor.rgb*(.485-.377*bhNight);
  } else if (ibRole==ib_membrane) {
    // Stagger the lap joints on the asphalt roof. Fade the narrow seams
    // away before they begin to shimmer in the wider river views.
    vec2 run=vec2(p.x,p.z+.93*floor(p.x));
    vec2 edge=abs(fract(run/vec2(1.,6.12)+.5)-.5)*vec2(1.,6.12);
    float seam=1.-smoothstep(.006,.018+bhPixel,min(edge.x,edge.y));
    float sheet=bhNoise(floor(run/vec2(1.,6.12)));
    diffuseColor.rgb*=.823+.35*sheet-.26*seam*(1.-smoothstep(.036,.172,bhPixel));
  } else if (ibRole==ib_lacquer) {
    if (hall) {
      bhGlow=vec3(.59,.158,.31)*(.57+.68*bhNoise(p.xy*16.));
    } else if (u<3.) {
      float speck=bhNoise(p.xy*127.);
      vec3 lacquer=mix(vec3(.224,.414,.491),vec3(.421,.651,.784),smoothstep(2.064,2.084,h));
      diffuseColor.rgb*=lacquer*(.824+.45*speck);
    }
  } else if (ibRole==ib_diffuser) {
    // The opaline vault is illuminated from behind even in daylight.
    if (h<4.12) {
      // Cool, recessed wall displays to either side of the west doors.
      float glow=ibPool(u-3.111,p.x>0.?.628:.327)*ibPool(h-3.017,.519);
      bhGlow=vec3(.031,.307,.485)*glow;
    } else {
      float edge=length(vec2(p.x,max(a-5.371,0.)));
      float d=ibPool(edge,2.72);
      float haze=.921+.16*bhNoise(p.xz*2.2);
      bhGlow=vec3(.868,.799,.368)*haze*(.793+.906*d);
      float glass=ibPool(edge-2.244,.114)+ibPool(edge,.078);
      bhGlow=mix(bhGlow,vec3(1.53,.652,.092),min(1.,glass));
    }
  } else if (hall) {
    vec3 L=vec3(-p.x,8.835-h,clamp(16.537-p.z,-4.9,4.9));
    float r2=dot(L,L);
    float soft=max(0.,dot(normalize(L+vec3(.0,.03,.0)),n));
    float pool=ibPool(mod(p.z+.917,2.754)-1.377,.769);
    float cove=ibPool(h-7.19,1.15)*(.37+.453*pool);
    float wall=ibPool(p.z-27.8,.59)*(.215*ibPool(h-6.21,1.86)
      +1.72*ibBeam(u-4.592,h-4.912,.196)+.318*ibPool(u-2.57,1.07)*ibPool(h-6.61,1.77));
    float light=.111+(.82+.878*soft)/(1.+r2*.054)+cove+wall;
    float occlusion=.721+.279*smoothstep(.041,.49,h-.331);
    float strength=light*occlusion*(1.-.24*bhNight)*smoothstep(1.28,4.713,p.z);
    bhGlow=diffuseColor.rgb*vec3(1.,.744,.431)*strength;
    if (ibRole==ib_teak || ibRole==ib_bronze) bhGlow*=1.227;
    if (ibRole==ib_bronze && h>8.218) bhGlow+=vec3(.48,.23,.052);
    if (ibRole==ib_plaster && h<.41 && n.y>.82) {
      // A broad, blurred reflection of the diffuser on the marble aisle.
      vec3 eye=ibBank(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
      vec3 ray=reflect(-eye,n);
      vec2 hit=p.xz+ray.xz*(8.27-h)/max(.088,ray.y);
      float aperture=length(vec2(hit.x,max(0.,abs(hit.y-16.537)-5.371)));
      float reflection=1.-smoothstep(1.594,4.61,aperture);
      float swirl=bhNoise(p.xz*1.81)+.19*bhNoise(p.xz*8.64);
      float vein=ibPool(swirl-.428,.035);
      vec2 seam=abs(fract(p.xz/vec2(1.297,1.184)+.5)-.5);
      float joints=1.-smoothstep(.002,.008+bhPixel,min(seam.x,seam.y));
      float pattern=.978+.108*swirl-.105*vein-.193*joints;
      // The inlaid double line turns across the threshold. Keep the
      // small meander visible only while a repeat spans several pixels.
      vec2 corner=vec2(2.56-u,10.784-a);
      float band=abs(min(corner.x,corner.y));
      float along=corner.x<corner.y ? p.z : p.x;
      float turn=abs(fract(along*3.112)-.5)*.28;
      float motif=1.-smoothstep(.015,.02+bhPixel,abs(max(band,turn)-.057));
      float frame=1.-smoothstep(.014,.018+bhPixel,abs(band-.123));
      float inlay=max(frame,motif*(1.-smoothstep(.036,.089,bhPixel)));
      vec3 tint=mix(vec3(1.),vec3(.155,.106,.073),inlay)*pattern;
      diffuseColor.rgb*=tint;
      bhGlow=(bhGlow+reflection*vec3(.67,.527,.328))*tint;
    }
  } else if (ibRole==ib_bronze || ibRole==ib_teak) {
    float sill=ibPool(h-2.01,1.31)*ibPool(u-1.021,.44);
    float pin=ibPool(u-2.443,.622)*ibPool(h-2.24,.576);
    if (ibRole==ib_bronze && p.z>.616 && u<1.312) {
      // The punched discs carry two concentric grooves, just visible
      // at the edge of the open leaves. Only the discs have square UV
      // extents of 182 mm in this portion of the screen.
      vec2 span=vec2(length(bhDu),length(bhDv));
      float disk=1.-smoothstep(.006,.025,length(span-.182));
      float radius=length(bhUV.xy-.5);
      float bead=ibPool(radius-.338,.027)-ibPool(radius-.39,.025);
      float wear=bhNoise(p.zy*vec2(37.,7.2));
      float detail=1.-smoothstep(.012,.061,bhPixel);
      diffuseColor.rgb*=1.+detail*(.66*disk*bead+.29*(wear-.56));
    }
    bhGlow+=diffuseColor.rgb*vec3(.84,.717,.585)*(.92*sill+.48*pin);
  } else if (p.z<33.45 && h<21.701 && (p.z<1.217 || u>10.321)) {
    // Warm grazing beams around the five arches, separate light on the
    // two giant shafts, and a cooler pool at the recessed bronze doorway.
    bool front=p.z<1.217;
    float x=front?u:a;
    float shadow=ibPool(h-17.56,.36)+ibPool(h-7.69,.217)+ibPool(h-12.077,.161);
    float runoff=bhNoise(vec2(x*28.1,h*1.22));
    float grit=bhNoise(vec2(x*2.512,h*.958));
    float runout=ibPool(h-15.706,2.)+ibPool(h-7.132,.521)+ibPool(h-1.91,2.);
    diffuseColor.rgb*=1.-shadow*(.132+.079*runoff)-.088*ibPool(h,.38)
      +runout*(.127*(runoff-.6)+.091*(grit-.54));
    // Bush-hammered granite turns the east corners for one bay. Beyond
    // it the repair inventory records a washed aggregate finish.
    if (ibRole==ib_ashlar && p.z>6.603 && u>9.875) {
      float fleck=bhNoise(vec2(p.z,h)*137.);
      float gravel=.941+.246*(fleck-.5)*(1.-smoothstep(.009,.045,bhPixel));
      diffuseColor.rgb*=vec3(.846,.902,.923)*gravel;
      roughnessFactor=min(1.,roughnessFactor+.078);
    }
    if (ibRole==ib_plaster) {
      float chalk=h>5.?bhNoise(p.xy*19.4):.727;
      diffuseColor.rgb*=vec3(.769,1.018,1.56)*(.628+.547*chalk);
    }
    if (front && h>4.93 && h<6.69 && u<1.6) {
      float stain=ibPool(h-5.42,.193)*ibPool(u-.647,.261);
      diffuseColor.rgb*=1.-stain*vec3(.313,.146,.347);
    }
    if (bhNight>.001) {
      float gap=front?min(abs(x-4.444),abs(x-8.61)):abs(mod(x,3.334)-1.667);
      float pier=front?min(abs(x-6.532),abs(x-10.433)):min(abs(x-10.357),abs(x-16.222));
      float cut=front?1.045:.93;
      float ring=abs(length(vec2(gap,h-4.94))-cut);
      float arches=ibPool(ring,.252)*smoothstep(4.703,5.21,h);
      float sill=ibBeam(pier,h-.146,.263)*1.12;
      float neck=ibPool(h-4.792,.242)*ibPool(pier,.762);
      float head=ibPool(h-13.535,.679)*(ibPool(gap,.921)+.922*ibPool(x,.81));
      float shaft=ibBeam(x-(front?2.466:3.334),h-8.368,.144);
      float post=ibBeam(min(abs(gap-.958),abs(x-.762)),h-8.91,.073);
      float relief=ibPool(h-19.125,.358)+.763*ibPool(h-17.746,.274);
      float uplight=ibBeam(pier,h-7.973,.129)+ibBeam(pier,17.581-h,.112);
      float reveal=ibPool(h-8.207,.328)*ibPool(gap,1.082);
      float wall=1.71*arches+.77*sill+.64*neck+2.32*head+4.471*shaft+1.97*post
        +.546*relief+1.78*uplight+.812*reveal;
      float normal=front?-n.z:abs(n.x);
      float reflectance=.178+.946*max(0.,.437*normal-.862*n.y-.19*n.x);
      float opening=front?ibPool(x-.851,1.298)*ibPool(h-4.617,2.147):0.;
      float portico=.141+.84*max(0.,.536*normal-.529*n.y+.584*n.x);
      if (front) wall+=1.25*ibPool(h-5.917,.629)*ibPool(x,.786);
      float order=ibRole==ib_shaft ? .54 : .29;
      bhGlow*=mix(1.,order,bhNight);
      bhGlow+=bhNight*diffuseColor.rgb*(vec3(1.,.476,.143)*wall*reflectance
        +vec3(.428,.356,1.58)*opening*portico);
    }
  }
}
`;

export function indochineFinish<T extends Material>(material: T, role: Surface): T {
  const m = heritageFinish(material,roles[role]);
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-indochine-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.ibRole = { value: keys.indexOf(role) };
    shader.fragmentShader = helpers + shader.fragmentShader.replace('#include <roughnessmap_fragment>',light);
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
