import { lettering, wordmark, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { shift, sides, type Front, type TrueLight } from './space-bund-zhenguang-kit';
import { retail, type Shop } from './space-bund-zhenguang-retail';

export function shopfronts(site: TrueLight) {
  const { g, m, font, box, rect, quad, section, east, west, south } = site;
  const { vitrine } = retail(site);
  function pier(f: Face, l: number, r: number, lamp?: number, returnWall = false) {
    const level = returnWall ? .006 : 0;
    box(f, (r + l) / 2, 1.543 + level, -.297, r - l, 3.129, .692, m.stone);
    if (lamp !== undefined) {
      site.sconce(f, l, r, .206, 3.106, .058, lamp, 2.862, m.stone);
      fixture(f, lamp);
    }
    box(f, (r + l) / 2, .091 + level, -.19, r - l - .008, .223, .495, m.jamb);
  }
  function fixture(f: Face, u: number) {
    box(f, u, 2.846, .135, .127, .366, .147, m.steel);
    box(f, u, 2.667, .139, .103, .021, .099, m.light);
    box(f, u, 2.872, .206, .079, .267, .012, m.metal);
  }
  function washer(f: Face, u: number) {
    g.beam(f(u, 4.322, .193), f(u, 4.39, .193), .114, m.zinc, .114, true);
    g.beam(f(u, 4.375, .192), f(u, 4.506, .115), .121, m.steel, .121, true);
    g.beam(f(u, 4.499, .12), f(u, 4.516, .11), .093, m.light, .093, true);
  }

  // Cast lintels project over the entrance but leave the shop fascia level.
  // Alternating shallow and sharp peaks are visible even at eye height.
  function lintel(f: Face, half: number, isEast: boolean) {
    const n = isEast ? 4 : 6;
    const edge: Plan = [];
    for (let i = 0; i <= 4 * n; i++) {
      const valley = i % 4 === 1 ? .58 : i % 4 === 3 ? -.58 : 0;
      const x = (half + .218) * ((i + valley) / (2 * n) - 1);
      const y = 4.324 + (i % 4 === 0 ? .111 : i % 4 === 2 ? .134 : 0);
      edge.push([x, y]);
    }
    const lip = (y: number) => edge.map(([x, h]) => [x, h + y] as [number, number]);
    section(f, [[-half, 3.12], [half, 3.12], ...edge.slice().reverse()], -.033, .543, m.joints);
    section(f, [...lip(-.058), ...lip(.013).reverse()], .501, .566, m.jamb);
    section(f, [...lip(.013), ...lip(.073).reverse()], .483, .595, m.claw);
    box(f, 0, 3.107, .227, 2 * half - .019, .057, .639, m.jamb);
    const name = isEast ? 'CHINA BAPTIST PUBLICATION BUILDING' : 'CHRISTIAN LITERATURE SOCIETY BUILDING';
    const script = isEast ? labels.bundTrueLightCarving : labels.bundGuangxueCarving;
    wordmark(g, f, font, name, [0, 3.856, .546], half * (isEast ? 1.728 : 1.547), isEast ? .121 : .139, m.metal,
      { depth: .032, spacing: isEast ? .08 : .112, weight: 0 });
    lettering(g, f, font, script, [0, 3.417, .546], isEast ? 1.192 : 1.503, .236, m.metal, .047);
  }

  function doorway(f: Face, half: number, isEast: boolean) {
    const door = .831, mouth = isEast ? 1.718 : 1.874, step = (mouth - door) / 5;
    // Real splayed jambs. Each course advances to the next with a short
    // return, so the lettering is clear of the doors in profile too.
    for (const s of sides) {
      for (let i = 0; i < 5; i++) {
        const x = mouth - step * (i + .5), z = .109 - i * .145;
        box(f, s * x, 1.563, z - .237, step, 3.162, .474, m.stone);
        box(f, s * (x + step * .5 - .015), 1.572, z + .002, .027, 3.086, .024, m.claw);
      }
      box(f, s * (door - .026), 1.527, -.682, .053, 2.996, .133, m.steel);
      box(f, s * .687, 1.488, -1.843, .231, 2.885, .138, m.jamb);
      box(f, s * .854, 1.541, -1.348, .106, 3.036, 1.264, m.stone);
      box(f, s * .791, .209, -1.337, .034, .254, 1.266, m.zinc);
      box(f, s * .746, 2.49, -1.592, .072, .348, .082, m.brass);
      box(f, s * .741, 2.48, -1.54, .056, .31, .033, m.white);
    }
    box(f, 0, .022, -.578, 2 * mouth - .014, .089, 1.912, m.stone);
    box(f, 0, .077, -.409, 2 * door - .017, .026, .113, m.zinc);
    box(f, 0, .049, -1.358, 1.716, .049, 1.391, m.pale);
    box(f, 0, .079, -1.126, 1.56, .027, .972, m.shade);
    for (const s of sides) {
      box(f, s * .732, .096, -1.121, .012, .007, .875, m.metal);
      box(f, 0, .096, -1.121 + s * .439, 1.479, .007, .009, m.metal);
    }
    box(f, 0, 3.064, -.641, 2 * mouth - .019, .093, 2.029, m.jamb);
    box(f, 0, 2.997, -1.314, 1.681, .094, 1.457, m.jamb);
    box(f, 0, 3.041, .177, .207, .065, .188, m.zinc);
    box(f, 0, 3.004, .177, .171, .019, .147, m.light);
    for (const y of [.14, 2.354, 2.943]) box(f, 0, y, -.692, door * 2, .056, .111, m.steel);
    rect(f, -door, door, 2.366, 2.928, -.693, m.clear);
    if (!isEast) rect(f, -door, door, .09, 3.027, -1.92, m.shade);
    for (const y of [2.4, 2.755]) rect(f, -.66, .66, y, y + .024, -1.884, m.brass);
    box(f, 0, 2.909, -1.249, .626, .038, .243, m.metal);
    box(f, 0, 2.885, -1.249, .565, .026, .191, m.light);
    box(f, 0, .05, .232, 2 * mouth - .063, .098, .102, m.jamb);
    for (const s of sides) {
      const x = s * .309;
      if (!isEast) rect(f, x - .287, x + .287, .202, 2.274, -1.895, m.glass[0]);
      for (let n = 0; n < 3; n++) box(f, s * (.636 + .051 * n), 1.591, -1.839 + .008 * n, .013, 2.686, .024, m.brass);
    }
    for (const y of isEast ? [2.221, 2.269] : [.129, .21, 2.221, 2.269]) box(f, 0, y, -1.811, 1.214, .022, .083, m.metal);
    for (const s of sides) {
      const angle = isEast ? 1.289 : 1.217;
      const leaf: Face = (x, y, z = 0) => f(s * door + (x - s * door) * Math.cos(angle) + s * z * Math.sin(angle), y,
        -.626 + s * (s * door - x) * Math.sin(angle) + z * Math.cos(angle));
      const mid = s * door / 2;
      rect(leaf, mid - door / 2 + .033, mid + door / 2 - .033, .133, 2.323, 0, m.clear);
      for (const u of [mid - door / 2 + .018, mid + door / 2 - .018])
        box(leaf, u, 1.228, 0, .034, 2.197, .056, m.steel);
      for (const y of [.139, 2.311]) box(leaf, mid, y, .003, door - .029, .047, .059, m.steel);
      for (const side of sides) {
        box(leaf, s * .133, 1.171, side * .101, .038, .837, .038, m.brass);
        for (const y of [.796, 1.551]) box(leaf, s * .133, y, side * .055, .033, .036, .095, m.metal);
      }
      for (const y of [.194, 2.226]) box(leaf, s * (door - .028), y, .004, .041, .128, .072, m.zinc);
    }
    if (isEast) {
      for (const s of sides) pier(f, s < 0 ? -half : mouth, s < 0 ? -mouth : half);
    }
    lintel(f, half, isEast);
  }

  function tablet(f: Face, x: number, num?: string) {
    const enamel = num ? m.brass : m.pale, ink = num ? m.metal : m.zinc;
    const y = num ? 1.878 : 2.315, w = num ? .354 : .399, h = num ? .418 : .335;
    box(f, x, y, .077, w, h, .046, enamel);
    for (const s of sides) {
      box(f, x + s * (w / 2 - .019), y, .103, .006, h - .038, .007, ink);
      box(f, x, y + s * (h / 2 - .019), .103, w - .038, .006, .007, ink);
    }
    if (num) lettering(g, f, font, num, [x, y + .068, .107], .221, .09, ink, .01);
    else wordmark(g, f, font, labels.bundHistoricBuilding.slice(3), [x, y + .066, .104], .297, .042, ink,
      { depth: .005, weight: 0, spacing: .079 });
    if (!num) wordmark(g, f, font, '2A020', [x, y - .019, .107], .087, .021, ink, { depth: .004, weight: 0, curveSegments: 2 });
    for (let i = 0; i < 3; i++) rect(f, x - .108, x + .108 - .01 * i, y - .042 - i * .024, y - .037 - i * .024, .107, ink);
  }

  // Three minor pointed openings on Huqiu Road, one by the north corner.
  function wicket(f: Face, x: number, w: number, open = false) {
    const a = w / 2, b = w * .347, t = 2.076;
    const arch: Plan = [[-b, t], [-b * .941, t + .18], [-b * .717, t + .363], [-b * .431, t + .523], [0, t + .67],
    [b * .431, t + .523], [b * .717, t + .363], [b * .941, t + .18], [b, t]];
    const local = shift(f, x);
    section(local, [[-a, t], ...arch, [a, t], [a, 3.149], [-a, 3.149]], -.398, .05, m.stone);
    rect(local, -a, a, .054, 2.78, -1.039, open ? m.pale : m.shade);
    box(local, 0, .02, -.724, w - .046, .056, .856, m.jamb);
    for (const s of sides) box(local, s * (a - .015), 1.469, -.682, .047, 2.904, .773, m.stone);
    if (open) {
      // Narrow exhibition door seen open beside the historic plaque.
      const leaf: Face = (u, y, d = 0) => local(a * .952 + .472 * (u - a) + .882 * d, y, -.239 - .882 * (u - a) + .472 * d);
      rect(leaf, -a + .045, a - .045, .085, t - .046, 0, m.clear);
      for (const s of sides) box(leaf, s * (a - .039), 1.064, 0, .043, 1.967, .062, m.steel);
      for (const y of [.108, 2.008]) box(leaf, 0, y, 0, w - .067, .044, .054, m.steel);
      box(leaf, -a + .122, 1.094, .075, .024, .425, .033, m.brass);
      for (const y of [.894, 1.294]) box(leaf, -a + .122, y, .048, .023, .028, .069, m.metal);
      box(local, 0, 2.594, -.712, .393, .033, .109, m.light);
      rect(local, -.327, .327, .719, 1.798, -1.013, m.jamb);
      rect(local, -.289, .289, .776, 1.744, -1.002, m.pale);
    } else {
      rect(local, -a + .046, a - .046, .097, t - .042, -.273, m.glass[0]);
      box(local, a - .146, 1.084, -.183, .028, .42, .044, m.brass);
    }
    for (const s of sides) box(local, s * (a - .021), 1.079, -.241, .046, 2.002, .082, m.steel);
    for (const y of [.086, t - .031]) box(local, 0, y, -.235, w - .091, .063, .078, m.steel);
    box(local, 0, .016, -.142, w, .096, .64, m.jamb);
  }

  function mainFront({ face: f, span }: Front, isEast: boolean) {
    const x = span / 2, half = isEast ? x * .239 : x * .378;
    doorway(f, half, isEast);
    if (isEast) {
      const a = half + .093, b = x - .746;
      for (const s of sides) {
        pier(f, s < 0 ? -x : b, s < 0 ? -b : x);
        pier(f, s < 0 ? -a : half, s < 0 ? -half : a);
        vitrine(f, s < 0 ? -b : a, s < 0 ? -a : b, s < 0 ? 'clay' : 'gallery', [.394, .106, .106, .394], [1, 2]);
      }
      tablet(f, 1.972, '209');
    } else {
      const outer = x - .731, wicketX = 2.897, radius = .543;
      for (const s of sides) {
        pier(f, s < 0 ? -wicketX + radius : 1.874, s < 0 ? -1.874 : wicketX - radius);
        pier(f, s < 0 ? -half : wicketX + radius, s < 0 ? -wicketX - radius : half);
        wicket(f, s * wicketX, 2 * radius, s < 0);
      }
      const l = -outer + 1.046;
      pier(f, -x, -outer);
      wicket(f, -outer + .523, 1.046);
      pier(f, l, l + .436);
      vitrine(f, l + .436, -half, 'gallery', [.33, .34, .33]);
      // The glazed Huqiu return now belongs to guangxueExplore.
      pier(f, outer, x);
      tablet(f, -2.116);
      tablet(f, 2.114, '128');
    }
    const n = isEast ? 8 : 6;
    for (let i = 0; i <= n; i++) {
      const u = (i / n - .5) * (span - .815);
      for (const s of sides) washer(f, u + s * .115);
    }
  }
  mainFront(east, true);
  mainFront(west, false);

  // Numbering on Hong Kong Road runs from the eastern end towards Huqiu.
  // Retain the slight bend at the party boundary between the cycle displays.
  type ShopBay = [start: number, end: number] | [start: number, end: number, shop: Shop, splits: number[], doors?: number[]];
  function hongKong({ face, span }: Front, bays: ShopBay[], lights: number[], count: number) {
    const f = shift(face, -span / 2);
    let cursor = 0;
    const jamb = (r: number) => pier(f, cursor, r, lights.find(x => x >= cursor && x <= r), true);
    for (const [l, r, shop, splits, doors] of bays) {
      jamb(l);
      if (shop && splits) vitrine(f, l, r, shop, splits, doors);
      cursor = r;
    }
    jamb(span);
    for (let i = 1; i < count; i++) washer(f, (i / count) * span + .049);
    return f;
  }
  // Keep the original masonry piers and sconces. The first four
  // openings share one continuous retail floor and a central door.
  const westFront = hongKong(south[0], [
    [.72, 4.422], [4.873, 9.433], [9.889, 12.211], [12.667, 17.969],
    [18.437, 20.441, 'quiet', [.5, .5], [0, 1]],
    [21.021, 25.072, 'cycleDoor', [.277, .215, .508], [1]],
  ], [4.651, 9.661, 12.439, 20.742], 18);
  const eastFront = hongKong(south[1], [
    [.396, 5.732, 'cycle', [.33, .34, .33]],
    [6.149, 8.135, 'quiet', [.5, .5]],
    [8.625, 14.153, 'wash', [.333, .334, .333]],
    [14.59, 18.849, 'basin', [.279, .205, .206, .31], [1, 2]],
  ], [5.941, 8.381, 14.372, 19.123], 14);
  for (const [f, u] of [[eastFront, 7.047], [westFront, 19.435]] as const) {
    g.beam(f(u, 3.062, -.434), f(u, 3.063, -.087), .117, m.steel, .117, true);
    g.beam(f(u, 3.055, -.11), f(u, 3.055, -.082), .095, m.light, .095, true);
  }
  // A few short kerb returns under the actual sills, leaving doors level.
  for (const { face, span } of [east, west, ...south]) {
    for (const s of sides) {
      const u = s * (span / 2 - .315);
      quad(m.stone, face(u - .304, .017, .362), face(u + .304, .017, .362),
        face(u + .304, .017, .007), face(u - .304, .017, .007));
    }
  }
}
