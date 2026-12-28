import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import { wordmark } from './space-shanghai-block';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { arch, pair, seq, shift, tau, type Kit } from './space-bund-three-kit';
import labels from './space-shanghai-inscriptions.json';

// The two round shafts of the corner entrance are plain. The main entrance
// on Guangdong Road has rusticated blocks clasping the shafts and Ionic caps.
export function volute(k: Kit, f: Face, x: number, y: number, z: number, r: number, hand: number) {
  const { g, m, oval, stroke } = k;
  g.add(new THREE.CylinderGeometry(r, r, r * .66, 16).rotateX(Math.PI / 2)
    .rotateY(-Math.atan2(f(1,0)[2]-f(0,0)[2],f(1,0)[0]-f(0,0)[0])), m.trim, f(x,y,z));
  oval(f, x, y, z + r * .337, r * .86, r * .86, r * .1, m.bead, 0, 16);
  const path: Plan = seq(23).map(i => {
    const t = i / 22, a = t * tau * 1.8, radius = r * (.82 - t * .75);
    return [x + hand * radius * Math.sin(a), y + radius * Math.cos(a)];
  });
  stroke(f, path, z + r * .354, r * .11, m.reveal);
}

// Pendant fruit and two ribbons below the abacus. Only four of these are
// visible at eye level, on the cut corner and beside the main doorway.
function fruit(k: Kit, f: Face, x: number, y: number, z: number, size: number) {
  const { g, m, relief, stroke, oval } = k;
  const face: Face = (u, v, d = 0) => f(x + size * u, y + size * v, z + size * d);
  relief(face, 0, .22, .123, .23, .28, .14, m.trim);
  oval(face, 0, .064, .16, .06, .046, .026, m.reveal);
  for (const hand of pair) {
    const path: Plan = [[.02,-.05],[.157,.044],[.227,.134],[.291,.114],[.313,.03],[.253,-.075],[.384,-.151],[.441,-.093]];
    const ribbon = path.map(([u,v]): [number,number] => [u * hand,v]);
    stroke(face, ribbon, .091+.004*hand, .088, m.reveal);
    stroke(face, ribbon, .119+.004*hand, .051, m.bead);
  }
  for (const i of seq(8)) {
    const count = i < 2 ? i + 2 : 5 - Math.floor(i / 2);
    for (const j of seq(count)) {
      const u = (j - (count - 1) / 2) * .104 + Math.sin(i * 2.5) * .021;
      const d = .124 + (.22 - Math.abs(u)) * .32;
      g.add(new THREE.IcosahedronGeometry((.071 - i * .002) * size, 0),
        (i + j) % 4 === 3 ? m.granite : m.trim, face(u, -.045 - i * .108, d));
    }
  }
  for (let i = 0; i < 2; i++) {
    const curve: Plan = seq(7).map(j => {
      const t = j / 6;
      return [t * (.38 - .06 * i) - .19 + i * .028, -.41 - i * .24 + t * .15 + .049 * Math.sin(t * Math.PI)];
    });
    stroke(face, curve, .247, .057, m.reveal);
    stroke(face, curve, .251, .031, m.trim);
  }
}

// Carved wedge with radiating ribs. The stone is thicker at the crown.
export function keyStone(k: Kit, f: Face, y: number, z: number, scale = 1) {
  const { m, section, stroke } = k;
  const face: Face = (u, v, d = 0) => f(u * scale, y + v * scale, z + d * scale);
  section(face, [[-.156,-.068],[.156,-.068],[.197,.142],[.27,.313],[.251,.402],
    [.163,.46],[-.17,.46],[-.251,.402],[-.27,.313],[-.197,.142]], .04, .212, m.trim);
  for (const i of [-2,-1,0,1,2]) {
    stroke(face, [[i*.065,-.041],[i*.074,.114],[i*.097,.324],[i*.08,.408]], .05, .032, i%2 ? m.reveal : m.bead);
  }
}

function medallion(k: Kit, f: Face, x: number, z: number, broad: boolean) {
  const { m, relief, oval, section, strip, stroke } = k;
  const w = broad ? .684 : .458;
  const a = shift(f, x, z);
  relief(a, 0, 5.657, .043, w, 1.565, .113, m.granite);
  relief(a, 0, 6.362, .095, w + .123, .145, .134, m.trim);
  relief(a, 0, 5.618, .082, w - .124, 1.194, .047, m.reveal);
  relief(a, 0, 5.648, .115, w - .215, 1.156, .042, m.trim);
  if (broad) {
    oval(a, 0, 6.055, .154, .135, .135, .045, m.bead, .068);
    oval(a, 0, 6.055, .16, .089, .089, .04, m.reveal);
    section(a,[[-.056,6.06],[.056,6.06],[.039,5.774],[.091,5.632],[0,5.571],
      [-.091,5.632],[-.039,5.774]],.189,.11,m.trim);
    for (const hand of pair) {
      strip(a, hand * .219, 5.462, .105, .043, .68, m.bead);
      for (const y of [5.16,5.4,5.64]) strip(a, hand * .219, y, .113, .065, .022, m.granite);
    }
  } else {
    section(a, [[-.136,5.939],[.136,5.939],[0,6.214]], .166, .083, m.trim);
  }
  for (const hand of pair) stroke(a, [[0,6.042],[.042*hand,5.89],[.069*hand,5.704],[.023*hand,5.535]],
    .172+.004*hand, .039, m.bead);
}

