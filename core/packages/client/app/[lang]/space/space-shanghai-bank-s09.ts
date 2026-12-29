import { block, front, length, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 济明路 533 弄，耀华璟耀社区 11-3 地块西南转角。南端贴合规划 6 号楼。
// https://www.openstreetmap.org/way/1315336998  北排商业和沿济明路收尖的西翼。
// https://m.thepaper.cn/newsDetail_forward_20726287  总平、东南航拍及两层商业意向。
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// 同排实景可见浅石框和深窗。按相邻裙房推估进深、格栅间距、店内陈设和设备。
const way = 1315336998;
const grade = .22, band = 3.75, sill = 5.55, head = 8, roof = 9.75;

export const bankS09: ShanghaiSite = {
  key: 'bankS09', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yaohua Jingyao Jiming Road shops', [-2524, 9295], lots, material);
    const plan = outline(way);
    const stone = new Members(g, exteriorFinish(finish('Limestone portals', 0xd5cfc4, .035, .69, .05), 'cladding'));
    const frame = new Members(g, finish('Deep umber frames', 0x322e2e, .48, .38, .018));
    const slate = new Members(g, finish('Smoked upper glass', 0x35404a, .32, .24, .038));
    const fins = new Members(g, finish('Bronze blades', 0xb29170, .57, .41, .063));
    const clear = new Members(g, regentGlass(finish('Store glazing', 0x78939d, .21, .2)));
    const zinc = new Members(g, finish('Zinc plant housings', 0x838788, .44, .54, .025));
    const oak = new Members(g, finish('Oak counters', 0x926044, .045, .68, .122));
    const shade = new Members(g, finish('Ivory roller shades', 0xbab5a8, .025, .79, .089));
    const warm = new Members(g, finish('Bakery and cafe light', 0xffd59c, .05, .42, 1.14));
    const cool = new Members(g, finish('Upper room light', 0xcfdee9, .065, .39, .71));
    clear.material.opacity = .35;

    // The opening widths below follow the outside wall. Inset the roof curb
    // from every edge, including the acute tip, keeping the two party walls
    // on the surveyed boundary with the residential wing (way 1269024708).
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    const inset = (d: number): Plan => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    g.extrude({ points: plan }, -.62, grade + .62, stone.material);
    g.extrude({ points: inset(.24) }, 4.42, .23, zinc.material);
    g.extrude({ points: plan }, 9.18, .21, zinc.material);
    g.extrude({ points: plan, holes: [inset(.23)] }, 9.39, .29, stone.material);
    g.extrude({ points: plan, holes: [inset(.27)] }, 9.68, roof - 9.68, frame.material);

    // Storefronts facing the court have counters set back behind the glass.
    // On the avenue the deep bay is at the north end of the taper. The other
    // bay gets a shallow display niche to clear the residential wall behind.
    function shop(f: Face, left: number, right: number, depth: number, id: number) {
      const width = right - left, x = (left + right) / 2;
      const count = 2 * Math.max(2, Math.round(width / 2.65)), step = width / count;
      const door = depth > 1.3;
      const leaves = door ? count / 2 - 1 : -2;
      const light = id === 1 || id === 4 ? cool : warm;
      const glazing = -.31;
      reveal(frame, f, left, right, grade, head, glazing, 0, false);
      reveal(oak, f, left, right, grade + .05, band, -depth, glazing);
      pane(frame, f, left, right, grade, band, -depth);
      pane(clear, f, left, right, grade + .05, band, glazing);
      pane(slate, f, left, right, sill, head, -.85);
      pane(clear, f, left, right, sill, head, glazing);
      reveal(frame, f, left, right, sill, head, -.85, glazing);

      // Vertical bronze sections are recessed between the two dark drip edges.
      // They break into a finer line of reflected light from the west bank.
      pane(frame, f, left, right, band, sill, -.22);
      const blades = Math.round(width / .152);
      for (let i = 0; i < blades; i++) {
        const u = left + (i + .5) * width / blades;
        fins.strut(f(u, band + .055, -.116), f(u, sill - .055, -.116), .052, 4, .09);
      }
      for (const y of [band + .052, sill - .052]) {
        box(frame, f, x, y, -.151, width, .104, .37);
      }
      box(frame, f, x, head - .065, -.227, width, .13, .32);
      const curb = door ? step : 0;
      for (const sign of [-1, 1]) {
        box(frame, f, x + sign * (width / 4 + curb / 2), grade + .057, -.25, width / 2 - curb, .114, .26);
      }
      box(frame, f, x, 2.89, -.266, width, .092, .158);
      box(frame, f, x, 7.39, -.268, width, .069, .14);
      box(fins, f, x, sill + .033, -.13, width, .066, .36);
      for (let i = 0; i <= count; i++) {
        const u = left + i * step;
        const post = i % 3 === 0 ? .104 : .069;
        box(frame, f, u, (band + grade) / 2, -.232, post, band - grade, .194);
        box(frame, f, u, (head + sill) / 2, -.236, post, head - sill, .186);
        if (i === count) continue;
        const middle = u + step / 2;
        const slot = (id * 7 + i * 3 + Math.floor(i / 3)) % 11;
        const occupied = id === 3 || (id !== 4 && slot <= 5);
        const interior = -.8;
        if (occupied) {
          const room = (id + Math.floor(i / 3)) % 2 ? warm : cool;
          pane(room, f, u + .04, u + step - .04, sill + .17, head - .18, interior);
          box(frame, f, middle, sill + .26, -.57, step - .1, .21, .18);
        }
        if ((i + id) % 4 !== 1) {
          pane(occupied ? shade : slate, f, u + .043, u + step - .043,
            head - .22 - (slot % 4) * .34, head - .11, -.456);
        }

        // Bright upper wall, lower joinery, a break over each pair of doors.
        const wall = slot < 3 ? shade : light;
        pane(wall, f, u + .06, u + step - .06, 1.12, 3.28, .02 - depth);
        if (i % 2 === 0) {
          const ceiling = -.5 - .32 * (depth - .5);
          box(frame, f, middle, 3.65, ceiling, .038, .46, .038);
          box(fins, f, middle, 3.37, ceiling, .49, .16, .265);
          box(warm, f, middle, 3.275, ceiling, .455, .034, .23);
        }
        if (i === leaves || i === leaves + 1) {
          pane(slate, f, u + .06, u + step - .06, grade + .05, 2.69, .08 - depth);
          box(fins, f, middle, 2.63, .18 - depth, step - .11, .085, .19);
          box(light, f, middle, 2.55, .1 - depth, step - .15, .07, .043);
          continue;
        }
        box(oak, f, middle, .69, .22 - depth, step - .055, .92, .39);
        box(stone, f, middle, 1.17, .24 - depth, step - .016, .075, .442);
        if (slot > 5) {
          const h = .36 + .12 * (slot % 4);
          pane(oak, f, u + .053, u + step - .053, 3.28 - h, 3.28, .048 - depth);
          box(fins, f, middle, 3.28 - h, .14 - depth, step - .08, .053, .22);
        }
        if (slot % 3 === 1) {
          box(oak, f, middle, 1.88, .16 - depth, step * .87, .065, .27);
          box(warm, f, middle, 1.834, .255 - depth, step * .79, .026, .045);
          for (let j = -1; j <= 1; j++) {
            const h = .24 + .084 * ((id + j + 4) % 3);
            box(j ? shade : fins, f, middle + j * .29, 1.913 + h / 2, .16 - depth, .174, h, .162);
          }
        } else {
          box(fins, f, middle, 1.225, .254 - depth, step * .61, .052, .235);
        }
      }
      if (!door) return;
      const opening = step * 2;
      for (const sign of [-1, 1]) {
        box(frame, f, x + sign * step, 1.56, -.145, .103, 2.66, .145);
        box(fins, f, x + sign * .158, 1.48, -.121, .048, .87, .057);
        for (const y of [1.12, 1.84]) {
          box(fins, f, x + sign * .158, y, -.205, .042, .042, .177);
        }
        const u = x + sign * (step + .25);
        frame.strut(f(u, 3.76, -.068), f(u, 3.154, .931), .048);
      }
      box(frame, f, x, 3.115, .427, opening + .88, .122, 1.33);
      box(zinc, f, x, 3.18, .405, opening + .78, .048, 1.29);
      box(warm, f, x, 3.038, .881, opening + .59, .032, .06);
      box(stone, f, x, -.16, .4, opening + .58, .758, .98);
      box(zinc, f, x, -.25, 1.064, opening + .83, .637, .36);
    }

    function elevation(i: number, openings: [number, number, number, number][]) {
      const a = plan[i], b = plan[(i + 1) % plan.length];
      const half = length(a, b) / 2, f = front(a, b);
      let end = -half;
      for (const [left, right, depth, id] of openings) {
        pane(stone, f, end, left, grade, 9.18);
        shop(f, left, right, depth, id);
        end = right;
      }
      pane(stone, f, end, half, grade, 9.18);
      for (const [left, right] of openings) pane(stone, f, left, right, head, 9.18);
      // End the drip ahead of the acute corner. A square return there
      // would push its back edge into the adjoining apartment building.
      const trim = i === 4 ? .38 : .085;
      box(frame, f, 0, 9.134, -.033, 2 * (half - trim), .092, .144);
    }
    // Left to right from the street. The last 3.7 m are too narrow for shops.
    elevation(0, [[-13.18, -.72, 2.36, 0], [.72, 13.2, 2.62, 1]]);
    elevation(1, [[-3.24, 3.24, 1.03, 2]]);
    elevation(4, [[-14.85, -1.04, 2.57, 3], [.46, 12.46, 1.04, 4]]);
    elevation(5, [[-3.19, 3.19, 1.02, 5]]);
    const returns = plan.slice();
    returns[3] = offsetPoint(loop, 4, .032);
    for (const i of [2, 3]) {
      const f = front(returns[i], returns[i + 1]), half = length(returns[i], returns[i + 1]) / 2;
      pane(stone, f, -half, half, grade, 9.18);
    }

    // Low service rafts tucked into the north arm. Keep the tapered roof
    // free of equipment where it meets the tall apartment block.
    const north = front(plan[0], plan[1]);
    box(zinc, north, 0, 9.48, -5.96, 20.6, .18, .34);
    for (const x of [-9, -6, 4, 7, 10]) {
      box(frame, north, x, 9.485, -4.32, 2.45, .19, 1.67);
      box(zinc, north, x, 9.94, -4.32, 2.28, .72, 1.52);
      box(frame, north, x, 10.335, -4.32, 2.11, .079, 1.32);
      for (let j = -5; j <= 5; j++) {
        box(zinc, north, x + j * .185, 10.391, -4.32, .061, .041, 1.24);
      }
      box(zinc, north, x, 9.52, -5.5, .23, .22, .89);
    }
    for (const m of [stone, frame, slate, fins, clear, zinc, oak, shade, warm, cool]) m.flush();
    return group();
  },
};
