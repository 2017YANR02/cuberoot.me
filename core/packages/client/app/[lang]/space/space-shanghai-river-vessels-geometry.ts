import * as THREE from 'three';
import type { Vec3 } from './space-state';

// Coordinates of the common 53 m template in makeBoats and GLB root/149–152.
// The bow is +Z. Looking ahead, the red port light is on +X. No hull or
// existing cabin is built here. All elevations are in the instance's frame.
type P = Vec3;
type Plan = [number, number][];
type Paint = ReturnType<typeof paint>;
function paint(rgb: number, rough = .44, metal = .17, emission = .08) {
  return { color: new THREE.Color(rgb), rough, metal, emission };
}

const white = paint(0xeeeede, .36, .2, .16), shadow = paint(0x939e9d, .53, .24);
const chrome = paint(0xc1d0cf, .26, .68, .17), bronze = paint(0xc79a61, .31, .54, .25);
const navy = paint(0x19334a, .42, .28), gasket = paint(0x192328, .65, .04, .012);
const orange = paint(0xff5825, .52, .07, .38), green = paint(0x09db45, .3, .1, 2.3);
const red = paint(0xff1a0a, .32, .15, 2.5), gold = paint(0xffd79a, .26, .1, 3.5);
const cold = paint(0x97e7ff, .28, .12, 2.35), blue = paint(0x21a4ff, .3, .14, 2.53);
const skylight = paint(0x49677a, .18, .56, .63);
// Negative finish values select panes, teak or instruments in the shared shader.
const windowPane = paint(0x234859, .178, .44, -1), windscreen = paint(0x183548, .152, .57, -2);
const radarScreen = paint(0x0a1921,.48,.1,-4), gyroScreen = paint(0x101d2b,.44,.09,-5);
const teak = paint(0xb28358, .64, .045, -3), wood = paint(0x936039, .58, .07, .12);

const sides = [-1, 1];
const lift = ([x, y, z]: P, h: number): P => [x, y + h, z];
const level = (plan: Plan, y: number): P[] => plan.map(([x, z]) => [x, y, z]);
const lerp = ([x, y, z]: P, [a, b, c]: P, t: number): P => [x+(a-x)*t, y+(b-y)*t, z+(c-z)*t];

// Indexed quads keep a single draw call across enamel, brightwork, glass
// and lights. Build directly in the final buffers, including the per-face
// finish and the [0,1] window coordinates, without one object per rail.
class Parts {
  private xyz: number[] = [];
  private tint: number[] = [];
  private finish: number[] = [];
  private uv: number[] = [];
  private index: number[] = [];

