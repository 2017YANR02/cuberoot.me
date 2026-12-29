import { block, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Yaohua Park, between the north landing of the historic wharf and the
// pumping station. OSM contributors: 298135192 / 71118319 for the wall,
// 730658599, 441860473, 1382603245 and 1038601338 for the paths.
// https://www.openstreetmap.org/way/730658599
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107165/219521
// The crossing has stone setts, flower strips between the two tracks,
// staked trees, timber seats and low ground lights. The gaps either side
// of the service enclosure and the woodland masses follow the aerial.
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111124234Q3&pos=2_6&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111118202Q3&pos=2_6&z=4
// Individual stems, bedding relief, furniture spacing and lighting inferred.
const north = 9408, south = 9502.1, deck = 2.72;
const centre: Point = [-3045,9455];
const at: Face = (x,y,z=0) => [x-centre[0],y,z-centre[1]];
const slope = 49.7/174.2, scale = Math.hypot(1,slope);
const shore = (z: number) => -3138+slope*(z-9327.9);
const east = (z: number) => -2993+59.8*(z-9383.2)/376.1;
// A section has a constant world Z, including at the two cut planes.
const bank: Face = (z,y,out=0) => at(shore(z)-scale*out,y,z);
const run: Plan = [[-3083.17,9401.21],[-3084.79,9409.98],[-3089.91,9458.1],
  [-3085.51,9469.38],[-3073.57,9499.99],[-3032.22,9559.78]];
const bike: Plan = [[-3078.4,9399.1],[-3080.7,9408],[-3082.7,9416.8],
  [-3081,9434.5],[-3076.3,9452.4],[-3069.2,9465.8],[-3060.4,9482.4],[-3039.9,9504.2]];
const cross = (x: number) => 9465.8-(x+3069.2)*.2158;

function sample(points: Plan, z: number) {
  let i = 1;
  while (i<points.length-1 && points[i][1]<z) i++;
  const [x0,z0] = points[i-1], [x1,z1] = points[i];
  return x0+(x1-x0)*(z-z0)/(z1-z0);
}
function offset(points: Plan, d: number) {
  const shifted = points.map((_,i) => offsetPoint(points,i,d));
  return (z: number) => sample(shifted,z);
}

function palette({g,finish}: ReturnType<typeof block>) {
  return {
    wall: new Members(g, exteriorFinish(finish('Weathered concrete',0xa29e93,.04,.86,.064),'cladding')),
    flags: new Members(g, exteriorFinish(finish('Grey paving',0x89867f,.024,.85,.035),'terrace')),
    metal: new Members(g, finish('Dark posts and stems',0x373b34,.12,.77,.011)),
    track: new Members(g, exteriorFinish(finish('Running track',0x974e43,.015,.88,.017),'tarmac')),
    lamp: new Members(g, finish('Warm shields',0xffd9a3,.08,.39,2.36)),
    deep: new Members(g, bedding(finish('Camphor shadows',0x294d37,.012,.93,.009))),
    lawn: new Members(g, bedding(finish('Ground cover',0x587b41,.01,.9,.018))),
    bloom: new Members(g, bedding(finish('Golden foliage',0xb4b451,.01,.91,.015))),
    leaf: new Members(g, plantMaterial(finish('Sunlit shoots',0xa6c080,.01,.91,.022))),
  };
}
type Palette = ReturnType<typeof palette>;

function riverEdge(m: Palette) {
  const mid = (south+north)/2, span = south-north;
  solid(m.wall,bank,[mid,.73,.27],[span,3.92,.59]);
  solid(m.flags,bank,[mid,2.632,.327],[span,.085,.631]);
  solid(m.wall,bank,[mid,2.84,.31],[span,.29,.68]);
  solid(m.metal,bank,[mid,.26,.58],[span,.41,.077]);
  const taper = 9498.13;
  m.flags.quad(bank(north,deck,-.03),bank(taper,deck,-.03),bank(taper,deck,-3.8),bank(north,deck,-3.8));
  m.flags.triangle(bank(taper,deck,-.03),bank(south,deck,0),bank(taper,deck,-3.8));
  for (let j=1; j<13; j++) {
    const z = north+j*span/13;
    solid(m.flags,bank,[z,1.55,.569],[.046,2.181,.024]);
    solid(m.metal,bank,[z,2.824,.655],[.025,.227,.02]);
  }
  for (const z of [9415.9,9437.7,9460.2,9482.8]) {
    solid(m.metal,bank,[z,2.448,.586],[1.67,.231,.115]);
    solid(m.lamp,bank,[z,2.428,.653],[1.43,.105,.067]);
    solid(m.flags,bank,[z,2.549,.632],[1.773,.076,.201]);
  }

  // Seven metres of grassy bank between the crest and the park. The
  // historic landing takes the last section down to its surveyed foot.
  const base = (-3107.5+63.3*(south-9418.9)/219-.965-shore(south))/scale;
  const join = (t: number, side: number) => bank(9419.12+side-2.782*t,deck-2.90*t,-3.8-7.7*t);
  const edge = (z: number, t: number) => {
    const a = Math.max(0,(z-taper)/(south-taper));
    const toe = Math.min(11.5,(jogWest(z)-.64-shore(z))/scale);
    const d = (3.8+(toe-3.8)*t)*(1-a)+base*t*a;
    return bank(z,deck-(2.9-.192*a)*t,-d);
  };
  // Thin the high paving to match the short bank at the quay, without
  // covering the neighbouring deck or extending the wall into the pier.
  const before = (t: number) => join(t,-1.68);
  const after = (t: number) => join(t,1.68);
  for (const [a,b] of [[0,.49],[.49,1]]) {
    m.lawn.quad(edge(north,a),before(a),before(b),edge(north,b));
    let left = after(a), right = after(b);
    const stations = [9439,9446,9452.4,9458.1,9469.38,9481,taper,south];
    for (const z of stations) {
      const l = edge(z,a), r = edge(z,b);
      m.lawn.quad(left,l,r,right);
      left = l;
      right = r;
    }
  }
  for (let i=0; i<17; i++) {
    const u = i/17, v = (i+1)/17, h = deck-(deck-.021)*u, next = deck-(deck-.021)*v;
    const point = (d: number, s: number, y: number): Vec3 => {
      const [x,,z] = join(d,s);
      return [x,y,z];
    };
    const a = point(u,-1.68,h), b = point(u,1.68,h);
    const c = point(v,1.68,h), d = point(v,-1.68,h);
    const e = point(v,1.68,next), f = point(v,-1.68,next);
    m.flags.quad(a,b,c,d);
    m.wall.quad(d,c,e,f);
    m.flags.triangle(a,d,f);
    m.flags.triangle(b,e,c);
  }
  for (const side of [-1.578,1.578]) {
    const hand = (t: number, h: number): Vec3 => {
      const [x,,z] = join(t,side);
      return [x,deck-(deck-.021)*t+h,z];
    };
    for (const y of [.59,1.07]) m.metal.strut(hand(0,y),hand(1,y),.059);
    for (let i=0; i<=4; i++) m.metal.strut(hand(i/4,-.061),hand(i/4,1.08),.079);
  }
}

const jogWest = offset(run,1.825), jogEast = offset(run,-1.825);
const bikeWest = offset(bike,2.36), bikeEast = offset(bike,-2.36);
function paths(m: Palette) {
  // The paths touch briefly at the north fork and diverge on the
  // approach to the wharf. Keep the old footway leg open at the stairs.
  const stations = [north,9410,9416.8,9422,9434.5,9446,9452.4,9458.1,9465.8,9469.38,9482.4,9499.99,south];
  const jog = (z: number, t: number, h=.07) => {
    const west = z===south ? -3074.37 : jogWest(z);
    const right = z===south ? -3069.93 : Math.min(jogEast(z),bikeWest(z)-.047);
    return at(west+(right-west)*t,h,z);
  };
  const lane = (z: number, t: number, h=.047) => at(bikeWest(z)*(1-t)+bikeEast(z)*t,h,z);
  for (let i=1; i<stations.length; i++) {
    const a = stations[i-1], b = stations[i];
    m.track.quad(jog(a,0),jog(b,0),jog(b,1),jog(a,1));
    const v = (z: number, t: number) => lane(z,t,z===south ? .053 : .047);
    m.metal.quad(v(a,0),v(b,0),v(b,1),v(a,1));
    for (const s of [0,1]) {
      const l = s ? b : a, r = s ? a : b;
      m.track.quad(jog(l,s,-.126),jog(r,s,-.126),jog(r,s),jog(l,s));
      m.metal.quad(lane(l,s,-.126),lane(r,s,-.126),v(r,s),v(l,s));
    }
    // A shallow grass verge below the separate mapped paths. Do not
    // claim the underlying park or its small service building.
    const verge = (z: number, t: number) => {
      const start = shore(z)+3.85*scale;
      return at(start+(east(z)-.12-start)*t,-.055+.022*Math.sin(5*t+z*.089),z);
    };
    for (let j=0; j<6; j++) {
      const l = j/6, r = (j+1)/6;
      m.lawn.quad(verge(a,l),verge(b,l),verge(b,r),verge(a,r));
    }
    for (const t of [0,.978]) {
      const line = (z: number, h: number) => lane(z,z===south ? h*.921+0.0395 : h,z===south ? .064 : .059);
      const paint = (z: number, h: number) => jog(z,z===south ? h*.93+.035 : h,z===south ? .082 : .084);
      m.wall.quad(line(a,t),line(b,t),line(b,t+.022),line(a,t+.022));
      m.wall.quad(paint(a,t),paint(b,t),paint(b,t+.022),paint(a,t+.022));
    }
    const n = Math.ceil(Math.hypot(b-a,sample(bike,b)-sample(bike,a))/1.114);
    for (let j=0; j<n; j++) {
      const z = a+(b-a)*(j+.5)/n;
      const x = (bikeWest(z)+bikeEast(z))/2;
      const point = (k: number) => at(x+.076*Math.cos(k*Math.PI/3),.069,z+.076*Math.sin(k*Math.PI/3));
      for (let k=1; k<=4; k++) m.wall.triangle(point(0),point(k+1),point(k));
    }
  }

  // Over the old stones the footpath is slightly wider than the one
  // in the map. Leave the cycle and running surfaces continuous.
  const crossing = (x: number, side: number) => at(x,.029,cross(x)+side);
  for (const [l,r] of [[-3085.51,-3069.2],[-3069.2,-2984.1]]) {
    m.flags.quad(crossing(l,1.575),crossing(r,1.575),crossing(r,-1.575),crossing(l,-1.575));
    for (const k of [-1.575,1.404]) {
      const kerb = (x: number, s: number) => at(x,.041,cross(x)+s);
      m.wall.quad(kerb(l,k+.17),kerb(r,k+.17),kerb(r,k),kerb(l,k));
    }
  }

  // Hardstand along the west and south sides of the small, fenced
  // compound in the aerial. No extra tower or service hut on the lot.
  const apron = (a: Point,b: Point,c: Point,d: Point) => {
    const point = ([x,z]: Point) => at(x,.016,z);
    m.flags.quad(point(a),point(b),point(c),point(d));
  };
  apron([-3052.8,9419],[-3047.32,9440.81],[-3038.64,9438.78],[-3043.67,9417.39]);
  apron([-3038.64,9438.78],[-3038.26,9440.64],[-3013.06,9435.17],[-3013.52,9433.04]);
  for (let i=0; i<=9; i++) {
    const x = -3041.31+i*4.27, z = 9416.18-i*.835;
    m.metal.strut(at(x,-.144,z),at(x,1.68,z),.099);
  }
  for (const y of [.23,1.48]) m.metal.strut(at(-3041.31,y,9416.18),at(-3002.88,y,9408.665),.081);

  // Blocks of golden flowers in low planting, separated by shallow
  // ridges of groundcover. Preserve a clear strip along each kerb.
  const bed = (z: number, t: number, h: number) => {
    const a = jogEast(z)+.54, b = bikeWest(z)-.44;
    return at(a+(b-a)*t,h,z);
  };
  for (const [i,[l,r]] of [[9424,9430],[9430,9434.5],[9434.5,9440],[9440,9446.5],[9446.5,9452.4],
    [9452.4,9458.1],[9458.1,9464],[9472.1,9475.54],[9475.54,9482],[9482,9486.23]].entries()) {
    const near = (t: number) => bed(l,t,.151+.107*Math.sin(t*5.12+i));
    const far = (t: number) => bed(r,t,.149+.093*Math.cos(t*5.22+i));
    const shade = [m.lawn,m.bloom,m.deep,m.lawn,m.bloom,m.deep,m.lawn,m.bloom,m.lawn,m.deep][i];
    for (let j=0; j<5; j++) {
      const a = j/5, b = (j+1)/5;
      shade.quad(near(a),far(a),far(b),near(b));
      shade.quad(near(a),near(b),bed(l,b,-.119),bed(l,a,-.119));
      shade.quad(far(b),far(a),bed(r,a,-.119),bed(r,b,-.119));
    }
    for (const side of [0,1]) {
      const a = side ? near(side) : far(side), b = side ? far(side) : near(side);
      shade.quad(a,b,[b[0],-.132,b[2]],[a[0],-.132,a[2]]);
    }
    if (r<9434) continue;
    for (let j=0; j<7; j++) {
      const t = .1+(j+.3)/9;
      const z = (r+l)/2+.272*(r-l)*Math.sin(i*1.17+j*3.94);
      const tuft = shade===m.deep ? m.lawn : j%3 ? shade : m.bloom;
      const centre = bed(z,t,.392+.108*Math.cos(i*.66+j*2.48));
      const a = bed(z-.63,t-.074,.061), b = bed(z+.671,t-.043,.053), c = bed(z+.142,t+.089,.071);
      tuft.triangle(a,b,centre);
      tuft.triangle(b,c,centre);
      tuft.triangle(c,a,centre);
    }
  }
}

function fixtures(m: Palette) {
  // A low rail returns into the historic wharf's open apron. The levels
  // and set-back follow the handrail on the adjoining reach upstream.
  for (const y of [3.27,3.77]) {
    solid(m.metal,bank,[(north+9495)/2,y,.28],[9495-north,.06,.06]);
  }
  for (let i=0; i<=25; i++) {
    const z = 9408.1+i*(9495-9408.1)/25;
    m.metal.strut(bank(z,2.962,.28),bank(z,3.794,.28),.068);
  }
  const head = (x: number, z: number, y: number, h: number) => {
    drum(m.metal,at,x,z,y-.12,y+.34,.156,.134,6);
    drum(m.metal,at,x,z,y+.34,y+h-.49,.096,.071,7,false,false);
    drum(m.metal,at,x,z,y+h-.49,y+h-.36,.099,.279,7,false,false);
    drum(m.lamp,at,x,z,y+h-.36,y+h-.11,.234,.278,7,false,false);
    drum(m.metal,at,x,z,y+h-.11,y+h,.324,.085,7);
  };
  for (const z of [9423.22,9451.19,9476.25,9493.62]) {
    head(shore(z)+1.024,z,deck,4.37);
  }
  for (const z of [9416.35,9446.8,9473.72,9495.31]) {
    head(bikeEast(z)+.824,z,-.046,4.88);
  }
  for (const z of [9428.76,9461.33,9488.96]) {
    // Open-backed seats sit just inside the parapet, facing the river.
    for (let i=0; i<4; i++) {
      solid(m.track,bank,[z,deck+.493,-3.013-i*.137],[1.912,.061,.123]);
    }
    for (const d of [-.648,-.821]) solid(m.track,bank,[z,deck-d,-3.492],[1.912,.143,.057]);
    for (const sign of [-1,1]) {
      const u = z+sign*.677;
      m.metal.chain([bank(u,deck+.005,-2.991),bank(u,deck+.429,-3.152),
        bank(u,deck+.429,-3.49),bank(u,deck+.916,-3.552)],.066);
      m.metal.strut(bank(u,deck-.012,-3.453),bank(u,deck+.46,-3.347),.068);
    }
  }
  for (let i=0; i<8; i++) {
    const x = -3058.2+i*9.813, z = cross(x)+(i%2 ? -2.35 : 2.35);
    solid(m.metal,at,[x,.124,z],[.179,.53,.202]);
    solid(m.lamp,at,[x,.374,z],[.189,.092,.221]);
    solid(m.metal,at,[x,.454,z],[.231,.073,.24]);
  }
}

// Use a separate silhouette for every main fork. Within one crown, the
// darker lower boughs shelter the lawn, while sprays of fine branches use
// the same masked leaf atlas as the rest of the Pudong riverfront.
function planting(m: Palette) {
  let seed = 2947733;
  const rand = () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const circle = (u: number) => Math.PI*2*u;
  const lawn = (x: number, z: number, w: number, h: number, size: number, n: number) => {
    const theta = circle(rand()), r = size*(.75+.27*rand());
    const height = (v: number) => h*(.84+.25*Math.cos(v*2.5+theta));
    const outline = Array.from({length:n},(_,i) => {
      const a = theta+circle(i/n), k = .78+rand()*.35;
      return at(x+w*k*Math.cos(a),-.088,z+r*k*Math.sin(a));
    });
    const tip = at(x,.58*h,z);
    for (let i=0; i<n; i++) {
      const a = outline[i], b = outline[(i+1)%n];
      const base = (point: Vec3, t: number): Vec3 =>
        [tip[0]*.28+point[0]*.72,height(t),tip[2]*.28+point[2]*.72];
      const c = base(a,i), d = base(b,(i+1)%n);
      m.deep.quad(a,c,d,b);
      (i%4 ? m.deep : m.lawn).triangle(c,tip,d);
    }
  };

  function tree(x: number, z: number, height: number, radius: number, accent = false) {
    const phase = circle(rand()), slender = radius/height<.277;
    const lean = .21+rand()*.338;
    const fork = at(x+lean*Math.cos(phase),height*(slender ? .322 : .368),z+lean*Math.sin(phase));
    const root = at(x,-.397,z);
    const trunk = .019*height+.053;
    m.metal.strut(root,fork,trunk,5);
    // Offset the footprint slightly inland so path edges remain open.
    const contact = at(x,.014,z);
    const around = (i: number) => at(x+radius*.426*Math.cos(circle(i/7)),-.019,z+radius*.373*Math.sin(circle(i/7)));
    for (let i=0; i<7; i++) m.deep.triangle(contact,around(i+1),around(i));
    const sun = accent ? m.bloom : rand()<.73 ? m.lawn : m.deep;
    for (let j=0; j<4; j++) {
      const angle = phase+circle(j/3)+rand()*.38;
      const reach = radius*(j===3 ? .086 : .447+.142*rand());
      const width = radius*(.524+.159*rand());
      const cx = x+Math.cos(angle)*reach, cz = z+Math.sin(angle)*reach;
      const cy = height*(j===3 ? .796 : .539+.06*j+rand()*.069);
      const dy = height*(slender ? .301 : .229)*(.791+rand()*.318);
      const low = at(cx-.239*Math.cos(angle),cy-dy,cz-.137*Math.sin(angle));
      const high = at(cx+width*.177*Math.cos(angle),cy+dy,cz+width*.147*Math.sin(angle));
      m.metal.strut(fork,at(cx,cy-.34*dy,cz),trunk*.503,3);
      const ring = Array.from({length:5},(_,i) => {
        const t = angle+circle(i/5)+rand()*.31;
        const r = width*(.791+rand()*.379);
        const lo = at(cx+r*Math.cos(t),cy+dy*(rand()*.45-.583),cz+r*Math.sin(t));
        const hi = at(cx+.784*r*Math.cos(t+.135),cy+dy*(.283+rand()*.392),cz+.784*r*Math.sin(t+.135));
        return { t,lo,hi };
      });
      for (let i=0; i<5; i++) {
        const {t,lo,hi} = ring[i], next = ring[(i+1)%5];
        m.deep.triangle(low,lo,next.lo);
        (j===3 || rand()>.515 ? sun : m.deep).quad(lo,hi,next.hi,next.lo);
        (rand()<.137 && accent ? m.lawn : sun).triangle(hi,high,next.hi);
        if (i===4) continue;
        // The card leans out from inside the branch. Its lower edge is
        // hidden by the dense foliage, giving the cutout an uneven tip.
        const h = dy*(.418+.626*rand()), q = width*(.316+.258*rand());
        const px = cx+width*.552*Math.cos(t), pz = cz+width*.552*Math.sin(t);
        const py = cy+dy*(.632*rand()-.263);
        const shoot = (k: number, side: number) => at(
          px+width*.684*k*Math.cos(t)-q*side*Math.sin(t),
          py+h*k+side*.207*q*Math.sin(t*4),
          pz+width*.684*k*Math.sin(t)+q*side*Math.cos(t));
        m.leaf.quad(shoot(0,-1),shoot(1,-1),shoot(1,1),shoot(0,1),.002,.995,.445,.005);
      }
    }
  }

  // The existing mapped service hut at (-3009,9433) and its hardstand
  // occupy the north-east clearing. The footpath east of the stone
  // crossing keeps a gap between the two larger woodland masses.
  const groups = [
    // Slender trees behind the cycle track.
    [-3073.83,9413.83,8.1,2.98],[-3075.8,9423.41,7.6,3.03],[-3074.15,9432.3,9.3,3.17],
    [-3072.03,9440.87,10.4,3.7],[-3069.53,9449.15,7.66,3.06],[-3066.01,9457.63,8.14,3.49],
    [-3058.46,9472.42,9.32,3.72],[-3054.72,9480.24,10.35,3.63],[-3047.89,9486.27,8.11,3.2],
    [-3041.31,9493.11,8.68,3.47],
    // North belt alongside the pumping station.
    [-3064.34,9415.12,11.92,5.1],[-3053.6,9416.11,12.48,5.4],[-3043.81,9414.55,8.4,3.6],
    [-3036.17,9415.3,11.3,4.9],[-3025.1,9415.08,9.2,4.4],[-3016.28,9414.1,8.3,3.9],
    [-3006.21,9415.74,8.68,3.81],[-2997.56,9416.5,11.2,3.44],
    [-3065.61,9424.07,13.52,5.58],[-3057.11,9424.93,10.7,4.93],[-3060.21,9432.85,12.54,5.93],
    [-3066.7,9438.27,8.37,3.8],[-3053.02,9439.83,10.05,4.82],[-3043.5,9442.41,8.23,3.67],
    [-3060.6,9445.3,13.21,5.84],[-3055.38,9452.58,10.88,4.71],[-3043.21,9452.51,11.85,5.4],
    [-3031.18,9448.84,10.41,4.83],[-3021.3,9447.41,9.23,3.88],[-3011.37,9443.6,9.73,3.84],
    [-3001.75,9440.63,12.39,4.33],[-2995.18,9433.22,9.37,3.41],
    // South of the crosswalk the canopy is deeper and more continuous.
    [-3049.84,9469.3,12.61,5.58],[-3039.88,9468.1,9.12,4.36],[-3028.27,9466.86,14.72,5.84],
    [-3019.21,9462.13,13.59,5.54],[-3007.84,9460.38,11.32,4.95],[-2998.77,9458.13,9.7,4.4],
    [-2989.31,9456.3,10.47,4.67],[-3045.28,9476.97,12.12,5.3],[-3034.07,9475.65,13.82,6.33],
    [-3024.35,9474.36,10.68,4.11],[-3014.19,9470.75,11.45,5.16],[-3003.91,9468.65,13.22,4.78],
    [-2995.11,9465.74,12.4,5.4],[-2985.73,9464.38,12.62,4.53],
    [-3036.2,9484.52,11.43,5.63],[-3027.05,9483.13,10.56,4.48],[-3018.71,9480.63,9.67,4.52],
    [-3010.53,9479.77,13.11,5.67],[-3001.55,9477.12,13.65,5.46],[-2991.28,9476.23,14.1,5.73],
    [-2983.17,9473.66,12.7,3.28],[-3028.19,9493.11,12.23,5.31],[-3015.92,9495.22,10.51,4.04],
    [-3006.91,9490.78,13.9,5.41],[-2997.64,9487.68,12.3,4.92],[-2987.44,9485.8,8.48,3.92],
    [-2981.25,9493.7,13.27,3.23],[-2993.15,9496.1,11.81,4.43],
    // Broadleaf clumps in the flower beds and on the river side.
    [-3091.16,9424.78,7.42,3.11],[-3094.28,9432.76,8.47,3.14],
    [-3084.17,9443.73,8.68,3.56],[-3085.22,9451.76,12.72,4.86],[-3082.53,9459.73,10.73,4.62],
    [-3077.69,9475.48,8.23,3.86],[-3071.21,9486.49,9.6,4.31],[-3063.57,9494.82,10.45,4.33],
    [-3054.16,9495.27,8.3,3.54],
    [-3078.05,9463.61,8.89,3.66],[-3053.76,9466.26,11.76,4.92],[-3035.85,9454.42,10.93,4.84],
    [-3012,9449.69,11.48,4.52],[-3065.89,9479.1,8.21,3.38],
  ];
  for (const [i,[x,z,h,r]] of groups.entries()) {
    tree(x,z,h,r,[4,17,27,39,48,61].includes(i));
    if ([0,4,7,60].includes(i)) {
      for (let k=0; k<3; k++) {
        const theta = circle(k/3+.11);
        m.metal.strut(at(x+1.06*Math.cos(theta),-.1,z+1.06*Math.sin(theta)),at(x,2.37,z),.071,3);
      }
    }
  }
  for (const [x,z,w,h,d] of [[-3063,9427,7,1.19,9],[-3055,9447,11,1.05,7],[-3036,9448,9,1.18,3.68],
    [-3000,9439,5.8,1.3,3.14],[-3041,9473.2,11,1.53,6.25],[-3020,9473,12,1.06,8.6],
    [-2995,9465,11,1.14,6.83],[-2992,9484,9.1,1.28,9.73],[-3013,9490,10.91,1.26,6.48],
    [-3030,9485,6.24,1.35,5.76],[-3058,9494,8.22,.82,3.74]]) {
    lawn(x,z,w,h,d,11);
  }
}

export const bankAA08: ShanghaiSite = {
  key: 'bankAA08', ways: [],
  build(lots, material) {
    const site = block('Yaohua north wharf promenade', centre, lots, material);
    const m = palette(site);
    riverEdge(m);
    paths(m);
    fixtures(m);
    planting(m);
    for (const member of Object.values(m)) member.flush();
    return site.group();
  },
};
