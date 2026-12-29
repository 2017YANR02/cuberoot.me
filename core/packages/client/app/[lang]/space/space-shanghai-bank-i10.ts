import { block, front, localFace, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Longhua Kindergarten, Fenggu campus. The south building is inside
// https://www.openstreetmap.org/way/790317315 and joins way 798047439 twice.
// https://www.021school.cn/schools/12734 shows the two-storey peach curve,
// pale piers, white divided lights and a higher, recessed strip of windows.
// https://m.thepaper.cn/baijiahao_4850834 (last photograph) shows the terrace.
// Esri World Imagery z19/x439021/y214329 confirms the dark flat roof.
// Heights, upper setback, unseen openings and lighting are estimates.
const way = 798047438;
const bays = [1, 0, 6, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 5, 0, 2, 0, 2, 3];

export const bankI10: ShanghaiSite = {
  key: 'bankI10', ways: [way],
  build(lots, material) {
    const site = block('Longhua Kindergarten Fenggu south wing', [-4480, 9356], lots, material);
    const { g, finish, outline } = site;
    const plan = outline(way);
    const grade = -1 - g.group.position.y, footing = grade - .07;
    const floor = .12 - g.group.position.y, rise = 3.56;
    const terrace = floor + 2 * rise, roof = terrace + 3.38;
    const m = {
      peach: new Members(g, finish('Apricot render', 0xe6c2a9, .016, .84, .019)),
      sage: new Members(g, finish('Celadon facing', 0xb8c9bf, .042, .65, .022)),
      sash: new Members(g, finish('Painted frames', 0xeeeae0, .2, .38, .034)),
      stone: new Members(g, finish('Stone base', 0x98958a, .032, .82, .013)),
      slate: new Members(g, finish('Roof membrane', 0x575d5d, .045, .78)),
      shade: new Members(g, finish('Unlit recesses', 0x24353c, .07, .66, .018)),
      blind: new Members(g, finish('Fabric shades', 0xb1a58c, .018, .91, .04)),
      lamp: new Members(g, finish('Evening lights', 0xffdaaa, .025, .73, .66)),
      glass: new Members(g, regentGlass(finish('Window glass', 0xb5cbd0, .09, .17))),
    };
    const slab = (p: Plan, lo: number, hi: number, batch: Members) =>
      g.extrude({ points: p }, lo, hi - lo, batch.material);
    const panel = (b: Members, at: Face, l: number, r: number, lo: number, hi: number, d = 0) =>
      b.quad(at(l, lo, d), at(r, lo, d), at(r, hi, d), at(l, hi, d), 0, 0, r - l, hi - lo);

    // Recess the room backing well behind the glass. The four reveals
    // close each opening all the way to its backing even at the curved end.
    function opening(at: Face, c: number, width: number, y: number, key: number, door = false) {
      const l = c - width / 2, r = c + width / 2;
      const low = y + (door ? .025 : .62), high = y + 2.97;
      const lit = key % 11 === 3 || key % 17 === 4 || door;
      const back = -.81, glass = -.154;
      panel(lit ? m.lamp : m.shade, at, l, r, low, high, back);
      for (const [a, b] of [[l, low], [r, high]]) {
        const left = a === l;
        const u = left ? back : 0, v = left ? 0 : back;
        m.stone.quad(at(a, low, u), at(a, high, u), at(a, high, v), at(a, low, v));
        m.sash.quad(at(l, b, v), at(r, b, v), at(r, b, u), at(l, b, u));
      }
      panel(m.glass, at, l, r, low, high, glass);
      const top = high - .51;
      for (const a of [l + .037, r - .037, ...(door ? [c] : [c - width * .21, c + width * .21])]) {
        solid(m.sash, at, [a, (low + high) / 2, -.123], [.073, high - low, .103]);
      }
      for (const b of [low + .04, top, high - .04]) {
        solid(m.sash, at, [c, b, -.103], [width, .078, .096]);
      }
      if (door) {
        for (const hand of [-.095, .095]) {
          const a = c + hand;
          m.slate.chain([at(a, y + .82, glass), at(a, y + .82, -.026),
            at(a, y + 1.32, -.026), at(a, y + 1.32, glass)], .033, 6);
        }
        solid(m.sage, at, [c, y + .56, -.075], [width, .137, .054]);
        return;
      }
      solid(m.sash, at, [c, low - .036, -.021], [width + .14, .075, .315]);
      if (key % 4 !== 1) {
        const hem = high - .24 - (key * 13 % 19) * .071;
        panel(m.blind, at, l + .06, r - .06, hem, high, -.332);
        m.slate.strut(at(l + .06, hem, -.325), at(r - .06, hem, -.325), .034);
      }
      if (lit) {
        solid(m.shade, at, [c - width * .18, low + .126, -.68], [width * .61, .252, .22]);
        solid(m.blind, at, [c - width * .19, low + .273, -.631], [width * .62, .039, .265]);
      }
    }

    // Keep the two thresholds at the interior floor level. In this parcel
    // the city pavement is 1.12 m below it, with no intervening podium.
    function steps(at: Face, c: number, width: number) {
      const drop = (floor - grade) / 8, run = .31;
      for (let i = 0; i < 8; i++) {
        const top = floor - i * drop;
        const end = 1.14 + i * run, start = i ? end - run : -.035;
        solid(m.stone, at, [c, (footing + top) / 2, (start + end) / 2],
          [width + .64, top - footing, end - start]);
        solid(m.sage, at, [c, top - .018, end], [width + .65, .036, .058]);
      }
      for (const side of [-1, 1]) {
        const x = c + side * (width / 2 + .22);
        for (const level of [.57, .88]) {
          m.sash.chain([at(x, floor + level, .106), at(x, floor + level, 1.081),
            at(x, grade + drop + level, 1.081 + 7 * run)], .052, 6);
        }
        for (const i of [-1, 0, 2, 4, 6, 7]) {
          const d = i < 0 ? .106 : 1.081 + i * run, y = floor - Math.max(0, i) * drop;
          m.sage.strut(at(x, y, d), at(x, y + .88, d), .061, 6);
        }
      }
    }

    function elevation(at: Face, span: number, count: number, y: number, h: number, edge: number) {
      const pitch = span / count;
      for (let i = 0; i < count; i++) {
        const door = y === floor && ((edge === 16 && i === 0) || edge === 12);
        const c = (i + .5) * pitch - span / 2;
        const width = Math.min(door ? 2.26 : 2.42, pitch * .613);
        const l = c - width / 2, r = c + width / 2;
        if (y === floor) {
          const plinth = (a: number, b: number) =>
            solid(m.stone, at, [(a + b) / 2, floor + .179, .014], [b - a, .358, .088]);
          if (door) {
            plinth(c - pitch / 2, l);
            plinth(r, c + pitch / 2);
          } else plinth(c - pitch / 2, c + pitch / 2);
        }
        panel(m.peach, at, c - pitch / 2, l, y, y + h);
        panel(m.peach, at, r, c + pitch / 2, y, y + h);
        panel(m.peach, at, l, r, y, y + (door ? .025 : .62));
        panel(m.peach, at, l, r, y + 2.97, y + h);
        opening(at, c, width, y, edge * 31 + i + Math.round((y - floor) / rise) * 7, door);
        if (!door) continue;
        // Two projections in the southern outline open onto the play court.
        steps(at, c, width);
        solid(m.sage, at, [c, y + 3.073, .664], [width + .74, .136, 1.46]);
        solid(m.sash, at, [c, y + 3.075, 1.396], [width + .788, .186, .08]);
        solid(m.lamp, at, [c, y + 3, .691], [1.034, .032, .126]);
        for (const s of [-1, 1]) {
          const a = c + s * (width / 2 + .162);
          m.sash.strut(at(a, y + 2.37), at(a, y + 3.022, 1.194), .061, 6);
        }
      }
    }

    slab(plan, footing, floor, m.stone);
    slab(plan, terrace - .14, terrace, m.slate);
    sides(plan, (a, b, edge, span) => {
      const at = front(a, b);
      // Leave both shared faces free of windows, ledges and downpipes.
      if (edge === 1 || edge === 3) {
        panel(m.peach, at, -span / 2, span / 2, floor, terrace, -.015);
        return;
      }
      // Broken joints in the grey base course under the playroom windows.
      const stones = Math.ceil(span / 1.06);
      for (let k = 0; k < 3; k++) {
        const y = grade + k * .374;
        panel(m.slate, at, -span / 2, span / 2, y + .36, y + .373, .007);
        for (let j = k % 2 ? .5 : 1; j < stones; j++) {
          const u = span * (j / stones - .5);
          panel(m.slate, at, u - .007, u + .007, y, y + .36, .007);
        }
      }
      if (bays[edge]) {
        for (const y of [floor, floor + rise]) elevation(at, span, bays[edge], y, rise, edge);
      } else {
        panel(m.peach, at, -span / 2, span / 2, floor, terrace);
        solid(m.stone, at, [0, floor + .179, .014], [span, .358, .088]);
      }
      solid(m.sash, at, [0, floor + rise, .012], [span, .078, .088]);
      solid(m.sage, at, [0, terrace - .058, .056], [span + .048, .208, .271]);
      solid(m.sash, at, [0, terrace + .076, .063], [span + .062, .083, .313]);
      if ([0, 2, 14, 18, 19].includes(edge)) {
        const u = span / 2 - .214;
        m.sage.chain([at(u, grade + .116, .28), at(u, grade + .30, .135),
          at(u, terrace - .31, .135), at(u, terrace, .015)], .102, 8);
        for (const y of [floor + .63, floor + 3.27, floor + 6.46]) {
          solid(m.stone, at, [u, y, .092], [.153, .05, .218]);
        }
      }
    });
    // The pale tiled piers stand proud of the apricot wall at each change
    // of direction. Span each joint on the bisector of its adjacent bays.
    for (const i of [6, 7, 8, 9]) {
      const [x, z] = plan[i], a = plan[i - 1], b = plan[i + 1];
      const yaw = (Math.atan2(a[1] - z, a[0] - x) + Math.atan2(z - b[1], x - b[0])) / 2;
      const at = localFace(x, z, yaw);
      solid(m.sage, at, [0, floor + 3.573, -.036], [.826, 6.71, .365]);
      for (let k = 1; k < 17; k++) {
        const y = floor + .218 + k * .393;
        panel(m.stone, at, -.407, .407, y, y + .014, .151);
      }
    }

    // Align the set-back upper wing to the long north edge. Its narrower
    // eastern gallery leaves the lower curved roof and eaves exposed.
    const grid = localFace(...plan[0], Math.atan2(plan[5][1] - plan[0][1], plan[5][0] - plan[0][0]));
    const upper = [[.74, .37], [48.8, .37], [48.8, 4.19], [31.1, 4.19], [31.1, 12.69], [.74, 12.69]]
      .map(([x, z]) => planPoint(grid, x, z));
    slab(upper, roof - .055, roof, m.slate);
    sides(upper, (a, b, i, span) => {
      const at = front(a, b);
      if (i === 2) {
        const h = span / 2;
        panel(m.peach, at, -h, h, terrace, terrace + 1.34);
        panel(m.peach, at, -h, h, terrace + 2.91, roof);
        for (let j = 0; j < 12; j++) {
          const l = -h + j * span / 12, r = l + span / 12;
          panel(j === 4 || j === 5 ? m.lamp : m.shade, at, l, r, terrace + 1.34, terrace + 2.91, -.28);
          panel(m.glass, at, l, r, terrace + 1.34, terrace + 2.91, -.035);
          solid(m.sash, at, [l, terrace + 2.125, -.119], [.087, 1.57, .325]);
        }
        solid(m.sash, at, [h, terrace + 2.125, -.119], [.087, 1.57, .325]);
        for (const y of [1.34, 2.38, 2.91]) {
          solid(m.sash, at, [0, terrace + y, -.097], [span, .086, .384]);
        }
      } else if (i === 1) panel(m.peach, at, -span / 2, span / 2, terrace, roof);
      else elevation(at, span, [10, 0, 0, 2, 6, 3][i], terrace, roof - terrace, 24 + i);
      solid(m.peach, at, [0, roof + .084, -.077], [span + .016, .29, .185]);
      solid(m.sash, at, [0, roof + .247, -.075], [span + .05, .067, .272]);
    });

    // Low louvred housings below the skyline of the adjacent north wing.
    for (const x of [8.25, 21.74]) {
      solid(m.stone, grid, [x, roof + .116, 4.3], [2.736, .232, 1.634]);
      solid(m.shade, grid, [x, roof + .489, 4.3], [2.431, .532, 1.387]);
      solid(m.sage, grid, [x, roof + .789, 4.3], [2.577, .074, 1.51]);
      for (let j = 0; j < 6; j++) {
        solid(m.slate, grid, [x, roof + .286 + j * .079, 4.3], [2.496, .045, 1.453]);
      }
    }
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
