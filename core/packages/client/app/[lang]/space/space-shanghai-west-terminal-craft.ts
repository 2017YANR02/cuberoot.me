import { between, block, counterclockwise, front, length, offsetPoint, panel, wall, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// 龙华西路 1 号，原龙华机场候机楼。保留底图扇形楼体，沿原墙面和屋面安装构件。
// 市政府修缮资料给出四层、临空柱廊、约 91 m 阳台、水刷石装饰带。
// https://www.shanghai.gov.cn/nw17239/20260727/521b75c6882d432eb6fbe4c092390c15.html
// 中部瞭望塔和陆侧二楼入口梯参照建筑档案，开间、柱距、塔台断面按底图尺度估算。
// https://www.thepaper.cn/newsDetail_forward_15034753
const way = 279318456;
const polar = (r: number, a: number): Point => [r * Math.sin(a), r * Math.cos(a)];

export const westTerminalCraft: ShanghaiSite = {
  key: 'westTerminalCraft', ways: [], requires: [way],
  build(lots, material) {
    // Circle fitted to the six airside survey vertices. The two end walls
    // set the limits of the fan, with +Z south in the Shanghai frame.
    const { g, outline, finish, group } = block('Longhua historic terminal', [-4716.62, 9121.555], lots, material);
    const plan = outline(way);
    const radiusAngle = ([x, z]: Point) => Math.atan2(x, z);
    const axis = (radiusAngle(plan[1]) + radiusAngle(plan[6])) / 2;
    const roof = lots.get('way/' + way)!.height!;
    const level = roof / 4;
    const render = finish('Pressed render', 0xddd8c9, .025, .86, .013);
    const stone = finish('Washed aggregate', 0xb1a999, .035, .76, .01);
    const coping = finish('Pale coping', 0xeee9db, .05, .58, .024);
    const steel = finish('Steel casements', 0x495457, .48, .37, .015);
    const glass = finish('Window glass', 0x435d68, .42, .24, .053);
    const opal = finish('Porch lamps', 0xffdda1, .11, .44, 1.68);

    // Miter the trim at the actual footprint corners. The glass sits back
    // from the piers, yet clear of the retained map facade and its night UVs.
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    const rim = (d: number) => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    const band = (y: number, h: number, d: number, m = render) =>
      g.extrude({ points: rim(d), holes: [rim(-.08)] }, y, h, m);
    band(-.37, .69, .26, stone);
    band(roof - .19, .54, .25);
    band(roof + .35, .095, .32, coping);
    const panes = counterclockwise(rim(.061));
    const outer = rim(.219), inner = rim(.027);
    for (let floor = 0; floor < 4; floor++) {
      const y = floor * level;
      const sill = y + (floor === 1 ? .36 : .67), head = y + level - .37;
      const bottom = floor ? y - .37 : .32;
      band(bottom, sill - bottom, .221);
      band(sill - .098, .087, .292, stone);
      wall(g, panes, sill - .01, head + .01, glass);
      for (let i = 0; i < plan.length; i++) {
        const prev = (i + plan.length - 1) % plan.length, next = (i + 1) % plan.length;
        const width = length(plan[i], plan[next]);
        const f = front(plan[next], plan[i]);
        const airside = i >= 1 && i <= 5;
        const bays = Math.round(width / (airside ? 4.35 : 3.9));
        const pitch = width / bays;
        const half = floor === 1 && airside ? .14 : .36;
        // A single return wraps each corner, including the concave court.
        const corner = (edge: Plan) => [between(edge[i], edge[prev], half / length(edge[i], edge[prev])),
          edge[i], between(edge[i], edge[next], half / length(edge[i], edge[next]))];
        g.extrude({ points: [...corner(outer), ...corner(inner).reverse()] }, sill, head - sill, render);
        for (let j = 0; j < bays; j++) {
          const u = -width / 2 + pitch * j, mid = (sill + head) / 2;
          if (j) panel(g, f, [half * 2, head - sill, .194], [u, mid, .122], render);
          if (i === 9 && floor < 2) continue;
          for (const t of [-1, 1]) {
            panel(g, f, [.054, head - sill, .084], [u + pitch / 2 + t * (pitch - half * 2) / 6, mid, .099], steel);
          }
        }
        if (i !== 9 || floor > 1) panel(g, f, [width, .056, .071], [0, head - .45, .12], steel);
      }
    }
    band(roof - .37, .18, .228, stone);

    // The balcony is one continuous 91 m arc spanning the polygon chords.
    // Its inboard edge embeds in the surveyed wall, not the rail line.
    const edge = 64.4, bays = 18, sweep = 91 / edge;
    const angle = (t: number) => axis + (t - .5) * sweep;
    const arc = (r: number): Plan => Array.from({ length: bays * 4 + 1 }, (_, i) => polar(r, angle(i / (bays * 4))));
    const ledge = (r: number, back: number, y: number, h: number, m = render) =>
      g.extrude({ points: [...arc(r), ...arc(back).reverse()] }, y, h, m);
    ledge(edge + .35, 58, -.38, .30, stone);
    ledge(edge, 58, level - .235, .255);
    ledge(edge + .035, edge - .25, level + .02, .09, coping);
    ledge(edge - .06, edge - .24, level + .11, .31, stone);
    for (const h of [.63, .83, 1.04]) ledge(edge - .109, edge - .168, level + h, .046, steel);
    for (let i = 0; i <= 4 * bays; i++) {
      const a = angle(i / (4 * bays));
      const [x, z] = polar(edge - .14, a);
      g.box([.062, .65, .062], [x, level + .745, z], steel);
      if (i === 0 || i === 4 * bays) {
        const end = front(polar(58, a), [x, z]);
        for (const h of [.218, .42, .65, .85, 1.06]) {
          panel(g, end, [edge - .14 - 58, .047, .051], [0, level + h, 0], steel);
        }
        for (const u of [-1, .49, 1.97]) panel(g, end, [.064, 1.046, .065], [u, level + .541, 0], steel);
      }
      if (i % 4) continue;
      const [u, v] = polar(edge - .66, a);
      for (const [lo, hi, d] of [[-.08, .23, .68], [.23, level - .42, .49], [level - .42, level - .235, .72]]) {
        g.beam([u, lo, v], [u, hi, v], d, lo === .23 ? render : stone, d, true);
      }
    }

    // The service drive is inside the fan. Extend the lowest tread into a
    // level landing for the walking start, clear of the mapped carriageway.
    const porch = front(plan[10], plan[9]);
    const steps = 18, tread = .30, landing = 2.2, apron = 1.74;
    const rise = (level + .1) / steps;
    panel(g, porch, [7.2, level + .39, landing], [0, level / 2 - .175, landing / 2], stone);
    for (let i = 1; i <= steps; i++) {
      const top = level + .02 - i * rise;
      const run = i === steps ? tread + apron : tread;
      panel(g, porch, [6.36, top + .38, run], [0, (top - .38) / 2, landing + (i - 1) * tread + run / 2], stone);
    }
    const glassFront = .307, pull = glassFront + .061;
    for (const s of [-1, 1]) {
      const post = (i: number, h: number) => porch(s * 3.07, level + .02 - i * rise + h, landing + i * tread);
      for (let i = 0; i <= steps; i += 3) g.beam(post(i, -.04), post(i, .935), .055, steel);
      g.beam(post(0, .935), post(steps, .935), .065, steel);
      for (const u of [2.17, 3.36]) panel(g, porch, [.39, 2.79, .45], [s * u, level + 1.415, 1.8], stone);
      panel(g, porch, [1.13, .064, .21], [s * 1.4, level + 2.78, 1.41], opal);
      panel(g, porch, [.044, .59, .075], [s * .132, level + 1.09, pull], coping);
      for (const h of [.863, 1.317]) {
        g.beam(porch(s * .132, level + h, glassFront - .008), porch(s * .132, level + h, pull), .036, steel);
      }
    }
    panel(g, porch, [7.91, .254, 2.54], [0, level + 2.936, 1.27], coping);
    panel(g, porch, [6.87, 2.79, .06], [0, level + 1.415, glassFront - .03], glass);
    for (let j = -3; j <= 3; j++) panel(g, porch, [.066, 2.79, .069], [j * 1.084, level + 1.415, .319], steel);
    panel(g, porch, [6.89, .071, .059], [0, level + 2.241, .316], steel);

    // Glazed lookout on the centreline of the old terminal's roof terrace.
    const [cx, cz] = polar(47.5, axis);
    const ring = (r: number): Plan => Array.from({ length: 20 }, (_, i) => {
      const [x, z] = polar(r, axis - i * Math.PI / 10);
      return [cx + x, cz + z];
    });
    const deck = ring(5.94), cab = ring(3.87);
    g.extrude({ points: deck }, roof - .044, .232, stone);
    g.extrude({ points: ring(4.02) }, roof + .188, 1.026, render);
    wall(g, cab, roof + 1.214, roof + 3.462, glass);
    g.extrude({ points: ring(4.39) }, roof + 3.462, .214, coping);
    g.extrude({ points: ring(4.05) }, roof + 3.676, .236, render);
    const at = (p: Point, h: number): Vec3 => [p[0], roof + h, p[1]];
    const rail = ring(5.767);
    for (let i = 0; i < cab.length; i++) {
      const j = (i + 1) % cab.length;
      g.beam(at(cab[i], 1.214), at(cab[i], 3.462), .108, steel);
      g.beam(at(rail[i], .188), at(rail[i], 1.207), .05, steel);
      for (const h of [.603, .896, 1.207]) g.beam(at(rail[i], h), at(rail[j], h), .046, steel);
    }
    return group();
  },
};
