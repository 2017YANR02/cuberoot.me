import { riverFinish } from './space-bund-river-finish';
import { block, length, localFace, type Lot, type Plan, type Point } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Park, north landing of the Chuanyang River footbridge.
// Layout and planted margins around location 26, sheet 7:
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// The oblique from the south shows the open bank in front of the red tower.
// https://and-structure.com/ch/project-56
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// OSM contributors: park 298135192, water 39089120, cycleway 441860473,
// bridge 730536950, walks 1038601338 and 1382595830. The hall, forecourt
// and tower are separate bankQ05 meshes. Preserve that whole courtyard.
const origin: Point = [-2810, 9900];
const bank: Plan = [
  [-80,63.637931], [-62.4,69.1], [-45.2,71.4], [-27.4,70.9], [-4.7,68.7], [86.8,47.4],
];
const tau = Math.PI * 2;
const lamps = [-57.6,-34.9,-8.8,18.2,43.5,69.6];

function kit(lots: Lot, material: MaterialFactory) {
  const site = block('Yaohua Park at Chuanyang River', origin, lots, material);
  const { g, finish } = site;
  const m = {
    edge: new Members(g, riverFinish(finish('River wall and kerbs',0xb1ada5,.041,.87,.084),'granite')),
    walk: new Members(g, riverFinish(finish('Riverside flags',0x8b8784,.038,.81,.058),'esplanade')),
    dark: new Members(g, exteriorFinish(finish('Cycleway, trunks and posts',0x383334,.045,.81,.048),'tarmac')),
    run: new Members(g, exteriorFinish(finish('Running track',0x974e43,.024,.85,.079),'tarmac')),
    amber: new Members(g, finish('Shielded lights',0xffcf8f,.034,.38,1.87)),
    lawn: new Members(g, riverFinish(finish('Grass embankment',0x708c45,.011,.95,.064),'grass')),
    pine: new Members(g, bedding(finish('Shaded crowns',0x294f36,.011,.92,.046))),
    leaf: new Members(g, bedding(finish('Riverside foliage',0x456931,.013,.89,.068))),
    tip: new Members(g, bedding(finish('New growth',0x74933e,.009,.84,.083))),
  };
  return { ...site, m };
}
type Kit = ReturnType<typeof kit>;

// Intersect the parallel offsets on each bend so the promenade, coping,
// and sloped verge have one common section at every surveyed vertex.
function offsets(path: Plan): Plan {
  const normal = path.slice(1).map(([x,z], i): Point => {
    const d = length(path[i], path[i+1]);
    return [(z - path[i][1]) / d, (path[i][0] - x) / d];
  });
  return path.map((_, i) => {
    const [u,v] = normal[Math.max(0, i-1)], [x,z] = normal[Math.min(i, normal.length-1)];
    const d = 1 + u*x + v*z;
    return [(u+x)/d, (v+z)/d];
  });
}
const inland = offsets(bank);
// AA04 shares this north/south cut, including the toe at depth 10.5.
inland[0] = [0, -1.04705];

function section(x: number, h: number, depth: number): Vec3 {
  let i = 1;
  while (i < bank.length - 1 && x > bank[i][0]) i++;
  const a = bank[i-1], b = bank[i], t = (x-a[0]) / (b[0]-a[0]);
  const u = inland[i-1], v = inland[i];
  return [x + depth * (u[0] + t*(v[0]-u[0])), h,
    a[1] + t*(b[1]-a[1]) + depth*(u[1] + t*(v[1]-u[1]))];
}

// Local illumination values for the esplanade shader. Fade towards the
// retaining wall and keep each pool tied to its modeled pole position.
function flags(m: Members, a: number, b: number, y: number) {
  const n = Math.ceil((b-a)/1.86);
  const at = (x: number, r: number) => section(x,y,.635 + r*3.755);
  const uv = (x: number, r: number): Point => {
    const d = Math.min(...lamps.map(s => Math.abs(s-x)));
    const light = .76 * Math.max(0,1-(d*d+((r-.71)*3.6)**2)/38)**3;
    return [r === 0 ? .73 : r === 1 ? .86 : 1,light];
  };
  for (let i = 0; i < n; i++) {
    const x = a+(b-a)*i/n, z = a+(b-a)*(i+1)/n;
    for (let j = 0; j < 3; j++) {
      const d = j/3, e = (j+1)/3;
      m.triangle(at(x,d),at(z,d),at(z,e),...uv(x,d),...uv(z,d),...uv(z,e));
      m.triangle(at(x,d),at(z,e),at(x,e),...uv(x,d),...uv(z,e),...uv(x,e));
    }
  }
}