  face(p: Paint, a: P, b: P, c: P, d?: P) {
    const i = this.xyz.length / 3;
    this.xyz.push(...a, ...b, ...c);
    this.uv.push(0,0, 1,0, 1,1);
    this.index.push(i,i+1,i+2);
    if (d) {
      this.xyz.push(...d);
      this.uv.push(0,1);
      this.index.push(i,i+2,i+3);
    }
    for (let k=0; k<(d ? 4 : 3); k++) {
      this.tint.push(p.color.r, p.color.g, p.color.b);
      this.finish.push(p.rough, p.metal, p.emission);
    }
  }
  strip(p: Paint, a: P[], b: P[]) {
    for (let i=1; i<a.length; i++) this.face(p, a[i-1],a[i],b[i],b[i-1]);
  }
  // The two contours have corresponding stations. Convex caps only.
  solid(p: Paint, a: P[], b: P[]) {
    this.strip(p, a, b);
    this.face(p, a.at(-1)!,a[0],b[0],b.at(-1)!);
    for (let i=2; i<a.length; i++) {
      this.face(p, a[0],a[i],a[i-1]);
      this.face(p, b[0],b[i-1],b[i]);
    }
  }
  box(p: Paint, [x,y,z]: P, w: number, h: number, l: number) {
    const rect = (d: number): P[] => [
      [x-w/2,y-h/2,d],[x+w/2,y-h/2,d],[x+w/2,y+h/2,d],[x-w/2,y+h/2,d],
    ];
    this.solid(p, rect(z-l/2), rect(z+l/2));
  }
  bar(p: Paint, a: P, b: P, width: number, depth=width) {
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const flat=Math.hypot(dx,dz), len=Math.hypot(flat,dy);
    const ux=flat ? dz/flat : 1, uz=flat ? -dx/flat : 0;
    const section = ([x,y,z]: P): P[] => {
      const at = (s: number, t: number): P => [
        x+ux*width*s+uz*dy/len*depth*t, y+flat/len*depth*t, z+uz*width*s-ux*dy/len*depth*t,
      ];
      return [at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5)];
    };
    this.solid(p, section(a), section(b));
  }
  line(p: Paint, path: P[], width: number, depth=width) {
    for (let i=1; i<path.length; i++) this.bar(p,path[i-1],path[i],width,depth);
  }
  drum(p: Paint, [x,y,z]: P, r: number, h: number, top=r, segments=8) {
    const circle = (radius: number, height: number): P[] => Array.from({length:segments}, (_, i) => {
      const t = i*2*Math.PI/segments;
      return [x+radius*Math.sin(t),height,z+radius*Math.cos(t)];
    });
    this.solid(p,circle(r,y),circle(top,y+h));
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setIndex(this.index);
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.tint,3));
    g.setAttribute('vesselFinish',new THREE.Float32BufferAttribute(this.finish,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

function rail(g: Parts, path: P[], height=1.02, pitch=2.17, timber=false) {
  const at = (h: number) => path.map(v => lift(v,h));
  g.line(timber ? wood : chrome,at(height),.075,.072);
  g.line(chrome,at(height*.49),.041);
  for (let i=1; i<path.length; i++) {
    const a=path[i-1], b=path[i];
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/pitch);
    for (let k=0; k<n; k++) {
      const v=lerp(a,b,k/n);
      g.bar(chrome,v,lift(v,height),.061);
    }
  }
  if (path[0]!==path.at(-1)) {
    const end=path.at(-1)!;
    g.bar(chrome,end,lift(end,height),.061);
  }
}

// The lower saloon is set into the solid root/150 deckhouse. The middle
// level already has animated windows in root/151. Only frame those panes.
function saloons(g: Parts) {
  for (const s of sides) {
    const at = (z: number, y: number, x: number): P => [x*s,y,z];
    g.box(navy, at(-3,3.33,5.027), .115,1.968,33.21);
    for (let i=0; i<13; i++) {
      const a=-19.4+i*2.52, b=a+2.406;
      const rake=i===0 ? -.44 : i===12 ? .44 : 0;
      g.face(windowPane,at(a,2.503,5.139),at(b,2.503,5.139),
        at(b+(i===12 ? rake : 0),4.167,5.123),at(a+(i===0 ? rake : 0),4.167,5.123));
      if (i===2 || i===10) {
        g.box(white,at(a+1.2,3.213,5.18),.082,2.26,.116);
        g.box(chrome,at(a+1.2,3.092,5.225),.074,.07,.82);
      }
    }
    for (let k=1; k<13; k++) g.box(chrome,at(-19.459+k*2.52,3.351,5.135),.066,1.789,.064);
    for (const y of [2.392,4.248]) g.box(chrome,at(-3,y,5.127),.135,.085,33.1);
    for (let k=-6; k<=2; k++) {
      g.box(gasket,at(k*2.8,5.565,4.438),.127,2.116,.123);
      g.box(chrome,at(k*2.8,5.566,4.512),.062,2.128,.055);
    }
    for (const z of [-17.399,7.376]) g.box(white,at(z,5.57,4.443),.205,2.137,.245);
    for (const z of [-15.6,5.3]) {
      const offset=z<0 ? 1.42 : -1.31;
      g.bar(white,at(z,4.54,5.04),at(z+offset,6.91,4.923),.193,.37);
      g.bar(chrome,at(z+.426,4.54,5.06),at(z+offset+.426,6.937,4.952),.144,.083);
    }
    // Wrap the deck edges, leaving the original roofs visible from above.
    g.box(white,at(-3,4.464,5.116),.46,.277,34.32);
    g.box(gold,at(-3,4.477,5.358),.058,.091,34.268);
    g.box(white,at(-4,7.041,5.027),.31,.356,29.16);
    g.box(cold,at(-4,7.172,5.203),.09,.123,29.108);
    rail(g,[at(-20,4.586,5.19),at(13.62,4.586,5.19)],.983,2.48);
  }
  for (const s of sides) {
    const z=s>0 ? 14.096 : -20.096;
    for (let j=-2; j<=2; j++) {
      const x=j*1.804;
      g.face(windowPane,[x-.831,2.524,z],[x+.831,2.524,z],[x+.831,4.102,z],[x-.831,4.102,z]);
    }
    g.box(gasket,[0,3.224,z+.031*s],.115,2.261,.11);
    g.box(chrome,[0,3.071,z+.109*s],.739,.075,.077);
    g.box(gold,[0,4.469,z+.018*s],10.471,.097,.112);
  }
}

// Swept cap rail, rising cheek and rub rail follow the template's exact
// changes of beam at stations 16 and 25. Leave the dark lower hull exposed.
function foredeck(g: Parts) {
  const stations = [
    [-23.937,5.956,2.219], [12,5.956,2.219], [16,5.956,2.407],
    [20.5,4.455,2.851], [25,2.957,3.38], [27,1.461,3.594], [28.95,.024,3.746],
  ];
  const fore = (s: number): P[] => stations.map(([z,x,y]) => [s*x,y,z]);
  for (const s of sides) {
    const path=fore(s), outer=path.map(([x,y,z]): P => [x+.138*s,y,z]);
    const lower=outer.map(([x,,z]): P => [x,1.245,z]);
    g.strip(white,lower,outer);
    g.strip(white,path,outer);
    g.strip(shadow,path,path.map(([x,,z]): P => [x,2.031,z]));
    g.line(navy,lower.filter((_,i)=>i!==1),.13,.253);
    g.line(chrome,outer,.113,.085);
    g.line(cold,outer.map(([x,y,z]): P => [x+.044*s,y-.174,z]),.108,.096);
    rail(g,path,1.006,2.24);
    g.box(gasket,[6.08*s,.532,-3.914],.253,.269,40.14);
    g.box(chrome,[6.185*s,.613,-3.92],.068,.059,40.09);
    g.box(teak,[5.481*s,2.064,-3],.959,.144,34);
    g.box(white,[5.691*s,2.247,-3],.166,.286,34.18);
    for (const z of [-18.7,-5.1,8.3,14.8]) {
      g.box(gasket,[6.148*s,1.096,z],.273,1.426,.433);
    }
  }
  g.box(white,[0,2.477,28.952],.334,2.536,.063);
  g.box(chrome,[0,3.761,28.939],.332,.099,.151);
  const planks = (s: number): P[] => [[5.95*s,2.135,14],[5.95*s,2.135,16],
    [2.951*s,2.135,25],[.023*s,2.135,28.94]];
  g.strip(teak,planks(-1),planks(1));
  g.box(teak,[0,2.065,-21.994],11.871,.142,3.985);
  g.box(white,[0,1.831,-24.041],12.14,.757,.152);
  g.box(cold,[0,2.034,-24.137],12.143,.117,.096);
  g.box(gasket,[0,.538,-24.064],12.235,.271,.211);
  rail(g,[[-5.95,2.215,-23.94],[5.95,2.215,-23.94]],1.01,1.82);
  g.box(white,[0,2.292,17.129],3.42,.33,2.59);
  g.box(navy,[0,2.493,17.129],3.178,.121,2.412);
  for (const s of sides) {
    g.drum(chrome,[s*1.822,2.111,22.72],.397,.417,.305);
    g.drum(navy,[s*1.822,2.516,22.72],.428,.119);
  }
}


// The pilot's eye is at [0,6.08,12]. The centre view is a full pane.
// Windshields are wound outwards: the skipper can look through their back.
function wheelhouse(g: Parts) {
  const base: Plan = [[-4.31,7.48],[-4.15,12.16],[-3.05,13.63],
    [-1.83,13.82],[-.664,13.93],[.664,13.93],[1.83,13.82],[3.05,13.63],
    [4.15,12.16],[4.31,7.48]];
  const head: Plan = base.map(([x,z]) => [x*1.016,z+Math.max(0,z-7.5)*.107]);
  const sill=level(base,5.102), glass=head.map(([x,z]): P =>
    [x,6.633+.435*THREE.MathUtils.smoothstep(z,10.45,12.42),z]);
  g.strip(white,level(base,4.461),sill);
  g.line(navy,sill,.149,.118);
  g.line(gasket,glass,.128,.115);
  for (let k=1; k<sill.length; k++) {
    const n=(k===1 || k===sill.length-1) ? 3 : 1;
    for (let j=0; j<n; j++) {
      const a=lerp(sill[k-1],sill[k],j/n), b=lerp(sill[k-1],sill[k],(j+1)/n);
      const c=lerp(glass[k-1],glass[k],(j+1)/n), d=lerp(glass[k-1],glass[k],j/n);
      g.face(windscreen,a,b,c,d);
      g.bar(j===0 && (k===2 || k===3 || k===8 || k===9) ? white : gasket,a,d,.109);
    }
  }
  for (const s of sides) {
    const first=glass[s>0 ? 9 : 0], last=glass[s>0 ? 8 : 1];
    const corner=lerp(first,last,.528);
    g.face(white,corner,last,[last[0],7.114,last[2]],[corner[0],7.114,corner[2]]);
    // Windshield wipers parked to the sides of the clear central pane.
    const wiper = (x: number,t: number): P => [s*x,5.102+1.966*t,13.948+.68*t];
    g.bar(gasket,wiper(1.697,.042),wiper(1.262,.456),.028);
    g.bar(gasket,wiper(1.289,.159),wiper(1.221,.817),.037);
    g.box(chrome,wiper(1.697,.042),.129,.099,.133);
  }
  const brim: Plan = [[-4.997,10.484],[-4.994,12.448],[-4.601,13.82],[-3.43,14.775],
    [0,15.172],[3.43,14.775],[4.601,13.82],[4.994,12.448],[4.997,10.484]];
  g.solid(white,level(brim,7.025),level(brim,7.349));
  g.line(navy,level(brim,7.051),.168,.147);
  g.line(cold,level(brim,7.184),.148,.092);
  g.line(chrome,level(brim,7.333),.117,.09);
  g.box(teak,[0,4.531,10.61],8.08,.069,6.231);
  g.box(navy,[0,7.001,12.497],7.36,.071,3.976);
  for (const s of sides) {
    g.box(chrome,[2.814*s,6.939,12.551],.062,.063,3.839);
    g.box(red,[2.784*s,6.921,13.922],.12,.057,.158);
  }
  // Floor up to the forward corners of the bridge, just outside root/150.
  g.box(white,[0,4.428,13.966],7.408,.173,.426);
  for (const s of sides) {
    g.box(navy,[4.826*s,7.393,12.116],.43,.354,.79);
    g.box(s>0 ? red : green,[5.003*s,7.523,12.249],.293,.185,.517);
    g.box(white,[4.834*s,7.643,12.12],.524,.081,.834);
  }
  // Wheelhouse console, radar repeaters and scanner outboards. Keep
  // the cabin dark underway, with indirect red and green instruments.
  g.box(navy,[0,4.881,13.175],6.385,.671,.782);
  g.box(gasket,[0,5.224,13.121],6.51,.108,.975);
  g.box(wood,[0,5.245,12.61],6.54,.11,.112);
  for (const s of sides) {
    const x=s*.941;
    g.bar(navy,[x,5.24,13.053],[x,5.733,13.263],.828,.13);
    g.face(s>0 ? radarScreen : gyroScreen,[x+.365,5.288,12.992],[x-.365,5.288,12.992],
      [x-.365,5.687,13.161],[x+.365,5.687,13.161]);
  }
  g.box(navy,[0,5.322,13.138],.892,.147,.536);
  g.drum(gasket,[0,5.331,13.138],.257,.121,.257,18);
  g.drum(bronze,[0,5.452,13.138],.203,.051,.183,18);
  g.drum(navy,[0,5.496,13.138],.168,.011,.168,18);
}

function steps(g: Parts, x0: number, x1: number, z: number, y0: number, y1: number, n: number) {
  const width=1.405, run=(x1-x0)/n, rise=(y1-y0)/n;
  for (let i=0; i<n; i++) {
    g.box(wood,[x0+run*(i+.5),y0+rise*(i+1)-.04,z],Math.abs(run)+.027,.08,width);
  }
  for (const s of sides) {
    const a: P=[x0,y0,z+s*width*.5], b: P=[x1,y1,z+s*width*.5];
    g.bar(white,a,b,.122,.309);
    g.bar(gold,lift(a,.051),lift(b,.051),.139,.054);
    rail(g,[a,b],.982,1.366);
  }
}

function promenade(g: Parts) {
  // Two opposite flights clear the working area at the transom.
  steps(g,-1.721,2.584,-22.78,2.137,4.58,13);
  steps(g,2.504,-2.031,-20.743,4.58,7.449,15);
  g.box(white,[3.677,4.47,-21.899],2.28,.219,3.854);
  g.box(white,[-3.137,7.344,-20.05],2.253,.21,3.163);
  for (const x of [2.698,4.677]) g.bar(white,[x,2.121,-20.226],[x,4.439,-23.544],.164,.216);
  g.bar(white,[-4.061,4.541,-19.37],[-4.061,7.328,-21.492],.179,.213);
  rail(g,[[4.797,4.578,-19.996],[4.797,4.578,-23.761],[2.619,4.578,-23.761]]);
  rail(g,[[-4.191,7.447,-18.437],[-4.191,7.447,-21.563],[-2.07,7.447,-21.563]]);
  rail(g,[[-5.182,4.582,-19.87],[2.478,4.582,-19.87]],.99);
  g.box(teak,[0,7.388,-4.0],9.796,.123,28.989);
  const bow: Plan = [[-4.858,10.497],[-4.774,12.247],[-4.204,13.776],
    [-3.302,14.481],[0,14.863],[3.302,14.481],[4.204,13.776],[4.774,12.247],[4.858,10.497]];
  g.solid(teak,level(bow,7.33),level(bow,7.45));
  const rim: Plan=[[-4.203,-18.238],[-4.85,-18.238],...bow,
    [4.85,-18.238],[-2.011,-18.238]];
  rail(g,level(rim,7.441),1.073,2.282,true);
  g.line(white,level(rim,7.516),.149,.176);
  g.line(gold,level(rim,7.693),.074,.085);
  g.box(white,[0,6.96,-18.557],9.971,.508,.182);
  g.box(cold,[0,7.121,-18.682],9.977,.11,.111);
  for (const side of sides) {
    // Fixed perimeter banquettes keep the central promenade clear.
    for (const z of [-14.433,-8.654,-2.875,2.904]) {
      const x=side*3.88;
      g.box(wood,[x,7.648,z],.767,.41,4.89);
      g.box(white,[x,7.91,z],.812,.154,4.939);
      g.box(navy,[x+side*.331,8.209,z],.15,.53,4.906);
      g.box(wood,[x+side*.331,8.495,z],.177,.062,4.912);
    }
  }
}

// Split radar arch with satcom domes, aerials and a white masthead light.
// This is behind the open-air viewing position at [0,9.04,10.1].
function radar(g: Parts) {
  for (const s of sides) {
    const a: P=[3.674*s,7.424,5.977], b: P=[2.346*s,10.132,4.506];
    g.bar(white,a,b,.261,.672);
    g.bar(chrome,[3.623*s,7.452,4.13],b,.125);
    g.drum(white,[s*2.096,10.22,4.55],.337,.528,.395,10);
    g.drum(white,[s*2.096,10.729,4.55],.392,.244,.229,10);
    g.drum(white,[s*2.096,10.952,4.55],.227,.062,.058,10);
    g.bar(chrome,[s*1.311,10.183,4.594],[s*1.324,12.283,4.336],.049);
  }
  g.box(white,[0,10.132,4.544],5.368,.351,1.015);
  g.box(gold,[0,10.074,5.068],5.247,.107,.061);
  g.drum(chrome,[0,10.277,4.517],.382,.414,.269);
  g.bar(white,[0,10.582,4.52],[0,13.556,3.98],.131,.144);
  g.box(navy,[0,11.166,4.48],1.873,.113,.141);
  g.box(white,[0,11.916,4.347],2.657,.173,.237);
  g.drum(cold,[0,13.419,3.993],.126,.251);
  g.box(gasket,[0,13.676,3.993],.301,.049,.308);
}

export function riverVesselSuperstructure() {
  const g=new Parts();
  saloons(g);
  foredeck(g);
  wheelhouse(g);
  promenade(g);
  radar(g);
  return g.build();
}


// Three silhouettes on the common platform: a short barrel awning, two
// separated canvas bays and a longer wing with a raised central skylight.
export function riverVesselAwning(kind: number) {
  const g=new Parts();
  const trim=[paint(0xc45d30),paint(0x14747f),navy][kind];
  const accent=[gold,paint(0x88ffdb,.31,.1,2.6),blue][kind];
  const bays=[
    [[-16.91,-8.22]],
    [[-16.69,-8.72],[-7.435,.689]],
    [[-16.936,2.087]],
  ][kind];
  for (const [aft,front] of bays) {
    const centre=(aft+front)/2;
    const arch = (z: number, t: number): P => {
      const end=(z-centre)*2/(front-aft);
      const y=kind===0 ? 9.851+.65*(1-t*t) : kind===1 ? 10.182+.35*t*t-.396*t*end :
        10.256+.626*(1-t*t)+.16*end;
      return [t*(4.497-.49*end*end),y,z-.56*end*t*t];
    };
    const samples=[-1,-.73,-.42,0,.42,.73,1];
    const stations=kind===2 ? [aft,aft+3.5,centre,front-3.5,front] : [aft,centre,front];
    const roof=stations.map(z => samples.map(t => arch(z,t)));
    for (let i=1; i<stations.length; i++) {
      for (let k=1; k<samples.length; k++) {
        const sky=kind===2 && (i===2 || i===3) && (k===3 || k===4);
        g.face(sky ? skylight : white, roof[i-1][k-1],roof[i-1][k],roof[i][k],roof[i][k-1]);
      }
    }
    for (let j=0; j<stations.length; j++) {
      const z=stations[j];
      const end=j===0 || j===stations.length-1;
      g.line(end ? trim : shadow,roof[j],end ? .192 : .097,end ? .283 : .152);
      if (end) g.line(accent,roof[j].map(v=>lift(v,-.144)),.157,.063);
      if (kind===2 || end) for (const s of sides) {
        const offset=(z-centre)/(front-aft);
        const foot: P=[3.177*s,7.424,z-offset*2.74];
        const top=arch(z,.764*s);
        g.bar(white,foot,top,.165,kind===2 ? .289 : .138);
        if (kind===2 && end) g.bar(trim,[foot[0],foot[1],foot[2]-offset*2.7],top,.119,.177);
      }
    }
    for (const s of sides) {
      const edge=stations.map(z => arch(z,s));
      g.line(trim,edge,.169,kind===2 ? .408 : .223);
      g.line(accent,edge.map(([x,y,z]): P => [x+.108*s,y-.05,z]),.085,.133);
      g.line(gold,stations.map(z => lift(arch(z,s*.535),-.107)),.059,.062);
      if (kind===2) g.line(white,stations.map(z=>arch(z,s*.42)),.169,.11);
    }
  }
  // Sweep the waterline stripe up beneath the bow and taper towards aft.
  for (const s of sides) {
    const band: P[] = [[6.139*s,1.632,-23.926],[6.139*s,1.682,16],
      [4.638*s,2.015,20.5],[3.14*s,2.649,25],[1.651*s,3.011,27]];
    g.line(trim,band,.104,.251);
    g.line(accent,band.map(v=>lift(v,.143)),.121,.066);
    g.box(trim,[5.233*s,6.853,-3.978],.114,.238,29.037);
    g.box(accent,[5.259*s,6.73,-3.978],.111,.083,29.082);
    for (let j=0; j<3; j++) {
      const z=-18.09+j*.515;
      g.bar(trim,[s*4.749,4.605,z],[s*5.043,6.672,z+1.128],.165,.274);
    }
  }
  return g.build();
}

// A striped life ring is a hollow tube. Its four reflective bands are
// distinct faces so the orange finish remains legible in the river light.
function buoy(g: Parts, [x,y,z]: P) {
  const at=(i: number, j: number): P => {
    const t=i*Math.PI/8, a=j*Math.PI/2, r=.348+.083*Math.cos(a);
    return [x+.081*Math.sin(a),y+r*Math.sin(t),z+r*Math.cos(t)];
  };
  for (let i=0; i<16; i++) for (let j=0; j<4; j++) {
    g.face(i%4===0 ? white : orange,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1));
  }
  g.box(chrome,[x,y+.407,z],.172,.053,.197);
  g.bar(chrome,[x,y+.408,z],[x-.169*Math.sign(x),y+.468,z],.107,.055);
}

