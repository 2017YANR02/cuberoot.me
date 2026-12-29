import { between, block, front, length, localFace, panel, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 云锦路 500 号。一个 OSM 轮廓包含绿地汇中心的两座办公塔与商业西翼。
// https://www.openstreetmap.org/way/745536112
// https://www.shnanfang.com/Project/info.aspx?itemid=99
// https://www.shnanfang.com/uploadfiles/2021/01/20210113174530045.jpg
// https://www.biwuke.com/rxbw/anliinfo/40.html
// 实景可辨石材竖肋、塔端收腰、深槽和折转的窗带。塔身相对裙房的退距、
// 上部楼层节距、设备和室内照明按照片及总平轮廓估算，地块东缘接另建的雨棚。
const way = 745536112;
const levels = [.35, 5.6, 10.4, 15.2, 20];
const deck = levels[4];

export const bankI01: ShanghaiSite = {
  key: 'bankI01', ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Yunjin Road Greenland Hui Centre', [-4400, 9629], lots, material);
    const site = outline(way);
    const stone = new Members(g, exteriorFinish(finish('Ivory limestone piers', 0xdacdbc, .052, .54, .079), 'cladding'));
    const sand = new Members(g, exteriorFinish(finish('Buff folded fascia', 0xbca994, .09, .52, .065), 'cladding'));
    const blue = new Members(g, curtain(finish('Recessed blue office panes', 0x325678, .37, .21), 'laminate'));
    const shop = new Members(g, curtain(finish('Retail ribbon', 0x2d4858, .21, .24), 'entrance'));
    const clear = new Members(g, regentGlass(finish('Lobby and office vision glass', 0x8bacbd, .13, .17)));
    const steel = new Members(g, finish('Aluminium surrounds', 0xa7afb4, .48, .29, .062));
    const dark = new Members(g, exteriorFinish(finish('Louvres and bronze reveals', 0x29333e, .22, .43, .027), 'louvre'));
    const glow = new Members(g, finish('Amber coves', 0xffcf8d, .04, .34, 1.31));
    const cool = new Members(g, finish('Workplace lights', 0xc6dff6, .06, .33, .83));

    function box(m: Members, face: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
      panel(g, face, [w, h, depth], [x, y, d], m.material);
    }
    // Local u increases toward the camera's right. UVs count actual panes and floors,
    // with independent offsets so the two banks of windows do not light identically.
    function pane(m: Members, f: Face, a: number, b: number, y: number, h: number, d: number,
      count = 1, seed = 0, floor = 0, rows = 1) {
      m.quad(f(b, y, d), f(b, y + h, d), f(a, y + h, d), f(a, y, d), seed, floor, seed + count, floor + rows);
    }

    // A short glazed room behind the doors at both bridge heights and at the
    // west-side office entrances. Keep the last 2.8 m of the sill clear.
    function lobby(f: Face, x: number, y: number, height: number, street: boolean) {
      const w = street ? 10.4 : 6.2, r = w / 2, depth = street ? 5 : 3.55;
      const h = height - .54;
      box(dark, f, x, y + h / 2, -depth, w, h, .18);
      box(stone, f, x, y + .016, -depth / 2, w, .032, depth);
      box(sand, f, x, y + h, -depth / 2, w, .21, depth);
      for (const side of [-1, 1]) {
        box(stone, f, x + side * (r - .15), y + h / 2, -depth / 2, .3, h, depth);
        box(steel, f, x + side * 1.57, y + 1.65, -.07, .095, 3.3, .13);
        box(glow, f, x + side * r * .49, y + h - .139, -depth / 2, .12, .086, depth - .51);
        pane(clear, f, x + (side < 0 ? -r : 1.57), x + (side < 0 ? -1.57 : r), y, h, -.092);
        box(stone, f, x + side * (r - .82), y + h / 2, -depth + .167, 1.16, h, .2);
      }
      box(dark, f, x, y + 3.34, -.09, w - .19, .14, .17);
      pane(clear, f, x - 1.57, x + 1.57, y + 3.41, h - 3.41, -.094);
      for (const t of [-1, 0, 1]) box(glow, f, x + t * 1.26, y + 2.26, -depth + .15, .095, 2.5, .06);
      if (street) {
        box(dark, f, x, y + 3.81, 1.42, w + .34, .32, 3.01);
        box(steel, f, x, y + 3.82, 2.96, w + .4, .23, .12);
        for (const t of [-1, 0, 1]) box(glow, f, x + 3.65 * t, y + 3.64, 1.57, 2.73, .06, .098);
        for (let i = 0; i < 3; i++) box(stone, f, x, y - .078 - i * .157, .16 + .38 * i, w + .84, .16, .39);
      }
    }

    // The slotted curtain wall ends exactly at the two shared bridge landings.
    // Separate thin soffits allow the shop glazing to sit behind the stone.
    g.extrude({ points: site }, -.52, .87, sand.material);
    g.extrude({ points: site }, deck - .39, .39, steel.material);
    sides(site, (a, b, i, span) => {
      const f = front(a, b), r = span / 2;
      const atrium = i >= 2 && i <= 11;
      const landing = i === 8 ? 0 : i === 11 ? -.22 * span : undefined;
      const entrance = i === 16 || i === 18;
      for (let floor = 0; floor < 4; floor++) {
        const y = levels[floor], top = levels[floor + 1], h = top - y;
        const bridge = landing !== undefined && (i === 8 ? floor >= 2 : floor === 1 || floor === 2);
        const door = entrance && !floor;
        const x = bridge ? landing! : 0, radius = door ? 5.2 : bridge ? 3.1 : 0;
        const shopfront = (l: number, u: number) => {
          if (u - l < .1) return;
          const bays = Math.max(1, Math.round((u - l) / 2.02));
          const display = atrium && !floor && u - l > 8;
          pane(display ? clear : shop, f, l, u, y, h, 0, bays, i * 53 + Math.round(l + r), floor);
          if (floor) return;
          if (display) {
            const middle = (u + l) / 2, w = u - l;
            box(dark, f, middle, y + 2.16, -2.83, w, 4.32, .22);
            box(stone, f, middle, y + .02, -1.42, w, .04, 2.84);
            box(sand, f, middle, y + 3.53, -1.42, w, .14, 2.84);
            for (const side of [-1, 1]) {
              box(dark, f, middle + side * (w / 2 - .105), y + 1.77, -1.42, .21, 3.54, 2.84);
              box(glow, f, middle + side * w * .29, y + 3.405, -1.43, w * .34, .11, .21);
              box(sand, f, middle + side * w * .29, y + .57, -1.43, w * .33, 1.14, .69);
              box(steel, f, middle + side * w * .29, y + 1.18, -1.43, w * .34, .1, .76);
              box(stone, f, middle + side * w * .29, y + 2.29, -2.62, w * .31, 1.06, .13);
              box(steel, f, middle + side * 1.31, y + 1.44, .037, .092, 2.88, .115);
            }
            box(dark, f, middle, y + 2.88, .053, w - .11, .13, .146);
          }
          for (let j = 1; j < bays; j += 2) {
            const pos = l + j * (u - l) / bays;
            steel.strut(f(pos, y, .03), f(pos, top - .83, .03), .089);
          }
          if (u - l > 7) box(glow, f, (l + u) / 2, top - 1.61, .119, (u - l) * .73, .077, .13);
        };
        if (radius) {
          shopfront(-r, x - radius);
          shopfront(x + radius, r);
          lobby(f, x, y, h, door);
        } else shopfront(-r, r);
        const edge = atrium ? .24 : .54 + floor * .09;
        box(sand, f, 0, top - .548, edge / 2, span, 1.096, edge + .06);
        box(dark, f, 0, top - 1.337, edge * .43, span, .49, edge);
        if (floor && !bridge) {
          // The window sill changes height within a single ribbon of stone cladding.
          const l = .52, u = span > 12 ? 1.34 : .85;
          sand.quad(f(r, y, edge), f(r, y + l, edge), f(-r, y + u, edge), f(-r, y, edge));
          steel.strut(f(r, y + l, edge), f(-r, y + u, edge), .061);
        }
      }
      if (atrium) box(sand, f, 0, deck + .5, -.14, span, 1, .35);
    });

    // Each tower has a kink in both long fronts. Two triangular recesses in the
    // short ends open toward the base, leaving a narrow vertical service slot.
    function tower(plan: Plan, floors: number, seed: number, roofAxis: Face) {
      const pitch = 4.18, roof = deck + floors * pitch;
      const ring = (t: number): Plan => {
        const corners: Plan = [];
        for (const start of [0, 3]) {
          const a = plan[start + 2], b = plan[(start + 3) % 6], f = front(a, b);
          const mouth = 4.86 - 3.95 * t, cut = 4.22 - 1.32 * t;
          corners.push(plan[start], plan[start + 1], a, planPoint(f, mouth), planPoint(f, .57, -cut),
            planPoint(f, -.57, -cut), planPoint(f, -mouth));
        }
        return corners;
      };
      const foot = ring(0), crown = ring(1);
      sides(foot, (a, b, i, width) => {
        const j = (i + 1) % foot.length, f = front(a, b), topA = crown[i], topB = crown[j];
        const part = i % 7, r = width / 2;
        if (part < 2) {
          const bays = Math.round(width / 2.98), start = seed + 52 * i;
          const litFloor = 4 + (seed + i * 3) % (floors - 7);
          pane(blue, f, -r, r, deck, pitch * litFloor, 0, 2 * bays, start, seed, litFloor);
          pane(blue, f, -r, r, deck + (litFloor + 1) * pitch, pitch * (floors - litFloor - 1),
            0, 2 * bays, start, seed + litFloor + 1, floors - litFloor - 1);
          const y = deck + pitch * litFloor;
          pane(clear, f, -r, r, y, pitch, 0);
          box(dark, f, 0, y + pitch / 2, -3.32, width, pitch, .17);
          for (const end of [-r + .06, r - .06]) box(dark, f, end, y + pitch / 2, -1.66, .12, pitch, 3.32);
          for (const level of [y, y + pitch]) box(steel, f, 0, level, -1.65, width, .24, 3.3);
          for (let k = 0; k < bays; k++) {
            const u = -r + width * k / bays, middle = u + width / (2 * bays);
            const end = !k && !part;
            box(stone, f, u, (deck + roof) / 2, .193, end ? 1.16 : .69, roof - deck, .61);
            pane(dark, f, middle - .043, middle + .043, deck, roof - deck, .043);
            if ((k + i + seed) % 4 !== 1) {
              box((k + seed) % 5 ? cool : glow, f, middle, y + 3.53, -1.62, 1.98, .12, .43);
              box(sand, f, middle, y + .88, -1.39, 2.18, .152, .68);
              box(dark, f, middle + .39, y + 1.18, -1.31, .72, .43, .12);
            } else box(steel, f, middle, y + 2.79, -.32, width / bays - .26, 2.21, .085);
          }
          if (part) box(stone, f, r, (deck + roof) / 2, .19, 1.07, roof - deck, .61);
          for (let k = 1; k < floors; k++) {
            const base = deck + k * pitch;
            pane(dark, f, -r, r, base - .47, .69, .068);
            pane(steel, f, -r, r, base + .176, .071, .081);
          }
          box(stone, f, 0, roof + .5, .027, width + .23, 1.13, 1.07);
          box(stone, f, 0, deck + .53, .16, width, 1.06, .83);
          return;
        }
        const deep = part > 2 && part < 6;
        const top = roof + (deep ? .02 : .89);
        const pt = (p: Point, q: Point, k: number) => {
          const [x, z] = between(p, q, k / floors);
          return [x, deck + pitch * k, z] as [number, number, number];
        };
        for (let k = 0; k < floors; k++) {
          const left = pt(a, topA, k), right = pt(b, topB, k);
          const panes = Math.max(1, Math.round(width / 1.32));
          (deep ? dark : blue).quad(left, pt(a, topA, k + 1), pt(b, topB, k + 1), right,
            seed + i * 20, k, seed + i * 20 + panes, k + 1);
          if (!deep) dark.strut(left, right, .46, 4, .44);
        }
        const lip = front(topA, topB), half = length(topA, topB) / 2;
        pane(deep ? dark : stone, lip, -half, half, roof, top - roof, .018);
        if (part === 3 || part === 6) {
          stone.strut(f(r, deck), lip(half, top), .73, 4, .59);
          steel.strut(f(r, deck, .32), lip(half, top, .32), .11);
        }
      });

      g.extrude({ points: crown }, roof - .38, .4, dark.material);
      // Screened plant room and fan banks occupy separate halves of each roof.
      box(steel, roofAxis, -13, roof + 1.09, 0, 21, 2.18, 12);
      box(stone, roofAxis, -13, roof + 2.29, 0, 21.46, .26, 12.56);
      for (const side of [-1, 1]) box(dark, roofAxis, -13, roof + 1.19, side * 6, 19.3, 1.42, .23);
      for (let i = 0; i < 6; i++) {
        const x = 3.5 + (i % 3) * 6.65, z = i < 3 ? -4 : 4;
        box(steel, roofAxis, x, roof + .79, z, 5.38, 1.58, 5.62);
        box(dark, roofAxis, x, roof + 1.61, z, 4.86, .12, 4.84);
        const centre = roofAxis(x, roof + 1.7, z);
        const fan = (n: number, radius: number) =>
          roofAxis(x + radius * Math.cos(n * Math.PI / 6), roof + 1.7, z + radius * Math.sin(n * Math.PI / 6));
        for (let k = 0; k < 12; k++) {
          steel.quad(fan(k, 2.03), fan(k + 1, 2.03), fan(k + 1, 2.16), fan(k, 2.16));
          if (!(k % 2)) steel.triangle(centre, fan(k + 1, 1.86), fan(k, 1.86));
        }
      }
    }

    tower([[-32.8, -67], [1, -75.45], [42.36, -74.16], [44.91, -42.06],
      [9.2, -35.92], [-28.77, -39.49]], 17, 14, localFace(5.2, -55.94, -.091));
    tower([[1.2, 6.79], [10.27, 32.67], [13.03, 71.9], [-17.53, 74.61],
      [-24.41, 37.4], [-30.07, .23]], 18, 51, localFace(-8.12, 38.86, 1.407));

    for (const batch of [stone, sand, blue, shop, clear, steel, dark, glow, cool]) batch.flush();
    return group();
  },
};
