import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { lantingDoors, lantingHouses, type LantingHouse } from './space-shanghai-banks31-laobaidu-lanting-plan';
import {
  block, front, length, localFace, panel, planPoint, sides, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Binjiang Lanting. The two residential blocks open like a fan towards
// Pucheng Road. The three lift shafts face away from their living rooms.
// https://m.fang.com/xiaoqu/sh/1210075060/0.html
// https://house.leju.com/sh/3076/xinxi/
const both = [-1, 1] as const;
const grade = .089, floor = 5.102, pitch = 2.817, floors = 22, roof = floor + pitch * floors;

function kit(site: ReturnType<typeof block>, font: Font, house: LantingHouse) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const surfaces = {
    stone: add(exteriorFinish(finish('Sandstone wall', 0xb6aaa1, .036, .711, .057), 'cladding')),
    ash: add(exteriorFinish(finish('Plinth stone', 0x726861, .044, .757, .048), 'cladding')),
    cream: add(finish('Balcony edges', 0xe2d9cd, .116, .481, .062)),
    frame: add(finish('Pewter frames', 0x414749, .397, .346, .029)),
    metal: add(finish('Aluminium', 0x9ea3a4, .418, .324, .045)),
    pane: add(curtain(finish('Blue green windows', 0x596f73, .206, .317, .014), 'apartment')),
    shaft: add(curtain(finish('Glazed shafts', 0x6a9b95, .227, .213, .011), 'screen')),
    lobby: add(curtain(finish('Lobby and shops', 0x475458, .168, .272, .014), 'entrance')),
    clear: add(architecturalGlass(finish('Balustrades', 0x708883, .189, .238, .006))),
    lamp: add(finish('Entrance lights', 0xffe8c6, .103, .345, 1.578)),
    beds: add(bedding(finish('Terrace beds', 0x525d3a, .017, .881, .016))),
  };
  const axis = localFace(0, 0, house.heading);
  const at = (x: number, z: number) => planPoint(axis, x, z);
  const side = (x: number, z: number, a = 0) => localFace(...at(x, z), house.heading + a);
  function box(m: Members, f: Face, u: number, out: number, y: number, w: number, d: number, h: number) {
    panel(g, f, [w, h, d], [u, y + h / 2, out], m.material);
  }
  function slab(m: Members, plan: Plan, y: number, h: number) {
    g.extrude({ points: plan }, y, h, m.material);
  }
  function number(f: Face, n: number, u: number, y: number, depth: number) {
    // The small cast numeral 1 has two straight strokes. Keep its sloped
    // head straight even after vertex merging at street scale.
    if (n === 1) {
      sheet(surfaces.lamp, f, y - .265, y + .265, u + .026, u + .104, depth);
      surfaces.lamp.quad(f(u - .149, y + .046, depth), f(u + .026, y + .173, depth),
        f(u + .026, y + .265, depth), f(u - .149, y + .138, depth));
      return;
    }
    printSign(g, f, font, String(n), [u, y, depth], .312, .53, surfaces.lamp.material);
  }
  function done() {
    for (const m of Object.values(surfaces)) m.flush();
    return site.group();
  }
  return { ...surfaces, axis, house, at, side, box, slab, number, done };
}
type Kit = ReturnType<typeof kit>;

function circular(k: Kit, x: number, z: number, r: number, n = 16): Plan {
  return Array.from({ length: n }, (_, i) => k.at(x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)));
}