function fan(k: Kit, f: Face, w: number, spring: number, setback: number) {
  const { m, oval, stroke, strip, arc } = k;
  const r = w / 2;
  arc(f, w, spring + r, r, -.074, .074, setback + .018, 0, m.iron, 12);
  const y = spring + r * .32;
  oval(f, 0, y, setback + .036, .268 * r, .268 * r, .035, m.iron, 0, 14);
  strip(f, 0, spring - .018, setback + .045, w, .096, m.iron);
  strip(f, 0, spring + r * .48, setback + .04, .052, r * .96, m.iron);
  strip(f, 0, y, setback + .042, 1.85 * r, .042, m.iron);
  for (const hand of pair) {
    strip(f, .568 * r * hand, spring + r * .4, setback + .035, .054, r * .8, m.iron);
    stroke(f, [[-.32*r*hand, spring],[.532*r*hand, spring + .83*r]], setback + .027 + .004*hand, .043, m.iron);
  }
}

// The brand appears on the glass at head and sill, with a separate small
// diamond mark. The display is a deep shadow box viewed through plate glass.
function showcase(k: Kit, f: Face, w: number, index: number, branded: boolean, porthole: boolean) {
  const { m, opening, arc, strip, relief, stroke, oval, ink, quad, box } = k;
  const r = w / 2, z = -.157, top = 5.902, spring = porthole ? 4.765 : top - r, lo = 1.255;
  opening(f, w, lo, porthole?spring:top, porthole?0:r, 6.452, .884, undefined, m.granite, 12);
  strip(f, 0, (lo + spring) / 2, -.851, w, spring - lo, branded ? m.shop : m.glass);
  const { point } = arch(w, top, r);
  if (porthole) {
    relief(f,0,4.879,.126,w+.102,.177,.227,m.trim);
    const window = new THREE.CircleGeometry(.443,18);
    const u=f(1,0),p=f(0,0);
    k.g.add(window.rotateY(-Math.atan2(u[2]-p[2],u[0]-p[0])),m.glass,f(0,5.544,.019));
    oval(f,0,5.544,.161,.425,.425,.135,m.trim,.171,18);
    for (const s of pair) strip(f,.131*s,5.544,.041,.053,.817,m.iron);
    strip(f,0,5.544,.046,.864,.047,m.iron);
  } else {
    arc(f, w, top, r, .018, .124, .034, .042, m.trim, 12);
    arc(f, w, top, r, .196, .064, .058, 0, m.reveal, 12);
    for (const u of [.093,.305,.695,.907]) {
      const a = Math.abs(.5-u) < .3 ? .136 : .117;
      const s = point(u - .039), t = point(u + .039);
      const b = point(u + .044, .446), c = point(u - .044, .446);
      quad(f(...s,a), f(...t,a), f(...b,a), f(...c,a), m.trim);
      quad(f(...s,.008), f(...t,.008), f(...t,a), f(...s,a), m.reveal);
      quad(f(...t,a), f(...t,.006), f(...b,.006), f(...b,a), m.granite);
      quad(f(...c,a), f(...c,.006), f(...s,.006), f(...s,a), m.granite);
    }
    keyStone(k, f, top, .18);
    strip(f,0,(spring+top-.037)/2,-.224,w,r+.037,m.glass);
    fan(k, f, w, spring, -.189);
  }
  for (const hand of pair) {
    relief(f, hand * (r-.043), (lo+spring)/2, z + .022, .086, spring-lo, .227, m.iron);
    if (branded) {
      relief(f, hand * (r-.134), 2.747, -.698, .063, 2.911, .168, m.brass);
      strip(f, hand * (r-.134), 2.83, -.692, .017, 2.654, m.lamp);
    }
  }
  box(f, 0, 1.404, -.51, w - .14, .223, .55, m.sash);
  strip(f, 0, 3.087, z, w-.073, 3.577, m.clear);
  // A hanging pendant, as in the 2025 windows facing both streets.
  if (branded) {
    const dy = index%3*.136, y=3.134-dy;
    const pendant: Plan=seq(13).map(j=>{
      const t=(j-6)/6;
      return [.481*t,y+.142+(1.15+dy)*Math.pow(Math.abs(t),1.741)];
    });
    stroke(f,pendant,-.742,.017,m.brass);
    oval(f,0,y,-.679,.125,.146,.021,m.gilt);
    k.g.add(new THREE.OctahedronGeometry(.079,0).scale(1,1.282,.695),m.linen,f(0,y,-.663));
    for(const h of pair) {
      const p = pendant[6+h*3];
      oval(f,p[0],p[1],-.714,.038,.038,.013,m.linen,0,7);
    }
    box(f,0,1.774,-.599,.88,.428,.324,m.sash);
    box(f,0,1.996,-.599,.91,.029,.355,m.brass);
    strip(f,0,1.767,-.429,.611,.064,m.copper);
    relief(f, 0, spring-.154, z+.014, w-.015, .303, .133, m.iron);
    relief(f, 0, 1.417, z+.014, w-.015, .309, .133, m.iron);
    ink(f, labels.bundKimberlite, .125, spring-.157, z+.027, w*.645, .145, m.gilt);
    ink(f, 'Kimberlite', 0, 1.412, z+.027, w*.618, .133, m.gilt,.263);
    const u = -.337*w;
    const diamond = (r: number): Plan => [[u,spring-.271-r],[u-.103-r,spring-.136],
      [u-.053-r,spring-.074+r],[u+.053+r,spring-.074+r],[u+.103+r,spring-.136],[u,spring-.271-r]];
    k.mould(f,diamond(-.009),diamond(.009),z+.031,0,m.gilt);
    strip(f, u, spring-.139, z+.033, .19, .013, m.gilt);
  } else {
    for (const u of [-.26,.26]) strip(f, u*w, (lo+spring)/2, z+.026, .059, spring-lo, m.iron);
    strip(f, 0, spring-.649, z+.027, w, .058, m.iron);
  }
  // The fanlight is glazed separately from the display.
  strip(f, 0, spring-.022, -.233, w, .095, m.iron);
  relief(f, 0, 1.176, .166, w+.211, .161, .257, m.trim);
  relief(f, 0, .684, .094, w-.104, .697, .117, m.granite);
  relief(f, 0, .695, .123, w-.368, .523, .048, m.plinth);
}