function promenade({ m }: Kit) {
  const path = 2.72;
  const stairL = -3.35, stairR = -.15;
  // The mapped bridge rises from grade at z=9946.1. Recess the crossing
  // below the existing deck instead of cutting a wall through its ramp.
  const stations: Point[] = [[-80,path],[-77.6,path],[-72.6,.36],[-67.45,.36],
    [-62.4,path],[-45.2,path],[-27.4,path],[-4.7,path],
    [stairL,path],[stairR,path],[77.4,path],[86.8,.03]];
  for (let j = 1; j < stations.length; j++) {
    const [a,lo] = stations[j-1], [b,hi] = stations[j];
    const count = lo === hi ? 1 : Math.ceil(Math.abs(hi-lo) / .17);
    const at = (t: number) => a + (b-a) * t;
    const grade = (t: number) => lo + (hi-lo) * t;
    const left = (h: number, d: number) => section(a, h, d);
    const right = (h: number, d: number) => section(b, h, d);
    const skin = (material: Members, y: number, d: number, y1: number, d1: number) =>
      material.quad(left(lo+y,d), right(hi+y,d), right(hi+y1,d1), left(lo+y1,d1));
    const tide = (h: number) => Math.min(.49,h-.078);
    const bottom = (h: number) => Math.min(.084,h-.21);
    m.edge.quad(left(-1.23,0),right(-1.23,0),right(bottom(hi),0),left(bottom(lo),0));
    m.dark.quad(left(bottom(lo),0),right(bottom(hi),0),right(tide(hi),0),left(tide(lo),0));
    m.edge.quad(left(tide(lo),0),right(tide(hi),0),right(hi-.03,0),left(lo-.03,0));
    skin(m.dark, -.03, 0, -.025, -.045);
    skin(m.edge, -.025, -.045, .265, -.045);
    skin(m.edge, .265, -.045, .265, .635);
    skin(m.edge, .265, .635, -.03, .635);
    skin(m.edge, -.03, .635, -.03, 0);
    // Follow the clear strip on the river side of the inland footpath
    // which diverges from the embankment east of the tower.
    const toe = (x: number) => 10.5 - 1.42 * Math.min(1, Math.max(0, (x+27.4)/22.7));
    for (let i = 0; i < count; i++) {
      const u = i/count, v = (i+1)/count, x = at(u), z = at(v);
      const y = grade(hi > lo ? u : v), next = grade(hi > lo ? v : u);
      flags(m.walk,x,z,y);
      if (lo !== hi) {
        const s = hi > lo ? z : x;
        m.edge.quad(section(s,grade(u),.635),section(s,grade(v),.635),
          section(s,grade(v),4.39),section(s,grade(u),4.39));
        const side = hi > lo ? x : z;
        m.edge.triangle(section(side,y,.635),section(s,y,.635),section(s,next,.635));
        m.edge.triangle(section(s,next,4.39),section(s,y,4.39),section(side,y,4.39));
      }
      if (a === stairL) continue;
      const verge = (s: number, h: number, f: number) =>
        section(s,h*(1-f),4.39 + (toe(s)-4.39)*f);
      m.lawn.quad(verge(x,grade(u),0),verge(z,grade(v),0),verge(z,grade(v),1),verge(x,grade(u),1));
      m.edge.quad(verge(x,grade(u),1),verge(z,grade(v),1),section(z,-.19,toe(z)),section(x,-.19,toe(x)));
    }
    if (a < -62.4 || b > 77.4) continue;
    // Low open railing, fall protection above the concrete cap.
    const n = Math.ceil((b-a)/2.42);
    for (const y of [3.27,3.77]) m.dark.strut(left(y,.28),right(y,.28),.058);
    for (let k = a === -62.4 ? 0 : 1; k <= n; k++) {
      const x = at(k/n);
      m.dark.strut(section(x,2.98,.28),section(x,3.77,.28),.066);
    }
    const bays = Math.ceil((b-a)/5.3);
    for (let k = 1; k < bays; k++) {
      const x = at(k/bays);
      m.dark.quad(section(x-.016,.49,-.014),section(x+.016,.49,-.014),
        section(x+.016,2.69,-.014),section(x-.016,2.69,-.014));
    }
  }
  // The turn of way 1038601338 lies just at the toe of the bank.
  // Connect that point to the upper path, keeping the lower walk clear.
  const foot = 9.08, pitch = (foot-4.39)/16;
  for (let i = 0; i < 16; i++) {
    const top = path-.17*i, low = top-.17, d = 4.39+pitch*i, e = d+pitch;
    const l = section(stairL,top,d), r = section(stairR,top,d);
    const u = section(stairL,top,e), v = section(stairR,top,e);
    const p = section(stairL,low,e), q = section(stairR,low,e);
    m.edge.quad(l,r,v,u);
    m.edge.quad(u,v,q,p);
    m.edge.triangle(l,u,p);
    m.edge.triangle(r,q,v);
  }
  for (const x of [stairL+.09,stairR-.09]) {
    m.dark.strut(section(x,path+.94,4.39),section(x,.94,foot),.073);
    for (let i = 0; i <= 16; i += 4) {
      const d = 4.39+pitch*i, y = path-.17*i;
      m.dark.strut(section(x,y-.11,d),section(x,y+.94,d),.072);
    }
  }
  // End return where the park meets the Yaolong Road bridge.
  const end = (y: number, d: number) => section(86.8,y,d);
  m.edge.quad(end(-1.23,0),end(-1.23,.59),end(0,.59),end(0,0));
  m.edge.quad(end(0,-.045),end(0,.635),end(.295,.635),end(.295,-.045));
  for (const x of lamps) {
    const [u,,z] = section(x,path,3.94), [v,,w] = section(x,path,2.94);
    const face = localFace(u,z,Math.atan2(w-z,v-u));
    drum(m.dark,face,0,0,path-.04,path+.32,.136,.121,6,false,false);
    drum(m.dark,face,0,0,path+.32,path+3.91,.084,.053,6,false,false);
    m.dark.strut(face(0,path+3.89),face(.16,path+4.09),.104);
    m.dark.strut(face(.16,path+4.09),face(.96,path+4.09),.142,4,.102);
    m.amber.strut(face(.46,path+4.008),face(.927,path+4.008),.14,4,.079);
    m.dark.quad(section(x-.73,2.176,-.019),section(x+.73,2.176,-.019),
      section(x+.73,2.36,-.019),section(x-.73,2.36,-.019));
    m.amber.quad(section(x-.59,2.205,-.031),section(x+.59,2.205,-.031),
      section(x+.59,2.31,-.031),section(x-.59,2.31,-.031));
  }
}

