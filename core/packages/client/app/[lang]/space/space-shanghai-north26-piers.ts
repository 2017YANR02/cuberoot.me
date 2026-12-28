import { DoubleSide } from 'three';
import { between, block, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-landing-kit';
import { anchor, at, cuts, deck, east, gates, low, west } from './space-shanghai-bund-landing-plan';
import { boarding as eastFloor } from './space-shanghai-bund-pier-east-kit';
import { boarding as westFloor, quay } from './space-shanghai-bund-pier-west-kit';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Two different parked arms, on the same OSM survey as the baked halls.
// SPARK shows the orientation of the eastern arm and the jogging path.
// The glass screens, hanging carrier and exposed guides use the street
// photograph for proportions. Clamp spacing and section sizes are estimates.
// https://sparkarchitects.com/work/shanghai-international-cruise-terminal
// https://you.ctrip.com/sight/shanghai2/2041907.html
const ends = [-1, 1];
const arm = (a: Point, b: Point) => localFace(...a, Math.atan2(b[1]-a[1], b[0]-a[0]));

// The rack and cables already exist. Fit the channels to the outside of
// each mast and the bushes to the pair of braces under the carriage.
const westHoist: ShanghaiSite['build'] = (lots, material) => {
  const site = block('Boarding bridge 1 guides', [-595, 570], lots, material);
  const f = arm([8, 17.6], site.outline(656626142)[12]);
  const steel = new Members(site.g, site.finish('bead blasted faces', 0xa8b4b8, .42, .43, .146));
  const dark = new Members(site.g, site.finish('recessed guides', 0x343f46, .28, .52, .087));
  const u = 16.706, head = westFloor + 6.187;
  for (const side of ends) {
    const z = side*1.701;
    for (const [a, b] of [[quay+2.139, westFloor-.451], [westFloor+.646, head-.179]]) {
      box(dark, f, u, (a+b)/2, z+side*.233, .244, b-a, .032);
      for (const edge of ends) {
        box(steel, f, u+edge*.119, (a+b)/2, z+side*.251, .041, b-a, .073);
      }
    }
    for (const y of [quay+2.17, westFloor+.723, head-.263]) {
      box(steel, f, u, y, z+side*.288, .362, .124, .072);
      for (const edge of ends) {
        const x = u+edge*.113;
        site.g.beam(f(x, y, z+side*.32), f(x, y, z+side*.344), .055, dark.material, .055, true);
      }
    }
    for (const x of [u-1.903, u+1.903]) {
      const y = quay+1.091;
      box(steel, f, x, y, z+side*.292, .236, .241, .068);
      site.g.beam(f(x, y, z+side*.319), f(x, y, z+side*.37), .136, dark.material, .136, true);
    }
  }
  steel.flush();
  dark.flush();
  return site.group();
};

// The two original loose leads hang on the landward end of the carriage.
// The short, flat U carrier is on the opposite side under the air handler.
function carrier(f: Face, steel: Members, rubber: Members) {
  const centre = 36.394, z = -1.137, radius = .327;
  const top = eastFloor-.304, shoulder = top-1.316;
  const section = (angle: number, y: number) => {
    const p = (r: number, d: number) => f(centre-r*Math.cos(angle), y-r*Math.sin(angle), z+d);
    return [p(radius+.067, -.096), p(radius-.067, -.096),
      p(radius-.067, .096), p(radius+.067, .096)];
  };
  const path = [section(0, top),
    ...Array.from({ length: 11 }, (_, i) => section(Math.PI*i/10, shoulder)), section(Math.PI, top)];
  for (let i = 1; i < path.length; i++) {
    const a = path[i-1], b = path[i];
    for (let j = 0; j < 4; j++) {
      const n = (j+1)%4;
      rubber.quad(a[j], a[n], b[n], b[j]);
    }
  }
  for (const side of ends) {
    const x = centre+side*radius;
    box(steel, f, x, top+.026, z, .25, .228, .33);
    for (const y of [top-.183, shoulder+.143]) {
      box(steel, f, x, y, z, .163, .063, .216);
    }
  }
}

// Keep the glass inside the existing stone apron. Its front edge follows
// the park survey axis rather than the skew angle of the parked bridge.
function screens(f: Face, steel: Members, glass: Members) {
  const [x, , z] = f(35.11, 0);
  const apron = localFace(x, z, -.447);
  const front = -3.526, right = 3.54, width = 6.675, depth = 3.903;
  const post = (u: number, v: number) => {
    box(steel, apron, u, low+.037, v, .188, .083, .172);
    box(steel, apron, u, low+.826, v, .063, 1.546, .068);
    for (const h of [.368, 1.268]) box(steel, apron, u, low+h, v, .158, .073, .087);
  };
  const run = (frame: Face, length: number, count: number) => {
    const pitch = length/count;
    for (let j = 0; j < count; j++) {
      const a = j*pitch+.039, b = (j+1)*pitch-.039;
      glass.quad(frame(a, low+.126), frame(b, low+.126),
        frame(b, low+1.623), frame(a, low+1.623));
      steel.quad(frame(a, low+1.623), frame(b, low+1.623),
        frame(b, low+1.637), frame(a, low+1.637));
      for (const h of [low+.694, low+1.183]) {
        for (const ratio of [.22, .50, .78]) {
          const u = a+ratio*(b-a);
          steel.quad(frame(u-.065, h-.007, -.011), frame(u-.029, h-.045, -.011),
            frame(u+.063, h+.025, -.011), frame(u+.026, h+.061, -.011));
        }
      }
    }
  };
  for (let i = 0; i <= 5; i++) post(right-width*i/5, front);
  for (let i = 1; i <= 3; i++) post(right, front+depth*i/3);
  run((u, h, v = 0) => apron(right-width+u, h, front+v), width, 5);
  run((u, h, v = 0) => apron(right-v, h, front+u), depth, 3);
}

const eastHoist: ShanghaiSite['build'] = (lots, material) => {
  const site = block('Boarding bridge 2 equipment', [-319.8, 429.4], lots, material);
  const plan = site.outline(656626143);
  const f = arm(between(plan[10], plan[14], .5), plan[12]);
  const steel = new Members(site.g, site.finish('satin clamps', 0xb8c4c7, .42, .44, .158));
  steel.material.side = DoubleSide;
  const rubber = new Members(site.g, site.finish('cable carrier', 0x252a2e, .095, .68, .052));
  const glass = new Members(site.g, architecturalGlass(site.finish('apron screens', 0x80a1a1, .11, .21, .021)));
  carrier(f, steel, rubber);
  screens(f, steel, glass);
  for (const batch of [steel, rubber, glass]) batch.flush();
  return site.group();
};

// Cropped wave fans occupy the opening between the two existing steel
// stringers. Use a small number of broad ribbons for stable oblique views.
// https://info.chineseshipping.com.cn/cninfo/News/202303/t20230327_1375367.shtml
// https://www.shhk.gov.cn/xwzx/002008/002008040/20240322/de0003b4-ec03-41c6-8396-15cf4e7ca1af.html
function insert(iron: Members, station: number) {
  const p = (x: number, y: number) => at(station+x, 2.22-.165*y, deck+y);
  const band = (a: number, b: number, lo: number, hi: number) =>
    iron.quad(p(a, lo), p(b, lo), p(b, hi), p(a, hi));
  band(-.211, .211, .752, .769);
  band(-.211, .211, .935, .952);
  for (const s of ends) band(s*.193, s*.211, .769, .935);
  const radius = .166;
  for (const [r, segments] of [[radius, 8], [.113, 6], [.061, 4]]) {
    const pt = (i: number, d: number) => p(d*Math.cos(i*Math.PI/segments), .769+d*Math.sin(i*Math.PI/segments));
    for (let i = 0; i < segments; i++) {
      iron.quad(pt(i, r), pt(i+1, r), pt(i+1, r-.017), pt(i, r-.017));
    }
  }
  // Terminate the overlapping crests on the faceted arcs themselves,
  // so none of the side ribbons doubles a coplanar face.
  for (const side of ends) {
    const crest = (i: number): Point => [radius*Math.cos(i*Math.PI/8), radius*Math.sin(i*Math.PI/8)];
    const q = ([x, y]: Point) => p(side*x, .769+y);
    for (const [i, h] of [[1, .096], [2, .155]]) {
      const centre = crest(i);
      const a = q(between(centre, crest(i-1), .14)), b = q(between(centre, crest(i+1), .14));
      const x = (centre[0]+.193)/2;
      const c = q([x, h-.026]), d = q([x, h-.009]);
      iron.quad(a, b, d, c);
      iron.quad(c, d, q([.193, h]), q([.193, h-.017]));
    }
  }
}

// The web of each rail has short ties that connect its staggered levels.
// Reduce a closely spaced pair to a single band at this scale.
// https://www.lifeweek.com.cn/h5/article/detail.do?artId=235403
function ties(iron: Members, station: number) {
  const levels = [.158, .293, .426, .613, .746];
  for (let i = 1; i < levels.length; i++) {
    const edge = (x: number, j: number, y: number) => {
      const offset = !j ? 0 : j%2 ? -.009 : .009;
      return at(station+x, 2.22-.165*y+offset, deck+y);
    };
    const a = levels[i-1]+(i === 1 ? .018 : .012), b = levels[i]-.012;
    for (const side of ends) {
      const x = side*(i%2 ? .308 : .365);
      iron.quad(edge(x-.013, i-1, a), edge(x+.013, i-1, a),
        edge(x+.013, i, b), edge(x-.013, i, b));
    }
  }
}

const wharfRail: ShanghaiSite['build'] = (lots, material) => {
  const site = block('Passenger wharf wave panels', anchor, lots, material);
  const iron = new Members(site.g, site.finish('painted iron', 0x343438, .31, .56, .081));
  iron.material.side = DoubleSide;
  // Same station breaks and pitch as riverRail. Restrict detail to the
  // straight reach viewed by bundLandingRail and bundLandingBerth.
  const stops = cuts(west+.241, east-.18, [], 200);
  const gate = gates.find(g => g.number === 2)!;
  const end = stops.findIndex(s => s > gate.centre);
  const a = stops[end-1], span = stops[end]-a;
  const count = Math.round(span/2.04), pitch = span/count;
  for (let i = 0; i < count; i++) {
    const station = a+(i+.5)*pitch;
    ties(iron, station);
    if (i%5 !== 2) insert(iron, station);
  }
  iron.flush();
  const group = site.group();
  for (const mesh of group.children) mesh.castShadow = false;
  return group;
};

export const piers26: ShanghaiSite[] = [
  { key: 'bundPierWestGuides26', ways: [], requires: [656626142], build: westHoist },
  { key: 'bundPierEastEquipment26', ways: [], requires: [656626143], build: eastHoist },
  { key: 'bundLandingWaves26', ways: [], requires: [656626142, 656626143], build: wharfRail },
];