// Through paths run beside each lift lobby and through the opening
// between units 2 and 3. Only the piers and lifts reach the ground.
function arcade(k: Kit) {
  const { side, axis, house, box, slab, frame, ash, metal, stone, lobby, lamp, clear } = k;
  const { core, depth, column, bay, radius, post } = lantingDoors;
  box(stone, axis, 0, 0, -.436, house.width - 2.512, house.depth - 1.348, grade + .436);
  house.cores.forEach((u, j) => {
    box(ash, axis, u, 0, -.438, core, depth, floor + .26);
    for (const s of both) {
      const f = side(u, s * depth / 2, s > 0 ? 0 : Math.PI);
      const main = (s > 0) === house.north;
      const w = main ? 5.537 : 4.163;
      box(frame, f, 0, .021, grade, w, .117, 3.826);
      sheet(lobby, f, .189, 3.818, -w / 2 + .073, w / 2 - .073, .098, 0, 0, 4, 1);
      sheet(clear, f, .243, 3.721, -w / 2 + .146, w / 2 - .146, .171);
      box(metal, f, 0, .144, 2.836, w, .128, .104);
      box(metal, f, 0, .129, .105, .064, .099, 2.772);
      for (const a of both) {
        box(frame, f, a * 1.301, .131, grade, .116, .153, 3.743);
        box(stone, f, a * (w / 2 + .307), .113, grade, .567, .349, 3.817);
        metal.strut(f(a * .158, .902, .288), f(a * .158, 1.914, .288), .046, 6);
        for (const h of [.943, 1.866]) metal.strut(f(a * .158, h, .16), f(a * .158, h, .287), .038);
        box(frame, f, a * (w / 2 + .308), .333, 1.604, .168, .112, .732);
        sheet(lamp, f, 1.691, 2.254, a * (w / 2 + .308) - .049, a * (w / 2 + .308) + .049, .395);
      }
      box(metal, f, 0, .632, 3.838, w + 1.28, 1.449, .158);
      box(lamp, f, 0, .985, 3.816, w + .719, .071, .039);
      if (main) {
        box(frame, f, w / 2 + .947, .16, 1.463, .642, .185, 1.066);
        k.number(f, house.north ? 1 : j + 2, w / 2 + .947, 2.019, .276);
      }
      const end = side(u + s * core / 2, 0, -s * Math.PI / 2);
      for (const a of both) {
        sheet(lobby, end, .321, 3.773, 2.112 * a - 1.309, 2.112 * a + 1.309, .09, 0, 0, 3, 1);
        for (const b of both) box(frame, end, 2.112 * a + b * .477, .084, .321, .072, .086, 3.486);
      }
    }
  });
  for (const s of both) {
    const u = s * (house.width / 2 - bay);
    const ring = circular(k, u, 0, radius);
    slab(ash, ring, -.431, floor + .196);
    sides(ring, (a, b, i, w) => {
      const f = front(a, b);
      sheet(lobby, f, .746, 3.887, -w / 2, w / 2, .024, i, 0, i + 1, 1);
      frame.strut(f(0, .717, .043), f(0, 3.937, .043), .035);
    });
    for (const x of house.posts) {
      const z = s * column;
      box(stone, axis, x, z, -.424, post, post, 5.427);
      box(ash, axis, x, z, -.361, post + .054, post + .054, 1.004);
      box(metal, axis, x, z, 4.381, post + .124, post + .124, .464);
      box(lamp, axis, x, z, 4.501, post + .173, post + .173, .057);
    }
  }
  for (const u of house.north ? [-7.716, 7.716] : [-5.346, 0, 5.346]) {
    box(frame, axis, u, 0, 4.596, .672, 9.04, .092);
    for (const s of both) {
      box(metal, axis, u, 3.372 * s, 4.544, .529, 1.724, .073);
      box(lamp, axis, u, 3.372 * s, 4.531, .336, 1.483, .031);
      box(lamp, axis, u, 1.163 * s, 4.561, .206, .202, .041);
    }
  }
}

