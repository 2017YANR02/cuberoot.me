import type { Material } from 'three';
import { bundCanopySeatRadius, bundSoundCanopies } from './space-bund-esplanade-lights-layout';
import { bundBayHalf, bundChainage, bundEastX, bundLampPiers, bundPierPitch } from './space-bund-promenade-grade';

const roles = ['walk','plaza','drain','revetment','coping','drive','apron'] as const;
type Role = typeof roles[number];
const keyFor = (role: Role) => 'bund-promenade-'+role+'-v1';
export function promenadeRole(key: string) {
  return roles.find(role => key === keyFor(role));
}

// The top walk has equal lamp bays. The lower walk instead carries a signed
// distance to the nearest street-light station, reset only in the unlit gap.
// Both surfaces retain their metric coordinates after static GLB export.
const varying = 'varying vec2 bpUV; varying vec3 bpPosition;\n';
// Longitudinal distances in the walk's UV follow the bend of the river,
// while the transverse coordinate is measured due west. Transform the
// small area around each circular seat back to local X/Z before lighting.
const canopyPools = bundSoundCanopies.map(({x,z}) => {
  const ds = bundChainage(z+.5)-bundChainage(z-.5);
  const dx = (bundEastX(z+.5)-bundEastX(z-.5))/ds;
  return `bpPool(bpUV-vec2(${bundChainage(z).toFixed(5)},${(bundEastX(z)-x).toFixed(5)}),
                  vec2(${dx.toFixed(7)},${(1/ds).toFixed(7)}))`;
}).join('+');
// Follow the same splays as the physical plinth. A straight shadow would
// run across the centre of each projecting lookout.
const bayOffset = bundBayHalf.slice(1).map(([x,t],i)=>{
  const [u,a]=bundBayHalf[i];
  return `${(x-u).toFixed(4)}*clamp((phase-${a.toFixed(4)})/${(t-a).toFixed(4)},0.,1.)`;
}).join('+');
const helpers = /* glsl */ `
uniform int bpRole;
uniform float bpNight;
${roles.map((role,i)=>`const int bp_${role}=${i};`).join('\n')}
const float bpBay = ${bundPierPitch.toFixed(8)};
const float bpEnd = ${((bundLampPiers.length-1)*bundPierPitch).toFixed(8)};
float bpHash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+31.71);
  return fract((h.x+h.y)*h.z);
}
float bpNoise(vec2 p) {
  vec2 a=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(bpHash(a),bpHash(a+vec2(1.,0.)),f.x),
             mix(bpHash(a+vec2(0.,1.)),bpHash(a+1.),f.x),f.y);
}
float bpLine(float x,float halfWidth) {
  float d=abs(fract(x+.5)-.5), pixel=max(fwidth(x),.00001);
  float line=clamp(.5+(halfWidth-d)/pixel,0.,min(1.,2.*halfWidth/pixel));
  return mix(line,2.*halfWidth,smoothstep(.25,1.,pixel));
}
vec3 bpPool(vec2 st,vec2 tangent) {
  float d=length(tangent*st.x-vec2(st.y,0.));
  float wash=max(0.,1.-d*d/17.64);
  float skirt=max(0.,d-${bundCanopySeatRadius.toFixed(3)});
  return vec3(1.,.84,.65)*.28*wash*wash+vec3(1.,.94,.82)*.43*exp(-skirt*5.35);
}
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 bpLight=vec3(0.), bpFill=vec3(0.);
if (bpRole==bp_walk || bpRole==bp_plaza || bpRole==bp_apron) {
  bool deck=bpRole==bp_walk;
  vec2 st=deck?bpUV:bpPosition.zx;
  vec2 size=deck?vec2(bpBay/16.,.90):vec2(1.2,.6);
  vec2 cell=st/size;
  vec2 dp=fwidth(st);
  float px=max(dp.x,dp.y);
  float joint=max(bpLine(cell.x,.0031/size.x),bpLine(cell.y,.0031/size.y));
  float cloud=bpNoise(st*1.82)-.5;
  vec2 rotated=mat2(.8,.6,-.6,.8)*st;
  float grain=(bpNoise(rotated*314.)-.5)*(1.-smoothstep(.002,.01,px));
  float cut=(bpHash(floor(cell))-.5)*(1.-smoothstep(.23,.81,px));
  float rake=(bpNoise(st*vec2(136.,76.))-.5)*(1.-smoothstep(.003,.023,px));
  diffuseColor.rgb*=(.99+.125*cut+.123*cloud+.45*grain+.23*rake)*(1.-.59*joint);
  if (deck) {
    float station=clamp(floor(bpUV.x/bpBay+.5)*bpBay,0.,bpEnd);
    vec2 r=vec2(bpUV.x-station,bpUV.y-.91);
    float pool=max(0.,1.-dot(r,r)/72.25);
    float nearPier=exp(-dot(r,r)*.94);
    float phase=.5-abs(fract(clamp(bpUV.x,0.,bpEnd)/bpBay)-.5);
    float delta=${bayOffset};
    float side=max(0.,bpUV.y+delta-.55);
    float edge=exp(-2.3*side);
    float channel=max(0.,abs(bpUV.y-1.3265)-.0665);
    diffuseColor.rgb*=1.-.28*nearPier-.17*edge-.12*exp(-side*16.)-.11*exp(-channel*23.);
    bpLight=vec3(1.,.83,.64)*.20*pool*pool + vec3(.096,.066,.033)*edge;
    if(bpNight>.001 && bpUV.y>10. && bpUV.x>${(bundChainage(bundSoundCanopies[0].z)-5).toFixed(3)}
       && bpUV.x<${(bundChainage(bundSoundCanopies[bundSoundCanopies.length-1].z)+5).toFixed(3)}) {
      bpLight+=${canopyPools};
    }
  } else if (bpRole==bp_apron) {
    // The footing is 1.8 m wide. MSAA can shade a pixel centre outside
    // a subpixel triangle. Extrapolating a negative distance here would
    // turn the falloff into exponential gain and poison the bloom chain.
    float footing=clamp(bpUV.x,0.,1.8);
    diffuseColor.rgb*=1.-.21*exp(-footing*3.1)-.18*exp(-footing*13.);
  } else {
    vec2 r=vec2(bpUV.x/8.5,(bpUV.y-2.85)/5.5);
    float pool=max(0.,1.-dot(r,r));
    bpLight=vec3(1.,.76,.52)*.121*pool*pool;
    diffuseColor.rgb*=1.-.36*exp(-3.6*dot(vec2(bpUV.x,bpUV.y-.85),vec2(bpUV.x,bpUV.y-.85)));
  }
  bpLight*=sqrt(max(vec3(0.),diffuseColor.rgb))*1.23;
} else if (bpRole==bp_drain) {
  // Filter the closely spaced slots to their mean coverage in an aerial view.
  float rib=bpLine(bpUV.x/.042,.149);
  float frame=max(bpLine(bpUV.x/1.212,.009),bpLine(bpUV.y,.087));
  float steel=max(frame,rib);
  diffuseColor.rgb*=.108+.96*steel;
  bpLight=vec3(.008,.009,.011)*steel;
  // The inset gratings at Financial Plaza use two negative V intervals
  // for each pair of treads. Their lamp washes the adjacent step as well.
  if (bpUV.y<0.) {
    vec2 d=vec2((bpUV.x-.47)*3.9,(bpUV.y+.90)*1.7);
    bpLight+=vec3(.32,.193,.072)*exp(-dot(d,d)*2.4)*(.25+.75*steel);
  }
} else if (bpRole==bp_revetment) {
  vec2 p=bpUV;
  float seam=max(bpLine(p.x/2.46,.003),bpLine(p.y/.94,.005));
  vec2 centre=abs(fract(p/vec2(.41,.47)+.5)-.5);
  float rivet=1.-smoothstep(.033,.042+max(fwidth(p.x),fwidth(p.y)),length(centre));
  rivet*=1.-smoothstep(.012,.12,max(fwidth(p.x),fwidth(p.y)));
  float streak=bpNoise(p*vec2(8.6,.84));
  float tide=smoothstep(-.55,.29,bpPosition.y+.29*(streak-.5));
  diffuseColor.rgb*=mix(.42,1.,tide)*(.85+.21*streak-.38*seam+1.94*rivet);
  bpLight=vec3(1.,.64,.32)*.081*exp(-abs(p.y)*1.4);
} else if (bpRole==bp_coping) {
  vec2 p=bpUV;
  float seam=bpLine(p.x/(bpBay/16.),.0032);
  float fleck=(bpNoise(p*135.)-.5)*(1.-smoothstep(.004,.023,length(fwidth(p))));
  float cloud=bpNoise(p*vec2(5.,2.9))-.5;
  diffuseColor.rgb*=(.975+.14*cloud+.23*fleck)*(1.-.51*seam);
} else if (bpRole==bp_drive) {
  // The service road has the same baseline glow as the city's asphalt.
  // Inside the lintel, the three ceiling troughs shade into the recess.
  float depth=-bpUV.y, inside=smoothstep(0.,.75,depth);
  float trays=.79+.21*cos((depth-.45)*3.142);
  float wash=inside*trays*exp(-bpUV.x*bpUV.x*.23);
  bpLight=vec3(.014,.020,.030)+vec3(.077,.068,.052)*wash;
  bpFill=vec3(.015,.013,.011)*wash;
}
`;

export function promenadeFinish<T extends Material>(m: T, role: Role): T {
  const compile=m.onBeforeCompile;
  const program=m.customProgramCacheKey()+'-bund-promenade-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.bpRole = {value: roles.indexOf(role)};
    shader.uniforms.bpNight = shader.uniforms.cityNight ?? {value: 0};
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbpUV=uv; bpPosition=position;');
    shader.fragmentShader = varying + helpers + shader.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bpLight*bpNight+bpFill;');
  };
  m.userData.spaceShaderKey=keyFor(role);
  m.customProgramCacheKey=()=>program;
  return m;
}