// The pale circular forecourt at the foot of the tower is visible on
// the Yaohua drawing. Leave the actual concrete foundation, entrance
// and steps to Q05. The garden walk reaches the existing riverside path.
function forecourt({m}: Kit) {
  const ring = (i: number, r: number, h = .038): Vec3 =>
    [-19.757+r*Math.cos(i*tau/32),h,44.743+r*Math.sin(i*tau/32)];
  for (let i = 0; i < 32; i++) {
    const j = i+1;
    m.edge.quad(ring(i,5.59),ring(j,5.59),ring(j,8.48),ring(i,8.48));
    if (i === 3 || i === 4 || i === 20 || i === 21) continue;
    m.dark.quad(ring(i,8.48),ring(j,8.48),ring(j,8.69),ring(i,8.69));
    m.edge.quad(ring(i,8.69),ring(j,8.69),ring(j,8.69,-.14),ring(i,8.69,-.14));
  }
  const link = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, side = 0) => {
    m.edge.quad(a,b,c,d);
    const low = ([x,,z]: Vec3): Vec3 => [x,-.14,z];
    // The meeting edges of the two fans are internal, without kerbs.
    if (side <= 0) m.edge.quad(a,low(a),low(d),d);
    if (side >= 0) m.edge.quad(b,c,low(c),low(b));
  };
  const near = (x: number, z: number): Vec3 => [x,.038,z];
  const u = near(-30.8,28.5), v = near(-28.4,26.4);
  link(ring(20,8.48),ring(21,8.48),near(-29.6,27.45),u,-1);
  link(ring(21,8.48),ring(22,8.48),v,near(-29.6,27.45),1);
  const apron = (x: number): Vec3 => [x,.26,20.54+(x+41)*1.8/75.1];
  link(u,v,apron(-36.4),apron(-40));
  const stair = (s: number) => section(s,.028,9.08);
  link(ring(3,8.48),ring(4,8.48),stair(-1.75),stair(-.15),-1);
  link(ring(4,8.48),ring(5,8.48),stair(-3.35),stair(-1.75),1);
}