// Keep a small change of angle at the centre line, with true cylindrical
// ends. The front and rear balcony planes follow each half independently.
function profile(k: Kit) {
  const { width, depth } = k.house;
  const r = 2.736, w = width / 2 - .293, d = depth / 2 - .471, l = w - r;
  const rise = k.house.north ? .461 : .943;
  const delta = (u: number) => rise * (.5 - Math.abs(u) / l);
  const quarter = (s: number, side: number) =>
    Array.from({ length: 7 }, (_, j) => {
      const a = (side === -s ? j : 6 - j) * Math.PI / 12;
      return k.at(s * (l + r * Math.sin(a)), side * (d - r + r * Math.cos(a)) + delta(l));
    });
  const plan: Plan = [k.at(0, -d + delta(0)), ...quarter(1, -1), ...quarter(1, 1),
    k.at(0, d + delta(0)), ...quarter(-1, 1), ...quarter(-1, -1)];
  return { plan, r, w, d, l, delta };
}
type Profile = ReturnType<typeof profile>;

// Each end pane spans the entire stack with one texture unit per storey.
function roundEnds(k: Kit, p: Profile) {
  const { slab, stone, frame, pane, cream, metal } = k;
  slab(stone, p.plan, floor - .421, roof - floor + .539);
  sides(p.plan, (a, b, i, span) => {
    if (span > 8) return;
    const f = front(a, b), l = -span / 2, r = span / 2;
    if (span < 1) {
      sheet(pane, f, floor, roof, l - .017, r + .017, .045, i, 0, i + 1, floors);
      frame.strut(f(l, floor, .046), f(l, roof, .046), .041);
      for (let j = 0; j <= floors; j++) {
        const y = floor + j * pitch;
        sheet(cream, f, y - .166, y + .097, l - .044, r + .044, .092);
        if (j < floors) sheet(metal, f, y + .681, y + .727, l - .027, r + .027, .059);
      }
    } else {
      // Solid flank with a narrow row of service windows.
      for (const s of both) {
        const u = s * span * .243;
        for (let j = 0; j < floors; j++) {
          const y = floor + j * pitch;
          sheet(pane, f, y + .685, y + 2.276, u - .518, u + .518, .081, 0, j, 1, j + 1);
          sheet(cream, f, y + .589, y + .691, u - .618, u + .618, .126);
        }
        metal.strut(f(s * (r - .156), floor, .064), f(s * (r - .156), roof, .064), .078);
      }
    }
    sheet(cream, f, roof, roof + .615, l - .019, r + .019, .061);
  });
}

function bay(k: Kit, f: Face, l: number, r: number, y: number, out: number, glass: boolean) {
  const { clear, frame, cream, metal } = k;
  cream.quad(f(l, y + .037, out), f(r, y + .037, out), f(r, y + .037, .008), f(l, y + .037, .008));
  cream.quad(f(l, y - .134, .012), f(r, y - .134, .012), f(r, y - .134, out), f(l, y - .134, out));
  sheet(cream, f, y - .134, y + .051, l, r, out);
  if (!glass) return;
  sheet(k.ash, f, y + .077, y + .493, l, r, .107);
  sheet(k.ash, f, y + 2.119, y + pitch - .169, l, r, .119);
  sheet(k.stone, f, y + .057, y + .259, l, r, out - .096);
  sheet(cream, f, y + .187, y + .264, l, r, out - .087);
  sheet(clear, f, y + .028, y + 1.056, l + .027, r - .027, out - .086);
  sheet(frame, f, y + 1.012, y + 1.092, l, r, out - .045);
  for (const u of [l + .119, (l + r) / 2, r - .119])
    sheet(metal, f, y + .026, y + 1.051, u - .026, u + .026, out - .038);
  for (const [x, dir] of [[l, -1], [r, 1]]) {
    const z = dir > 0 ? out : .027, t = dir > 0 ? .027 : out;
    clear.quad(f(x, y + .023, z), f(x, y + .023, t), f(x, y + 1.078, t), f(x, y + 1.078, z));
    metal.strut(f(x, y + 1.056, .031), f(x, y + 1.056, out), .055);
  }
}