function helm(g: Parts) {
  const chart = paint(0x5ce0c8,.37,.03,.85);
  for (let i=0; i<12; i++) {
    const x=Math.sin(i*Math.PI/6), z=Math.cos(i*Math.PI/6);
    g.bar(i===0 ? red : white,[.108*x,5.51,13.138+.108*z],[.163*x,5.51,13.138+.163*z],.009);
  }
  g.bar(gold,[0,5.519,13.031],[0,5.519,13.264],.011);
  for (const s of sides) {
    for (let i=0; i<6; i++) {
      g.box(i%3===2 ? red : chart,[s*(1.896+.159*i),5.301,12.834],.092,.049,.123);
    }
    for (let i=0; i<6; i++) g.box(i===2 ? red : chart,[s*(.67+.105*i),5.273,12.864],.068,.022,.047);
    const a: P=[s*.418,5.27,12.83], b: P=[s*.418,5.523,12.758];
    g.bar(chrome,a,b,.04);
    g.box(gasket,b,.118,.084,.09);
  }
  const wheel = (i: number, r: number): P => {
    const a=i*Math.PI/10;
    return [Math.cos(a)*r,5.187+.83*r*Math.sin(a),12.351+.557*r*Math.sin(a)];
  };
  g.bar(chrome,wheel(0,0),[0,4.968,12.817],.102);
  for (let i=0; i<20; i++) {
    g.bar(wood,wheel(i,.327),wheel(i+1,.327),.039);
    if (i%4===0) g.bar(chrome,wheel(i,0),wheel(i,.322),.033);
  }
  g.box(navy,[0,5.18,12.349],.145,.134,.105);
}

