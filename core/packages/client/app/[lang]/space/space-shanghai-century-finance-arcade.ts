import { ExtrudeGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { front, length, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { tree } from './space-shanghai-planting';
import {
  back, bow, grade, hall, pair, soffit, south, span, type CenturyKit,
} from './space-shanghai-century-finance-kit';

const doorZ = 9.76, topStep = 16.6;
const apron = (x: number): Point => [x, bow(x)-.074];

function steps(k: CenturyKit) {
  const { m, slab, box } = k;
  const threshold: Plan = [[0,back], [span,back], apron(span), apron(51), apron(46),
    apron(41), apron(36.2), [36.2,topStep], [23.8,topStep], apron(23.8), apron(19), apron(14),
    apron(9), apron(4), apron(0)];
  slab(m.marble, threshold, hall, .609);
  for (let i = 0; i < 2; i++) {
    const y = hall-.16*(i+1), z = topStep+.452*i;
    box(m.square, 30, (grade+y)/2-.017, z+.226, 12.398, y-grade+.034, .452);
    box(m.stone, 30, y+.005, z+.403, 12.24, .011, .052);
  }
  for (const x of [24.208, 35.792]) {
    m.alloy.strut([x,hall+.93,15.86], [x,hall+.93,16.29], .068, 8);
    m.alloy.strut([x,hall+.93,16.29], [x,grade+.93,17.651], .068, 8);
    for (const [y,z] of [[hall,16.13],[grade,17.649]]) m.alloy.strut([x,y,z], [x,y+.924,z], .056, 8);
  }
  // Continuous wheelchair approach alongside the east cheek of the steps.
  const a = 36.19, b = 38.38, lo = 19.571, hi = 13.257;
  m.square.quad([a,hall,hi], [a,grade+.013,lo], [b,grade+.013,lo], [b,hall,hi]);
  for (const x of [a,b]) {
    const y = x === a ? 16.734 : 13.77;
    m.blade.quad([x,hall,hi], [x,grade,hi], [x,grade,lo], [x,grade+.013,lo]);
    m.steel.strut([x,hall+.905-(y-hi)*.074,y], [x,grade+.911,lo], .065, 8);
    for (const z of [y, lo-.095]) {
      const h = hall - (z-hi)*.074;
      m.steel.strut([x,h-.047,z], [x,h+.892,z], .046, 8);
    }
  }
  box(m.stone, 30, hall+.006, topStep-.047, 12.257, .012, .069);
  for (const side of pair) {
    box(m.stone, 30+side*1.959, hall+.006, 13.389, .093, .012, 6.252);
    box(m.bronze, 30+side*2.071, hall+.008, 13.389, .053, .016, 6.252);
  }
}

function curtain(k: CenturyKit) {
  const { m, band, box, tile } = k;
  const glassAt = (x: number): Point => [x, bow(x)-3.55];
  const frontage: Plan = [[span,13.841], glassAt(51), glassAt(46), glassAt(41), [35.85,doorZ],
    [24.15,doorZ], glassAt(19), glassAt(14), glassAt(9), glassAt(4), glassAt(1.13),
    [1.13,0], [1.13,-7.44]];
  for (let i = 0; i < frontage.length-1; i++) {
    const a = frontage[i], b = frontage[i+1], f = front(a,b), w = length(a,b);
    const n = Math.max(2, Math.round(w/1.57));
    if (i === 4) band(m.clear, f, -w/2, w/2, hall+3.59, soffit);
    else {
      band(m.clear, f, -w/2, w/2, hall, soffit);
      tile(m.stone, f, 0, hall+.146, .009, w+.02, .292, .284);
    }
    for (let j = 0; j < n; j++) {
      const u = w*(j/n-.5);
      m.seal.strut(f(u,i===4 ? hall+3.59 : hall,-.043), f(u,soffit,-.043), .115);
      m.steel.strut(f(u,i===4 ? hall+3.59 : hall,.038), f(u,soffit,.038), .068);
    }
    for (let j = i===4 ? 3 : 1; j < 6; j++) {
      const y = hall + j*(soffit-hall)/6;
      m.alloy.strut(f(-w/2,y,.01), f(w/2,y,.01), .146, 4, .112);
      m.seal.strut(f(-w/2,y+.118,-.019), f(w/2,y+.118,-.019), .108, 4, .047);
    }
  }
  // The visible leaves are parked behind the fixed panes. No hidden
  // sheet spans the 3.52 m clear opening, including below the transom.
  const transom = hall + 3.48;
  for (const s of pair) {
    const a = 30 + 1.76*s, b = 30 + 5.85*s;
    band(m.clear, south, Math.min(a,b), Math.max(a,b), hall, transom, doorZ);
    band(m.clear, south, 30+2.796*s-.936, 30+2.796*s+.936, hall+.102, transom-.104, doorZ-.252);
    for (const x of [a,b,30+3.84*s]) {
      box(m.alloy, x, hall+1.756, doorZ, .139, 3.521, .215);
    }
    box(m.steel, a+.115*s, hall+1.721, doorZ-.243, .072, 3.36, .104);
    box(m.stone, 30+3.805*s, hall+.082, doorZ, 4.098, .164, .178);
    box(m.vermilion, 30+3.805*s, hall+1.302, doorZ+.021, 4.097, .072, .04);
    box(m.alloy, a+.302*s, hall+1.372, doorZ-.102, .041, .87, .042);
    for (const y of [hall+.981, hall+1.764]) box(m.alloy, a+.302*s, y, doorZ-.188, .039, .039, .182);
  }
  box(m.seal, 30, transom-.067, doorZ, 11.74, .352, .407);
  box(m.night, 30, transom-.26, doorZ+.183, 4.938, .038, .063);
  box(m.alabaster, 30, transom+.488, doorZ+.137, 11.755, 1.019, .315);
  k.seal(south, 28.149, transom+.47, doorZ+.309, .312);
  k.print(m.seal, south, '中国工商银行', [30.421,transom+.468,doorZ+.308], 3.376, .471, .057);
}

const columnZ = (x: number) => bow(x)-1.073;
const postXs = pair.map(s => 30+s*2.64);

function columns(k: CenturyKit) {
  const { m, cylinder, box } = k;
  for (const x of [.92,5.448,9.976,14.504,19.032,23.56,...postXs,36.44,41,45.56,50.12,54.68]) {
    const z = columnZ(x);
    cylinder(m.alloy, x, (hall+soffit)/2, z, .597, soffit-hall, 16);
    cylinder(m.stone, x, hall+.126, z, .648, .253, 16);
    for (let i = 1; i < 7; i++) {
      const y = hall+i*(soffit-hall)/7;
      m.seal.strut([x,y-.018,z], [x,y+.018,z], 1.213, 16);
    }
    cylinder(m.steel, x, soffit-.252, z, .739, .497, 16, .606);
    if (x < 24 || x > 36) {
      for (const s of pair) {
        const u = x + s*(x < 2 || x > 54 ? .81 : 1.411);
        m.alloy.strut([x,soffit-2.061,z], [u,soffit,bow(u)-1.183], .338, 8);
      }
    }
    box(m.lamp, x, soffit-.08, z-1.539, .294, .203, .292);
  }
}

// The Pudong Avenue colonnade sets the span. Section depths and the
// flashings where the round posts pierce the entrance hood are estimates.
function canopy(k: CenturyKit) {
  const { g, m, cylinder } = k;
  const top = 5.749, pitch = 1.15, left = 30-5*pitch, right = 30+5*pitch;
  const rear = 9.74, lip = 16.41;
  const posts = postXs.map((x): Point => [x,columnZ(x)]);
  const points: Plan = [[left,rear],[right,rear],[right,lip],[left,lip]];
  const holes = posts.map(([x,z]) => Array.from({ length:16 }, (_,i): Point => {
    const a = i*Math.PI/8;
    return [x+.664*Math.cos(a),z+.664*Math.sin(a)];
  }));
  const glass = new ShapeGeometry(shanghaiShape({ points, holes })).rotateX(-Math.PI/2);
  g.add(glass, m.canopy.material, [0,top,0]);
  for (const [x,z] of posts) {
    cylinder(m.seal, x, top-.113, z, .69, .318, 16);
    cylinder(m.steel, x, top+.048, z, .61, .072, 16, .723);
    cylinder(m.alloy, x, top-.33, z, .742, .184, 16, .619);
    const s = Math.sign(x-30);
    for (const d of [pitch,4*pitch]) {
      const u = 30+s*d;
      m.steel.strut([x,8.861,z+.428], [u,top+.049,16.247], .064, 8);
      cylinder(m.seal, u, top+.068, 16.247, .114, .147, 8);
    }
  }

  // Stop both sets of members inside the collars, clear of the post skin.
  function spans(axis: 0 | 1, offset: number, start: number, end: number, draw: (a: number, b: number) => void) {
    for (const post of posts) {
      const delta = offset-post[1-axis];
      if (Math.abs(delta) >= .65) continue;
      const run = Math.sqrt(.65**2-delta**2);
      draw(start, post[axis]-run);
      start = post[axis]+run;
    }
    draw(start, end);
  }
  // Slim tapered webs between the glazing gaskets and the bright lower
  // flanges. Leave the transverse lamp channels visible from the steps.
  const underside = (z: number) => top-.247+.023*(z-rear);
  for (const x of [left,right]) {
    m.alloy.strut([x,top-.144,rear], [x,top-.144,lip], .131, 4, .345);
  }
  for (let i = 1; i < 10; i++) {
    const x = left+i*pitch;
    spans(1,x,rear,lip,(a,b) => {
      m.seal.strut([x,top-.008,a], [x,top-.008,b], .105, 4, .051);
      m.blade.quad([x,top-.026,a],[x,underside(a),a],[x,underside(b),b],[x,top-.026,b]);
      m.steel.strut([x,underside(a),a], [x,underside(b),b], .133, 4, .035);
    });
  }
  for (let i = 0; i < 5; i++) {
    const z = rear+i*(lip-rear)/5;
    spans(0,z,left,right,(a,b) => {
      m.alloy.strut([a,top-.155,z], [b,top-.155,z], .085, 4, .294);
      m.steel.strut([a,top-.299,z], [b,top-.299,z], .185, 4, .037);
    });
    if (i===1 || i===4) {
      m.seal.strut([24.9,top-.337,z], [35.1,top-.337,z], .16, 4, .056);
      m.lamp.strut([25,top-.359,z], [35,top-.359,z], .086, 4, .034);
    }
  }

  // Fold the metal nosing back around the continuous recessed light.
  // The two end panels overhang the outer rafters.
  const profile: Plan = [[0,.1],[.237,.1],[.302,.035],[.302,-.099],[.164,-.099],
    [.164,-.224],[.28,-.224],[.28,-.287],[.159,-.366],[0,-.366]];
  const section = new Shape(profile.map(([z,y]) => new Vector2(-z,y)));
  for (let i = 0; i < 10; i++) {
    const a = left+i*pitch+(i===0 ? -.45 : .012);
    const b = left+(i+1)*pitch+(i===9 ? .45 : -.012);
    const cap = new ExtrudeGeometry(section, { depth:b-a, bevelEnabled:false });
    g.add(cap.rotateY(Math.PI/2), m.alloy.material, [a,top,lip]);
  }
  m.seal.strut([left-.424,top-.128,lip+.055], [right+.424,top-.128,lip+.055], .15, 4, .392);
  m.seal.strut([left-.424,top-.162,lip+.157], [right+.424,top-.162,lip+.157], .064, 4, .13);
  m.night.strut([left-.378,top-.162,lip+.216], [right+.378,top-.162,lip+.216], .06, 4, .061);
}

function gardens(k: CenturyKit) {
  const { m, g, box, cylinder, slab, fronds } = k;
  // Stay within the service lanes and cut back from the southern footway.
  slab(m.square, [[-6.34,-31.38], [86.89,-31.38], [88.28,-2.1], [87.98,16.82], [84.53,21.24],
    [17.73,21.24], [2.4,23.52], [-6.34,23.52]], grade, .192);
  for (const [x,z,w,d] of [[12.245,19.747,5.72,1.55], [47.528,19.018,15.67,2.45],
    [69.685,19.216,25.16,2.283], [-3.78,-3.26,3.24,48.272], [85.678,-6.142,3.17,42.91]]) {
    box(m.stone, x, grade+.191, z, w, .394, d);
    box(m.green, x, grade+.559, z, w-.196, .384, d-.196);
    const count = Math.ceil(Math.max(w,d)/1.036);
    for (let i = 0; i < count; i++) {
      const t = (i+.5)/count-.5;
      fronds(x + (w > d ? t*w : .76*Math.sin(i)), grade+.743,
        z + (d > w ? t*d : .513*Math.sin(i)), .69+.31*Math.sin(i*1.45), 6);
    }
  }
  for (const [x,z,h,r] of [[-3.82,-23,7.67,2.44], [-3.78,-9.14,9.8,2.801], [-3.82,13.78,6.8,2.367],
    [85.617,-20.34,7.95,2.37], [85.706,-4.114,8.79,2.43], [85.749,12.54,7.7,2.265],
    [61.49,19.52,6.57,1.8], [78.42,19.248,5.881,1.92]]) {
    tree(g, [x,grade+.558,z], h, r, m.walnut.material, m.leaves.material);
  }
  for (const x of [2.49,5.59,8.69,22.42,24.08,25.74,27.4,32.6,34.26,35.92,39.076]) {
    const z = x < 10 ? 21.348 : 20.119;
    cylinder(m.alloy, x, grade+.329, z, .119, .661, 10);
    cylinder(m.night, x, grade+.586, z, .125, .052, 10);
  }
  for (const [x,h] of [[16.48,12.42], [18,13.05], [19.52,12.42]]) {
    cylinder(m.stone, x, grade+.18, 18.824, .368, .376);
    cylinder(m.steel, x, grade+h/2, 18.824, .041, h, 10, .107);
    cylinder(m.bronze, x, grade+h+.065, 18.824, .083, .132, 10);
  }
  box(m.stone, 21.792, grade+1.208, 17.286, 1.691, 2.417, .514);
  box(m.bronze, 21.792, grade+2.427, 17.286, 1.718, .053, .548);
  k.print(m.lamp, south, '9', [21.792, grade+1.597, 17.558], .77, .884);
  k.print(m.steel, south, '浦东大道', [21.792, grade+.739, 17.558], 1.232, .218, .027);
}

export function centuryArcade(k: CenturyKit) {
  gardens(k);
  steps(k);
  curtain(k);
  columns(k);
  canopy(k);
}
