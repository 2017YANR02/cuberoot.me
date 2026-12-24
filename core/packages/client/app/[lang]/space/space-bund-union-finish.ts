import type { Material } from 'three';

// The former Union Church apartments have an unbroken north facade. Keep
// the course lines in that survey frame even when parts are merged for GLB.
export const unionHeading = Math.atan2(6.3, 16.1);
const c = Math.cos(unionHeading).toFixed(8), s = Math.sin(unionHeading).toFixed(8);
const roles = ['brick', 'stone', 'glass', 'slate', 'oak', 'sash', 'nave', 'drape', 'parquet', 'paving', 'lamp'] as const;
export function unionRole(key: string) {
  return roles.find(role => key === 'bund-union-' + role + '-v1');
}

const helpers = /* glsl */ `
uniform float ucRole;
float ucRand(vec2 point) {
  vec3 h=fract(point.xyx*vec3(.1077,.0949,.0931));
  h+=dot(h,h.yzx+31.8);
  return fract((h.x+h.y)*h.z);
}
float ucNoise(vec2 p) {
  vec2 a=floor(p), b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(ucRand(a),ucRand(a+vec2(1.,0.)),b.x),
             mix(ucRand(a+vec2(0.,1.)),ucRand(a+1.),b.x),b.y);
}
float ucLine(float x, float w) {
  float px=max(.001,fwidth(x));
  float edge=abs(fract(x+.5)-.5);
  return min(min(2.*w/px,1.),1.-smoothstep(w-px*.55,w+px*.55,edge));
}
float ucFall(float x,float k) {return exp(-x*x*k);}
`;

const surface = /* glsl */ `
#include <color_fragment>
mat2 ucAxis=mat2(${c},-${s},${s},${c});
vec3 ucP=vec3(ucAxis*ucPosition.xz,ucPosition.y).xzy;
vec3 ucN=vec3(ucAxis*ucNormal.xz,ucNormal.y).xzy;
float ucY=ucP.y;
vec2 uvUc=abs(ucN.y)>.84?ucP.xz:vec2(abs(ucN.x)>.7?ucP.z:ucP.x,ucY);
float ucFine=1.-smoothstep(.01,.11,max(fwidth(uvUc.x),fwidth(uvUc.y)));
float ucFleck=ucFine*(ucRand(floor(uvUc*163.))-.5);
float ucAge=ucNoise(uvUc*1.62)*.47+ucNoise(uvUc*5.27)*.36+ucNoise(uvUc*31.)*.17;
float ucStain=ucNoise(uvUc*vec2(18.,1.4));
float ucBase=exp(-1.7*max(0.,ucY-.6));
float ucPatina=1.+(ucAge-.5)*.38+ucFleck*.28-.15*ucBase;
vec3 ucGlow=vec3(0.);
if(ucRole<.5 || (ucRole>5.5 && ucRole<6.5)) {
  // Alternating headers and stretchers, with pale lime on the red dressings
  // and dark bedding on the blue-grey field brick. Fade subpixel courses.
  vec2 row=uvUc/vec2(.266,.082);
  float level=floor(row.y);
  row.x*=mix(1.,2.,step(2.5,mod(level,4.)));
  row.x+=.5*mod(level,2.);
  float mortar=max(ucLine(row.y,.048),ucLine(row.x,.018));
  float scatter=(ucRand(floor(row))-.5)*(1.-smoothstep(.55,1.94,fwidth(row.y)));
  float trough=ucLine(row.y+.066,.022);
  vec3 lime=mix(vec3(.48,.435,.38),vec3(.31,.297,.268),step(.22,diffuseColor.g));
  float crown=.16*exp(-5.*abs(ucY-9.1))+.17*exp(-5.*abs(ucY-14.8));
  diffuseColor.rgb*=vec3(1.)+scatter*vec3(.387,.435,.441);
  diffuseColor.rgb=mix(diffuseColor.rgb,lime,mortar*.64)*ucPatina;
  diffuseColor.rgb*=1.-.30*trough-.16*ucStain*ucBase-crown;
} else if(ucRole<1.5) {
  diffuseColor.rgb*=ucPatina*(.93+.14*ucStain-.175*max(0.,-ucN.y));
} else if(ucRole<2.5 || (ucRole>4.5 && ucRole<5.5)) {
  vec3 ray=reflect(inverseTransformDirection(-normalize(vViewPosition),viewMatrix),normalize(ucNormal));
  float sky=smoothstep(-.12,.32,ray.y);
  float shimmer=ucNoise(vec2(ray.x*15.+ray.z*7.,ray.y*2.7));
  vec3 water=mix(vec3(.014,.016,.018),vec3(.074,.113,.163),sky+shimmer*.19);
  if(ucRole<2.5) {
    // The lead came is integral to each pane. The outer masonry, wooden
    // sash and transoms are separate geometry and work on both faces.
    vec2 a=uvUc/vec2(.239,.315);
    float lead=max(ucLine((a.x+a.y)*.5,.015),ucLine((a.x-a.y)*.5,.015));
    vec2 ix=floor(vec2(a.x+a.y,a.x-a.y)*.5);
    float seed=ucRand(ix);
    float flower=step(3.5,mod(ix.x+ix.y,5.))*step(4.5,mod(ix.y-ix.x,6.));
    vec3 jewel=mix(vec3(.115,.209,.326),vec3(.522,.361,.206),.49*seed*seed);
    jewel=mix(jewel,mix(vec3(.551,.075,.045),vec3(.96,.615,.22),step(.5,seed)),flower);
    float flare=.36+.64*ucFall(ucY-5.6,.053);
    diffuseColor.rgb=jewel*.56*(1.-.73*lead);
    ucGlow=(water*.67+jewel*.171)*(1.-cityNight);
    ucGlow+=jewel*vec3(1.7,1.13,.77)*(.34+.33*seed)*cityNight*flare;
    ucGlow*=1.-.74*lead;
  } else {
    float shade=smoothstep(.35,.82,ucNoise(vec2(uvUc.x*1.3,ucY*.106)));
    float folds=.51+.42*cos(uvUc.x*36.72+ucAge);
    float occupied=step(.12,cityIllumination);
    diffuseColor.rgb*=.74+.73*folds*shade;
    ucGlow=water*(1.-.58*shade)*(1.-.891*cityNight);
    ucGlow+=vec3(.394,.217,.102)*cityNight*(.69+.36*folds)*occupied;
  }
} else if(ucRole<3.5) {
  // On the octagonal needle each facet carries its own course of short
  // slate scales. Gabled roofs use length along the ridge instead.
  vec2 tile=vec2(abs(ucN.x)>abs(ucN.z)?ucP.z:ucP.x,ucY)/vec2(.218,.174);
  tile.x+=mod(floor(tile.y),2.)*.5;
  float chip=ucRand(floor(tile))-.5;
  float seam=ucLine(tile.x,.019)*.31+ucLine(tile.y,.033)*.45;
  float overlap=ucLine(tile.y+.076,.022)*.22;
  diffuseColor.rgb*=ucPatina*(1.+chip*.29-seam+overlap);
} else if(ucRole<4.5) {
  float grain=ucNoise(uvUc*vec2(113.,2.1)+2.*ucAge);
  diffuseColor.rgb*=.63+.54*grain+.29*ucAge+ucFleck*.16;
} else if(ucRole<7.5) {
  diffuseColor.rgb*=.64+.21*cos(uvUc.x*36.)+.44*ucStain;
} else if(ucRole<9.5) {
  bool stage=ucRole<8.5;
  vec2 board=stage?uvUc/vec2(.142,1.44):uvUc/vec2(.824,.482);
  if(stage) board.y+=ucRand(vec2(floor(board.x),1.));
  else board.x+=.5*mod(floor(board.y),2.);
  float edge=max(ucLine(board.x,stage?.019:.006),ucLine(board.y,stage?.002:.009));
  float grain=stage?ucNoise(uvUc*vec2(92.,1.68)+ucAge):ucAge;
  diffuseColor.rgb*=(.841+.28*grain+.17*(ucRand(floor(board))-.5)-.38*edge+.15*ucFleck);
}
`;