export function riverVesselFittings() {
  const g=new Parts();
  helm(g);
  for (const s of sides) {
    for (const z of [-15.842,9.923]) buoy(g,[s*6.117,2.733,z]);
    for (const z of [-12.089,8.09]) buoy(g,[s*5.36,5.117,z]);
    for (const z of [-13.27,2.69]) buoy(g,[s*5.019,8.032,z]);
    // Deck cafe tables, seats and the rail-side drink ledges.
    for (let i=0; i<7; i++) {
      const z=-15.57+i*2.989;
      g.drum(chrome,[2.58*s,7.437,z],.193,.784,.087);
      g.drum(bronze,[2.58*s,8.211,z],.462,.056,.469,10);
      g.drum(white,[2.58*s,8.26,z],.437,.04,.451,10);
    }
    for (let k=0; k<12; k++) {
      const z=-18.072+2.795*k;
      g.box(chrome,[6.129*s,.977,z],.102,.121,.391);
    }
    for (const z of [19.35,20.047]) {
      g.drum(navy,[s*3.937,2.123,z],.149,.361,.142);
      g.drum(chrome,[s*3.937,2.473,z],.197,.079);
    }
    g.box(shadow,[s*.753,2.236,24.22],.866,.247,1.269);
    g.drum(chrome,[s*.753,2.36,24.21],.288,.663,.291);
    g.drum(navy,[s*.753,2.913,24.21],.369,.093);
    g.bar(gasket,[s*.753,2.585,24.211],[s*.365,2.161,27.851],.109);
    for (const z of [-17.72,-6.84,4.29]) {
      // Recessed lower deck lights behind the safety rail.
      g.box(gold,[5.596*s,2.284,z],.067,.085,.742);
    }
  }
  for (let j=0; j<5; j++) {
    const x=(j-2)*.52;
    g.box(chrome,[x,2.583,17.129],.054,.057,2.341);
  }
  return g.build();
}

