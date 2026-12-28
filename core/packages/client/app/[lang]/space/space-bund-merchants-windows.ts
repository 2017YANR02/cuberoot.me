import * as THREE from 'three';
import { between, length, onFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { centralBays, loggiaLevels, loggiaZ, pairedBays, pairedRadius } from './space-bund-merchants-layout';
import { opening, pair, pi, steps, type MerchantsModel, type Opening } from './space-bund-merchants-model';

type Wall = 'sandstone' | 'loggia' | 'red' | 'service';

// The ground-floor end windows have broad elliptical heads. Only the
// smaller sashes use semicircles. All the recesses follow the same path
// as their corresponding fanlights, including those in the chamfer.
export function merchantsWindows(model: MerchantsModel) {
  const { g, m, box, relief, arc, mould, beam, off, width, edge, plan, street, faceAt, slab } = model;
  const bed = .342, springLine = 2.565;
  const small = 1.041, large = 1.541;
  const shoulder = (r: number) => r + (r > 1.2 ? .152 : .257);

  function sash(f: Face, opening: Opening, wall: Wall, glass: THREE.Material, clear: boolean) {
    const { bottom, spring, radius: r, rise } = opening;
    const shop = wall === 'sandstone' && r > .9;
    const simple = wall === 'service';
    const height = spring - bottom;
    const z = shop ? -.264 : -.202;
    const head = spring + rise;
    // Rectangular UVs let the common glass material reflect and shade the
    // whole sash continuously behind the curved edge of the masonry.
    // Clear panes belong to the corresponding interior glazing batch.
    if (!clear) {
      const pane = new THREE.PlaneGeometry(2 * r + .094, head - bottom + .084);
      onFace(g, f, pane.translate(0, (head + bottom) / 2, z - .02), glass);
    }
    const t = shop ? .074 : simple ? .048 : .064;
    mould(f, 0, spring, z + .058, r - t, rise - t, t + .014, .08, m.bronze, shop ? 18 : simple ? 8 : 12);
    for (const s of pair) box(f, s * (r - t * .42), bottom + height / 2, z, t * 1.28, height, .11, m.bronze);
    box(f, 0, spring, z + .008, 2 * r, t * 1.26, .125, m.bronze);
    box(f, 0, bottom + .025, z + .006, 2 * r, t * 1.44, .109, m.bronze);
    const fan = shop ? (r > 1.2 ? .65 : .493) : .39;
    if (!simple) {
      mould(f, 0, spring, z + .036, r * fan, rise * fan, shop ? .042 : .032, .058, m.bronze, shop ? 16 : 9);
      const spokes = shop ? (r > 1.2 ? 4 : 6) : wall === 'red' ? 4 : 3;
      for (let i = 1; i < spokes; i++) {
        const a = i * pi / spokes, x = r * Math.cos(a), y = rise * Math.sin(a);
        beam(f, [x * fan, spring + y * fan, z + .009], [x * .998, spring + y * .998, z + .009],
          shop ? .046 : .031, m.bronze);
      }
    }
    const count = shop ? (r > 1.2 ? 6 : 4) : 2;
    for (let i = 1; i < count; i++) {
      const x = (2 * i / count - 1) * r;
      const main = shop ? !(i % 2) : !simple;
      box(f, x, bottom + height / 2, z + .014, main ? .091 : .044, height - .025, .052, m.bronze);
      if (shop && main) box(f, x - .042, bottom + height / 2, z + .023, .018, height - .08, .063, m.door);
    }
    const transoms = shop ? [.227, .471, .686, .843] : simple ? [.7] : wall === 'red'
      ? height > 1.9 ? [.135, .277, .419, .562, .712, .848] : [.328, .672]
      : height > 1.9 ? [.224, .547, .723, .859] : [.377, .739];
    for (const v of transoms)
      box(f, 0, bottom + height * v, z + .004, r * 2 - .056, [.562, .686, .723].includes(v) ? .109 : .04, .069, m.bronze);
    if (shop) {
      for (const v of [.471, .686]) box(f, 0, bottom + height * v + .056, z + .015, 2 * r - .075, .018, .073, m.door);
      if (r > 1.2) {
        for (const s of pair) box(f, r / 3 * s, spring + .46 * rise, z + .011, .079, rise * .922, .084, m.bronze);
      } else {
        box(f, 0, spring + .477 * rise, z + .03, .077, rise * .97, .052, m.bronze);
      }
    }
  }

  function steppedArch(f: Face, { radius: r, rise, spring }: Opening) {
    // Unlike the circular brick archivolts upstairs, the east-facing
    // stones run out to a square head with a one-course step at each end.
    const side = shoulder(r), step = r + .016, top = spring + 5 * bed;
    const half: Plan = [[side, spring], [side, spring + bed * 1.47], [side, spring + bed * 3], [step, top - bed]];
    const upper = r > 1.2 ? [1.164, .796, .457, .149] : [.618, .204];
    for (const x of upper) half.push([x, top]);
    const rim = half.concat(half.map(([x, y]): Point => [-x, y]).reverse());
    const count = rim.length - 1;
    const back: Plan = [];
    for (const i of steps(count)) {
      const k = Math.min(i, count - i - 1), s = i < count / 2 ? 1 : -1;
      const outer: Point[] = [rim[i]];
      if (k === 2) outer.push([s * side, top - bed]);
      if (k === 3) outer.push([s * step, top]);
      back.push(...outer);
      outer.push(rim[i + 1]);
      const last = outer.length - 1;
      outer[0] = between(outer[0], outer[1], .021);
      outer[last] = between(outer[last], outer[last - 1], .021);
      const key = i === (count - 1) / 2;
      const inner = arc(0, spring, r + .005, rise, 2, pi * (i + .016) / count, pi * (i + .984) / count);
      relief(f, inner.concat(outer.reverse()), -.026, key ? .108 : .079, key ? m.light : m.stone);
    }
    back.push(rim[count]);
    relief(f, arc(0, spring, r, rise, count * 2).concat(back.reverse()), .003, 0, m.reveal);
  }

  function lintel(f: Face, opening: Opening, wall: Wall) {
    const { bottom, spring, radius: r, rise } = opening;
    if (wall === 'sandstone' && r > .9) {
      steppedArch(f, opening);
    } else if (wall === 'sandstone') {
      const n = 9;
      const wedge = (index: number, outer: boolean) => {
        const a = pi * index / n;
        const x = Math.cos(a) * (r + (outer ? .344 : .004));
        const y = spring + (outer ? (rise + .436) : rise) * Math.sin(a);
        return [x, y] as [number, number];
      };
      // Each dressed block has its own radial mortar gap, with a slightly
      // proud key at the centre. Their intrados sit against the real reveal.
      for (let i = 0; i < n; i++) {
        const a = i + .013, b = i + .987;
        const path = [wedge(a, false), wedge(i + .5, false), wedge(b, false),
          wedge(b, true), wedge(i + .5, true), wedge(a, true)];
        relief(f, path, -.015, i === (n - 1) / 2 ? .1 : .065, i === (n - 1) / 2 ? m.light : m.stone);
      }
    } else if (wall !== 'service') {
      mould(f, 0, spring, .056, r, rise, .185, .079, wall === 'loggia' ? m.arcade : m.brick, 14);
      mould(f, 0, spring, .103, r + .106, rise + .106, .045, .067, m.terracotta, 12);
      mould(f, 0, spring, .089, r + .188, rise + .188, .048, .112, m.terracotta, 12);
      const splay = wall === 'red';
      for (const s of pair) {
        const x = s * (r + .119);
        box(f, x, spring - .113, .037, .227, .208, .108, m.grey);
        if (!splay) {
          box(f, x, spring - .277, .064, .228, .09, .118, m.stone);
          for (const r of [-.061, 0, .061]) box(f, x + r, spring - .158, .103, .024, .174, .042, m.trim);
        }
        box(f, x, spring - .019, .068, .268, .068, .136, m.trim);
        box(f, x, spring - .218, .048, .24, .038, .112, m.stone);
        if (splay) box(f, x, (spring - .218 + bottom) / 2, .027, .198, spring - .216 - bottom, .078, m.brick);
      }
    }
    const d = wall === 'loggia' ? .11 : .172;
    box(f, 0, bottom - .045, (d - .306) / 2, 2 * r + .156, .114, d + .306, m.grey);
    if (wall !== 'service') box(f, 0, bottom - .127, .041, 2 * r + .064, .055, .105, wall === 'sandstone' ? m.reveal : m.terracotta);
  }

  function run(f: Face, left: number, right: number, bottom: number, top: number, wall: Wall,
    apertures: Opening[], seed: number, clear = false) {
    const path = ({ x, bottom, radius, spring, rise }: Opening): Plan =>
      [[x + radius, bottom], ...arc(x, spring, radius, rise, wall === 'service' ? 10 : radius > 1.2 ? 30 : radius > .9 ? 22 : 14),
        [x - radius, bottom]];
    const outer = apertures.map(w =>
      wall === 'loggia' && Math.abs(w.x) < 5
        ? opening(w.x, w.bottom, w.spring, loggiaLevels[w.spring > 9 ? 1 : 0].niche) : w);
    const cut = outer.map(path);
    const mat = wall === 'sandstone' ? (f === street ? m.stone : m.ashlar) : wall === 'loggia' ? m.arcade : m.brick;
    const plane: Plan = [[left, bottom], [right, bottom], [right, top], [left, top]];
    if (wall === 'service') {
      // The rear wall needs only its outer skin and the four window
      // returns. Save the hidden inner face and the caps under each slab.
      relief(f, plane, 0, 0, mat, cut);
      for (const pts of cut) {
        const ring = [...pts, pts[0]];
        ribbon(g, ring.map(([x, y]) => f(x, y, -.237)), ring.map(([x, y]) => f(x, y)), mat);
      }
    } else {
      relief(f, plane, -.356, .356, mat, cut);
    }
    apertures.forEach((w, i) => {
      const at = off(f, w.x);
      const glazing = wall === 'sandstone' && w.radius > .9 ? m.display :
        [m.glass, m.shade, m.lit, m.shade, m.glass, m.glass, m.lit][(i + seed) % 7];
      if (outer[i] !== w) {
        // The three central doors sit another brick deep inside each
        // arched niche. Only the two end pairs are flush with the gallery.
        const recess = off(f, w.x, -.267);
        const span = outer[i].radius + .04;
        relief(recess, [[-span, w.bottom - .025], [span, w.bottom - .025], [span, top - .034], [-span, top - .034]],
          -.247, .247, m.arcade, [path({ ...w, bottom: w.bottom - .011, x: 0 })]);
        sash(recess, w, wall, glazing, clear);
      } else {
        sash(at, w, wall, glazing, clear);
      }
      lintel(at, outer[i], wall);
    });
  }

  // Measured from the straight-on 2026 photograph: eleven narrow beds
  // below the cornice. Terminate each course at the radial arch blocks.
  function rustication(s: number) {
    const seam = (a: number, b: number, y: number, z: number) => {
      if (b - a < .025) return;
      const x = s > 0 ? a : -b, u = s > 0 ? b : -a;
      const line = (v: number, d: number) => [street(x, y + v, z + d), street(u, y + v, z + d)];
      const arris = line(0, .016);
      ribbon(g, line(.018, .001), arris, m.reveal);
      ribbon(g, arris, line(-.012, .002), m.light);
    };
    for (const i of steps(11)) {
      const y = springLine + (i - 5) * bed;
      const gap = (r: number) => i < 5 ? r + .009 : i < 9 ? shoulder(r) : i === 9 ? r + .016 : 0;
      seam(1.796, 3.437 - gap(small), y, 0);
      seam(3.437 + gap(small), 5.385, y, 0);
      seam(5.385, 6.335, y, .11);
      seam(6.335, 8.037 - gap(large), y, 0);
      seam(8.037 + gap(large), 9.824, y, 0);
      seam(9.824, 10.786, y, .11);
      const joints = i % 2 ? [2.028, 4.989, 5.848, 10.309] : [4.841, 5.185];
      for (const u of joints)
        box(street, u * s, y + bed / 2, u > 5.385 ? .111 : .001, .012, bed - .023, .017, m.reveal);
    }
  }

  const half = width / 2;
  // Continuous floor plates join the deep gallery to the oblique returns.
  slab(plan, -.629, .124, m.grey);
  slab(plan, 4.644, 4.83, m.stone);
  slab(plan, 8.739, 9.412, m.trim);
  slab(plan, 12.612, 13.48, m.trim);
  for (const s of pair) {
    rustication(s);
    const left = s < 0 ? -half : 1.68, right = s < 0 ? -1.68 : half;
    run(street, left, right, .124, 4.644, 'sandstone',
      [opening(3.437 * s, .605, springLine, small, 1.127), opening(8.037 * s, .605, springLine, large, 1.262)], 1, true);
    for (const [x, w] of [[5.86, .95], [10.305, .962]]) {
      box(street, x * s, 2.38, .026, w, 4.487, .168, m.stone);
      box(street, x * s, .296, .038, w + .096, .62, .252, m.grey);
    }
    box(street, s * (half + 1.71) / 2, .318, -.038, half - 1.686, .564, .198, m.grey);
  }
  // Paired arched doors behind each pediment, three broad single doors
  // behind the central paired columns. The upper openings are shorter.
  const gallery = faceAt(0, loggiaZ);
  const centres = [-pairedBays[1], -pairedBays[0], ...centralBays, ...pairedBays];
  for (const high of [false, true]) {
    const floor = high ? 9.412 : 4.83, ceiling = high ? 12.662 : 8.79;
    const { spring, door } = loggiaLevels[high ? 1 : 0];
    run(gallery, -half + .155, half - .155, floor - .048, ceiling, 'loggia',
      centres.map(x => opening(x, floor + .14, spring, Math.abs(x) > 5 ? pairedRadius : door)), high ? 2 : 6);
    const pierBrick = high ? m.arcade : m.brick;
    for (const s of pair) {
      box(street, s * (half - .202), (floor + ceiling) / 2, -1.064, .38, ceiling - floor + .03, 2.613, m.brick);
      box(street, s * 10.293, (floor + ceiling) / 2, -.104, .933, ceiling - floor, .65, pierBrick);
      // Intermediate brick piers are freestanding. Clerestory shadows
      // remain visible in the space behind them even at a grazing angle.
      box(street, s * 5.842, (floor + ceiling) / 2, -.114, .882, ceiling - floor + .022, .68, pierBrick);
      for (const x of [10.293, 5.842]) {
        box(street, s * x, floor + .332, -.075, .96, .653, .706, high ? pierBrick : m.stone);
        box(street, s * x, floor + .146, -.063, 1.03, .243, .789, high ? m.stone : m.trim);
      }
    }
  }

  // Fuzhou Road has three arched windows on each level. The return at
  // Bund Lane 8 has a short flat bay, a splay, then a pair of deeper bays.
  function flank(a: Point, b: Point, centres: number[], north = false, rear = false) {
    const f = edge(a, b), span = length(a, b);
    const style = rear ? 'service' : 'red';
    const r = north ? .739 : rear ? .489 : .581;
    // Edge 6 abuts the 6.4 m service building (way/380340030). No
    // openings or projecting sill stones below that neighbour's roof.
    const partyWall = a === plan[6];
    const base = partyWall ? off(f, 0, -.014) : f;
    run(base, 0, span, .115, 4.671, north ? 'sandstone' : style,
      partyWall ? [] : centres.map(x => opening(x, .59, 2.829, r, r * 1.053)), 4);
    run(base, 0, span, 4.794, 8.774, style,
      centres.map((x, i) => opening(x, partyWall ? 6.483 : 5.158 + (north && i === 1 ? .65 : 0), 7.236, r)), 6);
    run(f, 0, span, 9.37, 12.644, style, centres.map(x => opening(x, 9.99, 11.293, r)), 1);
    if (!partyWall) box(f, span / 2, .23, .009, span + .016, .468, .137, m.grey);
    if (north) {
      for (const x of [.933, 4.754, 8.716, span - .847]) {
        box(f, x, 8.735, -.013, 1.026, 7.819, .21, m.brick);
        box(f, x, 5.152, .04, 1.121, .646, .195, m.stone);
        box(f, x, 9.111, .104, 1.107, .259, .221, m.terracotta);
      }
    } else if (!rear && centres.length) {
      // Separate pilasters on the splayed southern bays, with short
      // brick corbels under each string course. Each width is bounded by
      // the springing blocks of its neighbouring arches.
      box(f, span / 2, 5.057, .012, span, .106, .128, m.stone);
      const margin = r + .241;
      for (const i of steps(centres.length + 1)) {
        const a = i === 0 ? 0 : centres[i - 1] + margin;
        const b = i === centres.length ? span : centres[i] - margin;
        const w = Math.min(.709, b - a - .041), x = (a + b) / 2;
        if (w < .116) continue;
        for (const [y, top] of [[5.118, 8.62], [9.478, 12.487]]) {
          box(f, x, (y + top) / 2, .022, w, top - y, .122, m.brick);
          box(f, x, y + .042, .038, w + .044, .072, .14, m.terracotta);
          box(f, x, top - .097, .059, w + .03, .078, .145, m.terracotta);
          box(f, x, top - .02, .073, w + .063, .08, .179, m.brick);
        }
      }
    }
  }
  flank(plan[18], plan[0], [2.814, 6.762, 10.712], true);
  flank(plan[15], plan[16], [1.456]);
  flank(plan[12], plan[15], [1.037]);
  flank(plan[11], plan[12], [1.59, 3.856]);
  flank(plan[9], plan[10], [1.7, 3.888]);
  flank(plan[10], plan[11], []);
  flank(plan[16], plan[17], []);
  // Recessed notches separate the two small rear projections. Keep the
  // adjoining two-storey footprint out of the replacement.
  for (const i of steps(9)) {
    const a = plan[i], b = plan[i + 1], span = length(a, b);
    const count = span < 3.4 ? 0 : span > 9 ? 4 : span > 5 ? 2 : 1;
    flank(a, b, steps(count).map(j => span * (j + .5) / count), false, true);
  }
}
