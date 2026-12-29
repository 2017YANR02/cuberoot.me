import type { Vec3 } from './space-state';
import type { Face } from './space-shanghai-block';
import { blend } from './space-shanghai-loft';
import { lobby, north, project, soffit, south, spur, threshold, type Arrival } from './space-shanghai-mandarin-entry-frame';

function pane({ m }: Arrival, f: Face, x1: number, x2: number, top: number, v: number, film = true) {
  const y = threshold + .022;
  m.glass.quad(f(x1, y, v), f(x2, y, v), f(x2, top, v), f(x1, top, v));
  if (!film) return;
  // Paired rows of etched squares on the entrance glass.
  const count = Math.max(2, Math.floor((x2-x1)/.137));
  for (let i = 0; i < count; i++) {
    const x = x1+(i+.5)*(x2-x1)/count;
    for (const h of [1.29, 1.62]) {
      m.marking.quad(f(x-.018,h,v+.003), f(x+.018,h,v+.003),
        f(x+.018,h+.036,v+.003), f(x-.018,h+.036,v+.003));
    }
  }
}

function pilaster({ m, box }: Arrival, f: Face, x: number, d: number) {
  // Retain the original footprint. Recess the nickel angles behind the
  // polished arrises, clear of the outermost parked leaf. Profiles and
  // reflected light from the existing lintel strip are visual estimates.
  box(f, m.jade, [x, 1.778, d-.036], [.686, 2.996, .258]);
  box(f, m.steel, [x, .36, d+.015], [.72, .16, .35]);
  box(f, m.bronze, [x, 1.784, d+.1], [.674, 2.692, .032]);
  for (const side of [-1,1]) box(f, m.nickel, [x+side*.333, 1.784, d+.108], [.022, 2.692, .053]);
  // The jade shader reads ambient occlusion and lamp intensity from UV.
  // Keep one continuous vein field across the stone and its four bevels.
  const bands = [
    [.489, .458, 0], [1.91, 1.91, .024], [2.61, 2.61, .085],
    [2.94, 2.94, .26], [3.074, 3.105, .39],
  ].map(([y, edge, light]) => ({
    left: f(x-.276,y,d+.165), right: f(x+.276,y,d+.165),
    outerLeft: f(x-.307,edge,d+.115), outerRight: f(x+.307,edge,d+.115), light,
  }));
  const foot = bands[0], head = bands[bands.length-1];
  m.jade.quad(foot.outerRight,foot.right,foot.left,foot.outerLeft,.87,0,.87,0);
  m.jade.quad(head.right,head.outerRight,head.outerLeft,head.left,.87,head.light,.87,.065);
  for (let i=1; i<bands.length; i++) {
    const a = bands[i-1], b = bands[i];
    m.jade.quad(a.right,b.right,b.left,a.left,.98,a.light,.98,b.light);
    m.jade.quad(a.left,b.left,b.outerLeft,a.outerLeft,.87,a.light*.61,.87,b.light*.61);
    m.jade.quad(a.outerRight,b.outerRight,b.right,a.right,.87,a.light*.61,.87,b.light*.61);
  }
}

// Fold the copper skin back to the dark bronze rail on all four edges.
// Align the joints with the stonework and keep the centre sensors on flats.
function fascia({ m }: Arrival, f: Face, depth: number, joints: number[]) {
  for (let i=1; i<joints.length; i++) {
    const a = joints[i-1]+.005, b = joints[i]-.005;
    const rim = (inset: number, out: number) => [
      f(a+inset,3.18+inset,depth+out), f(b-inset,3.18+inset,depth+out),
      f(b-inset,3.539-inset,depth+out), f(a+inset,3.539-inset,depth+out),
    ];
    const back = rim(0,0), lip = rim(0,.03), face = rim(.016,.045);
    m.copper.quad(face[0],face[1],face[2],face[3]);
    for (let j=0; j<4; j++) {
      const k = (j+1)%4;
      m.copper.quad(back[j],back[k],lip[k],lip[j]);
      m.copper.quad(lip[j],lip[k],face[k],face[j]);
    }
  }
}

