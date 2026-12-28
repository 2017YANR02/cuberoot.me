import type { Face, Plan } from './space-shanghai-block';
import { around, bay, lower, main, point, side, TAU, type Finish, type Sky } from './space-shanghai-pearl-sky-kit';
import { radius259, radius263 } from './space-shanghai-pearl-sky-shell';

// Stationary handrails are swept profiles, with no overlapping butt caps.
function handrail(k: Sky, mat: Finish, r: number, y: number, w: number, h: number) {
  const outline: Plan = [];
  for (let i = 0; i <= 8; i++) {
    outline.push([r + .5*w*Math.cos(i*TAU/8), y + .5*h*Math.sin(i*TAU/8)]);
  }
  k.profile(mat, outline);
}

// Le You Shanghai, 2021, illustrations 8 and 10. The glass has small point
// fittings and a thin waist rail. A second glazed line separates the solid
// walk from sheltered seating. Three two-bay openings face the core gaps.
export function skywalk(k: Sky) {
  const { m, quad, plate, rod, band, profile, drum } = k;
  const railY = lower + 1.055, railR = radius259(railY) - .218;
  handrail(k, m.chrome, railR, railY, .071, .069);
  band(m.nickel, radius259(lower+2.37), lower+2.37, .076, .051);
  band(m.nickel, 17.917, lower+.001, .067, .005);
  band(m.joint, 17.863, lower+.001, .029, .004);
  // Closed silver pelmet above the inner windows and transverse soffit.
  profile(m.white, [[15.787,262.66],[15.787,262.22],[16.04,262.22],[16.04,262.45],
    [19.54,262.45],[19.79,262.25],[20.025,262.25]]);
  band(m.joint, 19.463, 262.445, .088, .023);
  band(m.nickel, 15.87, 261.681, .103, .079);
  for (let i = 0; i < 72; i++) {
    const a = i*bay, b = (i+1)*bay, middle = (i+.5)*bay;
    const f = around(a, 0);
    rod(f(0,railY,railR), f(0,railY,radius259(railY)), .04, m.nickel, 6);
    for (const dy of [.214, 2.204]) {
      const d = radius259(lower+dy);
      rod(f(-.168,lower+dy,d-.032),f(.168,lower+dy,d-.032),.029,m.nickel);
      for (const sign of side) {
        rod(f(sign*.141,lower+dy,d-.049), f(sign*.141,lower+dy,d+.026), .055,m.chrome,6);
      }
    }
    const portal = i%24 === 9 || i%24 === 10;
    const base = portal ? 261.677 : lower+.145;
    quad(m.pane, point(a,15.87,base), point(a,15.87,262.24),
      point(b,15.87,262.24), point(b,15.87,base));
    if (i%24 !== 10) plate(f,m.chrome,[0,lower+1.456,15.87],[.067,2.914,.105]);
    if (!portal) {
      plate(around(middle,15.855),m.nickel,[0,lower+.073,0],[1.385,.146,.12]);
      // Fine privacy frit on the lower third of the inner enclosure.
      for (const dy of [.849,.918]) quad(m.pane, point(a,15.881,lower+dy),point(a,15.881,lower+dy+.037),
        point(b,15.881,lower+dy+.037),point(b,15.881,lower+dy));
    }
    if (i%3) continue;
    // Flat metal ceiling ribs and slim luminaires return to the glazed doors.
    plate(f,m.nickel,[0,262.412,17.763],[.123,.104,3.526]);
    plate(f,m.screen,[0,262.351,17.789],[.088,.021,3.128]);
    drum(m.joint, point(a+1.5*bay,16.965,262.425),.096,.051,10);
    drum(m.lamp, point(a+1.5*bay,16.965,262.39),.069,.024,10);
    const decal = around(a+1.5*bay,17.739);
    const y = lower+.003;
    k.batch(m.gold).triangle(decal(-.069,y,-.031),decal(0,y,.067),decal(.069,y,-.031));
    for (const s of side) plate(decal,m.gold,[s*.189,y-.001,0],[.128,.0025,.017]);
  }
}

