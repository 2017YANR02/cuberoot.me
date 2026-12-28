import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { localFace, panel, removeCollinearCaps, ribbon, type Face, type Plan } from './space-shanghai-block';
import { shanghaiSignLetters } from './space-shanghai-signs';
import {
  both, car, depth, east, end, far, half, near, neck, soffit, transfer, turn, type Stage,
} from './space-shanghai-magnolia-gallery-kit';

// Match the terrazzo aggregate at standing distance. Each chip is cut from
// one of the existing finish batches. None crosses a threshold or a joint.
function aggregate({ m, triangles }: Stage) {
  let seed = 6102;
  const next = () => {
    seed = (48271 * seed) % 2147483647;
    return seed / 2147483647;
  };
  const flecks = new Map<Material, number[]>();
  function slab(x0: number, x1: number, z0: number, z1: number, blue: boolean) {
    const h = blue ? .0045 : .0015;
    const colours = blue ? [m.midnight, m.indigo, m.blue, m.blue, m.opal, m.nickel] :
      [m.shadow, m.mirror, m.cords, m.red, m.orange, m.brass];
    const n = Math.round((x1 - x0) * (z1 - z0) * 46);
    for (let i = 0; i < n; i++) {
      const x = x0 + .036 + next() * (x1 - x0 - .072);
      const z = z0 + .036 + next() * (z1 - z0 - .072);
      const r = .005 + .012 * next() ** 2, t = next() * 6.283;
      const mat = colours[Math.floor(next() * colours.length)];
      const out = flecks.get(mat) ?? [];
      const point = (a: number, d: number): Vec3 =>
        [x + d * r * Math.cos(a + t), h, z - d * r * Math.sin(a + t)];
      const a = point(0, 1), b = point(1.38, .67), c = point(2.85, 1.08), d = point(4.8, .57);
      out.push(...a,...b,...c, ...a,...c,...d);
      flecks.set(mat, out);
    }
  }
  slab(-half+.48, half, .01, far, false);
  slab(-neck, neck, far, end, false);
  slab(half, east, near, far, true);
  slab(turn, east, transfer, near, true);
  for (const [mat, coords] of flecks) triangles(coords, mat);
}

function landing({ g, m, font }: Stage) {
  const hall = (start: number): Plan => [
    [-half,start], [half,start], [half,far], [neck,far],
    [neck,end], [-neck,end], [-neck,far], [-half,far],
  ];
  g.extrude({points:hall(-depth)}, -.184, .184, m.stone);
  g.extrude({points:hall(near)}, soffit, .142, m.soffit);
  g.box([.157,soffit+.104,far-near],[-half-.0785,soffit/2,(near+far)/2],m.soffit);
  for (const s of both) {
    const width = half-neck;
    const x = (half+neck)*s/2;
    g.box([width,soffit+.079,.169],[x,soffit/2,far+.0845],m.red);
    g.box([width-.031,.077,.024],[x,.051,far-.014],m.mirror);
    g.box([width-.033,.017,.015],[x,.088,far-.024],m.crimson);
    g.box([.048,soffit-.118,.031],[x+.393*s,soffit/2,far-.021],m.crimson);
    g.box([.042,.019,end-far],[s*1.997,.001,(end+far)/2],m.mirror);
    g.box([.022,.014,end-far-.04],[s*1.946,.002,(end+far)/2],m.red);
    // Two narrow steel coves along the express lift hall.
    g.box([.134,.067,end-far],[s*1.713,soffit-.028,(end+far)/2],m.mirror);
    g.box([.039,.021,end-far-.11],[s*1.714,soffit-.065,(end+far)/2],m.crimson);
  }
  const back = localFace(0,end,Math.PI);
  panel(g,back,[neck*2+.08,soffit+.08,.127],[0,soffit*.5,-.064],m.soffit);
  panel(g,back,[3.67,2.912,.049],[0,1.527,.023],m.mirror);
  for (let j=-53;j<=53;j++) {
    const u = j * .0332;
    panel(g,back,[.015,2.828,.016],[u,1.525,.05],m.red);
  }
  panel(g,back,[2.26,1.463,.089],[0,1.659,.083],m.red);
  for (const [label,u,h,w,y] of [['The',-.395,.263,.774,1.971], ['Stage',.058,.414,1.526,1.571]] as const) {
    const mark = shanghaiSignLetters(font,label,h,w);
    removeCollinearCaps(mark);
    g.add(mark.rotateY(Math.PI),m.crimson,back(u,y,.131));
  }
  panel(g,back,[.023,.639,.042],[-.751,1.737,.149],m.crimson);
  panel(g,back,[1.693,.019,.042],[0,1.253,.149],m.crimson);
  panel(g,back,[.281,.019,.041],[.669,1.95,.149],m.crimson);
  panel(g,back,[3.704,.084,.083],[0,3.001,.064],m.red);
  panel(g,back,[3.621,.019,.019],[0,2.958,.095],m.crimson);
  // Grazers at the entrance to the carpeted recess. The lighter strip
  // follows the first riser, leaving the remaining ceiling unbroken.
  g.box([5.843,.052,.174],[0,soffit-.021,.289],m.mirror);
  g.box([5.746,.012,.029],[0,soffit-.052,.242],m.strip);
  g.box([5.749,.014,.044],[0,soffit-.051,.343],m.red);
}