export function uplight(k: Kit, f: Face, x: number, y: number, z: number) {
  const { m, box } = k;
  box(f, x, y+.065, z, .058, .15, .153, m.copper);
  box(f, x, y+.172, z+.055, .297, .122, .228, m.iron);
  box(f, x, y+.237, z+.055, .253, .018, .173, m.lamp);
}

function wallLight(k: Kit, f: Face, x: number, z: number) {
  const { m, relief, box } = k;
  relief(f, x, 3.102, z+.074, .2, 1.145, .124, m.copper);
  box(f, x, 3.102, z+.151, .177, 1.019, .18, m.lamp);
  for (const y of [2.58,2.929,3.275,3.624]) box(f,x,y,z+.164,.226,.037,.218,m.copper);
}

// Tall channeled rustication, capped by the carved tablets over the piers.
function pier(k: Kit, f: Face, l: number, r: number, end: boolean, lamp: boolean) {
  const { m, strip, relief } = k;
  const x = (r+l)/2, width = r-l;
  const lampY = lamp ? 3.102 : undefined;
  relief(f, x, .532, .113, width-.01, 1.083, .138, m.plinth, lampY);
  for (const i of seq(4)) {
    const y = 1.087 + i * .927;
    relief(f, x, y+.258, .147, width-.026, .514, .174, m.granite, lampY);
    strip(f, x, y+.711, .018, width-.214, .392, m.stone, lampY);
  }
  medallion(k, f, x, .044, end);
  if (lamp) wallLight(k, f, x, .147);
  uplight(k, f, x, 6.935, .244);
}

// Each flank has independent axes. The last pier by the corner is wider.
export function stores(k: Kit, f: Face, xs: number[], left: number, right: number, river: boolean, branded: boolean) {
  const { m, infill, strip } = k;
  const slots = xs.map(x => ({ x, w: river ? 1.756 : 1.714 }));
  const span = right-left, c = (left+right)/2;
  infill(shift(f,c), span, slots.map(({x,w}) => ({x:x-c,w})), 1.255, 6.452, m.granite);
  strip(f, c, .57, 0, span, 1.37, m.plinth);
  let start = left;
  for (const [i,{x,w}] of slots.entries()) {
    pier(k, f, start, x-w/2, i===0, river && i===0 && left>0);
    showcase(k, shift(f,x), w, i, branded, !river && Math.abs(x)<7);
    start = x+w/2;
  }
  pier(k, f, start, right, true, river && right<0);
}

export function balustrade(k: Kit, f: Face, w: number, z: number) {
  const { m, box, lathe } = k;
  box(f,0,6.855,z/2-.07,w+.263,.257,z+.207,m.trim);
  box(f,0,7.017,z/2-.035,w+.112,.117,z+.119,m.granite);
  box(f,0,7.765,z,w+.157,.093,.316,m.reveal);
  box(f,0,7.816,z,w+.18,.06,.354,m.bead);
  for (const i of seq(5)) {
    const x = (i-2)*(w-.326)/4;
    box(f,x,7.377,z,i===2?.55:.298,.744,.299,m.trim);
    if (i === 4) continue;
    for (const j of [1,2,3]) {
      const p = f(x + (w-.326)*j/16,7.041,z);
      lathe(p, [[.084,0],[.046,.146],[.102,.329],[.089,.411],[.057,.489],[.063,.59],[.102,.689]], m.trim, 6);
    }
  }
  for (const hand of pair) box(f,hand*(w-.32)/2,7.784,z*.49,.299,.117,z+.034,m.trim);
}

function threshold(k: Kit, f: Face, width: number, depth: number, projected: number, y: number) {
  const { box, quad, m }=k;
  box(f,0,y-.063,projected-depth/2,width,.126,depth,m.granite);
  const n=Math.round(width/.553), back=projected-depth;
  for (const i of seq(n-1)) {
    const x=width*((i+1)/n-.5);
    quad(f(x-.003,y+.002,projected),f(x+.003,y+.002,projected),
      f(x+.003,y+.002,back),f(x-.003,y+.002,back),m.reveal);
  }
  for (let d=projected-.287;d>back;d-=.287) {
    quad(f(-width/2,y+.003,d+.003),f(width/2,y+.003,d+.003),
      f(width/2,y+.003,d-.003),f(-width/2,y+.003,d-.003),m.reveal);
  }
}

