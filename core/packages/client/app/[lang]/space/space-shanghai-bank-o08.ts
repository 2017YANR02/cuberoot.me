import { between, block, front, length, localFace, panel, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Origin New Bund C1, Lot 08-02. The mapped central strip has two curved
// ends. Above the common deck, the hall spans the flanking retail roofs
// (bankO03 and bankO06) and reaches the riverfront Y column on the west.
// https://www.kpf.com/project/origin-new-bund
// https://sghexport.shobserver.com/html/baijiahao/2024/04/18/1300088.html
// https://whlyj.sh.gov.cn/cysc/20260316/f051a768879d49b9b4b10b6e17e90dec.html
// https://www.sohu.com/a/679059655_120297861
const connector = 1375762977;
const ground = .21, mezzanine = 5.91, deck = 11.81;
const courses = [0, .073, .15, .236, .332, .451, .589, .772, 1];
const bays = 180;
const theta = (bay: number) => 2 * Math.PI * bay / bays;

export const bankO08: ShanghaiSite = {
  key: 'bankO08', ways: [connector],
  build(lots, material) {
    const { g, outline, finish, group } = block('Origin New Bund C1 performance hall', [-2758.325, 10213.5], lots, material);
    const plan = outline(connector);
    const north = between(plan[0], plan[5], .5), south = between(plan[12], plan[6], .5);
    const axis = localFace(...between(north, south, .5), Math.atan2(north[0] - south[0], south[1] - north[1]));
    const white = exteriorFinish(finish('Bone white fascias', 0xf2f0ea, .18, .41, .148), 'aluminium');
    const paving = exteriorFinish(finish('Deck stone', 0xb8b8af, .038, .76, .092), 'promenade');
    const windows = new Members(g, curtain(finish('Foyer glazing', 0x414a55, .27, .27, .001), 'entrance'));
    const clear = new Members(g, curtain(finish('Lantern galleries', 0x374350, .28, .23, .001), 'laminate'));
    const dark = new Members(g, finish('Mullions and shadow gaps', 0x252831, .45, .35, .025));
    const gold = new Members(g, exteriorFinish(finish('Champagne fins', 0xc79c68, .49, .36, .177), 'aluminium'));
    const satin = new Members(g, finish('Pale flutes', 0xe1c493, .51, .295, .184));
    const bronze = new Members(g, finish('Folded returns', 0x82613a, .52, .405, .09));
    const roof = new Members(g, exteriorFinish(finish('Standing seam roof', 0xd2d3d0, .4, .51, .07), 'aluminium'));
    const cove = new Members(g, finish('Concealed warm light', 0xffde9a, .04, .38, 1.025));

    // Preserve the two straight joints and their exact heights. Only the
    // two bowed fronts are glazed, leaving the adjoining galleries open.
    g.extrude({ points: plan }, -.39, .6, paving);
    for (const y of [mezzanine, deck]) g.extrude({ points: plan }, y - .52, .52, paving);
    for (let i = 0; i < 12; i++) {
      if (i === 5) continue;
      const a = plan[i], b = plan[i + 1], half = length(a, b) / 2;
      const f = front(a, b);
      for (const [base, cap, row] of [[ground, mezzanine, 0], [mezzanine, deck, 1]]) {
        const top = cap - .52;
        windows.quad(f(half, base), f(half, top), f(-half, top), f(-half, base), i * 2, row, i * 2 + 2, row + 1);
        panel(g, f, [half * 2, .19, .35], [0, cap - .37, .115], white);
        panel(g, f, [half * 2, .068, .08], [0, top - .06, .072], cove.material);
        panel(g, f, [.24, top - base, .32], [half - .135, (top + base) / 2, .063], white);
        panel(g, f, [.065, top - base, .139], [0, (top + base) / 2, .051], dark.material);
      }
      if (i === 2 || i === 9) {
        panel(g, f, [half * 1.93, .18, 1.22], [0, 4.17, .58], bronze.material);
        for (const s of [-1, 1]) panel(g, f, [.12, 3.95, .17], [s * 1.37, 2.18, .16], dark.material);
      }
    }

    // The reported 23.85 m height sets the lower roof datum. Estimate
    // the raked outer screen from KPF's river elevation. The rolled bow
    // projects farther as it rises and leaves the base of the Y visible.
    const rim = (a: number) => ground + 23.85 + 6.38 * ((1 - Math.cos(a)) / 2) ** 2.72;
    const belly = (a: number, v: number, out = 0, dy = 0): Vec3 => {
      const c = Math.cos(a), s = Math.sin(a);
      const roll = 1 - (1 - v) ** 2.22;
      const x = -11.65 - 1.82 * roll + (42.57 + roll * 7.36 + out) * c;
      const z = (14.95 + 6.68 * roll + out) * s * (1 - .115 * c);
      return axis(x, deck + (rim(a) - deck) * v + dy, z);
    };
    const sole: Plan = [];
    for (let i = 0; i < bays; i++) {
      const a = theta(i), b = theta(i + 1), mid = theta(i + .5);
      const [x, , z] = belly(a, 0);
      sole.push([x, z]);
      const bow = -Math.cos(mid);
      for (let j = 0; j < courses.length - 1; j++) {
        const lo = courses[j], hi = courses[j + 1];
        // Transparent at the two ends of the river-facing section. Broad
        // solid blades shield the stage between those two glazed zones.
        const foyer = j < 4 && bow > .833 + .029 * j;
        const clerestory = j >= 6 && bow > .819 + .032 * (j - 6);
        const backing = foyer ? windows : clerestory ? clear : dark;
        backing.quad(belly(a, lo), belly(a, hi), belly(b, hi), belly(b, lo),
          i, lo * 4, i + 1, hi * 4);
        const gleam = Math.sin(13 * mid + .86 * j) * Math.cos(7 * mid - j);
        const coverage = foyer ? (bow > .978 ? .061 : .256) : clerestory ? .19 : .795 + .112 * gleam;
        const left = theta(i + .5 - coverage / 2), right = theta(i + .5 + coverage / 2);
        const lip = .24 + .07 * gleam;
        // The front of each folded panel is slightly canted; the dark
        // return is always inset from it, even on the tight west radius.
        const p = belly(left, lo, lip + .12, .036), q = belly(left, hi, lip + .12, -.036);
        const r = belly(right, hi, lip, -.036), s = belly(right, lo, lip, .036);
        const finishFace = gleam > .58 || clerestory ? satin : gold;
        if (backing === dark && i % 3 === 0) {
          const crease = left + (right - left) * .68;
          const u = belly(crease, lo, lip - .044, .036), v = belly(crease, hi, lip - .044, -.036);
          finishFace.quad(p, q, v, u);
          gold.quad(u, v, r, s);
        } else finishFace.quad(p, q, r, s);
        bronze.quad(belly(left, lo, -.03, .036), belly(left, hi, -.03, -.036), q, p);
        bronze.quad(s, r, belly(right, hi, -.03, -.036), belly(right, lo, -.03, .036));
        if (foyer || clerestory) {
          const rail = j === 2 || j === 6 ? cove : bronze;
          rail.quad(belly(a, hi, .075, -.085), belly(a, hi, .075), belly(b, hi, .075), belly(b, hi, .075, -.085));
        }
      }
    }
    g.extrude({ points: sole }, deck - .012, .14, dark.material);

    // A recessed maintenance walk separates the outer aluminium veil
    // from the higher, offset oval over the room. Keep its east grating
    // on the same pitched plane as the rest of the white roof.
    const lid = (x: number, z: number, dy: number) => axis(x, 27.84 - x * .01 + dy, z);
    const cover = (a: number, lift = 0): Vec3 => {
      const c = Math.cos(a), s = Math.sin(a);
      return lid(-12.27 + 44.2 * c, 15.8 * s * (1 - .091 * c), lift);
    };
    const walk = (a: number, fraction: number): Vec3 => {
      const [x, , z] = belly(a, 1, -.12), [u, , w] = cover(a);
      return [x + (u - x) * fraction, Math.min(27.05, rim(a) - 1.11), z + (w - z) * fraction];
    };
    for (let i = 0; i < bays; i++) {
      const a = theta(i), b = theta(i + 1);
      satin.quad(belly(a, 1, .45, -.15), belly(a, 1, .45), belly(b, 1, .45), belly(b, 1, .45, -.15));
      satin.quad(belly(a, 1, .45), walk(a, 0), walk(b, 0), belly(b, 1, .45));
      roof.quad(walk(a, 0), walk(a, 1), walk(b, 1), walk(b, 0));
      roof.quad(walk(a, 1), cover(a), cover(b), walk(b, 1));
      roof.triangle(cover(b), cover(a), lid(-12.27, 0, 0));
      roof.quad(cover(a), cover(a, .29), cover(b, .29), cover(b));
      if (i % 3 === 0) {
        const rail = (t: number, h: number): Vec3 => {
          const [x, y, z] = walk(t, .28);
          return [x, y + h, z];
        };
        dark.strut(rail(a, 0), rail(a, 1.03), .052);
        dark.strut(rail(a, 1.03), rail(theta(Math.min(i + 3, bays)), 1.03), .064);
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = 17.2 + i * 1.07;
      const span = 13.32 * Math.sqrt(1 - ((x + 13.45) / 44.2) ** 2);
      dark.quad(lid(x, -span, .07), lid(x, span, .07), lid(x + 1.03, span, .07), lid(x + 1.03, -span, .07));
      roof.strut(lid(x, -span, .16), lid(x, span, .16), .11);
    }
    for (const batch of [windows, clear, dark, gold, satin, bronze, roof, cove]) batch.flush();
    return group();
  },
};
