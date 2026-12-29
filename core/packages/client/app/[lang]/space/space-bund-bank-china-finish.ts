import type { Material } from 'three';

// All surfaces share a single program. Keep the stonework in the front
// elevation's metre frame even when the GLB is split into street tiles.
const roles = ['jinshan', 'return', 'carved', 'glass', 'sill', 'tile', 'coin', 'letter', 'frieze', 'deck', 'copper'] as const;
export type BankChinaSurface = typeof roles[number];
const keyFor = (role: BankChinaSurface) => 'bund-bank-china-' + role + '-v1';

export function bankChinaRole(key: string) {
  return roles.find(role => keyFor(role) === key);
}

const varying = 'varying vec3 bcP, bcN; varying vec2 bcUV;\n';
const vertex = /* glsl */ `
#include <begin_vertex>
vec2 bcRight = vec2(.1209688683, -.9926563015);
vec2 bcFront = vec2(-bcRight.y, bcRight.x);
bcP = vec3(dot(position.xz, bcRight), position.y, dot(position.xz, bcFront));
bcN = vec3(dot(normal.xz, bcRight), normal.y, dot(normal.xz, bcFront));
bcUV = uv;
`;
const helper = /* glsl */ `
uniform int bcRole;
uniform float bcNight;
${roles.map((role, i) => 'const int bc_' + role + '=' + i + ';').join('\n')}
float bcHash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.1031,.103,.0973));
  a += dot(a, a.yzx + 31.32);
  return fract((a.x + a.z)*a.y);
}
float bcNoise(vec2 p) {
  vec2 i = floor(p), t = fract(p);
  t *= t*(3.-2.*t);
  return mix(mix(bcHash(i),bcHash(i+vec2(1.,0.)),t.x),
    mix(bcHash(i+vec2(0.,1.)),bcHash(i+1.),t.x),t.y);
}
float bcLine(float dist, float radius, float pixel) {
  return min(2.*radius/pixel, clamp(.5 + (radius-abs(dist))/pixel,0.,1.));
}
float bcBell(float d) { return exp(-d*d); }
float bcRoofWash(vec2 p) {
  // Eleven small floods on each edge throw overlapping cones uphill.
  vec2 q = abs(p+vec2(.0,10.03));
  float run = max(.0,10.244-max(q.x,q.y));
  float across = min(q.x,q.y);
  float pitch = 10.742/6.;
  float lamp = pitch*min(5.,floor(across/pitch+.5));
  return bcBell((across-lamp)/(.136+.194*run))*
    smoothstep(.0,.246,run)/(1.+.174*run);
}
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 bcGlow = vec3(0.);
float bcReflect = 0., bcRough = 0.;
vec3 bcNormal = normalize(bcN);
vec2 bcPlan = abs(bcNormal.x) > abs(bcNormal.z) ? bcP.zy : bcP.xy;
if (abs(bcNormal.y)>.74) bcPlan = bcP.xz;
if (bcRole == bc_carved) bcPlan = bcP.xy + bcP.z*vec2(.36,.79);
vec2 bcFoot = max(vec2(.0001),fwidth(bcPlan));
vec2 bcPixel = max(vec2(.0001),fwidth(bcUV));
float bcDetail = 1.-smoothstep(.017,.112,max(bcFoot.x,bcFoot.y));
float bcY = bcP.y, bcX = abs(bcP.x);
float bcDay = 1.-bcNight;
vec3 bcAmber = vec3(1.,.568,.241);
if (bcRole == bc_glass) {
  // The geometric meeting rail and stiles stand proud of the pane.
  // Thin rubber seals, reflected blinds and individual rolled shades stay
  // in its own UV frame, which is also valid on the oblique west wing.
  vec2 edge = min(bcUV,1.-bcUV);
  float border = max(bcLine(edge.x,.038,bcPixel.x),bcLine(edge.y,.028,bcPixel.y));
  vec2 centre = bcPlan-(bcUV-.5)*vec2(1.151,1.739);
  float room = bcNoise(centre*vec2(1.034,.713)+vec2(16.1,2.9));
  float folded = .5+.5*cos(69.*bcUV.x+1.13*sin(2.*bcUV.y)+5.3*room);
  float w = .057+.379*room*room;
  float side = 1.-smoothstep(w,w+.064,edge.x);
  float blind = smoothstep(.79-.116*room,.811-.116*room,bcUV.y);
  float textile = (.38+.62*folded*bcDetail)*(.4+.6*room);
  float sky = .31+.69*smoothstep(.11,1.,bcUV.y);
  float shade = (1.-.74*border)*(.51+.49*smoothstep(.0,.065,min(edge.x,edge.y)));
  float transom = bcLine(bcUV.y-.773,.016,bcPixel.y);
  float stile = bcLine(bcUV.x-.5,.018,bcPixel.x)*step(bcUV.y,.773);
  float frame = max(transom,stile)*mix(.53,1.,smoothstep(10.,15.,bcY));
  float curtain = side*textile*(1.-blind);
  float clearPane = shade*(1.-.89*frame);
  float pane = room*.51+.734;
  diffuseColor.rgb = (diffuseColor.rgb*(.52+.23*sky)*pane
    +vec3(.164,.171,.159)*curtain+vec3(.074,.065,.05)*blind*room)*clearPane;
  bcReflect = clearPane*(.35+.68*sky)*(1.-curtain*.66)*pane;
  float inUse = step(.115,diffuse.r);
  float row = smoothstep(-1.2,-.64,bcP.z)*(1.-smoothstep(4.41,4.89,bcX))
    *(1.-smoothstep(.63,.857,abs(bcY-20.99)));
  float head = bcBell((bcUV.y-.921)*11.);
  vec3 bounced = vec3(.014,.012,.011)+bcAmber*(.119*head+.048*blind+.051*curtain);
  vec3 roomLight = mix(vec3(.519,.409,.289),vec3(.704,.742,.813),row);
  bcGlow = bcNight*clearPane*(bounced+roomLight*max(inUse,row)*(.53+.61*sky-.36*curtain));
  if (bcP.z > -1. && bcX < 4.5 && bcY > 13. && bcY < 55.) {
    // Each pair of lower leaves reflects the opposite window head below
    // the actual meeting rail. Leave the narrow transom above it clear.
    float leaf = smoothstep(.48,.52,bcUV.x);
    float height = .52+.18*room+.027*leaf;
    float canopy = smoothstep(height-.028,height+.028,bcUV.y)*(1.-smoothstep(.73,.77,bcUV.y));
    float lintel = bcLine(bcUV.y-.812,.009,bcPixel.y)*(.18+.82*room);
    float openPane = (.54+.61*room+.14*leaf)*(1.-.47*curtain);
    bcReflect *= openPane*(1.-.43*canopy);
    bcGlow *= openPane*(1.-.47*canopy);
    bcGlow += clearPane*(bcAmber*bcNight*canopy*(.05+.085*room)
      +mix(vec3(.27,.32,.35),bcAmber*.26,bcNight)*lintel);
  }
} else if (bcRole == bc_sill) {
  // The east apron has a fluted centre and broad, discoloured cheeks.
  // Keep the brass-toned streaks stable on the pressed folds and on the
  // distant flat panel. See the May 2025 photographs in bund-26-boc.
  bool eastApron = bcP.z > -1. && bcX < 2.6 && bcY > 18.5 && bcNormal.z > .1;
  float rib = abs(bcUV.x-.5);
  float span = eastApron ? 1.-smoothstep(.105,.145,rib) : 1.;
  float filterWidth = (eastApron ? 10.8 : 14.)*bcPixel.x;
  float detail = 1.-smoothstep(.24,.64,filterWidth);
  float flute = .5+.5*cos(6.283185*(eastApron ? 10.8 : 14.)*rib)*detail*span;
  float hem = bcLine(min(bcUV.y,1.-bcUV.y)-.033,.013,bcPixel.y);
  float fade = .61+.41*bcBell((bcUV.y-.63)*1.92);
  float patina = bcNoise(bcPlan*vec2(4.17,.45));
  diffuseColor.rgb *= (.94+flute*.34*bcDetail+patina*.18-.61*hem)*fade;
  bcGlow = vec3(.081,.054,.029)*bcNight*fade*(.58+.29*flute+.14*patina);
  bcRough = .11*flute;
  if (eastApron) {
    vec2 panel = floor(vec2(bcP.x/1.932, (bcY-19.335)/3.31)+.5);
    float streak = (bcNoise(bcPlan*vec2(28.,2.3))-.5)*(1.-smoothstep(.014,.044,bcFoot.x));
    float aged = smoothstep(.42,1.12,bcHash(panel)*.67+patina*.55+.13*panel.x+.48*streak);
    vec3 oxide = mix(vec3(.76,.85,.94),vec3(2.15,1.68,.97),aged)*(1.+.46*streak);
    float edge = bcLine(rib-.474,.018,bcPixel.x);
    float crest = bcBell((bcUV.y-.07)*14.);
    diffuseColor.rgb *= oxide*(1.-.43*edge);
    bcGlow = bcGlow*mix(vec3(1.),oxide,.55)*(.68+.36*bcNormal.z)+bcAmber*bcNight*.14*crest;
    bcRough += .14*aged;
  }
} else if (bcRole == bc_coin) {
  // These perforations are back-lit at night. The solid surrounds and
  // reveals occlude the light at a grazing angle.
  bcGlow = mix(vec3(.022,.041,.051),vec3(2.22,1.693,.918),bcNight);
} else if (bcRole == bc_letter) {
  bcGlow = bcNight*vec3(.042,.027,.018)*(1.-.71*max(.0,bcNormal.z));
} else if (bcRole == bc_deck) {
  // Weathered service paving. Use metres on sloping and uneven returns.
  vec2 cells = bcPlan/vec2(1.21,1.79);
  vec2 px = bcFoot/vec2(1.21,1.79);
  vec2 d = abs(fract(cells+.5)-.5);
  float joints = max(bcLine(d.x,.012,px.x),bcLine(d.y,.009,px.y));
  float tone = bcNoise(bcPlan*vec2(.426,.244))-.5;
  float patina = bcNoise(bcPlan*9.69)-.5;
  diffuseColor.rgb *= .948-.367*joints+.14*(bcHash(floor(cells))-.5)+.305*tone+.232*patina*bcDetail;
  bcGlow = diffuseColor.rgb*bcNight*.104;
  bcRough = .108*tone;
} else if (bcRole == bc_copper) {
  float crown = smoothstep(65.32,66.58,bcY);
  float summit = bcBell((bcY-65.67)*.713);
  float hood = max(.0,bcNormal.y);
  float tone = bcNoise(bcPlan*4.24);
  diffuseColor.rgb *= .914+.197*tone;
  float shaft = bcRoofWash(bcP.xz);
  bcGlow = vec3(.117,.181,.072)*bcNight*(.176+.27*hood+.32*crown+.234*summit+.837*shaft);
} else if (bcRole == bc_tile) {
  // Tile UVs measure horizontal and upslope metres on each of four skirts.
  vec2 row = bcUV/vec2(.236,.328);
  vec2 px = bcPixel/vec2(.236,.328);
  vec2 d = abs(fract(row+.5)-.5);
  float ribs = .5+.5*cos(6.283185*row.x);
  float seam = max(.73*bcLine(d.x,.061,px.x),bcLine(d.y,.022,px.y));
  float glaze = bcHash(floor(row));
  diffuseColor.rgb *= .81+(ribs*.39-.35*seam+.18*(glaze-.5))*(1.-smoothstep(.31,1.1,px.x));
  float pool = .257+.843*bcRoofWash(bcP.xz)+.204*bcBell((bcY-64.933)*.87);
  bcGlow = vec3(.088,.153,.067)*bcNight*(pool+.16*ribs-.104*seam);
  bcRough = .093*(seam-ribs);
} else {
  float fleck = (bcHash(floor(bcPlan*159.))-.5)*(1.-smoothstep(.003,.013,max(bcFoot.x,bcFoot.y)));
  float grain = (bcNoise(bcPlan*33.)-.5)*bcDetail;
  float cloud = bcNoise(bcPlan*1.67)-.5;
  float below = max(0.,-bcNormal.y);
  float apron = max(0.,1.-smoothstep(.11,1.39,bcY));
  float dirt = bcBell((bcY-12.46)*4.)+.53*bcBell((bcY-61.27)*1.36);
  float occlusion = (1.-.31*below)*(1.-.19*apron-.15*dirt);
  if (bcRole==bc_jinshan || bcRole==bc_return) {
    vec2 size = vec2(1.024,.41375);
    vec2 cell = (bcPlan-vec2(.0,.251))/size;
    vec2 pixel = bcFoot/size;
    cell.x += .5*mod(floor(cell.y),2.);
    vec2 dist = abs(fract(cell+.5)-.5);
    float joint = max(bcLine(dist.x,.006,pixel.x),bcLine(dist.y,.012,pixel.y));
    float rim = bcLine(dist.y-.022,.01,pixel.y);
    float variation = (bcHash(floor(cell))-.5)*.186;
    float drip = (bcNoise(bcPlan*vec2(16.29,.746))-.5)*(.069+.09*dirt);
    float sill = bcBell((fract((bcY-13.12)/3.31+.5)-.5)*4.73);
    float streak = max(0.,bcNoise(bcPlan*vec2(5.41,.367))-.417);
    float water = streak*(.064+.147*sill+.109*(1.-smoothstep(9.,14.,bcY)));
    diffuseColor.rgb *= .963+variation-.548*joint+.111*rim+drip-water;
    if (bcX < 9.67 && bcY < 12.36 && bcP.z > -.44) {
      // The projecting cheeks shed rain from their own cap, below the
      // setback above the inscription.
      float ledge = bcX > 4.752 && bcY < 10.596 ? 10.49 : 12.36;
      float overhang = max(0.,ledge-bcY);
      float stain = 1.-smoothstep(.02,2.28,overhang);
      float trail = smoothstep(.32,.84,bcNoise(vec2(bcP.x*5.74,bcY*.43)));
      float inset = 1.-smoothstep(.995,1.04,abs(bcX-7.181));
      float groove = bcBell((abs(bcX-7.181)-.981)*18.)*step(1.56,bcY)*step(bcY,9.596);
      diffuseColor.rgb *= 1.-stain*(.089+.21*trail)-.15*groove-.16*joint
        -.21*inset*bcBell((bcY-9.596)*8.);
    }
    bcRough += .12*joint;
  }
  // Nine courses of granite. The alternating vertical joints continue
  // over each projecting nosing and onto the tread behind it.
  if (bcRole == bc_carved && bcY <= 1.297 && bcX < (bcY > .721 ? 4.754 : 6.15)
      && bcP.z > -4.04) {
    float level = clamp(ceil((bcY-.001)/.144),1.,9.);
    float at = bcP.x/2.376 + .5*mod(level,2.);
    float joint = bcLine(abs(fract(at+.5)-.5),.0038,bcFoot.x/2.376);
    float toe = 1.-smoothstep(0.,.055,bcY-.144*(level-1.));
    float tread = max(0.,bcNormal.y);
    float piece = bcHash(vec2(floor(at),level))-.5;
    diffuseColor.rgb *= (.86+.11*piece+.12*tread-.23*toe)*(1.-.64*joint);
  }
  if (bcRole == bc_frieze) {
    // Continuous paired curls set under the parapet coping.
    vec2 d = vec2(fract(bcUV.x*1.159)*2.-1.,bcUV.y*2.-1.);
    vec2 p = vec2(abs(d.x)-.502,d.y*.514);
    float loop = abs(length(p)-.357);
    float aa = max(bcPixel.x*2.318,bcPixel.y);
    float tip = length(p-vec2(.041,.079));
    float strand = abs(p.y-.095*sin(6.2832*p.x));
    float net = max(bcLine(loop,.051,aa),bcLine(strand,.048,aa));
    diffuseColor.rgb *= .43+.62*net+.211*bcLine(tip,.114,aa);
  }
  float returnLight = 0.;
  if (bcRole == bc_carved && bcP.z>-.446 && bcX<4.78 && bcY>1.36 && bcY<12.19) {
    // Broad lintel joints stop below the relief. At low sun the returns
    // on the raised inscription and scrolls keep the incised edges legible.
    float rim = max(.0,bcNormal.z);
    float key = smoothstep(9.336,9.476,bcY)*(1.-smoothstep(10.179,10.372,bcY));
    float depth = smoothstep(-.404,-.351,bcP.z);
    float face = mix(1.,(.732+.334*depth)*(.54+.53*rim),key);
    if (bcY>10.65) face *= .532+.608*rim;
    if (bcY<8.36 && bcP.z>-.315) {
      float post = abs(bcX-2.994);
      float course = abs(fract((bcY-2.218)/1.0905+.5)-.5);
      float seam = bcLine(course,.006,bcFoot.y/1.0905);
      float channel = bcLine(post-.306,.009,bcFoot.x);
      face *= (.81+.2*rim)*(1.-.45*seam-.39*channel);
      // The shallow edges of each carving catch reflected daylight
      // from the pale stone immediately behind them.
      returnLight = .28*(1.-rim)*smoothstep(-.276,-.264,bcP.z);
    }
    if (bcY>8.372 && bcY<9.369) {
      float edge = abs(fract((bcP.x+.852)/1.704+.5)-.5);
      face *= 1.-.408*bcLine(edge,.003,bcFoot.x/1.704);
    }
    diffuseColor.rgb *= face;
  }
  float sand = bcRole==bc_carved ? .41 : .93;
  if (bcY < 8.4 && bcX < 4.76 && bcP.z < -.42 && bcP.z > -4.42) {
    // Sheltered landing and back wall receive less daylight. Keep the
    // night spill from the existing fixtures on the soffit and doors.
    float cover = smoothstep(.42,3.72,-bcP.z);
    occlusion *= 1.-bcDay*cover*(.28+.28*smoothstep(1.35,5.3,bcY));
  }
  diffuseColor.rgb *= (.971+.138*cloud+(.174*grain+.366*fleck)*sand)*occlusion;
  bcRough += .078*cloud+.2*fleck;
  // The pale, polished listing plaque on the north cheek shares its
  // original material with the lintel. Retain the lettering and emblem.
  if (bcRole == bc_carved && bcP.z > -.192 && abs(bcP.x-5.383) < .415 && abs(bcY-1.88) < .28) {
    float edge = bcLine(min(bcUV.x,1.-bcUV.x)-.014,.0025,bcPixel.x);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.876,.858,.803),.85)+.093*edge;
    bcRough -= .451;
  }
  float river = smoothstep(-2.,-.52,bcP.z);
  float tower = smoothstep(-24.,-19.8,bcP.z);
  float post = min(abs(bcX-3.12),abs(bcX-.988));
  float road = bcBell((bcX-11.5)/1.33);
  float frontWash = .26+.36*bcBell((bcX-7.27)/2.38)
      +.52*bcBell(post/.61)*(1.-smoothstep(49.,56.,bcY))+.19*road;
  float top = .74*bcBell((bcY-61.45)/1.35)+.45*bcBell((bcY-50.66)/1.45)*road;
  float lift = max(0.,bcY-12.35);
  float beams = bcBell((bcX-12.21)/(.61+.15*lift))/(1.+.071*lift);
  float lower = max(0.,bcY-.75);
  float lantern = (.152+.91*bcBell((bcX-3.02)/(.32+.076*lower)))/(1.+.079*lower);
  lantern *= smoothstep(.82,1.43,bcY)*(1.-smoothstep(8.076,8.615,bcY));
  float doorway = .159*smoothstep(.226,.62,-bcP.z)*(1.-smoothstep(4.34,4.79,bcX));
  float wash = mix(.124+.106*bcBell((bcY-15.)*.33),.18+top+river*frontWash,tower);
  wash += river*(.33*beams+.14*bcBell((bcY-16.)/3.8));
  wash = mix(wash,.061+lantern+doorway+road*.341,(1.-smoothstep(11.92,12.61,bcY))*river);
  if (bcRole == bc_carved && bcP.z>-.43 && bcY>10.64 && bcY<12.19) wash += .047;
  if (bcRole == bc_return) {
    wash *= .42;
    float header = bcBell((fract((bcY-15.24)/3.31+.5)-.5)*9.);
    wash += below*header*river*step(6.51,bcY)*4.1;
    wash += .174*(1.-river)*step(-5.,bcP.z)*step(bcX,4.8)*step(bcY,8.36);
  }
  bcGlow = diffuseColor.rgb*(bcDay*(vec3(.108,.097,.088)+returnLight)
     +bcAmber*bcNight*wash*(1.-.32*below));
}
`;

const reflection = /* glsl */ `
#include <normal_fragment_maps>
roughnessFactor = clamp(roughnessFactor+bcRough,.045,1.);
if (bcRole == bc_glass) {
  vec3 v = normalize(vViewPosition);
  vec3 ray = inverseTransformDirection(reflect(-v,normal),viewMatrix);
  float horizon = smoothstep(-.059,.37,ray.y);
  float cloud = bcNoise(ray.xy*4.7+ray.z*6.17);
  vec3 sky = mix(vec3(.043,.052,.064),vec3(.265,.396,.482),horizon);
  float rim = 1.-abs(dot(v,normal));
  bcGlow += sky*bcReflect*bcDay*(.39+.43*cloud+1.13*rim*rim);
}
`;

export function bankChinaFinish<T extends Material>(m: T, role: BankChinaSurface): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-bank-china-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.bcRole = { value: roles.indexOf(role) };
    shader.uniforms.bcNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', vertex);
    shader.fragmentShader = varying + helper + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <normal_fragment_maps>', reflection)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bcGlow;');
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
