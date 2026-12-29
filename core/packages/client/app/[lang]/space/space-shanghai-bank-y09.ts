import { between, block, front, length, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { box, pane, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 济阳二村西北角两排斜向条形住宅的北排。底图及航片确定朝向、窄进深、红坡屋面。
// https://www.openstreetmap.org/way/862247235
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214324/439056
// https://news.xinmin.cn/2022/09/24/32236750.html 片区外挑封阳台、老虎窗和红褐色梯间。
// 同小区 35 号规划图参照六层、2.8 m 层高、19.47 m 原高，未将其门牌及拟建电梯移用。
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// 三个楼梯单元、分户窗位、支架、山花尺寸和室内明暗按上述资料估计。
const way = 862247235;
const grade = .26, storey = 2.8, floors = 6;
const eave = grade + floors * storey, ridge = grade + 19.47;

export const bankY09: ShanghaiSite = {
  key: 'bankY09', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang II northwest north row', [-2174, 8977], lots, material);
    const plan = outline(way);
    const [nw, ne, se, sw] = plan;
    const north = front(nw, ne), south = front(se, sw);
    const axis = front(between(ne, se, .5), between(nw, sw, .5));
    const width = (length(nw, ne) + length(sw, se)) / 2;
    const depth = (length(nw, sw) + length(ne, se)) / 2;
    const wall = new Members(g, exteriorFinish(finish('Warm render', 0xe4dfd0, .025, .81, .022), 'dash'));
    const oxide = new Members(g, finish('Oxide stair bays', 0xa65945, .018, .82, .025));
    const clay = new Members(g, exteriorFinish(finish('Red roof', 0x963d2d, .03, .77, .021), 'tile'));
    const glass = new Members(g, finish('Blue grey sashes', 0x526374, .33, .24, .026));
    const alloy = new Members(g, finish('Light aluminium', 0xc7c7bd, .35, .4, .033));
    const dark = new Members(g, finish('Recesses', 0x303a41, .22, .46, .018));
    const warm = new Members(g, finish('Table lamps', 0xffd59c, .08, .42, .93));
    const cool = new Members(g, finish('Kitchen lights', 0xcfdee9, .065, .39, .7));
    const blind = new Members(g, finish('Linen shades', 0x968c7f, .025, .8, .062));
    g.extrude({ points: plan }, -.58, grade + .58, blind.material);
    g.extrude({ points: plan }, grade, storey * 2, oxide.material);
    g.extrude({ points: plan }, grade + storey * 2, (floors - 2) * storey, wall.material);

    // Keep both long eaves parallel to the measured ridge, with short hips
    // turning down over the end walls. Work in local metres on the roof.
    const run = width / 2 + .35, reach = depth / 2 + .4, rise = ridge - eave;
    const end = run - 3.51;
    box(wall, axis, 0, eave - .12, 0, run * 2, .24, reach * 2);
    clay.strut(axis(-end, ridge), axis(end, ridge), .188, 8);
    for (const s of [-1, 1]) {
      const a = axis(-s * run, eave, s * reach), b = axis(s * run, eave, s * reach);
      const c = axis(s * end, ridge), d = axis(-s * end, ridge);
      clay.quad(a, b, c, d, 0, 0, width, reach);
      clay.triangle(b, axis(s * run, eave, -s * reach), c);
      for (const t of [-1, 1]) {
        clay.strut(c, axis(s * run, eave, t * reach), .167, 6);
      }
      alloy.strut(a, b, .138, 6);
      for (let j = 1; j < 10; j++) {
        const q = j / 10, x = run + (end - run) * q;
        const y = eave + rise * q, z = s * reach * (1 - q);
        clay.strut(axis(-x, y, z), axis(x, y, z), .043);
        if (s > 0) {
          for (const sign of [-1, 1]) clay.strut(axis(sign * x, y, -z), axis(sign * x, y, z), .041);
        }
      }
    }

    // Three small north stair dormers shed into the main pitch. Across the
    // ridge lower triangular caps mark the paired living-room balconies.
    function dormer(f: Face, centre: number, stair: boolean) {
      const half = stair ? 1.06 : 1.62;
      const base = eave - .036, spring = eave + (stair ? 1.06 : .09);
      const top = spring + (stair ? .62 : .92), lip = stair ? .52 : 1.18;
      const apex = f(centre, top, lip), back = f(centre, top, -.06 - (top - eave) * reach / rise);
      const left = f(centre - half, spring, lip), right = f(centre + half, spring, lip);
      wall.triangle(left, right, apex);
      pane(wall, f, centre - half, centre + half, base, spring, lip);
      for (const s of [-1, 1]) {
        const x = centre + s * half, a = f(x, spring, lip), b = f(x, spring, -.19 - (spring - eave) * reach / rise);
        const c = f(x, base, lip), d = f(x, base, -.19 - (spring - eave) * reach / rise);
        if (s > 0) {
          clay.quad(a, b, back, apex);
          wall.quad(c, d, b, a);
        } else {
          clay.quad(apex, back, b, a);
          wall.quad(c, a, b, d);
        }
        alloy.strut(a, apex, .091);
      }
      if (!stair) return;
      pane(dark, f, centre - .242, centre + .242, eave + .29, eave + .83, lip + .012);
      for (let i = 1; i < 5; i++) {
        const h = eave + .29 + i * .105;
        pane(alloy, f, centre - .24, centre + .24, h, h + .026, lip + .03);
      }
    }

    function sash(f: Face, x: number, y: number, w: number, h: number, colour: Members, seed: number) {
      const l = x - w / 2, r = x + w / 2;
      box(alloy, f, x, y + h / 2, .051, w + .13, h + .14, .134);
      pane(colour, f, l, r, y, y + h, .124);
      if (seed % 4 === 1) pane(blind, f, l, x + .055, y, y + h, .137);
      if (colour === warm || colour === cool) {
        const length = h * (.15 + .091 * (seed % 4));
        pane(seed % 3 ? blind : glass, f, x, r, y + h - length, y + h, .141);
      }
      if (w > 1) {
        pane(alloy, f, x - .031, x + .031, y, y + h, .15);
        pane(alloy, f, l, r, y + h - .358, y + h - .308, .151);
      }
    }

    function securityBars(f: Face, x: number, low: number, w: number, h: number) {
      const end = w / 2;
      const rods = Math.round(w / .18);
      for (let n = 0; n <= rods; n++) {
        const u = x - end + w * n / rods;
        alloy.strut(f(u, low, .237), f(u, low + h, .237), .027);
      }
      for (const y of [low, low + h]) {
        alloy.chain([f(x - end, y, .035), f(x - end, y, .237), f(x + end, y, .237), f(x + end, y, .035)], .034);
      }
    }

    function condenser(f: Face, x: number, y: number) {
      box(alloy, f, x, y, .256, .89, .531, .39);
      pane(dark, f, x - .361, x + .158, y - .206, y + .206, .457);
      for (let i = -1; i <= 1; i++) {
        pane(alloy, f, x - .35, x + .15, y + i * .1, y + i * .1 + .022, .463);
      }
      for (const s of [-1, 1]) {
        dark.strut(f(x + s * .305, y - .286, .002), f(x + s * .305, y - .286, .478), .052);
      }
    }

    function balcony(x: number, y: number, floor: number, seed: number, colour: Members) {
      const l = x - 1.495, r = x + 1.495;
      const base = y + .86, top = y + storey - .145;
      const solid = floor < 2 ? oxide : wall;
      box(alloy, south, x, y + .025, .52, 3.192, .158, 1.16);
      box(solid, south, x, y + .48, .507, 3.103, .76, 1.075);
      const closed = seed % 7 !== 0;
      if (closed) {
        // Glazing wraps around both exposed sides of an enclosed balcony.
        // The end panels face out into the street, not into the room.
        for (const sign of [-1, 1]) {
          const u = sign < 0 ? l : r;
          const from = sign < 0 ? .018 : 1.032, to = sign < 0 ? 1.032 : .018;
          glass.quad(south(u, base, from), south(u, base, to), south(u, top, to), south(u, top, from));
          alloy.strut(south(u, base, .529), south(u, top, .529), .042);
          alloy.strut(south(u, top - .344, .018), south(u, top - .344, 1.031), .044);
        }
        pane(colour, south, l, r, base, top, 1.031);
        if (seed % 3 === 0) {
          pane(blind, south, l, l + .66, base, top, 1.04);
        } else if (seed % 3 === 1) {
          pane(dark, south, r - .74, r, base, top - .37, 1.04);
        }
        for (let j = 0; j <= 4; j++) {
          const u = l + (r - l) * j / 4;
          alloy.strut(south(u, base, 1.047), south(u, top, 1.047), .051);
        }
        for (const h of [base + .08, top - .37]) pane(alloy, south, l, r, h, h + .055, 1.076);
        if (floor < 2 && seed % 2) securityBars(shifted(south, x, 1.019), 0, base, r - l, top - base);
      } else {
        sash(south, x, base, 2.43, 1.42, colour, seed);
        const rail = base + .335;
        dark.strut(south(l, rail, 1.018), south(r, rail, 1.018), .05);
        for (let j = 0; j <= 6; j++) {
          const u = l + (r - l) * j / 6;
          dark.strut(south(u, base, 1.018), south(u, rail, 1.018), .042);
        }
      }
      if (seed % 4 === 0) {
        // Wall-mounted clothes rails are supported at both outer ends.
        const h = top - .226;
        for (const u of [l + .14, r - .14]) {
          alloy.strut(south(u, h, 1.024), south(u, h + .031, 1.918), .043);
        }
        for (const d of [1.45, 1.89]) alloy.strut(south(l, h + .023, d), south(r, h + .023, d), .04);
      }
    }

    for (let unit = -1; unit <= 1; unit++) {
      const centre = width * unit / 3;
      const stair = shifted(north, -centre, .315);
      dormer(north, -centre, true);
      dormer(south, centre, false);
      box(oxide, north, -centre, (eave + grade) / 2, .14, 2.48, eave - grade, .35);
      for (const s of [-1, 1]) {
        box(wall, stair, s * 1.213, (eave + grade) / 2, .016, .109, eave - grade, .11);
      }
      box(dark, stair, 0, grade + 1.105, .064, 1.56, 2.21, .178);
      pane(warm, stair, -.653, .653, grade + 1.977, grade + 2.131, .162);
      box(alloy, stair, .932, grade + 1.38, .043, .195, .378, .086);
      pane(dark, stair, .864, .996, grade + 1.313, grade + 1.488, .09);
      for (const s of [-1, 1]) {
        pane(glass, stair, s * .35 - .292, s * .35 + .292, grade + .73, grade + 1.93, .159);
        box(alloy, stair, s * .128, grade + 1.09, .212, .043, .429, .063);
      }
      box(wall, stair, 0, grade + 2.42, .579, 2.38, .183, 1.24);
      for (const u of [-.981, .981]) {
        alloy.strut(stair(u, grade + 1.832, .03), stair(u, grade + 2.343, .73), .056);
      }
      box(warm, stair, 0, grade + 2.315, .75, .668, .047, .088);
      box(blind, stair, 0, -.163, .663, 2.14, .846, 1.333);
      box(alloy, stair, 0, -.226, 1.494, 2.35, .602, .344);
      for (let level = 0; level < floors; level++) {
        const y = grade + level * storey;
        if (level) sash(stair, 0, y + .128, 1.246, 1.45, (level + unit) % 3 ? dark : cool, 2);
        for (const sign of [-1, 1]) {
          const seed = ((unit + 1) * 37 + level * 19 + sign * (level + 3) * 5 + 58) % 67;
          const room = seed % 11 < 3 ? warm : seed % 7 ? glass : dark;
          const service = seed % 9 === 0 ? cool : seed % 9 === 1 ? warm : seed % 4 === 0 ? blind : glass;
          balcony(centre + sign * 1.721, y, level, seed, room);
          sash(south, centre + sign * 4.941, y + .86, 1.88, 1.514, room, seed + 2);
          if (seed % 3 !== 1) condenser(south, centre + sign * 5.175, y + .456);
          sash(north, -centre - sign * 2.413, y + 1.253, .804, .94, seed % 3 ? glass : blind, 0);
          sash(north, -centre - sign * 4.806, y + .982, 1.739, 1.244, service, seed);
          if (!level) securityBars(north, -centre - sign * 4.806, y + .982, 1.739, 1.244);
          if (level > 0 && seed % 3 === 0) condenser(north, -centre - sign * 4.49, y + .505);
        }
      }
      box(wall, south, centre, eave - .071, .54, 6.739, .186, 1.31);
      for (const u of [centre - 3.463, centre + 3.463]) {
        alloy.strut(south(u, grade + .06, .096), south(u, eave, .096), .113, 6);
        alloy.strut(north(-u, grade + .202, .089), north(-u, eave, .089), .12, 6);
        for (let n = 0; n < floors; n += 2) {
          box(blind, north, -u, grade + n * storey + 1.486, .078, .204, .059, .164);
        }
      }
    }
    for (const endFace of [front(ne, se), front(sw, nw)]) {
      for (let floor = 0; floor < floors; floor++) {
        const low = grade + floor * storey;
        sash(endFace, .83, low + 1.02, .973, 1.325, floor === 4 ? warm : glass, floor);
        if (floor > 1) pane(blind, endFace, -4.48, 4.48, low, low + .035, .012);
      }
      alloy.strut(endFace(-3.909, grade, .068), endFace(-3.909, eave, .068), .116, 6);
    }
    for (const m of [wall, oxide, clay, glass, alloy, dark, warm, cool, blind]) m.flush();
    return group();
  },
};
