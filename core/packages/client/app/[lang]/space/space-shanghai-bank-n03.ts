import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box, deck } from './space-shanghai-bund-marina-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huishan, the river side of the west marina. The photograph shows the
// russet timber floats, white guide piles and inclined gangways in front
// of way/1322937146. The two-way landing and gap are visible in plan.
// https://mydesignplus.cn/UploadFile/20209/20200907160714461.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439099
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439100
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439101
// https://www.openstreetmap.org/way/71118583
// The district's lighting scheme describes points of light on the quay
// and blue / yellow-green uplighting through the trees. This is a static
// interpretation. Heights, light spacing and individual crowns are estimates.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html

const origin: Point = [685, 222];
const at = (x: number, y: number, z: number): Vec3 => [x - origin[0], y, z - origin[1]];
const gardenAngle = Math.atan2(-3.8, 40.7);
const garden = localFace(524.27 - origin[0], 201.39 - origin[1], gardenAngle);
const west = garden(131.7, 0, 50.061)[0] + origin[0];
const east = 704;
const slope = (x: number) => Math.min(1, Math.max(0, (x - west) / (east - west)));
const level = (x: number) => .645 + .06 * slope(x);
// Preserve the tangent change at 602.2 and the short west basin return.
// Cut the shared eastern end parallel to Z so both edges end at x=789.98.
const shore = (x: number) => x < 602.2 ? 241 + (602.2 - x) * 4.8 / 55.4
  : x < east ? 241 - (x - 602.2) * 3.53 / 101.8 : 237.47 - (x - east) * 3.27 / 94.2;
