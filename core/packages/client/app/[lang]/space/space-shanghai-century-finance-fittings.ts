import { localFace, type Face } from './space-shanghai-block';
import { hall, head, office, pair, pi, south, type CenturyKit } from './space-shanghai-century-finance-kit';

export function lifts(k: CenturyKit, upper: boolean) {
  const { m, box, band, print } = k;
  const y = upper ? office : hall, z = upper ? -1.953 : -4.936;
  const top = upper ? head : hall+3.923;
  const h = top-y;
  box(m.walnut, 30, y+h/2, z-.214, 23.241, h, .428);
  box(m.stone, 30, y+.127, z+.034, 23.284, .259, .097);
  if (upper) {
    for (const x of [18.55, 41.45]) {
      box(m.walnut, x, y+h/2, (z-7.597)/2, .291, h, z+7.597);
    }
    box(m.white, 30, y+h/2, -7.208, 22.86, h, .244);
  }
  for (const x of [22.32, 27.44, 32.56, 37.68]) {
    box(m.stone, x, y+1.358, z+.14, 2.318, 2.716, .298);
    for (const s of pair) {
      box(m.alloy, x+s*.447, y+1.214, z+.326, .878, 2.409, .121);
      box(m.bronze, x+s*.956, y+1.264, z+.389, .111, 2.511, .209);
      box(m.steel, x+s*.045, y+1.212, z+.389, .038, 2.381, .016);
    }
    box(m.bronze, x, y+2.49, z+.377, 2.024, .128, .216);
    box(m.night, x, y+2.423, z+.433, 1.798, .022, .116);
    box(m.seal, x+1.374, y+1.279, z+.087, .142, .443, .18);
    for (const s of pair) {
      const v = y+1.286+s*.081;
      m.lamp.triangle([x+1.342,v-.026*s,z+.181], [x+1.406,v-.026*s,z+.181], [x+1.374,v+.028*s,z+.181]);
    }
    band(m.seal, south, x-.281, x+.281, y+2.811, y+3.103, z+.03);
  }
  for (const x of [19.386, 24.88, 30, 35.12, 40.614]) {
    box(m.bronze, x, y+h/2, z+.046, .078, h-.025, .107);
    box(m.lamp, x-.095, y+h/2, z+.032, .037, h-.227, .024);
  }
  print(m.lamp, south, upper ? '26' : '1', [29.49,y+1.714,z+.035], upper ? .557 : .24, .379, .03);
  box(m.bronze, 30, top-.043, z+.238, 23.419, .093, .538);
  box(m.lamp, 30, top-.127, z+.392, 23.288, .078, .141);
}

// A five-spoke base and bent tubular back support leave space beneath
// a workstation. The same chair is used tucked in at the long table.
export function swivel(k: CenturyKit, f: Face, h: number) {
  const { m, tile } = k;
  for (let j = 0; j < 5; j++) {
    const a = j*2*pi/5;
    m.seal.strut(f(0,h+.153), f(.331*Math.cos(a),h+.023,.331*Math.sin(a)), .054);
  }
  m.alloy.strut(f(0,h+.079), f(0,h+.429), .075);
  tile(m.leather, f, 0, h+.434, .021, .512, .089, .491);
  for (const s of pair) {
    const a = s*.216;
    m.seal.strut(f(a,h+.419,-.167), f(a,h+.858,-.291), .042);
    m.seal.strut(f(a,h+.607,-.202), f(a,h+.607,.12), .064, 4, .047);
  }
  m.leather.quad(f(.229,h+.526,-.177), f(.229,h+.971,-.301), f(-.229,h+.971,-.301), f(-.229,h+.526,-.177));
  m.leather.quad(f(-.229,h+.526,-.222), f(-.229,h+.971,-.346), f(.229,h+.971,-.346), f(.229,h+.526,-.222));
  for (const s of pair) {
    m.seal.strut(f(s*.212,h+.546,-.196), f(s*.212,h+.958,-.318), .055);
  }
  m.seal.strut(f(-.24,h+.973,-.324), f(.24,h+.973,-.324), .057);
}

