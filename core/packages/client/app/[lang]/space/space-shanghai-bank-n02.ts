import { block, length, localFace, offsetPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// https://www.openstreetmap.org/way/656626158 and design/space/references/hongkou-river.md.
// https://mydesignplus.cn/UploadFile/20209/20200907160714461.jpg shows the
// stepped silver centre and unequal terracotta shoulders behind the low green roof.
// The river photograph from 1777 Binjiang Avenue shows grouped warm white
// windows inside the amber grid, a dimmer return and a fluted, lit roof edge.
// Keep the original estimated 130 m envelope and 27 courses of hongkou_towers.amber.
// Lamp groups, blind heights, folds and wash intensity are visual estimates.
const way = 656626158;
const base = 7.4, pitch = 4.35, levels = 27;

// Use only unlit panes in HK river-158 bronze-bays, from the west
// shoulder to the east return. Each half-open range uses zero-based indices.
// Keep the dark mechanical levels 7, 15 and 22 and all existing office panes.
type Suite = [floor: number, from: number, until: number];
const suites = new Map<number, Suite[]>([
  [2, [
    [0, 1, 3], [1, 1, 3], [2, 0, 3], [4, 1, 3], [6, 1, 3], [10, 0, 3],
    [12, 1, 3], [13, 1, 3], [16, 1, 3], [17, 0, 3], [18, 0, 3], [20, 1, 3],
    [24, 2, 3], [25, 2, 3], [26, 1, 3],
  ]],
  [4, [
    [0, 4, 8], [0, 10, 13], [1, 7, 12], [2, 7, 11], [3, 6, 7], [4, 1, 5],
    [4, 7, 11], [5, 3, 10], [6, 2, 3], [6, 4, 5], [8, 2, 4], [9, 9, 13],
    [10, 8, 12], [13, 9, 13], [14, 3, 7], [16, 11, 14], [17, 4, 6], [17, 10, 14],
    [18, 1, 6], [18, 10, 13], [19, 2, 5], [20, 5, 6], [21, 0, 4], [21, 11, 13],
    [23, 0, 4], [24, 2, 6], [25, 10, 14], [26, 6, 10],
  ]],
  [6, [
    [0, 1, 3], [2, 0, 3], [3, 0, 4], [4, 1, 5], [6, 4, 6], [8, 2, 4],
    [9, 2, 6], [10, 2, 5], [11, 2, 5], [13, 1, 3], [16, 2, 6], [18, 2, 5],
    [19, 2, 5], [20, 0, 4], [23, 0, 3], [24, 3, 6], [25, 3, 6], [26, 0, 2],
  ]],
  [7, [
    [0, 1, 4], [1, 1, 4], [4, 0, 3], [5, 2, 6], [9, 5, 8], [13, 4, 7],
    [14, 5, 8], [17, 6, 9], [18, 6, 10], [19, 2, 5], [20, 2, 5], [23, 1, 4],
    [24, 3, 6], [25, 3, 6],
  ]],
]);

// A folded head or tray open at the back, seated in the original shell.
// Each segment carries its own finish. Return both ends through the shell.
type Section = [y: number, depth: number, finish: Members];
function tray(f: Face, left: number, right: number, cheek: Members, profile: Section[]) {
  for (let i = 1; i < profile.length; i++) {
    const [a, d] = profile[i - 1], [b, e, finish] = profile[i];
    const l = f(left, a, d), r = f(right, a, d);
    const u = f(left, b, e), v = f(right, b, e);
    finish.quad(l, r, v, u);
    if (b > a) {
      cheek.quad(f(left, a, -.018), l, u, f(left, b, -.018));
      cheek.quad(r, f(right, a, -.018), f(right, b, -.018), v);
    }
  }
}

export const bankN02: ShanghaiSite = {
  key: 'bankN02',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block(
      'Amber quay southern lights', [722.259607, 154.025462], lots, material,
    );
    const silver = new Members(g, finish('Satin spandrels', 0xcccac0, .46, .35));
    const clay = new Members(g, finish('Terracotta fins', 0xce7047, .2, .47, .23));
    const reveal = new Members(g, finish('Bronze returns', 0x483a30, .4, .44));
    const sill = new Members(g, finish('Smoked sill glass', 0x526373, .35, .28, .087));
    const shade = new Members(g, finish('Pale blinds', 0xc1cdd4, .11, .44, .34));
    const office = new Members(g, finish('Warm office', 0xffe2ac, .09, .37, .93));
    const ceiling = new Members(g, finish('Warm ceiling', 0xffedcd, .09, .33, 1.66));
    const wash = new Members(g, finish('Reflected amber', 0xdd9853, .28, .44, .48));
    const gold = new Members(g, finish('Grazed brass', 0xffc06d, .33, .39, 1.01));
    const high = new Members(g, finish('Roof light', 0xffdf9f, .16, .34, 2.27));

    // The shopfronts are independent of the tower bake. amber26 seats
    // them on the original 4.85 m lobby grid and the east door canopy.
    // Side 1 starts at the southwest chamfer. The middle front stands
    // 3.2 m proud of the two shoulders. Leave both re-entrant corners clear.
    const run = outline(way).slice(7, 17).reverse();
    const bays = [2, 4, 2, 14, 2, 6, 10, 5, 5];
    if (run.length !== bays.length + 1 || bays.some((n, i) => Math.round(length(run[i], run[i + 1]) / 1.485) !== n)) {
      throw new Error('Recheck the amber grid on way/656626158');
    }
    for (let s = 1; s < run.length; s++) {
      const a = run[s - 1], b = run[s], width = length(a, b);
      const f = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      const count = bays[s - 1], span = width / count;
      const bright = s === 1 || s === 4 || s === 6;
      const start = s === 3 || s === 6 ? .81 : bright ? .75 : .5;
      const end = width - (s === 2 || s === 5 ? .79 : .065);

      // Pair the pale central stack with a warm side frame. The west
      // shoulder rises almost to the crown. The lower east shoulder stops
      // seven courses short. Set the enamel backs behind the old windows
      // and carry a folded, brighter arris just outside the original ribs.
      const shoulders = s === 1 ? [[.712, .925, 2.71]] :
        s === 2 ? [[4.682, 4.955, 5.242]] :
        s === 6 ? [[.712, .91, 1.96], [8.339, 8.071, 7.42]] : [];
      const stop = s === 6 ? 20 : levels;
      for (const [border, seam, back] of shoulders) {
        const top = base + stop * pitch - .18;
        const startY = base + (s === 6 ? 2 : 1) * pitch + .015;
        tray(f, Math.min(back, seam), Math.max(back, seam), reveal, [
          [startY, -.018, reveal], [startY, .079, reveal],
          [top, .079, clay], [top, -.018, silver],
        ]);
        const wing = seam + Math.sign(border - seam) * .012;
        tray(f, Math.min(border, wing), Math.max(border, wing), clay, [
          [startY, -.018, reveal], [startY, .617, clay], [startY + .23, .783, clay],
          [top - .18, .783, clay], [top, .64, clay], [top, -.018, silver],
        ]);
      }

      // Recess the centre of each sill behind the existing 558 mm amber
      // strip. Both lips project forward between the original bronze ribs.
      // The eastern heads on sides 7–10 already belong to hongkouAmberQuay.
      if (s <= 6) {
        for (let k = 0; k < count; k += 3) {
          const left = Math.max(start, k * span + .49);
          const right = Math.min(end, (k + 3) * span - .061);
          if (right - left < .3) continue;
          for (let j = 0; j < levels; j++) {
            const y = base + pitch * j;
            const lit = s === 4 && (j <= 6 || j === 11 || j === 17 || j >= 23);
            const lo = y + (j ? -.124 : .042);
            const trim = s === 4 || j >= stop ? silver : clay;
            tray(f, left, right, reveal, [
              [lo, -.018, reveal], [lo, .62, trim], [y + .131, .62, trim],
              [y + .213, .261, reveal], [y + .836, .261, trim],
              [y + .941, .68, lit ? gold : wash], [y + 1.116, .68, trim],
              [y + 1.116, -.018, silver],
            ]);
          }
        }
      }

      // Staggered internal blinds and bright transoms behind the deeper
      // triple-bay frames. A shared ceiling height ties adjacent lights
      // together even when the lower screens are drawn to different levels.
      for (const [floor, from, until] of suites.get(s) ?? []) {
        const y = base + pitch * floor;
        const head = floor === levels - 1 ? 3.4 : 4.06 - ((from + floor) % 3) * .115;
        const subdued = s === 7 || (floor + s + from) % 5 === 1;
        for (let k = from; k < until; k++) {
          const besideFin = s === 6 && floor >= 2 && floor < stop;
          const left = Math.max(besideFin ? .94 : start, k * span + (k % 3 ? .214 : .53));
          const right = Math.min(besideFin ? 8.04 : end, (k + 1) * span - .094);
          const cut = y + 1.49 + ((k + floor * 3) % 5) * .17;
          const small = (k + floor) % 6 === 2;
          tray(f, left, right, reveal, [
            [y + 1.158, -.018, reveal], [y + 1.158, .15, reveal],
            [cut, .15, sill], [y + head - .51, .15, subdued || small ? shade : office],
            [y + head, .15, subdued ? office : ceiling], [y + head, -.018, silver],
          ]);
        }
      }

      // Flute the dark existing crown between its two perimeter lights.
      // Bright upper facets alternate with a dim reflected lower face.
      for (let k = 0; k < count; k++) {
        const left = Math.max(start, k * span + .231);
        const right = Math.min(end, (k + 1) * span - .095);
        if (right - left < .3) continue;
        tray(f, left, right, silver, [
          [125.13, -.018, reveal], [125.13, .192, reveal],
          [126.71, .192, k % 3 ? reveal : wash],
          [128.14, .324, k % 3 ? wash : gold],
          [128.75, .445, k % 3 ? gold : high], [128.75, -.018, silver],
        ]);
      }
    }

    // Mitre one bright lip through the six southern turns and the east
    // bend. Leave the original warm top line intact above the shadow groove.
    const rim = (y: number, depth: number): Vec3[] => run.map((_, i) => {
      const [x, z] = offsetPoint(run, i, depth);
      return [x, y, z];
    });
    const profile: Section[] = [
      [128.813, -.018, silver], [128.813, .545, silver], [128.991, .647, high],
      [129.149, .647, gold], [129.149, -.018, silver],
    ];
    for (let j = 1; j < profile.length; j++) {
      const [y, d, m] = profile[j];
      const lower = rim(profile[j - 1][0], profile[j - 1][1]), upper = rim(y, d);
      for (let i = 1; i < run.length; i++) {
        m.quad(lower[i - 1], lower[i], upper[i], upper[i - 1]);
      }
    }
    for (const end of [0, run.length - 1]) {
      const cap = profile.map(([y, d]) => rim(y, d)[end]);
      if (end) cap.reverse();
      for (let i = 2; i < cap.length; i++) silver.triangle(cap[0], cap[i - 1], cap[i]);
    }

    for (const batch of [silver, clay, reveal, sill, shade, office, ceiling, wash, gold, high]) batch.flush();
    return group();
  },
};