export function riverDoor(k: Kit, f: Face) {
  const { m, opening, arc, relief, box, ink, strip, stroke, oval, infill } = k;
  const width = 3.66, w = 2.413, top = 6.099, spring = top-w/2;
  infill(f,width,[{x:0,w}],-.112,6.452,m.granite);
  opening(f,w,.052,top,w/2,6.452,.465,m.glass,m.granite,18);
  arc(f,w,top,w/2,.023,.147,.093,.15,m.trim,18);
  arc(f,w,top,w/2,.169,.068,.135,.094,m.bead,18);
  fan(k,f,w,spring,-.347);
  relief(f,0,2.729,-.287,w-.023,.407,.196,m.iron);
  for (const y of [2.536,2.927,3.218,4.606,4.819]) relief(f,0,y,-.286,w,.08,.194,m.sash);
  for (const x of [-1.152,-.767,.767,1.152]) relief(f,x,2.47,-.274,.098,4.832,.214,m.iron);
  for (const hand of pair) {
    const u = hand * .389;
    for (const x of [u-.328,u+.328]) relief(f,x,1.301,-.244,.095,2.471,.213,m.iron);
    for (const y of [.23,.483,2.361]) relief(f,u,y,-.239,.69,.121,.152,m.iron);
    box(f, hand*.112,1.482,-.138,.039,.733,.043,m.brass);
    const x = hand*1.712;
    // Draped garlands, pendants and brackets under the river balcony.
    for (let i=0;i<3;i++) {
      const y=6.258-.076*i;
      acanthus(k,f,hand,.143+i*.023,[[.969,y,.066],[1.079,y-.151,.143],[1.355,y-.243,.126],
        [1.577,y-.171,.074],[1.712,y-.021,.091]]);
      relief(f,x+hand*.081*(i-1),5.704,.132+i*.026,.061,1.119,.181+i*.026,m.trim);
    }
    oval(f,x,6.201,.221,.103,.103,.052,m.trim,.135);
    for (const i of seq(5)) for (const j of seq(3-Math.floor(i/2))) {
      const offset=(j-1+Math.floor(i/2)/2)*.092;
      k.g.add(new THREE.IcosahedronGeometry(.068-i*.004),m.trim,f(x+offset,5.234-i*.088,.164+.036*j));
    }
    relief(f,hand*1.31,6.498,.39,.266,.224,.473,m.trim);
    relief(f,hand*1.31,6.661,.531,.371,.169,.594,m.bead);
    for(const d of [.091,.193]) {
      stroke(f,[[hand*(1.31-d),6.458],[hand*1.31,6.292],[hand*(1.31+d),6.458]],.268+d*.091,.037,m.bead);
    }
  }
  strip(f,0,3.91,-.417,1.38,1.285,m.shop);
  ink(f,labels.bundKimberlite,0,3.947,-.404,1.107,.153,m.gilt);
  ink(f,labels.bundKimberliteEn,0,3.78,-.403,1.206,.076,m.gilt);
  threshold(k,f,2.672,1.331,.523,.051);
  keyStone(k,f,top,.34,1.315);
  balustrade(k,f,4.416,.617);
}

