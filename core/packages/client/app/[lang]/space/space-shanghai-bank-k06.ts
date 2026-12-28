import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, length, localFace, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Guoji Mingjia Cheng, the northern of the two large-apartment slabs.
// OSM places both slabs in way/1175888482. Both building:levels and
// roof:levels on each footprint are 32, so recheck against built views.
// Nine groups of three in the south photo and apartment listings support
// 27 here. The tall open arch belongs to the separate southernmost tower.
// https://www.sinyi.com.cn/neighborhood/detail?id=735
// https://mob.58.com/esfxq/sh-s329565/jiedu/p3/
// https://www.meipian.cn/3zz6b951
// The pale service roof is from Esri World Imagery 19/214179/439064.
const way = 1175888496;
const lobby = 4.2, pitch = 3.1, homes = 26, roof = lobby + homes * pitch;

// One entry for each side in survey order. Alternate solid wall and
// glazing widths. The first number is the bow beyond the survey chord.
// The wide living rooms turn around the two southern corners. The east
// gable is nearly blind, with a short row of secondary windows high up.
const fronts: [number, number[]][] = [
  [0, [.45, 1.27, 3.1, 1.21, .43]],
  [.24, [.37, 2.4, .42, 2.39, .37]],
  [.54, [.44, 4.55, .67, 3.89, .45]],
  [.35, [.47, 3.89, 1.14, 3.6, .43]],
  [0, [.46, 3.69, .85, 2.68, .83, 1.33, 1.37, 2.45, .64]],
  [.28, [.46, 2.36, .97, 3.02, .34]],
  [.32, [.38, 4.78, .34]],
  [.51, [.32, 4.04, .66, 2.31, .37]],
  [0, [.31, .91, 2.22, .74, 2.03, .96, .3]],
  [0, [.84, 1.43, 1.36, 3.57, 1.24, 1.47, 1.05]],
  [0, [.73, 3.44, .91, 1.53, 1.43, 1.74, 1.36, 3.25, 1.36, 1.69, 1.14, 1.57, 1.14]],
  [0, [2.4]],
  [0, [1.03, 1.24, 2.65, 1.78, 2.45, 1.25, 1.15]],
  [0, [2.47]],
  [0, [1.04, 1.52, 1.22, 3.21, 1.19, 3.31, .96]],
];