const lighting = /* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance+=ucGlow;
if(ucRole<1.5) {
  bool apt=ucP.x>12.;
  float level=apt?(ucY<3.69?.48:ucY<14.73?3.77:14.82):(ucY<8.48?.42:ucY<12.58?8.5:12.7);
  float dy=max(0.,ucY-level);
  float pitch=apt?3.21:4.9;
  float phase=mod(uvUc.x+(apt?1.89:2.05),pitch)-.5*pitch;
  float r=.429+.257*dy;
  float wash=ucFall(phase,1./(r*r))/(1.+.284*dy);
  float lip=ucFall(ucY-(apt?14.86:8.91),9.)+ucFall(ucY-(apt?3.49:17.42),13.);
  float boost=1.+.55*step(11.8,ucY)*(1.-step(18.3,ucY));
  totalEmissiveRadiance+=diffuseColor.rgb*(.141+.024*ucStain)*(1.-cityNight);
  totalEmissiveRadiance+=cityNight*vec3(1.,.55,.245)*(.145+wash*1.26+.48*lip)*boost*(diffuseColor.rgb+.031);
} else if(ucRole>2.5 && ucRole<3.5) {
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(.251,.299,.402)*cityNight;
} else if(ucRole>5.5 && ucRole<9.5) {
  // A freestanding ring above the crossing and smaller spots under the
  // trusses light the concert setup even at noon with the curtains closed.
  float d=length(ucP.xz-vec2(.45,.4));
  float lantern=ucFall(d,.029);
  float pools=ucFall(mod(uvUc.x+1.42,2.82)-1.41,1.7);
  float warmth=ucRole<6.5?.371+.533*pools+.254*lantern:.314+.931*lantern;
  if(ucRole>8.5) warmth=.08+.182*cityNight*ucFall(ucP.z+14.,.171);
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.741,.487)*warmth;
} else if(ucRole>9.5) {
  totalEmissiveRadiance+=vec3(1.,.744,.427)*2.15;
}
`;

export function unionFinish(m: Material, role: typeof roles[number]) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.ucRole = { value: roles.indexOf(role) };
    const vary = 'varying vec3 ucPosition, ucNormal;\n';
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nucPosition=position; ucNormal=normal;');
    shader.fragmentShader = vary + helpers + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <emissivemap_fragment>', lighting);
  };
  m.userData.spaceShaderKey = 'bund-union-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-union-v1';
  return m;
}