function approaches({m}: Kit) {
  // The shared AA04 seam is cut vertically through both ribbons. The
  // eastern strip follows the OSM approach; the red lane curves in from
  // the west. Taper onto the system's existing two metre bridge mesh.
  function ribbon(line: Plan, widths: number[], road: Members, inset: number, paint: number, grade: number, cut: number) {
    const normals = offsets(line);
    normals[0] = [0,-cut];
    const cross = (i: number, f: number, h = 0): Vec3 => {
      const [x,z] = line[i], [u,v] = normals[i];
      return [x + u*f, h + (i === line.length-1 && road === m.dark ? .17 : grade), z + v*f];
    };
    for (let i = 1; i < line.length; i++) {
      const a = widths[i-1], b = widths[i];
      const strip = (mat: Members, l: number, r: number, y = 0) =>
        mat.quad(cross(i-1,l*a,y),cross(i,l*b,y),cross(i,r*b,y),cross(i-1,r*a,y));
      strip(road,-1,1);
      road.quad(cross(i-1,-a),cross(i-1,-a,-.24),cross(i,-b,-.24),cross(i,-b));
      road.quad(cross(i-1,a),cross(i,b),cross(i,b,-.24),cross(i-1,a,-.24));
      for (const side of [-1,1]) strip(m.edge,(side*inset-paint/2)/widths[0],
        (side*inset+paint/2)/widths[0], .011);
    }
  }
  ribbon([[-80,-41.639],[-76,-37.3],[-68.4,-21.8],[-66.9,-8.4],[-66.5,-5.8],
    [-66.4,4.3],[-68.1,33.9],[-68.8,46.1],[-69.2,49.6]],
    [2.36,2.36,2.36,2.36,2.36,2.36,2.36,1.57,1],m.dark,2.18,.093,.053,1.475);
  ribbon([[-80,-4],[-77.1,-4],[-74.8,-3.6],[-72.9,-2.4],[-71.65,-.39],
    [-71.16,2.08],[-71.63,15.5],[-72.57,32.8],[-72.38,38.3],[-71.62,42.5],[-70.04,46.2]],
    [1.825,1.825,1.825,1.825,1.825,1.825,1.825,1.825,1.635,1.49,.89],m.run,1.66,.081,.07,1);
}