function flutes({ g, m }: Stage, f: Face, w: number) {
  const low = .195, high = 2.986;
  const n = Math.round(w / .026);
  const out = Array.from({length: n*2+1}, (_, i) => -w/2 + w*i/(2*n));
  const course = (y: number) => out.map((u,i) => f(u,y,i%2 ? .036 : .044));
  ribbon(g,course(high),course(low),m.opal);
  for (const y of [low, high]) {
    panel(g, f, [w,.073,.083], [0,y,.036], m.blue);
    panel(g, f, [w-.024,.016,.017], [0,y,.077], m.ice);
  }
  const sheets = Math.floor(w / .67);
  for (let i=0;i<=sheets;i++) {
    panel(g,f,[.028,high-low-.043,.054],[(w-.031)*(i/sheets-.5),(low+high)/2,.035],m.blue);
  }
}

function bluePassage(stage: Stage) {
  const { g, m } = stage;
  const plan: Plan = [[half,near],[turn,near],[turn,transfer],[east,transfer],[east,far],[half,far]];
  g.extrude({points:plan}, -.161, .164, m.night);
  g.extrude({points:plan}, soffit, .161, m.indigo);
  g.box([.049,.017,far-near],[half,.003,(far+near)/2],m.nickel);
  const long = (transfer+far)/2, right = (east+half)/2;
  const back = localFace(right,far,Math.PI);
  const side = localFace(east,long,Math.PI/2);
  const corner = localFace((half+turn)/2,near,0);
  const returnWall = localFace(turn,(near+transfer)/2,-Math.PI/2);
  panel(g,back,[east-half,soffit+.126,.148],[0,soffit/2,-.074],m.indigo);
  panel(g,side,[far-transfer,soffit+.104,.135],[0,soffit/2,-.0675],m.indigo);
  panel(g,corner,[turn-half,soffit+.086,.137],[0,soffit/2,-.0685],m.indigo);
  panel(g,returnWall,[near-transfer,soffit+.052,.171],[0,soffit/2,-.0855],m.indigo);
  flutes(stage, side, far-transfer-.082);
  flutes(stage, back, east-half-.137);
  // A second layer of slender coaming lights wraps around the inner corner.
  for (const [f, w] of [[corner,turn-half],[returnWall,near-transfer]] as const) {
    panel(g,f,[w-.029,2.497,.032],[0,1.557,.015],m.blue);
    panel(g,f,[w-.047,.126,.049],[0,.089,.029],m.midnight);
    for (const h of [.156,2.802]) {
      panel(g,f,[w-.04,.032,.045],[0,h,.038],m.led);
    }
    panel(g,f,[.037,2.501,.046],[w*.386,1.565,.036],m.opal);
  }
  const stripe = (a: Vec3,b: Vec3) => {
    g.beam(a,b,.094,m.blue);
    g.beam([a[0],a[1]-.046,a[2]],[b[0],b[1]-.046,b[2]],.029,m.ice);
  };
  for (const s of both) {
    const x = car + s*.67, z = 1.104 + s*.561;
    stripe([half,soffit-.042,z],[x,soffit-.042,z]);
    stripe([x,soffit-.042,z],[x,soffit-.042,transfer+.254]);
  }
}

export function transferHall(stage: Stage) {
  landing(stage);
  bluePassage(stage);
  aggregate(stage);
}