// The recess is a shell of tapering stone panels with a semicircular
// fanlight at the narrow end. The paired columns remain free of the doors.
export function cornerDoor(k: Kit, f: Face, w: number) {
  const { g, m, opening, infill, arc, strip, relief, quad, lathe, box, stroke, oval, ink } = k;
  const radius = 2.083, spring = 4.406, top = spring + radius;
  infill(f,w,[{x:0,w:radius*2}],-.13,6.81,m.granite);
  opening(f,radius*2,.045,top,radius,6.81,1.372,undefined,m.reveal,24,false);
  for (const [off,b,d,z] of [[-.019,.159,.537,.48],[.136,.052,.605,.576],[.203,.047,.499,.448]]) {
    arc(f,radius*2,top,radius,off,b,z,d,m.trim,24);
  }
  const pos = (t: number, r: number, z: number) => f(r*Math.sin((t-.5)*Math.PI),spring+r*Math.cos((t-.5)*Math.PI),z);
  for (const i of seq(24)) {
    const a=i/24,b=(i+1)/24;
    quad(pos(a, radius,.465),pos(a, radius,-.412),pos(b,radius,-.412),pos(b,radius,.465),m.granite);
    quad(pos(a,.961,-1.059),pos(b,.961,-1.059),pos(b,radius,-.412),pos(a,radius,-.412),m.granite);
    if (i%3===0 && i!==0) {
      quad(pos(a-.003,.961,-1.054),pos(a+.003,.961,-1.054),
        pos(a+.003,radius-.016,-.411),pos(a-.003,radius-.016,-.411),m.reveal);
    }
    if (i%3===1) {
      quad(pos(a,radius-.042,-.344),pos(b,radius-.042,-.344),pos(b,radius-.042,.287),pos(a,radius-.042,.287),m.reveal);
      quad(pos(a+.005,radius-.073,-.277),pos(b-.005,radius-.073,-.277),
        pos(b-.005,radius-.073,.216),pos(a+.005,radius-.073,.216),m.granite);
    }
  }
  const head = shift(f, 0, -1.052);
  const half = new THREE.CircleGeometry(.983,20,0,Math.PI);
  const dir = f(1,0), org = f(0,0);
  g.add(half.rotateY(-Math.atan2(dir[2]-org[2],dir[0]-org[0])),m.sky,head(0,spring));
  arc(head,1.87,spring+.935,.935,-.079,.091,.113,.095,m.iron,20);
  arc(head,1.87,spring+.935,.935,-.214,.031,.118,.042,m.iron,20);
  oval(head,0,spring+.326,.107,.139,.139,.037,m.iron);
  oval(head,0,spring+.326,.108,.223,.223,.037,m.iron);
  for (const h of pair) strip(head,.057*h,spring+.708,.12,.025,.346,m.iron);
  strip(head,0,spring+.137,.093,1.836,.048,m.iron);
  relief(f,0,4.222,.436,3.607,.144,1.855,m.bead);
  relief(f,0,4.106,.347,3.445,.082,1.706,m.reveal);
  relief(f,0,3.834,.271,3.317,.492,1.692,m.granite);
  relief(f,0,4.302,.331,2.226,.054,1.334,m.trim);
  for(const x of [-1.443,-.942,.942,1.443]) relief(f,x,3.654,.312,.273,.127,.219,m.trim);
  strip(f,0,3.662,.288,1.568,.028,m.reveal);
  strip(f,0,4.351,-.929,1.966,.137,m.iron);
  relief(f,0,3.584,.359,3.416,.119,1.716,m.trim);
  strip(f,0,2.227,-1.359,2*radius,4.364,m.shade);
  relief(f,0,1.781,-.692,2.032,3.451,.749,m.iron);
  strip(f,0,3.099,-.67,1.619,.454,m.shade);
  ink(f,labels.bundKimberlite,0,3.187,-.657,1.134,.125,m.brass);
  ink(f,labels.bundKimberliteEn,0,3.016,-.656,1.258,.077,m.brass);
  for (const y of [2.732,2.832,3.349]) relief(f,0,y,-.637,1.878,.044,.096,m.sash);
  for (const h of pair) {
    const x = h * 1.321;
    for (const i of seq(7)) {
      const y=.363+i*.623;
      relief(f,h*1.867,y,-.155,.504,.61,1.234,i%2?m.granite:m.stone);
      relief(f,h*1.363,y,-.82,.629,.591,.567,m.granite);
    }
    lathe(f(x,0,.004),[[.307,.04],[.323,.117],[.298,.176],[.261,.2],[.282,.274],
      [.246,.329],[.232,1.422],[.208,3.312],[.232,3.384],[.269,3.415],[.281,3.514]],m.shaft,18);
    box(f,x,3.507,.008,.603,.114,.593,m.bead);
    const b = h*.464;
    relief(f,b,1.542,-.649,.682,1.69,.079,m.glass);
    for(const u of [b-.381,b+.381]) relief(f,u,1.461,-.589,.076,2.176,.119,m.sash);
    strip(f,b,1.551,-.611,.679,1.694,m.clear);
    for(const y of [.237,.499,2.557]) relief(f,b,y,-.624,.787,.106,.102,m.sash);
    for(const y of [.144,.644,2.375]) relief(f,b,y,-.602,.713,.044,.098,m.copper);
    strip(f,b,.163,-.592,.16,.044,m.brass);
    box(f,h*.109,1.564,-.556,.033,.784,.049,m.copper);
    for(const i of seq(7)) {
      relief(f,h*(radius+w/2)/2,.363+i*.623,i%2?.036:.018,w/2-radius-.013,.61,.094,m.granite);
    }
    relief(f,h*(radius+.067),4.315,.517,.423,.15,.633,m.trim);
    volute(k,f,h*(radius+.054),3.918,.344,.242,h);
    stroke(f,[[h*radius,4.259],[h*2.105,3.868],[h*2.143,3.645]],.482,.117,m.trim);
    const x2 = h * 2.971;
    fruit(k,f,x2,6.143,.024,1.181);
    relief(f,x2,2.094,.113,.98,1.736,.167,m.trim);
    relief(f,x2,2.125,.173,.83,1.492,.102,m.granite);
    relief(f,x2,3.019,.172,1.091,.153,.089,m.trim);
    relief(f,x2,1.874,.22,.641,.484,.06,h<0?m.linen:m.copper);
    for(const side of pair) {
      for(const y of [1.672,2.083]) strip(f,x2+side*.283,y,.241,.021,.02,m.sash);
    }
    relief(f,x2,2.887,.217,.18,.218,.17,m.trim);
    oval(f,x2,2.796,.221,.051,.053,.046,m.trim,.092,10);
    if(h<0) {
      ink(f,labels.bundUnion,x2,1.981,.234,.399,.069,m.sash);
      strip(f,x2,1.923,.234,.521,.009,m.copper);
      relief(f,x2,3.584,.12,.427,.281,.172,m.brass);
      ink(f,'3',x2,3.626,.135,.094,.114,m.iron);
      ink(f,labels.bundZhongshan,x2,3.505,.135,.338,.062,m.iron);
    }
    uplight(k,f,x2,6.957,.218);
  }
  // The heavy stone shell has recessed blocks and a rolled corbel on its
  // underside. No upright wedge projects above the outer archivolt.
  for (const t of [.088,.298,.702,.912]) {
    const stone=(x:number,r:number,v:number)=>pos(t+x,radius-r,v);
    quad(stone(-.044,.114,.052),stone(-.036,.121,-.347),
      stone(.036,.121,-.347),stone(.044,.114,.052),m.trim);
    quad(stone(-.044,0,.052),stone(-.044,.114,.052),stone(.044,.114,.052),stone(.044,0,.052),m.granite);
    for(const s of pair) {
      const x=s*.044, v=s*.036;
      const edges=[stone(x,0,.052),stone(v,0,-.347),stone(v,.121,-.347),stone(x,.114,.052)];
      const [a,b,c,d]=s>0?edges.reverse():edges;
      quad(a,b,c,d,m.trim);
    }
  }
  relief(f,0,top-.224,.17,.473,.487,.728,m.trim);
  for(const j of [-2,-1,0,1,2]) {
    const r=j%2?.123:.141;
    g.add(new THREE.CylinderGeometry(r,r,.084,12).rotateZ(Math.PI/2)
      .rotateY(-Math.atan2(dir[2]-org[2],dir[0]-org[0])),j%2?m.granite:m.trim,f(j*.084,top-.463,-.133));
  }
  relief(f,0,top-.095,.223,.521,.111,.792,m.bead);
  threshold(k,f,4.238,2.302,.775,.054);
  balustrade(k,f,4.694,.62);
}