// Heights and planting centres are inferred from canopy masses. Preserve
// the north shelter belt, the break at the west entrance, and open lawn
// below the hall. Smaller crowns sit on the margins of the larger groups.
type Plant = [x: number, z: number, height: number, spread: number];
const trees: Plant[] = [
  [-74,-53,10,4.6],[-67,-47,11.7,4.4],[-62.3,-41,9.3,4.5],[-56.5,-44.6,13.8,4.5],
  [-51,-38.3,11.1,4.7],[-44,-40,12.9,5.2],[-36,-39.5,10.9,4.9],[-30,-37,9.2,3.9],
  [-24.6,-38,12.3,3.5],[-18.2,-35,10.9,4.3],[-12.4,-33,10.4,3.7],[-6,-33.5,11.4,4.5],
  [1,-31.5,9.4,3.5],[8,-30.3,11.7,4.1],[13,-29,10.9,3.7],[19.6,-28.3,9.8,4.61],
  [26,-30.6,8.2,3.7],[32,-30,10.6,4.53],[39,-29,12.7,4.31],[47,-31.1,11.4,5.3],
  [54.5,-33,12.1,4.8],[62,-31.3,10.2,5.1],[68.1,-35.4,8.9,3.7],
  // Tall, narrow row behind the ramp. The bridge approach and the
  // transverse walk at z=-8 remain clear up to the hall's west corner.
  [-65.6,-29.8,8.9,2.6],[-61.9,-26.4,11.4,3.1],[-60,-19,13.1,3.1],
  [-57.6,-32.1,12.6,3.7],[-55,-24.5,12.9,3.5],[-53.6,-16.6,11.5,3.65],
  [-49.8,-29.2,9.7,3.31],[-47,-21.7,12.1,3.87],[-45.2,-13.1,9.1,3.91],
  [-75.8,-22.8,7.9,3.05],[-60,2.4,10.5,3.53],[-56.2,9.1,12.4,4.1],
  [-60.4,14.8,9.4,3.65],[-55.3,22.2,10.5,3.94],[-59.5,28.9,12.2,4.41],
  [-56.8,37.4,9.2,4.3],[-50.5,42.2,8.8,4.46],[-46.7,49.5,7.9,4.25],
  [-38,51.8,7.52,3.5],[-32.3,45.3,6.27,3.74],
  // Roadside clumps and lawn facing the long reach of the Chuanyang.
  [63,-24,11.3,5.8],[56.7,-18,9.7,4.7],[49.2,-21,8.1,4.32],
  [68,-12.4,11.6,5.17],[62.3,-6.3,9.4,4.38],[52.7,-4.1,10.5,5.76],
  [44.2,2.3,8.3,4.67],[66,2.6,9.8,4.6],[63.6,10.3,11.8,5.08],
  [70.7,14.2,8.6,3.42],[58.1,17.7,9.6,4.67],[63.7,23.6,10.7,5.2],
  [55.8,29.8,7.8,4.03],[49.2,32.1,6.3,3.5],[21.9,37.5,7.8,3.9],
  [14,39.9,6.9,3.41],[8.9,44.1,6.1,3.19],
];