function wing(k: Kit, p: Profile, s: number, z: number) {
  const { house, box, pane, frame, metal, cream, stone, shaft } = k;
  const a = k.at(0, z * p.d + p.delta(0)), b = k.at(s * p.l, z * p.d + p.delta(p.l));
  const span = length(a, b), dir = s * z;
  const f = dir > 0 ? front(b, a) : front(a, b);
  const at = (x: number) => dir * (x - span / 2);
  const bounds = (x: number, y: number): [number, number] => dir > 0 ? [at(x), at(y)] : [at(y), at(x)];
  const frontSide = z === 1, short = house.north;
  const count = Math.round(span / 1.27);
  sheet(pane, f, floor, roof, -span / 2, span / 2, .052, 0, 0, count, floors);
  for (let i = 1; i < count; i++) {
    const u = at(span * i / count);
    frame.strut(f(u, floor, .068), f(u, roof, .068), .047);
  }
  const centres = short ? [[2.967, 6.168], [7.712, span - .116]] :
    [[.584, 3.326], [5.163, 9.289], [14.246, 18.833]];
  const balconies = frontSide && !short ? [[.418, 5.446], [7.484, 11.067], [13.181, 18.937]] : centres;
  for (const [lo, hi] of balconies) {
    const [l, r] = bounds(lo, hi);
    for (const a of [l + .074, r - .074]) box(stone, f, a, .181, floor, .175, .379, roof - floor);
    for (let j = 0; j <= floors; j++) {
      const y = floor + j * pitch;
      bay(k, f, l, r, y, .986, j < floors);
    }
  }
  for (let i = 0; i <= floors; i++) {
    const y = floor + i * pitch;
    sheet(cream, f, y - .211, y + .066, -span / 2, span / 2, .116);
    if (i < floors) sheet(metal, f, y + .684, y + .737, -span / 2, span / 2, .083);
  }
  for (const [start, end] of short ? [[.068, 2.719], [6.229, 7.653]] :
    frontSide ? [[5.459, 7.456]] : [[3.37, 5.139], [18.898, span - .046]]) {
    const [l, r] = bounds(start, end);
    const centre = (l + r) / 2, w = r - l;
    if (short && !frontSide && start < 1) continue;
    box(stone, f, centre, .189, floor, w, .389, roof - floor);
    const m = frontSide ? shaft : pane;
    for (let i = 0; i < floors; i++) {
      const y = floor + pitch * i;
      sheet(m, f, y + .431, y + 2.376, l + .251, r - .246, .407, s, i, s + 1, i + 1);
      sheet(cream, f, y - .156, y + .109, l - .042, r + .034, .437);
      sheet(metal, f, y + .61, y + 2.378, centre - .023, centre + .023, .421);
    }
  }
  // Tall, almost uninterrupted aqua glass over the three cores. The
  // lower service openings are set in painted render below the glass.
  if (!frontSide || !short) {
    const deep = !frontSide;
    const u = short ? 1.338 : deep ? 11.721 : 12.11;
    const width = short ? 2.653 : deep ? 4.537 : 1.769;
    const x = at(u);
    const left = x - width / 2, right = x + width / 2;
    const depth = deep ? .914 : .689;
    const lo = deep ? floor + 7 * pitch : floor + 2 * pitch;
    box(stone, f, x, depth / 2, floor - .041, width, depth, roof + 1.627 - floor);
    for (let i = 0; i < (deep ? 7 : 2); i++) {
      const y = floor + i * pitch;
      sheet(pane, f, y + 1.441, y + 2.474, left + .403, left + 1.087, depth + .021, i, 0, i + 1, 1);
      box(cream, f, x, depth, y - .122, width + .109, .237, .171);
    }
    sheet(shaft, f, lo, roof + 1.362, left + .026, right - .026, depth + .038, 0, 0, deep ? 3 : 2, 15);
    for (const a of [left, right]) metal.strut(f(a, lo, depth + .079), f(a, roof + 1.508, depth + .079), .084);
    box(metal, f, x, depth, roof + 1.326, width + .073, .309, .267);
    box(cream, f, x, depth, lo - .189, width + .036, .341, .182);
  }
  box(cream, f, 0, .087, roof + .113, span + .073, .25, .463);
}