// Section through a carved acanthus leaf. Individual changes of width
// follow the two tiers of curling foliage around the plain central shield.
function acanthus(k: Kit, f: Face, hand: number, z: number, path: [number,number,number][]) {
  const spline=new THREE.CatmullRomCurve3(path.map(v=>new THREE.Vector3(...v)));
  const samples=spline.getPoints((path.length-1)*2);
  const ribs=samples.map(({x,y,z:w},i) => {
    const p=samples[Math.max(0,i-1)], q=samples[Math.min(i+1,samples.length-1)];
    const dx=hand*(q.x-p.x), dy=q.y-p.y, scale=w/Math.hypot(dx,dy);
    return [[-.5,0],[-.24,.43],[.083,.57],[.5,.11]].map(([u,d]) =>
      f(hand*x-dy*scale*u,y+dx*scale*u,z+w*d));
  });
  for(let i=1;i<ribs.length;i++) {
    const a=ribs[i-1], b=ribs[i];
    for(let j=0;j<3;j++) k.quad(a[j],b[j],b[j+1],a[j+1],j===1?k.m.bead:k.m.trim);
  }
}

function portalPediment(k: Kit, f: Face) {
  const { m,section,relief,oval } = k;
  const base = 6.492, top = 8.091, span = 2.959;
  section(f,[[-span,base],[span,base],[0,top]],.524,1.017,m.granite);
  section(f,[[-1.632,5.619],[-1.448,5.619],[-1.213,5.872],[-.876,5.953],[0,5.832],
    [.876,5.953],[1.213,5.872],[1.448,5.619],[1.632,5.619],[1.921,base],[-1.921,base]],.486,.897,m.granite);
  section(f,[[-2.306,base+.035],[2.306,base+.035],[0,top-.332]],.553,.196,m.reveal);
  const shield: Plan=[[-.298,6.091],[.298,6.091],[.347,6.355],[.438,6.39],[.415,6.621],
    [.506,6.681],[.473,6.91],[.535,7.123],[0,7.181],[-.535,7.123],[-.473,6.91],
    [-.506,6.681],[-.415,6.621],[-.438,6.39],[-.347,6.355]];
  section(f,shield,.716,.311,m.trim);
  for (const [w,dy,half,z,d,mat] of [[span,.084,.102,.936,.536,m.bead],
    [span*.966,-.046,.075,.863,.415,m.trim]] as const) {
    const lower=dy-half, upper=dy+half;
    section(f,[[-w,base+lower],[0,top+lower],[w,base+lower],[w,base+upper],
      [0,top+upper],[-w,base+upper]],z,d,mat);
  }
  for (const hand of pair) {
    const a = hand * span;
    relief(f,hand*2.306,base+.006,.909,1.342,.142,.894,m.bead);
    for (const i of seq(16)) {
      const t = (i + .6) / 17;
      relief(f,a*t,top-.179-(top-base)*t,.822,.081,.126,.179,m.trim);
    }
    // Scrolls of parchment turning away from each shoulder.
    for(const [x,y] of [[.426,6.514],[.516,6.844]]) {
      acanthus(k,f,hand,.709,[[x-.035,y+.148,.183],[x,y+.092,.212],[x+.013,y-.043,.179],
        [x+.024,y-.143,.218],[x+.065,y-.159,.103]]);
      oval(f,x*hand,y-.127,.806,.071,.032,.021,m.reveal,0,9);
    }
    acanthus(k,f,hand,.718,[[.044,7.167,.081],[.155,7.437,.134],[.218,7.442,.137],
      [.249,7.287,.145],[.365,7.195,.121],[.487,7.201,.043],[.491,7.248,.026]]);
    // Outer stepped leaves falling from the apex towards the capitals.
    for (const i of seq(3)) {
      const x=.863+i*.179,y=6.364-i*.257;
      acanthus(k,f,hand,.607+i*.018,[[x-.059,y+.099,.244],[x+.097,y+.016,.391],
        [x+.17,y-.157,.303],[x+.29,y-.177,.164]]);
      const u=.519+.183*i,h=6.96-.115*i;
      acanthus(k,f,hand,.638,[[u,h,.13],[u+.177,h-.201,.174],[u+.333,h-.241,.123],
        [u+.476,h-.223,.098],[u+.542,h-.149,.054],[u+.511,h-.095,.023]]);
    }
    acanthus(k,f,hand,.693,[[.582,6.707,.188],[.761,6.503,.235],[.935,6.485,.204],
      [1.213,6.362,.167],[1.414,6.149,.064]]);
    // Tightly folded leaves spring from the keystone, then fan out.
    acanthus(k,f,hand,.754,[[.163,5.953,.126],[.347,6.03,.174],[.348,6.172,.169],
      [.265,6.289,.158],[.154,6.314,.131],[.115,6.235,.078],[.191,6.17,.056],[.219,6.226,.023]]);
    for(const i of seq(3)) {
      const u=.252+.154*i,h=6.066-.097*i;
      acanthus(k,f,hand,.698+i*.021,[[u,h+.206,.051],[u+.179,h+.015,.15],[u+.319,h-.042,.139],
        [u+.428,h-.039,.098],[u+.475,h+.037,.073],[u+.459,h+.099,.038],[u+.394,h+.079,.025]]);
    }
    acanthus(k,f,hand,.737,[[.32,6.126,.036],[.449,6.026,.061],[.682,5.912,.074],
      [.788,5.761,.116],[.841,5.732,.033]]);
  }
}