const bank: Face = (x, y, d = 0) => at(x, y, shore(x) + d);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const bankN03: ShanghaiSite = {
  key: 'bankN03', ways: [], requires: [1322937146, 1322937147],
  build(lots, material) {
    const {g, group, finish} = block('Huishan riverside landing', origin, lots, material);
    const stone = new Members(g, exteriorFinish(finish('Bush hammered granite', 0xbdb8ac, .06, .81, .135), 'promenade'));
    const teak = new Members(g, exteriorFinish(finish('Oiled dock boards', 0x99563e, .05, .71, .157), 'timber'));
    const dark = new Members(g, finish('Fenders and shadow joints', 0x26323a, .27, .69, .045));
    const metal = new Members(g, finish('Brushed steel', 0x869298, .59, .345, .136));
    const white = new Members(g, finish('Enamelled guide piles', 0xe7e6da, .236, .393, .374));
    const amber = new Members(g, finish('Recessed river lights', 0xffd697, .117, .295, 2.89));
    const wash = new Members(g, finish('Downlit bronze returns', 0xe7bb82, .31, .443, 1.09));
    const lamp = new Members(g, finish('Warm white lenses', 0xffe4bb, .075, .35, 3.52));
    const jade = new Members(g, bedding(finish('Blue green underlighting', 0x397966, .028, .913, .87)));
    const green = new Members(g, bedding(finish('Yellow green uplighting', 0x779f42, .018, .958, .638)));

    // The west apron ends obliquely in the lock's frame. A 44 m length of
    // bank separates it from the 5.31 m promenade of huishanEast. Join both
    // exact top levels, tapering the inland edge clear of the pavilion steps.
    const join = (x: number, y: number, d: number): Vec3 => {
      const a = garden(131.7, y, 50.061 + d), b = bank(east, y, d);
      return [mix(a[0], b[0], slope(x)), y, mix(a[2], b[2], slope(x))];
    };
    const section = (x: number) => {
      const y = level(x), foot = mix(.645, .034, Math.min(1, (x - west) / 8));
      return [join(x, -.44, -13.06), join(x, foot, -12), join(x, y, -5.7),
        join(x, y, .09), join(x, -.44, .09)];
    };
    let prev = section(west);
    for (const x of [west + 8, east]) {
      const next = section(x);
      for (let j = 1; j < next.length; j++) stone.quad(prev[j - 1], prev[j], next[j], next[j - 1]);
      prev = next;
    }
    for (let i = 1; i < 21; i++) {
      const x = mix(west, east, i / 21);
      metal.strut(join(x, level(x) + .002, -5.58), join(x, level(x) + .002, -.253), .028, 4, .013);
    }
    // A short rail return fills only the missing length. The two original
    // runs are left in place with their existing fixtures and rescue gear.
    for (const h of [.136, .408, .716, 1.062]) {
      metal.strut(bank(west, .645 + h), bank(east, .705 + h), h > 1 ? .074 : .034);
    }
    for (let i = 0; i < 20; i++) {
      const x = mix(west, east, i / 20), y = level(x);
      box(metal, [.161, .148, .186], [x, y + .059, -.02], bank);
      white.strut(bank(x, y + .08), bank(x, y + 1.072), .082);
    }
    for (const x of [666.2, 679.61, 693.12]) {
      const y = level(x), d = -4.92;
      box(stone, [.65, .261, .72], [x, y + .103, d], bank);
      metal.strut(bank(x, y + .15, d), bank(x, y + 4.59, d), .147, 8);
      dark.strut(bank(x, y + .069, d), bank(x, y + .794, d), .225, 8);
      g.add(new CylinderGeometry(.434, .31, .183, 12), lamp.material, bank(x, y + 4.54, d));
      g.add(new CylinderGeometry(.476, .448, .067, 12), metal.material, bank(x, y + 4.653, d));
    }

    // Keep the existing side lights below the eastern coping exposed.
    // New lenses sit on the river side of each handrail and a line of
    // separately recessed points follows the changing curb height below.
    for (const [a, b] of [[580.02, 602.2], [602.2, west], [west, east], [east, 789.98]]) {
      const count = Math.round((b - a) / 3.27);
      const high = (x: number) => 1.724 + .066 * slope(x);
      const d = a < east ? .178 : .492;
      for (let i = 0; i < count; i++) {
        const l = mix(a, b, i / count) + .019, r = mix(a, b, (i + 1) / count) - .019;
        const x = (l + r) / 2, y = level(x);
        // Stone cap and undercut. Step past the existing rubber fenders
        // on the west. The east cap is a narrow facing on the original.
        const w = a < east ? .396 : .062;
        box(stone, [r - l, a < east ? .131 : .103, w], [x, y - .04, d - w / 2], bank);
        box(dark, [r - l - .022, .092, .072], [x, y - .052, d + .006], bank);
        for (const t of [.16, .5, .84]) {
          const lens = (i + t) % 3 < 1 ? lamp : amber;
          const u = mix(l, r, t), half = t === .5 ? .126 : .084;
          // Two sloping panes bed into the shadow joint at top and bottom.
          const edge = (v: number, h: number) => bank(u + v, y - .052 + h, d + (h ? .038 : .077));
          lens.quad(edge(-half, -.041), edge(half, -.041), edge(half, 0), edge(-half, 0));
          lens.quad(edge(-half, 0), edge(half, 0), edge(half, .041), edge(-half, .041));
        }
        amber.strut(bank(l, high(l), .079), bank(r, high(r), .079), .107, 4, .151);
        metal.strut(bank(l, high(l) + .079, .062), bank(r, high(r) + .079, .062), .17, 4, .031);
        // A sloping bronze reflector under the diffuser catches its warm
        // light, keeping a readable edge from the opposite bank.
        const lip = (u: number, low: boolean) => bank(u, high(u) - (low ? .274 : .062), low ? .038 : .101);
        wash.quad(lip(l, true), lip(r, true), lip(r, false), lip(l, false));
        metal.quad(lip(l, false), lip(r, false), bank(r, high(r) - .267, .021), bank(l, high(l) - .267, .021));
        if (a < east) {
          box(stone, [r - l - .041, .512, .202], [x, y - .407, .038], bank);
          if (i % 2 === 1) box(dark, [.354, .469, .138], [x, y - .432, .159], bank);
        }
      }
    }

    // A low floating berth outside the fixed guardrail. Do not extrude
    // water. Set the flotation boxes through the shared .15 water plane.
    // Keep the 10 m gap in front of the pavilion's eastern return.
    const dock = (a: number, b: number) => {
      const n = Math.round((b - a) / 5.1);
      // Two submerged longitudinal walers tie the individual
      // flotation boxes together without obscuring the expansion joints.
      for (const d of [1.68, 3.15]) dark.strut(bank(a + .07, -.144, d), bank(b - .07, -.144, d), .185);
      for (let i = 0; i < n; i++) {
        const x = mix(a, b, (i + .5) / n), w = (b - a) / n;
        box(dark, [w - .058, .483, 3.014], [x, .077, 2.24], bank);
        const start = a + i * w + (i ? .0045 : 0), end = a + (i + 1) * w - (i + 1 < n ? .0045 : 0);
        box(teak, [end - start, .143, 3.2], [(start + end) / 2, .3485, 2.24], bank);
        if (i) box(dark, [.061, .052, 3.184], [x - w / 2, .379, 2.24], bank);
        box(dark, [w - .022, .117, .143], [x, .253, 3.772], bank);
        box(metal, [w - .092, .04, .059], [x, .376, 3.827], bank);
        const d = 3.478;
        box(metal, [.419, .064, .183], [x, .445, d], bank);
        for (const side of [-1, 1]) {
          const q = x + .108 * side;
          metal.strut(bank(q, .461, d), bank(q, .585, d), .067, 5);
        }
        dark.strut(bank(x - .292, .577, d), bank(x + .292, .577, d), .079, 5);
      }
    };
    dock(609.28, 711.13);
    dock(721.29, 740.57);
    dock(775.38, 789.98);
    // A sliding sleeve, dark waler rings and tapered white cap
    // distinguish the guide piles from the narrower promenade luminaires.
    for (const x of [615.57, 627.0, 638.48, 649.9, 661.38, 672.71, 684.15, 695.54, 707.02,
      723.92, 735.33, 780.71]) {
      const d = 1.31, h = 2.727;
      box(metal, [1.048, .118, .996], [x, .462, d], bank);
      for (const [r, r0, y0, y1, m] of [
        [.273, .282, -.514, h, white], [.424, .424, .51, .809, dark],
        [.388, .411, .783, .887, metal], [.314, .314, h - .267, h - .171, metal],
        [.297, .297, h - .178, h + .026, lamp], [.025, .335, h + .011, h + .379, white],
      ] as const) {
        g.add(new CylinderGeometry(r, r0, y1 - y0, 8), m.material, bank(x, (y0 + y1) / 2, d));
      }
      for (const s of [-1, 1]) {
        const q = x + s * .331;
        metal.strut(bank(q, .48, d + .401), bank(q, .729, d + .178), .092);
      }
    }
    // These are service landings on the wet side of the original closed
    // promenade rail. Connect each gangway to a fixed pile cap at the quay.
    const landing = (a: number, b: number) => {
      const x = (a + b) / 2, w = b - a, y = level(x);
      box(stone, [w, .361, 4.034], [x, y - .173, 2.119], bank);
      box(metal, [w - .033, .187, .126], [x, y - .143, 4.143], bank);
      for (const u of [a + .452, b - .452]) {
        dark.strut(bank(u, -.313, 3.48), bank(u, y - .265, 3.48), .551, 8);
        metal.strut(bank(u, y - .034, 4.03), bank(u, y + 1.102, 4.03), .109);
      }
      for (const h of [.437, .785, 1.05]) white.strut(bank(a, y + h, 4.03), bank(b, y + h, 4.03), .085);
      amber.strut(bank(a, y + 1.047, 4.081), bank(b, y + 1.047, 4.081), .054, 4, .103);
    };
    landing(593.6, 596.5);
    landing(751.61, 756.83);
    const ramp = (a: number, b: number) => {
      const t = (u: number, h: number, d: number) => bank(mix(a, b, u), mix(level(a) + .022, .442, u) + h, d);
      const rim = (d: number) => [t(0, 0, d), t(1, 0, d)];
      deck(teak, rim(a < b ? 1.311 : 3.318), rim(a < b ? 3.318 : 1.311), .174);
      const n = Math.ceil(Math.abs(b - a) / 1.83);
      for (const d of [1.349, 3.28]) {
        metal.strut(t(0, -.06, d), t(1, -.06, d), .143, 4, .194);
        for (const h of [.128, .607, 1.071]) white.strut(t(0, h, d), t(1, h, d), .061);
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          metal.strut(t(u, -.082, d), t(u, 1.089, d), .084);
          if (i) {
            const h = i % 2 ? .133 : 1.055;
            white.strut(t((i - .984) / n, h, d - .031), t((i - .016) / n, 1.188 - h, d - .031), .044);
          }
        }
        amber.strut(t(0, 1.04, d + .031), t(1, 1.04, d + .031), .061, 4, .101);
      }
    };
    ramp(596.421, 610.43);
    ramp(751.69, 739.45);
    ramp(756.75, 776.11);

    // The south float inside OSM basin 442978948 belongs to bundMarina.
    // Clip these recessed lights under its existing outer edge, with three
    // luminous collars immediately below the original guide pile sleeves.
    const [px, , pz] = garden(29.4, 0, -13.893);
    const south = localFace(px, pz, gardenAngle + .0152);
    for (let i = 2; i <= 7; i++) {
      const u = 5.655 + i * 14.857;
      amber.strut(south(Math.max(28.45, u - 7.32), .619, 1.107),
        south(Math.min(113.53, u + 7.32), .619, 1.107), .078, 4, .095);
      if (i % 2 === 0) {
        g.add(new CylinderGeometry(.248, .248, .178, 8), lamp.material, south(u + 4.413, 2.215, .976));
      }
    }

    // Sea-facing row in the photographed planted terraces. The western
    // trunks go into the existing low beds in the rotated marina frame.
    // East of the pavilion the two low berms leave the paved path open.
    const canopy = (base: Vec3, h: number, radius: number, seed: number) => {
      const [x, y, z] = base;
      const fork: Vec3 = [x + .127 * Math.sin(seed), y + h * .39, z];
      g.add(new CylinderGeometry(.111, .217, h * .531, 7), teak.material, [x, y + h * .234, z]);
      for (let i = 0; i < 8; i++) {
        const t = i * 2.399 + seed, reach = radius * (.695 - .086 * i);
        const a: Vec3 = [x + reach * Math.cos(t), y + h * (.523 + .053 * i), z + reach * Math.sin(t)];
        const r = radius * (.472 + .111 * Math.cos(seed + i));
        const m = i < 3 || (i + seed) % 5 < 2 ? jade : green;
        const crown = new IcosahedronGeometry(r, 0).scale(1.19, 1.16, .981).rotateY(t).rotateZ(t * .2);
        g.add(crown, m.material, a);
        if (i < 5 || i === 7) dark.strut(fork, a, .092, 5);
      }
    };
    for (const [i, u] of [60.45, 64.27, 72.14, 85.84, 90.17, 97.5, 111.88, 115.79, 122.69, 128.65].entries()) {
      canopy(garden(u, 1.762, 29.481), 5.19 + .736 * Math.cos(u), 2.13 + .32 * Math.sin(u), i);
    }
    for (const [i, x] of [734.55, 739.19, 744.05, 749.02, 761.25, 766.11, 770.96, 778.65, 783.49].entries()) {
      const z = x < 771 ? 220.62 + Math.sin(i * 1.62) : 216.09;
      const a = at(x, .053, z);
      g.add(new CylinderGeometry(2.231, 2.132, 1.067, 12), stone.material, a);
      g.add(new CylinderGeometry(2.277, 2.249, .097, 12), amber.material, at(x, .421, z));
      g.add(new IcosahedronGeometry(1, 0).scale(2.25, .732, 2.157).rotateY(x), jade.material, at(x, .577, z));
      canopy(at(x, .522, z), 6.847 + 1.51 * Math.cos(x), 2.493 + .641 * Math.sin(x), 12 + i);
    }
    for (const m of [stone, teak, dark, metal, white, amber, wash, lamp, jade, green]) m.flush();
    return group();
  },
};