export const bankK06: ShanghaiSite = {
  key: 'bankK06',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block(
      'Mingjia north apartments', [-1644.7, -463.5], lots, material,
    );
    const plan = outline(way);
    if (plan.length !== fronts.length || Math.abs(length(plan[10], plan[11]) - 22.06) > .24) {
      throw Error('Review the Mingjia north survey before fitting the bow windows');
    }
    const loop: Plan = [plan[plan.length - 1], ...plan, plan[0]];
    const ring = (d: number) => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    const mitres = ring(1);
    const stone = new Members(g, finish('Ivory piers', 0xddd6ca, .084, .629, .049));
    const lip = new Members(g, finish('Pale slab ends', 0xe9e8de, .167, .514, .101));
    const sand = new Members(g, finish('Sandstone returns', 0xaaa090, .117, .59, .021));
    const metal = new Members(g, finish('Anodised edges', 0x747d80, .46, .357, .018));
    const shadow = new Members(g, finish('Reveals', 0x39484c, .318, .395, .005));
    const room = (name: string, colour: number, light: number) =>
      new Members(g, heritageFinish(finish(name, colour, .297, .261, light), 'window'));
    const blue = room('Unlit rooms', 0x425660, .012);
    const silk = room('Closed drapes', 0x78938f, .086);
    const amber = room('Warm living rooms', 0xaa9a7f, .89);
    const soft = room('Bedside light', 0x777f7d, .383);
    const cool = new Members(g, finish('Cool stair glass', 0x7d939c, .281, .325, .378));

    // Select illumination per flat rather than per pane. Both halves
    // of a curved window share a lamp. Adjacent studies can be darker.
    function windowAt(storey: number, side: number, bay: number) {
      const apartment = side * 5 + Math.floor(bay / 2);
      const t = Math.sin((storey + 3) * 52.719 + apartment * 13.14 + 4.96) * 971.491;
      const state = t - Math.floor(t);
      if (side === 12 && bay === 1) return storey % 3 === 1 ? soft : cool;
      if (state > .873) return bay % 2 ? soft : amber;
      if (state > .739 && (storey + bay) % 3 !== 1) return amber;
      if (state > .615) return (side + storey) % 2 === 0 ? cool : soft;
      return state > .408 ? silk : blue;
    }

    g.extrude({ points: ring(.091) }, -.437, .876, sand.material);
    g.extrude({ points: ring(-.366) }, .383, roof - .469, shadow.material);
    g.extrude({ points: ring(.036) }, roof - .117, .253, sand.material);

    // Each face uses a mitred offset at both corners. Curved fronts
    // deepen towards the middle while the hidden edge stays in the core.
    function wall(i: number) {
      const j = (i + 1) % plan.length;
      const a = plan[i], b = plan[j], w = length(a, b);
      const [rise, widths] = fronts[i];
      const loggia = i === 0 || i === 1 || i === 6 || i === 7;
      const f: Face = (u, h, d = 0) => {
        const t = u / w, [x, z] = between(a, b, t);
        const [mx, mz] = between(mitres[i], mitres[j], t);
        const out = d + (d < -.35 ? 0 : rise * 4 * t * (1 - t));
        return [x + (mx - x) * out, h, z + (mz - z) * out];
      };
      const flat = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      const width = widths.reduce((sum, v) => sum + v, 0);
      const cuts = [0];
      for (const v of widths) cuts.push(cuts[cuts.length - 1] + v * w / width);

      // Separate the blue reveals, frame and glazing in depth. Every
      // horizontal strip has both a soffit and an upward-facing sill.
      function shelf(y: number, height: number, out: number, mat: Members) {
        const segments = rise > .3 ? 4 : rise ? 3 : 1;
        for (let k = 0; k < segments; k++) {
          const l = w * k / segments, r = w * (k + 1) / segments;
          const upper = y + height;
          // The return dies back into the side elevations. Use the
          // same projection on both sides at each mitred junction.
          const endDepth = (corner: number) => corner > 0 && corner <= 8 ? out : out * .45;
          const dl = k === 0 ? endDepth(i) : out;
          const dr = k + 1 === segments ? endDepth(j) : out;
          const l0 = f(l, y, dl), r0 = f(r, y, dr);
          const l1 = f(l, upper, dl), r1 = f(r, upper, dr);
          mat.quad(l0, r0, r1, l1);
          stone.quad(l1, r1, f(r, upper, -.513), f(l, upper, -.513));
          shadow.quad(f(l, y, -.513), f(r, y, -.513), r0, l0);
        }
      }
      shelf(.419, .299, .159, sand);
      for (let row = 0; row <= homes; row++) {
        const h = lobby + row * pitch;
        const strong = row % 3 === 2 || row === 0;
        shelf(h - .324, .748, strong ? .574 : .205, strong ? lip : stone);
        if (strong) shelf(h - .439, .153, .616, metal);
      }
      // A recessed parapet returns around the exposed decks, with a
      // narrow drip edge over the coping rather than another window row.
      shelf(roof + .405, .419, .211, stone);
      shelf(roof + .797, .109, .297, lip);

      function sheet(m: Members, left: number, right: number, bottom: number, top: number, d: number) {
        m.quad(f(right, bottom, d), f(right, top, d), f(left, top, d), f(left, bottom, d), 1, 0, 0, 1);
      }
      for (let k = 0; k < widths.length; k++) {
        const l = cuts[k], r = cuts[k + 1], mid = (l + r) / 2;
        if (k % 2 === 0) {
          const m = i <= 8 || i === 12 ? stone : sand;
          const d = .082;
          sheet(m, l, r, .56, roof + .102, d);
          for (const u of [l, r]) {
            if (u === 0 || u >= w - .001) continue;
            const inner = u === l ? -.493 : d, outer = u === l ? d : -.493;
            sand.quad(f(u, .55, inner), f(u, .55, outer), f(u, roof + .082, outer), f(u, roof + .082, inner));
          }
          // Twin vertical strips on the principal bay piers stop at
          // the eaves. The short fins above them are modelled separately.
          if (i >= 2 && i <= 7 && k && k + 1 < widths.length && r - l > .4) {
            for (const side of [-1, 1]) {
              const u = mid + side * (r - l) * .221;
              metal.strut(f(u, 4.21, .151), f(u, roof + .176, .151), .164);
            }
          }
          continue;
        }

        const bay = (k - 1) / 2;
        const partitions = rise && r - l > 3 ? 2 : 1;
        const glass = -.085;
        const slot = (i >= 8 && r - l < 2.2) || (i === 4 && bay > 1) || (i === 5 && bay === 0);
        for (let n = 0; n < homes; n++) {
          const y = lobby + n * pitch;
          const high = y + pitch - .26;
          const short = i === 8 && bay === 1 && !(n >= 16 && n < 24 && n % 2 === 0);
          const m = short ? stone : windowAt(n, i, bay);
          for (let h = 0; h < partitions; h++) {
            const u = l + h * (r - l) / partitions, v = l + (h + 1) * (r - l) / partitions;
            sheet(m, u, v, y + (slot && !short ? 1.021 : .383), high, short ? .009 : glass);
            if (short) continue;
            if (slot) {
              sheet(stone, u, v, y + .342, y + 1.072, .032);
              sheet(sand, u, v, y + 1.068, y + 1.146, .079);
              if (i === 8 && bay !== 1) {
                panel(g, flat, [r - l + .394, .139, .526], [mid, y + .997, .193], lip.material);
              }
            }
            if (i <= 7 || r - l > 2.5) {
              sheet(metal, u, v, y + 1.216, y + 1.306, .004);
            }
            if (loggia) {
              // The parapet of the projecting loggia catches light
              // above a deeper lower rail and a clear horizontal shadow.
              sheet(metal, u, v, y + .672, y + .892, .248);
              sheet(lip, u, v, y + .882, y + .946, .269);
            }
          }
        }
        // Sash bars are continuous across slabs. The slab faces project
        // beyond the bars, concealing their ends at each storey.
        const posts = Math.max(1, Math.round((r - l) / 1.27));
        for (let post = 1; post < posts; post++) {
          const u = l + (r - l) * post / posts;
          metal.strut(f(u, .593, -.046), f(u, roof + .017, -.046), .137);
        }
        if (loggia) {
          for (const u of [l + .043, r - .043]) {
            metal.strut(f(u, .589, .246), f(u, roof + .034, .246), .103);
          }
        }
        sheet(i === 4 || i === 12 ? soft : blue, l, r, .676, lobby - .114, -.048);
      }

      if (i === 4 || i === 12) {
        // Recessed entrance on the garden frontage and a smaller canopy
        // on the access lane. Keep both clear of the two service roads.
        const x = w * .515, wide = i === 4 ? 7.14 : 5.41;
        panel(g, flat, [wide + .811, .256, 3.378], [x, -.302, 1.324], metal.material);
        panel(g, flat, [wide + .618, .429, 2.962], [x, -.202, 1.163], sand.material);
        panel(g, flat, [wide + .263, .185, 2.368], [x, .098, .975], lip.material);
        panel(g, flat, [wide, .334, 2.586], [x, 3.789, .952], metal.material);
        panel(g, flat, [wide + .067, .138, 2.704], [x, 3.976, .974], lip.material);
        panel(g, flat, [3.341, 3.513, .449], [x, 1.909, .128], shadow.material);
        for (const t of [-1, 1]) {
          panel(g, flat, [.343, 3.604, .372], [x + t * (wide / 2 - .28), 1.86, 1.866], stone.material);
          panel(g, flat, [1.427, 2.913, .069], [x + t * .755, 1.783, .361], soft.material);
          panel(g, flat, [.048, 1.271, .107], [x + t * .141, 1.549, .421], lip.material);
          panel(g, flat, [1.438, .088, .092], [x + t * .756, 2.694, .398], metal.material);
          panel(g, flat, [.287, 3.451, .636], [x + t * 1.783, 1.889, .207], sand.material);
          panel(g, flat, [.061, 2.773, .067], [x + t * 1.783, 2.031, .533], amber.material);
          panel(g, flat, [1.461, .062, .112], [x + t * 1.104, 3.604, 1.494], cool.material);
        }
      }
    }
    plan.forEach((_, i) => wall(i));

    // The northern slab has sand-coloured lift overruns and a low open
    // screen on its east roof. The green cap on the next slab is absent.
    const axis = localFace(-.3, -.11, .176);
    for (const [x, z, w, d, h] of [[-8.2, -1.6, 10.12, 6.71, 3.2], [12.13, .23, 6.36, 5.4, 2.67]]) {
      panel(g, axis, [w, h - .126, d], [x, roof + h / 2, z], sand.material);
      panel(g, axis, [w + .266, .179, d + .253], [x, roof + h - .0895, z], lip.material);
      for (const dir of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          panel(g, axis, [w * .626, .117, .182], [x, roof + .69 + .208 * k, z + dir * d / 2], metal.material);
        }
      }
    }
    for (const z of [-2.7, 3.81]) {
      panel(g, axis, [10.441, .755, .209], [20.1, roof + .438, z], sand.material);
    }
    for (let i = 0; i < 13; i++) {
      panel(g, axis, [.155, .193, 7.137], [15.22 + .811 * i, roof + .854, .54], lip.material);
    }
    for (const [x, z] of [[-18.08, 4.517], [18.42, 5.07]]) {
      panel(g, axis, [.539, 2.967, 2.325], [x, roof + 1.552, z], stone.material);
      panel(g, axis, [.836, .192, 3.632], [x, roof + 3.091, z + .389], metal.material);
    }
    // Three short housings west of the lift room, with their louvres
    // and the return duct kept below the two higher roof fins.
    panel(g, axis, [7.26, .347, 3.143], [-18.716, roof + .267, -1.338], sand.material);
    panel(g, axis, [9.204, .426, .532], [-17.048, roof + .493, -2.479], metal.material);
    for (const u of [-21.038, -18.738, -16.438]) {
      panel(g, axis, [2.117, 1.08, 2.021], [u, roof + .929, -1.114], stone.material);
      panel(g, axis, [1.755, .091, 1.718], [u, roof + 1.476, -1.104], shadow.material);
      for (let k = 0; k < 7; k++) {
        panel(g, axis, [.119, .086, 1.77], [u - .726 + k * .242, roof + 1.547, -1.104], metal.material);
      }
    }
    for (const m of [stone, lip, sand, metal, shadow, blue, silk, amber, soft, cool]) m.flush();
    return group();
  },
};