function rooftop(k: Kit, p: Profile) {
  const { axis, box, slab, cream, stone, ash, metal, frame, pane, shaft } = k;
  for (const u of k.house.cores) {
    box(stone, axis, u, -.613, roof, 4.672, 5.786, 1.895);
    box(cream, axis, u, -.613, roof + 1.864, 4.936, 6.065, .18);
    for (const s of both) {
      const f = k.side(u + s * 2.336, -.613, -s * Math.PI / 2);
      sheet(frame, f, roof + .41, roof + 1.554, -1.938, 1.938, .015);
      for (let i = 0; i < 8; i++)
        sheet(metal, f, roof + .45 + i * .138, roof + .505 + i * .138, -1.906, 1.906, .042);
    }
    box(ash, axis, u, 3.311, roof + .095, 7.154, 1.341, .736);
    for (let j = 0; j < 4; j++) {
      box(metal, axis, u + (j - 1.5) * 1.673, 3.311, roof + .817, 1.442, 1.187, .121);
      box(frame, axis, u + (j - 1.5) * 1.673, 3.311, roof + .913, 1.163, .913, .042);
    }
  }
  for (const s of both) {
    const u = s * p.l, v = p.delta(p.l) + p.d - p.r;
    const ring = circular(k, u, v, p.r * .846);
    slab(ash, ring, roof + .089, 2.414);
    slab(cream, ring, roof + 2.47, .128);
    sides(ring, (a, b, i, span) => {
      const f = front(a, b), w = span / 2;
      sheet(i % 5 ? shaft : pane, f, roof + .149, roof + 2.407, -w - .015, w + .015, .029, i, 0, i + 1, 1);
      frame.strut(f(w, roof, .064), f(w, roof + 2.537, .064), .067);
      sheet(metal, f, roof + 1.197, roof + 1.318, -w - .015, w + .015, .069);
    });
    const rail = circular(k, u, v, p.r * .799);
    sides(rail, (a, b, i) => {
      const p1 = (h: number) => [a[0], roof + h, a[1]] as [number, number, number];
      metal.strut(p1(3.172), [b[0], roof + 3.172, b[1]], .058);
      if (i % 2 === 0) metal.strut(p1(2.578), p1(3.196), .057);
    });
  }
  for (const s of both) {
    const u = s * (k.house.north ? 6.411 : 3.891);
    box(ash, axis, u, -1.123, roof + .069, 2.068, 2.317, .249);
    for (let j = 0; j < 5; j++) box(metal, axis, u, -2.05 + j * .455, roof + .313, 2.131, .232, .091);
  }
}