function portal(site: Arrival, f: Face, left: number, right: number, depth: number, piers: [number, number]) {
  const { m, box, disc } = site;
  const centre = (left+right)/2, width = right-left;
  // The lintel is continuous across the clear flanks and carries the sensors.
  box(f, m.bronze, [centre, 3.342, depth*.5], [width, .431, depth]);
  fascia(site, f, depth, [left, piers[0], -.715, .715, piers[1], right]);
  box(f, m.brass, [centre, 3.17, depth+.03], [width+.04, .015, .058]);
  box(f, m.lamp, [centre, 3.123, depth*.82], [width-.41, .028, .032]);
  for (const side of [left+.15, right-.15]) {
    box(f, m.copper, [side, 1.71, depth*.5], [.3, 2.864, depth]);
    box(f, m.bronze, [side, .396, depth*.5], [.314, .235, depth+.01]);
    for (let j = -3; j <= 3; j++) {
      box(f, m.bronze, [side+j*.039, 1.82, depth+.003], [.009, 2.606, .018]);
    }
  }
  for (const x of [-1.43, 0, 1.43]) {
    box(f, m.ink, [x, 3.306, depth+.067], [.159, .079, .075]);
    m.steel.strut(f(x, 3.306, depth+.097), f(x, 3.306, depth+.119), .041, 8);
    disc(m.steel, f(x, 3.121, depth*.42), .084, .037);
    disc(m.lamp, f(x, 3.098, depth*.42), .061, .014);
  }
  // Recessed brush mat terminates outside the lobby floor.
  box(f, m.nickel, [0, threshold-.002, 1.141], [4.238, .021, 1.956]);
  box(f, m.mat, [0, threshold+.011, 1.141], [4.176, .013, 1.883]);
  for (let i = -19; i <= 19; i++) {
    box(f, m.ink, [0, threshold+.017, 1.141+.047*i], [4.159, .009, .012]);
  }
  box(f, m.brass, [0, threshold+.004, .064], [4.253, .012, .102]);
}

// The lobby module keeps the original arc from edge 16 to 20 above 3.60 m.
// Fully parked telescopic leaves leave a genuine 3.1 m opening below it.
function northDoors(site: Arrival) {
  const { box, m } = site;
  const left = project(north, lobby[20])[0], right = project(north, lobby[16])[0];
  for (const side of [-1,1]) {
    const edge = side === -1 ? left : right;
    pane(site, north, Math.min(edge, side*1.73), Math.max(edge, side*1.73), 3.15, .031);
    pilaster(site, north, edge, .094);
    box(north, m.bronze, [side*2.394, 1.712, .096], [.066, 2.867, .132]);
    for (let j = 0; j < 2; j++) {
      const start = (1.582+j*.117)*side, stop = start+.793*side, v = .19+j*.081;
      pane(site, north, Math.min(start, stop), Math.max(start, stop), 3.137, v, !j);
      for (const x of [start,stop]) box(north, m.bronze, [x, 1.722, v], [.043, 2.85, .054]);
      for (const y of [.348,3.071]) box(north, m.nickel, [(start+stop)/2, y, v], [.782, .104, .06]);
      box(north, m.steel, [start+side*.058, 1.696, v+.028], [.042, .238, .025]);
    }
  }
  box(north, m.copper, [0, 3.57, .153], [right-left, .09, .322]);
  portal(site, north, -5.61, 5.61, .61, [left, right]);
}

// The south gallery is built against the full omitted edge 8. Its wall and door
// share the original spur vertices. The concrete deck starts up to 0.82 m away.
function galleryDoors(site: Arrival) {
  const { box, m } = site;
  const left = project(south, spur[0])[0], right = project(south, spur[8])[0];
  const hinge = 1.8, pier = 2.284;
  for (const [a,b,count] of [[left,-hinge,5],[hinge,right,2]]) {
    for (let i = 0; i < count; i++) {
      const x = a+(b-a)*i/count, end = a+(b-a)*(i+1)/count;
      pane(site, south, x, end, 3.17, 0);
      box(south, m.bronze, [x, 1.72, 0], [.06, 2.89, .092]);
    }
    box(south, m.steel, [(a+b)/2, .35, 0], [b-a, .139, .105]);
  }
  box(south, m.bronze, [right, 1.72, 0], [.063, 2.89, .108]);
  box(south, m.steel, [(left+right)/2, 3.344, .014], [right-left, .417, .097]);
  box(south, m.coffer, [(left+right)/2, 3.826, .53], [right-left, .51, 1.15]);
  box(south, m.steel, [(left+right)/2, 4.327, .002], [right-left, .525, .101]);
  for (const side of [-1,1]) {
    pilaster(site, south, side*pier, .069);
    // A hinged pair opening outward, with pulls on both faces of each leaf.
    const angle = side*1.548, c = Math.cos(angle), s = Math.sin(angle);
    const leaf: Face = (u, y, v = 0) => south(side*hinge+u*c+v*s, y, .065-u*s+v*c);
    const end = -side*1.765;
    pane(site, leaf, Math.min(0,end), Math.max(0,end), 3.131, 0);
    for (const x of [0,end]) box(leaf, m.bronze, [x, 1.735, 0], [.067, 2.818, .065]);
    for (const y of [.39,3.043]) box(leaf, m.copper, [end*.5, y, 0], [1.746, .142, .057]);
    for (const d of [-.11,.11]) {
      const x = end*.901;
      m.brass.chain([leaf(x, .921), leaf(x,.921,d), leaf(x,2.057,d), leaf(x,2.057)], .035, 8);
    }
    for (const y of [.52,1.65,2.881]) {
      box(south, m.bronze, [side*1.863, y, .03], [.158, .156, .161]);
      site.disc(m.brass, leaf(0, y), .049, .176);
    }
  }
  portal(site, south, -3.625, 3.625, .464, [-pier, pier]);
}