export function monitor(k: CenturyKit, f: Face, surface: number, live: boolean) {
  const { m, tile, band } = k;
  tile(m.seal, f, 0, surface+.332, 0, .596, .353, .053);
  tile(m.alloy, f, 0, surface+.096, -.017, .108, .184, .059);
  tile(m.seal, f, 0, surface+.013, -.013, .231, .029, .156);
  band(live ? m.screen : m.stone, f, -.277, .277, surface+.181, surface+.489, .029);
  tile(m.seal, f, 0, surface+.016, .34, .414, .032, .147);
  for (let i = 0; i < 3; i++) {
    const d = .288+i*.045, y = surface+.033;
    for (let j = 0; j < 7; j++) {
      const x = -.184+j*.053;
      m.alloy.quad(f(x,y,d),f(x,y,d+.017),f(x+.042,y,d+.017),f(x+.042,y,d));
    }
  }
  tile(m.seal,f,.304,surface+.024,.333,.076,.046,.111);
  tile(m.alloy,f,.304,surface+.046,.31,.013,.016,.049);
  if (live) {
    band(m.steel, f, -.267, -.18, surface+.186, surface+.484, .031);
    band(m.lamp, f, -.149, .205, surface+.429, surface+.452, .032);
    for (let i = 0; i < 4; i++) {
      const u = -.142 + i*.086;
      band(m.bronze, f, u, u+.058, surface+.196, surface+.246+.043*i, .032);
    }
  }
}

function armchair(k: CenturyKit, f: Face, y: number) {
  const { m, tile } = k;
  // Eight-sided piping and three successive sections soften the leather
  // corners, keeping the stitched back and cushion distinct at eye level.
  function pad(u: number, h: number, d: number, w: number, rise: number, depth: number, rake = 0) {
    const a = w/2, b = depth/2, c = Math.min(.056, a*.46, b*.46);
    const outline = [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]];
    const at = (i: number, t: number) => {
      const [x,v] = outline[i%8];
      const inset = t === 1 ? .8*c : 0;
      return f(u+x*(1-inset/a),y+h+rise*t,d+v*(1-inset/b)-t*rake);
    };
    for (let i = 0; i < 8; i++) {
      for (const [l,r] of [[0,.828],[.828,1]]) {
        m.leather.quad(at(i,l),at(i,r),at(i+1,r),at(i+1,l));
      }
      m.leather.triangle(at(i+1,1),at(i,1),f(u,y+h+rise+.011,d-rake));
    }
  }
  tile(m.walnut, f, 0, y+.128, 0, .856, .184, .784);
  tile(m.leather, f, 0, y+.282, 0, .978, .201, .901);
  pad(0,.355,.068,.737,.137,.759);
  pad(0,.356,-.319,.928,.623,.223,.043);
  for (const s of pair) {
    pad(s*.434,.282,-.014,.161,.391,.869);
    tile(m.bronze, f, s*.434, y+.599, .428, .132, .032, .023);
    m.walnut.strut(f(s*.429,y+.67,-.35), f(s*.429,y+.67,.413), .143, 4, .049);
    for (const h of [.59,.793]) tile(m.walnut, f, s*.191, y+h, -.232, .04, .042, .044);
  }
  m.walnut.strut(f(-.405,y+.875,-.251), f(.405,y+.875,-.251), .029);
}

export function salon(k: CenturyKit, x: number, h: number, z: number, yaw = 0) {
  const { m, tile, cylinder } = k;
  const f = localFace(x,z,yaw);
  tile(m.carpet, f, 0, h+.014, 0, 5.68, .028, 4.31);
  for (const s of pair) {
    tile(m.bronze, f, 0, h+.03, s*1.99, 5.39, .009, .037);
    tile(m.bronze, f, s*2.68, h+.031, 0, .038, .011, 3.981);
    for (const d of pair) {
      const [u,,v] = f(s*1.745, h, d*.969);
      armchair(k, localFace(u, v, yaw+Math.atan2(s,-.48*d)), h+.029);
    }
  }
  for (const s of pair) tile(m.bronze, f, s*.64, h+.239, 0, .089, .427, .713);
  tile(m.stone, f, 0, h+.471, 0, 1.733, .101, .881);
  tile(m.marble, f, 0, h+.532, 0, 1.687, .037, .851);
  tile(m.walnut, f, 0, h+.579, 0, .737, .047, .421);
  for (const s of pair) {
    const [u,,v] = f(s*.217, h, 0);
    cylinder(m.white, u, h+.685, v, .073, .159, 8, .052);
    cylinder(m.walnut, u, h+.766, v, .059, .011, 8);
  }
}