// The two Pucheng Road wings wrap around the south-west and north-west
// ends of the towers. Suppress the windows on their shared party walls.
function podium(k: Kit, plan: Plan) {
  const { house, slab, box, lobby, ash, metal, frame, stone, pane, lamp } = k;
  const h = house.north ? 11.929 : 12.371;
  slab(ash, plan, -.44, h + .431);
  slab(stone, plan, h - .013, .236);
  const c = Math.cos(house.heading), s = Math.sin(house.heading);
  sides(plan, (a, b, i, w) => {
    const f = front(a, b);
    const [x, , z] = f(0, 0);
    if (Math.abs(c * x + s * z) < house.width / 2 + .253 &&
        Math.abs(c * z - s * x) < house.depth / 2 + .254) return;
    const n = Math.ceil(w / 1.883), l = -w / 2 + .376, r = -l;
    const west = (f(0, 0, 1)[0] - x) < -.8;
    sheet(frame, f, .454, 4.187, l, r, .027);
    sheet(lobby, f, .603, 4.104, l + .06, r - .06, .042, 0, 0, n, 1);
    for (const y of [4.964, 8.427]) {
      sheet(pane, f, y, y + 2.587, l, r, .067, 0, i, n, i + 1);
      sheet(metal, f, y + 1.859, y + 1.927, l, r, .089);
      box(stone, f, 0, .064, y - .163, w + .041, .213, .157);
    }
    for (let j = 0; j <= n; j++) {
      const u = l + (r - l) * j / n;
      if (j % 4 === 0) box(ash, f, u, .104, .019, .307, .266, h - .107);
      else frame.strut(f(u, .46, .089), f(u, 11.047, .089), .079);
    }
    box(metal, f, 0, .099, 4.229, w + .07, .247, .174);
    box(ash, f, 0, .018, h + .167, w, .164, .479);
    if (west && w > 9) {
      box(frame, f, 0, .126, grade, 4.882, .43, 3.773);
      sheet(lobby, f, .214, 3.691, -2.323, 2.323, .382, 0, 0, 4, 1);
      box(metal, f, 0, .879, 3.739, 5.146, 1.694, .188);
      box(lamp, f, 0, 1.291, 3.707, 4.838, .102, .054);
      box(stone, f, 0, .436, -.42, 5.144, 1.319, .554);
      for (const j of [-1, 0, 1]) box(frame, f, j * 1.191, .401, .226, .101, .123, 3.513);
      for (const s of both) metal.strut(f(s * .183, .86, .49), f(s * .183, 1.86, .49), .04, 6);
    }
  });
  const x = house.north ? -19.893 : -30.316, z = house.north ? .034 : .896;
  box(metal, k.axis, x, z, h + .207, 4.849, 7.947, .727);
  for (let i = 0; i < 5; i++) {
    box(ash, k.axis, x, z + (i - 2) * 1.422, h + .928, 3.828, 1.301, .129);
    for (const s of both) box(frame, k.axis, x + s * .817, z + (i - 2) * 1.422, h + 1.045, 1.267, .832, .065);
  }
  const beds = house.north ? [[-22.034, -9.261, 9.77], [-14.373, 10.506, 7.334]] :
    [[-23.167, 12.344, 14.216], [-21.271, -9.454, 11.667]];
  for (const [u, v, len] of beds) {
    box(stone, k.axis, u, v, h + .219, len, 1.234, .306);
    box(k.beds, k.axis, u, v, h + .489, len - .293, .985, .423);
  }
  if (!house.north) {
    // Circular glazed lantern and open metal rings in front of unit 2.
    const outline = circular(k, -22.458, -8.891, 2.292, 16);
    slab(ash, outline, h + .106, 3.022);
    slab(stone, outline, h + 3.097, .189);
    sides(outline, (a, b, i, w) => {
      const f = front(a, b);
      sheet(pane, f, h + .319, h + 2.983, -w / 2, w / 2, .026, i, 0, i + 1, 1);
      metal.strut(f(w / 2, h + .285, .027), f(w / 2, h + 2.997, .027), .076);
    });
    const ribs = circular(k, -22.458, -8.891, 1.746, 16);
    sides(ribs, (a, b, i) => {
      if (i % 4 === 0) metal.strut([a[0], h + 3.216, a[1]], [a[0], h + 5.246, a[1]], .133);
      for (let n = 0; n < 6; n++) {
        const y = h + 3.48 + n * .35;
        metal.strut([a[0], y, a[1]], [b[0], y, b[1]], .112);
      }
    });
  }
}

export const lantingTowers: ShanghaiSite[] = lantingHouses.map(house => ({
  key: house.key, ways: [house.way, house.podium],
  build(lots, material, font) {
    const site = block('Binjiang Lanting ' + (house.north ? 'North' : 'South'), house.anchor, lots, material);
    const k = kit(site, font, house);
    const shell = site.outline(house.way);
    if (shell.length !== 6 || length(shell[0], k.at(-house.width / 2, -house.depth / 2)) > .211 ||
        length(shell[3], k.at(house.width / 2, house.depth / 2)) > .211)
      throw Error('Recheck the Pucheng Road slabs and arcade positions');
    const p = profile(k);
    arcade(k);
    roundEnds(k, p);
    for (const s of both) for (const side of both) wing(k, p, s, side);
    rooftop(k, p);
    podium(k, site.outline(house.podium));
    return k.done();
  },
}));