// The inner edge follows the surveyed lobby glazing. The outer edge of the
// laminated canopy is straight. Five rods pin it to the overhanging upper skin.
function suspendedCanopy({ m, box, disc }: Arrival) {
  const edge = 8.46;
  const line = (i: number, v: number, y: number) => {
    const [u, d] = project(north,lobby[i]);
    return north(u, y+v*.072, d*(1-v)+edge*v);
  };
  for (let i = 9; i <= 27; i++) {
    const big = i%4 === 2 || i===9 || i===27;
    const width = big ? .105 : .047;
    m.steel.strut(line(i,0,4.449),line(i,1,4.449),width,4,big?.205:.092);
    m.nickel.strut(line(i,0,4.54),line(i,1,4.54),width+.016,4,.022);
    if (i===27) continue;
    for (let j = 0; j < 4; j++) {
      const a = j/4, b = (j+1)/4;
      m.laminate.quad(line(i+1,a,4.523),line(i+1,b,4.523),line(i,b,4.523),line(i,a,4.523));
      m.steel.strut(line(i,a,4.5),line(i+1,a,4.5),j?.042:.18,4,j?.036:.157);
      if (big && j % 2 === 1) {
        disc(m.ink, line(i,a,4.334), .107, .041);
        disc(m.lamp, line(i,a,4.316), .079, .016);
      }
    }
    const a = line(i,1,4.491), b = line(i+1,1,4.491);
    m.nickel.strut(a,b,.246,4,.31);
    m.steel.strut(line(i,1,4.324),line(i+1,1,4.324),.25,4,.035);
    const [u] = project(north,lobby[i]);
    box(north, m.steel, [u,4.56,edge+.129], [.017,.31,.022]);
  }
  for (const i of [10,14,18,22,26]) {
    const [u,d] = project(north,soffit[i]);
    const [x] = project(north,lobby[i]);
    const a: Vec3 = north(u,9.736,d+.21), b = north(x,4.75,edge-.084);
    box(north, m.steel, [u,9.736,d+.034], [.295,.458,.161]);
    box(north, m.nickel, [x,4.728,edge-.114], [.35,.08,.349]);
    for (const side of [-1,1]) {
      box(north, m.nickel, [u+side*.079,9.736,d+.183], [.042,.231,.234]);
      box(north, m.steel, [x+side*.079,4.841,edge-.145], [.042,.215,.244]);
      for (const height of [9.593,9.879]) {
        m.nickel.strut(north(u+side*.092,height,d+.113),north(u+side*.092,height,d+.138),.038,6);
      }
    }
    m.nickel.strut(a,b,.101,12);
    for (const [from,to] of [[.007,.082],[.869,.963],[.935,.957],[.97,.99]]) {
      m.steel.strut(blend(a,b,from),blend(a,b,to),from===.869?.129:.153,10);
    }
    for (const [z,h,s] of [[d+.21,9.736,u],[edge-.195,4.839,x]]) {
      m.nickel.strut(north(s-.13,h,z),north(s+.13,h,z),.083,10);
    }
  }
}

export function entranceDoors(site: Arrival) {
  northDoors(site);
  galleryDoors(site);
  suspendedCanopy(site);
}