export function mainDoor(k: Kit, f: Face, font: Font) {
  const { g,m,opening,arc,lathe,relief,box,strip,ink,oval,stroke } = k;
  const width = 2.866, spring = 4.049, top = spring + width / 2;
  opening(f,width,.063,top,width/2,6.452,1.598,undefined,m.trim,20);
  strip(f,0,(.063+spring)/2,-1.598,width,spring-.063,m.shop);
  strip(f,0,(spring+top-.02)/2,-1.575,width,width/2+.02,m.brass);
  for(const x of [-.875,.875]) box(f,x,spring+1.087,-1.14,.125,.049,.188,m.lamp);
  for (const [i,v] of [[0,.146],[.097,.227],[.315,.302],[.4,.359]]) {
    arc(f,width,top,width/2,i,i===.097?.219:.091,v,v+.039,m.trim,20);
  }
  for (const s of pair) {
    const x = s*2.086;
    // Return the walls around the two narrow side lights. Their bronze
    // grilles sit behind the columns and in front of the amber glass.
    const side = shift(f,s*2.4935);
    strip(f,s*(1+width/4),3.184,0,2-width/2,6.536,m.granite);
    opening(side,.987,.053,3.65,0,6.452,.453,m.shop,m.granite);
    for (const u of [2.437,2.934]) relief(f,s*u,1.86,-.253,.066,3.774,.221,m.iron);
    for (const y of [.93,2.19,3.411]) {
      oval(f,s*2.68,y,y===2.19?-.245:-.252,.231,.643,.023,m.iron,0,14);
      stroke(f,[[s*2.452,y-.294],[s*2.917,y+.308]],-.237,.023,m.iron);
    }
    const base = s*3.699;
    strip(f,base,3.167,0,1.424,6.57,m.granite,3.102);
    relief(f,base,.477,.369,1.387,1.063,.446,m.plinth,3.102);
    for(const i of seq(4)) {
      relief(f,base,1.21+i*.918,.351,1.362,.473,.431,m.granite,3.102);
    }
    relief(f,base,5.485,.422,1.363,2.252,.469,m.granite);
    relief(f,base,5.521,.505,.903,1.615,.129,m.trim);
    relief(f,base,5.576,.563,.738,1.53,.089,m.granite);
    oval(f,base,5.945,.623,.212,.212,.059,m.bead,.096);
    relief(f,base,6.426,.679,1.71,.179,.49,m.trim);
    relief(f,base,6.642,.767,1.826,.266,.593,m.granite);
    relief(f,base,6.825,.837,1.897,.116,.633,m.bead);
    fruit(k,f,base,7.514,.699,.833);
    wallLight(k, f, base, .357);
    lathe(f(x,0,.303),[[.403,.04],[.423,.122],[.367,.155],[.373,.214],[.326,.269],
      [.371,.302],[.304,.397],[.29,3.19],[.261,5.169],[.297,5.303],[.331,5.375]],m.shaft,20);
    for (let i=0;i<5;i++) {
      box(f,x,.744+i*.839,.318,.696,.431,.684,m.granite);
    }
    for (const h of pair) volute(k,f,x+h*.316,5.344,.607,.123,h);
    for (const [y,w,d] of [[5.467,.741,.12],[5.585,.811,.1],[5.873,.834,.471],[6.09,1.043,.109],[6.208,1.215,.114]]) {
      box(f,x,y,.286,w,d,w*.872,m.trim);
    }
    relief(f,x,2.424,.692,.553,.334,.061,m.brass);
    if (s < 0) {
      oval(f,x,2.427,.708,.104,.104,.023,m.sash);
      ink(f,'3',x,2.427,.717,.08,.101,m.sash);
    } else {
      ink(f,labels.bundThree,x,2.472,.705,.41,.114,m.sash);
      ink(f,labels.bundThreeEn,x,2.353,.706,.463,.048,m.sash);
    }
    uplight(k,f,base,6.902,.653);
    // Tapered dark planters flank the door in non-festival photographs.
    const planterX = s * 2.707;
    box(f,planterX,.42,.519,.491,.819,.524,m.iron);
    box(f,planterX,.837,.519,.56,.079,.567,m.sash);
    for (const i of seq(6)) {
      const t=i/5, angle=t*4.37;
      g.add(new THREE.IcosahedronGeometry(.219-.117*t,0).scale(1,1.63,1),
        m.leaves,f(planterX+.06*(1-t)*Math.sin(angle),1.02+t*.992,.502+.057*(1-t)*Math.cos(angle)));
    }
    for (const j of seq(138)) {
      const t=j/138, angle=2.39996*j+s, u=Math.sin(angle), v=Math.cos(angle);
      const y=.898+1.103*t+.073*Math.cos(j*2.617);
      const r=(.291+.045*Math.sin(13*j))*(1-.798*t*t);
      const shoot=(a:number,b:number,h:number)=>f(planterX+a*u+b*v,y+h,.511+a*v-b*u);
      k.quad(shoot(r*.262,0,-.081),shoot(r,.037,.074),
        shoot(r*1.021,.026*Math.cos(j),.21+.064*Math.sin(j*.324)),shoot(r*.869,-.057,.047),m.leaves);
    }
  }
  // Brass doors behind a canopy with two separate edges and a raised numeral.
  threshold(k,f,5.754,2.401,.866,.062);
  // A shallow illuminated vestibule is visible through the outer doors.
  // The inner screen terminates at the darker lift-lobby threshold.
  strip(f,0,1.353,-1.557,1.755,2.57,m.sash);
  strip(f,0,1.266,-1.543,1.541,2.398,m.shade);
  strip(f,0,1.253,-1.52,1.412,2.349,m.glass);
  relief(f,0,2.593,-1.471,2.117,.153,.119,m.timber);
  relief(f,0,2.771,-1.453,2.189,.116,.146,m.copper);
  for (const h of pair) {
    relief(f,h*.848,1.296,-1.394,.166,2.474,.216,m.timber);
    relief(f,h*1.122,1.53,-1.368,.145,3.009,.238,m.brass);
    strip(f,h*1.093,1.751,-1.351,.054,1.671,m.lamp);
    box(f,h*.642,3.27,-1.344,.334,.051,.242,m.lamp);
  }
  strip(f,0,1.837,-.624,2.844,3.564,m.clear);
  for (const x of [-1.372,-.929,-.447,0,.447,.929,1.372]) {
    const post=Math.abs(x)===.929;
    relief(f,x,1.821,post?-.479:-.59,post?.182:x===0?.094:.046,3.551,post?.187:.089,m.brass);
    if (post) strip(f,x+.076*Math.sign(x),1.821,-.473,.019,3.529,m.copper);
  }
  for (const y of [.611,1.167,1.723,2.279,2.835,3.391]) relief(f,0,y,-.608,2.847,.042,.091,m.brass);
  for(const s of pair) {
    box(f,s*.091,1.273,-.477,.037,.525,.047,m.brass);
    box(f,s*.437,1.25,-.512,.762,.056,.044,m.brass);
  }
  relief(f,0,.198,-.543,2.819,.283,.159,m.copper);
  strip(f,0,.33,-.532,2.792,.028,m.brass);
  relief(f,0,3.773,.799,2.564,.438,1.426,m.copper);
  for(const y of [3.568,3.982]) box(f,0,y,.128,2.669,.119,1.608,m.brass);
  strip(f,0,3.779,.805,2.547,.331,m.sky);
  strip(f,0,3.779,.809,2.541,.322,m.clear);
  for(const x of [-1.129,1.129]) {
    for (const z of [-.39,.123,.633]) {
      g.add(new THREE.CircleGeometry(.076,10).rotateX(Math.PI/2),m.lamp,f(x,3.502,z));
    }
  }
  for(const x of [-.937,-.314,.314,.937]) box(f,x,3.501,.096,.047,.041,1.49,m.copper);
  for(const z of [-.619,-.122,.375,.862]) box(f,0,3.5,z,1.893,.044,.056,m.copper);
  wordmark(g,f,font,'3',[0,3.788,.819],.308,.258,m.gilt,{depth:.049,weight:0});
  arc(f,width,top,width/2,-.137,.061,-.571,.064,m.brass,20);
  strip(f,0,4.688,-.567,.057,1.296,m.copper);
  for(const dy of [.35,.795]) strip(f,0,spring+dy,-.559,2*Math.sqrt(1.313**2-dy**2),.044,m.copper);
  for (const s of pair) stroke(f,[[s*.977,spring],[s*.977,spring+.693],[s*1.072,spring+.773]],-.55,.037,m.copper);
  portalPediment(k,shift(f,0,.343));
  keyStone(k,f,top-.12,1.122,1.391);
}
