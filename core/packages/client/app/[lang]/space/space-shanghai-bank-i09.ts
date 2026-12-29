import { between, block, front, length, offsetPoint, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 上海民航职业技术学院徐汇校区综合楼，龙华西路 1 号。
// https://www.openstreetmap.org/way/397282210 轮廓及 12 层，北墙与图书馆共边。
// https://www.shcac.edu.cn/xygk/xyfg.htm 校方相册 xh2、xh4 中两翼的楼梯窗、
// 交错的窄窗、教室宽窗、百叶和橙色楼板线。背街面、层高、入口及屋面按比例估计。
const way = 397282210;
const floors = 12;

// Read both court walls from the deep inside corner to the staircase.
// Window widths are weights. A missing narrow light leaves a brick pier.
const court = [3.15, .82, .83, 3.15, .82, .83, 3.15, .82, .84, .84, .84, .84, .84, .84];
const street = [3.45, 3.45, 3.45, 1.05, 1.05, 3.45, 3.45, 3.45, 3.45, 3.45, 3.45];
const bays = [3, 0, 2, 1, 0, 1, 0, 0, 0, 1, 1, 0, 0];

export const bankI09: ShanghaiSite = {
  key: 'bankI09', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('SCAC Xuhui General Building', [-4685, 9002], lots, material);
    const plan = outline(way);
    const roof = lots.get('way/' + way)!.height ?? 38.4;
    const lobby = 4.3, pitch = (roof - lobby) / (floors - 1);
    const level = (i: number) => i ? lobby + (i - 1) * pitch : 0;
    const clay = finish('Terracotta tile', 0xad5236, .02, .8, .022);
    const course = finish('Ochre tile band', 0xcd753f, .02, .75, .032);
    const jamb = finish('Clay reveals', 0x763c2c, .03, .83, .009);
    const masonry = finish('Stone and roof coping', 0x94918b, .08, .69, .012);
    const metal = finish('Window frames and louvres', 0x283639, .47, .39, .009);
    const glass = finish('Blue grey panes', 0x4a6571, .39, .24, .028);
    const blind = finish('Shaded panes', 0x314449, .21, .41, .013);
    const warm = finish('Office lamps', 0xcaa479, .13, .44, 1.12);
    const cool = finish('Classroom lights', 0x99b4b4, .15, .37, .96);

    // The three upper rows of the west wing stop short of the lower corner.
    // Preserve the setback at grade and carry both returns around the terrace.
    const upper = plan.slice();
    upper[9] = between(plan[9], plan[8], .16);
    upper[10] = between(plan[10], plan[11], -.49);
    const terrace = level(9);
    g.extrude({ points: plan }, -.56, .85, masonry);
    ribbon(g, [9, 10].map(i => [plan[i][0], terrace, plan[i][1]]),
      [9, 10].map(i => [upper[i][0], terrace, upper[i][1]]), masonry);
    const rail = front(plan[9], plan[10]);
    const run = length(plan[9], plan[10]);
    for (let i = -3; i <= 3; i++) {
      panel(g, rail, [.065, 1.08, .065], [i * (run - .35) / 6, terrace + .54, -.14], metal);
    }
    for (const h of [.38, .73, 1.08]) {
      panel(g, rail, [run - .2, .064, .064], [0, terrace + h, -.14], metal);
    }

    // Each reveal connects the face to its own recessed pane. The full-height
    // strips at the two wing tips have intermediate stair landings.
    function elevation(face: Face, span: number, side: number, floor: number) {
      const low = floor ? level(floor) : .29, high = level(floor + 1);
      const half = span / 2;
      const sheet = (a: number, b: number, y: number, top: number, d: number, m: typeof clay) =>
        ribbon(g, [face(a, top, d), face(b, top, d)], [face(a, y, d), face(b, y, d)], m);
      const inner = side === 8 || side === 11;
      const entry = side === 11 && !floor;
      const stair = side === 12 || (side === 7 && floor >= 4);
      const widths = stair ? [2.35] : inner ? court : side === 1 || side === 4 ? street : Array<number>(bays[side]).fill(3.5);
      const sill = low + (entry ? .04 : stair ? .09 : floor ? .37 : .54), head = high - .32;
      sheet(-half, half, head, high, 0, course);
      if (!widths.length) {
        sheet(-half, half, low, head, 0, clay);
        return;
      }
      sheet(-half, half, low, sill, 0, clay);
      const gap = side === 12 ? .36 : inner ? .89 : side === 9 || side === 10 ? 8.5 : 1.49;
      const scale = span / (widths.reduce((a, w) => a + w, 0) + gap * (widths.length + 1));
      let start = -half, cursor = -half + gap * scale;
      for (let j = 0; j < widths.length; j++) {
        const k = side === 11 ? widths.length - 1 - j : j;
        const a = cursor, b = a + widths[k] * scale;
        cursor = b + gap * scale;
        if (inner && k >= 8 && (k + floor + side) % 3 === 0) continue;
        const centre = (a + b) / 2;
        const broad = b - a > 2.32;
        const door = entry && k === 3;
        const depth = door ? -.72 : stair ? -.23 : -.165;
        sheet(start, a, sill, head, 0, clay);
        start = b;
        const rim = (d: number) => [face(a, sill, d), face(a, head, d), face(b, head, d),
          face(b, sill, d), face(a, sill, d)];
        ribbon(g, rim(0), rim(depth), jamb);
        const vent = inner && (k === 1 || k === 4) && floor > 1 && floor <= 8;
        const room = Math.floor(k / (inner ? 3 : 2));
        const sample = (side * 31 + floor * 41 + room * 17 + room * floor * 11 + floor * floor * 7) % 53;
        const lit = door || (stair ? floor % 3 !== 1 : sample < (inner ? 14 : 11));
        const pane = lit ? (floor > 9 || sample < 5 ? warm : cool) : (sample % 3 ? glass : blind);
        sheet(a, b, sill, head, depth, vent ? metal : pane);
        if (vent) {
          for (let n = 1; n <= 6; n++) {
            const y = sill + (head - sill) * n / 7;
            sheet(a, b, y, y + .052, depth + .065, glass);
          }
          continue;
        }
        if (broad || stair) {
          const x = centre + (door || stair ? 0 : (k % 2 ? -.17 : .17) * (b - a));
          sheet(x - .034, x + .034, sill, head, depth + .044, metal);
          if (broad && !door) {
            // Lowered blinds on one sash, a recessed clerestory and the
            // shadow of a desk behind the sill of an occupied classroom.
            const shade = (sample + j + floor) % 5;
            if (shade) sheet(a, x, head - .27 * shade, head, depth + .012, lit ? glass : blind);
            if (lit) {
              sheet(x, b, head - .27, head, depth + .014, glass);
              sheet(a, x, sill, sill + .19 + .07 * shade, depth + .018, blind);
            }
            if (inner) {
              const mullion = 2 * centre - x;
              sheet(mullion - .024, mullion + .024, sill, head, depth + .044, metal);
            }
          }
        }
        const rails = stair ? 3 : 1;
        for (let n = 1; n <= rails; n++) {
          const y = stair ? sill + (head - sill) * n / 4 : head - .67;
          sheet(a, b, y - .031, y + .031, depth + .037, metal);
        }
        if (!door) continue;
        const width = b - a;
        panel(g, face, [width + 1.85, .18, 2.12], [centre, head - .34, .98], metal);
        panel(g, face, [width + 1.48, .064, 1.87], [centre, head - .462, .985], masonry);
        for (const sign of [-1, 1]) {
          panel(g, face, [.14, head - .8, .14], [centre + sign * (width / 2 + .48), head / 2 - .1, 1.65], metal);
          panel(g, face, [.053, .74, .095], [centre + sign * .15, 1.43, depth + .10], masonry);
          panel(g, face, [.7, .045, .12], [centre + sign * .82, head - .51, 1.29], warm);
        }
        panel(g, face, [width + 1.59, .64, 3.18], [centre, .01, .78], masonry);
        panel(g, face, [width + 1.95, .48, .45], [centre, -.08, 2.59], masonry);
      }
      sheet(start, half, sill, head, 0, clay);
    }
    for (let i = 0; i < floors; i++) {
      const ring = i < 9 ? plan : upper;
      for (let side = 0; side < ring.length; side++) {
        const a = ring[side], b = ring[(side + 1) % ring.length];
        elevation(front(a, b), length(a, b), side, i);
      }
    }

    // A shallow penthouse and screened vents sit well behind the court edge.
    const wrapped = [upper[upper.length - 1], ...upper, upper[0]];
    const inset = (d: number): Plan => upper.map((_, i) => offsetPoint(wrapped, i + 1, d));
    g.extrude({ points: inset(.08) }, roof - .12, .12, masonry);
    g.extrude({ points: upper, holes: [inset(.26)] }, roof, .55, clay);
    g.extrude({ points: inset(-.052), holes: [inset(.31)] }, roof + .55, .105, masonry);
    const south = front(plan[1], plan[2]);
    panel(g, south, [9.85, 2.64, 6.1], [-8, roof + 1.32, -9.2], clay);
    panel(g, south, [10.12, .18, 6.36], [-8, roof + 2.73, -9.2], masonry);
    for (const x of [-11, -8, -5]) {
      panel(g, south, [2.07, 1.16, .085], [x, roof + 1.49, -6.12], metal);
      for (let n = 0; n < 5; n++) {
        panel(g, south, [2.03, .071, .125], [x, roof + 1.04 + n * .22, -6.05], masonry);
      }
    }
    for (const x of [4, 7.5, 11, 14.5]) {
      panel(g, south, [2.83, 1.04, 2.12], [x, roof + .52, -9.7], masonry);
      panel(g, south, [2.54, .078, 1.78], [x, roof + 1.075, -9.7], metal);
    }
    return group();
  },
};