function planting({m}: Kit) {
  let seed = 298135192;
  const random = () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Shallow grass ridges in the open parts of the plan. Their margins
  // fall below the existing park mesh at y=-.10. Leave the paths and
  // the rectangular paved apron in front of the hall at their own grade.
  const lawns: [number,number,number,number,number][] = [
    [-49.5,20.5,7.3,19.9,.44],[-46.5,39.1,11.3,8.6,.42],[-39.8,53,11.4,5.9,.21],
    [-5.1,34.5,7.5,11,.27],[15.2,34.7,24.8,11.8,.38],[36.3,32.6,16.9,10.7,.39],
    [46.6,17.8,10.5,23.8,.32],[56.2,7.5,8.1,21.7,.28],[67.7,1.2,8.6,33.4,.44],
    [61.7,30.1,13.2,7.8,.22],[18.8,46.6,16.5,4.3,.21],
  ];
  for (const [x,z,rx,rz,h] of lawns) {
    const rim = (i: number, r: number, y: number): Vec3 => {
      const t = tau*(i%12)/12, d = r*(.92 + .07*Math.sin(t*3+x) + .065*Math.cos(t*5-z));
      return [x+rx*d*Math.cos(t),y,z+rz*d*Math.sin(t)];
    };
    for (let i = 0; i < 12; i++) {
      const a = rim(i,.59,h*.58), b = rim(i+1,.59,h*.58);
      m.lawn.triangle([x-.17*rx,h,z+.11*rz],b,a);
      m.lawn.quad(a,b,rim(i+1,1,-.18),rim(i,1,-.18));
    }
  }
  // Two interleaved whorls per lobe. The deep folds between them break
  // up the outline, while the darker underside reads across the river.
  function lobe([x,y,z]: Vec3, r: number, h: number, base: Members, sun: Members) {
    const angle = tau*random(), lean = r*(random()-.5)*.46;
    const whorl = (level: number, size: number, skew: number, rotation: number) =>
      Array.from({length:5}, (_,i): Vec3 => {
        const a = angle + (i+rotation+random()*.17)*tau/5, d = r*size*(.8+random()*.32);
        return [x+Math.cos(a)*d + lean*level, y+h*(level+random()*.315),z+Math.sin(a)*d*skew];
      });
    const low = whorl(-.48,1,.92,0), high = whorl(.23,.85,.83,.37);
    const toe: Vec3 = [x-lean,y-.89*h,z], tip: Vec3 = [x+lean,y+h,z+.16*r];
    for (let i = 0; i < 5; i++) {
      const j = (i+1)%5;
      base.triangle(toe,low[i],low[j]);
      base.triangle(low[i],high[i],low[j]);
      (i%3 ? sun : base).triangle(high[i],high[j],low[j]);
      sun.triangle(tip,high[j],high[i]);
    }
  }

  function sapling(x: number, z: number, h: number, r: number, index: number) {
    const tilt = random()*tau, slender = h/r > 3.15, crown = slender ? .61 : .54;
    const joint: Vec3 = [x+.24*Math.cos(tilt),h*(slender ? .26 : .32),z+.24*Math.sin(tilt)];
    m.dark.strut([x,-.31,z],joint,.035*h,5);
    for (let j = 0; j < 5; j++) {
      const a = tilt + 2.4*j, apex = j === 4;
      const distance = r*(apex ? .092 : .46 + random()*.16);
      const y = h*(apex ? .781 : crown + j*.032 + (random()-.5)*.184);
      const p: Vec3 = [x+Math.cos(a)*distance,y,z+Math.sin(a)*distance];
      m.dark.strut(joint,p,h*(apex ? .022 : .013),3);
      const shade = index%6 === 1 || (apex && index%3 !== 0);
      const bright = shade || (j === 3 && index%3 === 0);
      lobe(p,r*(apex ? .65 : .525+random()*.137),h*(apex ? .25 : slender ? .29 : .22),
        shade ? m.leaf : m.pine, bright ? m.tip : m.leaf);
    }
    // Low irregular skirt fades out below the existing park surface.
    // Keep the roots visible beneath the canopy rather than covering
    // the whole bed with a raised polygon at one elevation.
    const ground = (theta: number, radius: number, y: number): Vec3 => [
      x+r*radius*Math.cos(theta),y,z+r*radius*.79*Math.sin(theta)];
    const top: Vec3 = [x,.108,z];
    for (let i = 0; i < 7; i++) {
      const a = tilt + tau*i/7, b = tilt + tau*(i+1)/7;
      const q = ground(a,.41,.052), p = ground(b,.41,.052);
      m.pine.triangle(top,p,q);
      m.leaf.quad(q,p,ground(b,.97,-.19),ground(a,.97,-.19));
    }
  }
  trees.forEach(([x,z,h,r],i) => sapling(x,z,h,r,i));
  // Loose hedges along the inner edge of the approach and under the
  // eastern shelter belt stop at the open vista around the red tower.
  const beds: Plan[] = [
    [[-74.1,-48.8],[-56.6,-38.8],[-44.2,-32.7],[-30.6,-29.1]],
    [[-62.7,-17.7],[-54.2,-12.6],[-43.1,-10.2]],
    [[-61.3,-.6],[-60.3,11.4],[-62.5,24.3],[-60.7,37.1],[-51.1,49]],
    [[-45.2,53.5],[-39.4,54.7],[-32.4,51.1]],
    [[39.7,-29.8],[52.3,-23.5],[64.1,-23.5],[68.9,-15.2]],
    [[69.5,-4],[68,9.4],[67,20.5],[58,28.6],[46.7,34.2]],
    [[24.3,40.2],[14.5,43.2],[6.1,47.6]],
  ];
  for (const bed of beds) {
    for (let i = 1; i < bed.length; i++) {
      const a = bed[i-1], b = bed[i], n = Math.ceil(length(a,b)/2.23);
      for (let j = 0; j < n; j++) {
        const t = (j+random()*.36)/n, h = .57+random()*.69;
        const x = a[0]+t*(b[0]-a[0]) + random()-.5, z = a[1]+t*(b[1]-a[1]) + random()-.5;
        lobe([x,.37*h,z],1.16+random()*.93,h,m.pine,random()<.23 ? m.tip : m.leaf);
      }
    }
  }
}

export const bankAA05: ShanghaiSite = {
  key: 'bankAA05', ways: [],
  build(lots, material) {
    const k = kit(lots,material);
    promenade(k);
    approaches(k);
    forecourt(k);
    planting(k);
    for (const member of Object.values(k.m)) member.flush();
    const result = k.group();
    result.userData.reconstruction = {
      source: 'OSM 298135192 and 39089120, IFLA APR Yaohua Park plan, AND Chuanyang River Bridge photographs',
      estimated: ['tree centres and crown spread', 'bridge landing grades', 'floodwall sections and lights'],
    };
    return result;
  },
};