// 24 printed strips. Each character stores a 0.625 degree sample of the
// upper envelope of OSM buildings, squaring the samples recovers elevation.
// Derived once from the project's huangpu.json, 78–2350 m from this tower.
// The diagrams stay still and require no textures or extra reflection pass.
const skyline = [
  'uuuuuuuxxxxxxxxxxxxxxxtt','tttiiihhjwwwwwwwwwwwwggg','gfiiiiibbuuuuuuuuuuuuuuu',
  'aaaaaxxxxxxxxxxxxxxfffoo','ooooooowwwwwwwwwwwww8888','884kkkkkkkooopppppppppoo',
  'oooodddddddnnnnnnnnnnnnn','dddddruuvvvvvvvvvuuur66q','qqqqqqqqqqqqqqqddddddddb',
  'ggiiiiigggbbdgggggdddddd','ddddddddddd7aaddddddddgg','ggdddddddddddddddddddddd',
  'dddddddddddbbbbiiiiiiiii','iiiiiiiiiiiiiiiiiiiiiiii','iiiiiiiiiiiiiiiiiiiiii6f',
  'ffff4400000099966600449a','addddddddeeeee8bbbhhhhh8','8407778nnnnnnn8799aaaaaa',
  'a99999997777777777000000','000000555555555550000000','000000000000000000000000',
  '0000000jkkkkkkkkkkkkkjjj','jjjhgggooooooooo0llnnnnn','nnnnn000mmmmmmmmmmmuuuuu',
];

function guide(k: Sky, i: number) {
  const { m, quad, plate } = k;
  const a = (i+.5)*bay, f = around(a, 20.055, true);
  const tilted: Face = (u,v,d = 0) => f(u,main+.417+.6*v+.8*d,-.8*v+.6*d);
  plate(tilted, m.joint, [0,0,0], [1.738,.558,.094]);
  const ink = (mat: Finish, x: number, y: number, w: number, h: number, z: number) =>
    quad(mat, tilted(x,y,z),tilted(x+w,y,z),tilted(x+w,y+h,z),tilted(x,y+h,z));
  ink(m.screen, -.827,-.242,1.654,.484,.049);
  const row = skyline[Math.floor(i/3)];
  let from = 0;
  while (from < 8) {
    const h = row[i%3*8+from];
    let end = from+1;
    while (end < 8 && row[i%3*8+end] === h) end++;
    const v = parseInt(h,36)/35;
    if (v > 0) ink(m.teal, -.795+from*.1988, -.069, .1988*(end-from), .017+.266*v*v, .053);
    from = end;
  }
  ink(m.blue, -.797,-.09,1.594,.014,.057);
  for (let j = 0; j < 4; j++) ink(m.nickel, -.783+j*.4,-.172,.316,.038,.053);
  // A north-aligned direction mark and a physical arrow identify the
  // corresponding slice outside, even if the skyline is lost in haze.
  k.batch(m.pink).triangle(tilted(-.04,-.08,.061), tilted(.04,-.08,.061), tilted(0,.009,.061));
  plate(f,m.nickel,[0,main+.146,0],[1.706,.279,.399]);
}

export function gallery(k: Sky) {
  const { m, rod, band, profile, plate, drum, label } = k;
  // The real main deck has a thicker, dark handrest over a backlit,
  // inclined panorama. Keep it below the horizontal sightline to Puxi.
  handrail(k,m.joint,19.837,main+1.019,.189,.15);
  band(m.nickel, 19.833,main+.932,.087,.041);
  profile(m.white, [[15.891,266.52],[15.891,266.276],[18.675,266.276],[18.856,266.42],
    [20.839,266.42],[20.995,266.14],[21.644,266.14],[21.754,266.51]]);
  band(m.night,18.782,266.312,.089,.04);
  band(m.ice,18.81,266.301,.029,.027);
  band(m.joint,20.693,266.403,.072,.036);
  band(m.alloy,15.915,266.257,.118,.084);
  for (let i = 0; i < 72; i++) {
    const a = i*bay;
    guide(k, i);
    rod(point(a,19.925,main+.33),point(a,19.833,main+.948),.075,m.nickel);
    rod(point(a,19.847,main+.91),point(a,20.89,main+.79),.045,m.nickel);
    plate(around(a,21.263),m.nickel,[0,266.134,0],[.017,.016,.645]);
    if (i%2 === 0) {
      drum(m.joint,point(a,17.348,266.257),.136,.042,10);
      drum(m.screen,point(a,17.348,266.236),.091,.026,10);
    }
  }
  // The directions use the same targets as the surrounding city cameras.
  const legends = [
    ['上海中心',206,1982], ['南浦大桥',174,5106], ['正大广场',-506,1689],
    ['浦东美术馆',-677,1463], ['外滩',-1340,1580], ['和平饭店',-1345,1367],
    ['外白渡桥',-1272,900], ['北外滩',-649,542], ['海洋水族馆',-168,1190],
  ] as const;
  for (const [name,x,z] of legends) {
    const angle = Math.atan2(z-1280,x+365);
    const a = (Math.floor(angle/bay)+.5)*bay;
    const y = main+2.545;
    const f = around(a, radius263(y)*Math.cos(bay/2)-.054, true);
    label(f,name,[0,y,.003],1.29,.125,m.joint);
    plate(f,m.nickel,[0,y-.103,.016],[.263,.011,.008]);
  }
}
