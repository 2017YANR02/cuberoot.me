import { between, block, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// North side of Yuhang Road, between Emei and Jiulong. Reconstruct the
// former street wall on the mapped footprint, before the 2026 redevelopment.
// 2015 survey, Lane 133: two-storey brick and timber houses.
// https://blog.sina.com.cn/s/blog_5d1bdf480102w1ne.html
// 2024 street survey: single-bay shikumen houses turning onto Jiulong.
// https://www.sina.cn/news/detail/5069032262210294.html
// Parcel limits and start of works:
// https://www.shhk.gov.cn/xwzx/002003/20260824/07225c1f-530e-4079-a954-99e7671047cb.html
// The map's 12 m is a fallback. Roof pitches, the lane opening, stone
// profiles, window divisions, service elements and lit rooms are estimates.
const way = 1377249998;
const foot = .041, beam = 3.84, eave = 7.46, apex = 9.88;
const bays = [2, 1, 1, 7, 1, 1, 1, 23, 3, 1, 1, 1, 2, 24, 1, 1, 7];
const position = ([x, z]: Point, y: number): Vec3 => [x, y, z];

// The ridge bends with the street wall, then turns north along Jiulong.
// Join the two hipped ends and the elbow to the same eaves as the walls.
function roof(plan: Plan, tile: Members, fired: Members, metal: Members) {
  const west = between(plan[9], plan[13], .5), bend = between(plan[7], plan[15], .5);
  const knee = between(plan[4], plan[16], .5), north = between(plan[3], plan[0], .5);
  const high = (p: Point) => position(p, apex);
  const low = (i: number) => position(plan[i], eave);
  function pitch(indices: number[], start: Point, end = start) {
    for (let i = 1; i < indices.length; i++) {
      tile.triangle(high(start), low(indices[i]), low(indices[i - 1]));
    }
    if (start !== end) tile.triangle(high(start), high(end), low(indices[indices.length - 1]));
  }
  pitch([9, 10, 11, 12, 13], west);
  pitch([13, 14, 15], west, bend);
  pitch([15, 16], bend, knee);
  pitch([16, 0], knee, north);
  pitch([0, 1, 2, 3], north);
  pitch([3, 4], north, knee);
  pitch([4, 5, 6, 7], knee, bend);
  pitch([7, 8, 9], bend, west);
  fired.chain([west, bend, knee, north].map(high), .221, 4, false, .173);
  for (const i of [11, 12, 1, 2]) fired.strut(low(i), high(i > 2 ? west : north), .157);
  // The party-wall copings cross two slight changes of slope. Split
  // each strip where it meets a tile triangle to keep it on the roof.
  function coping(from: Point, to: Point, origin: Point, diagonals: number[]) {
    const path = [position(from, eave)];
    const dx = to[0] - from[0], dz = to[1] - from[1];
    for (const i of diagonals) {
      const u = plan[i][0] - origin[0], v = plan[i][1] - origin[1];
      const t = ((from[0] - origin[0]) * dz - (from[1] - origin[1]) * dx) / (u * dz - v * dx);
      if (t > 0 && t < 1) path.push(position(between(origin, plan[i], t), apex + (eave - apex) * t));
    }
    path.push(high(to));
    fired.chain(path, .183, 4, false, .195);
  }
  for (const bay of [3, 7, 11, 15, 19, 22]) {
    const t = bay / 23;
    const ridge = between(bend, west, .878 * t);
    coping(between(plan[7], plan[8], t), ridge, bend, [8, 9]);
    coping(between(plan[14], plan[13], .891 * t), ridge, west, [14, 15]);
  }
  for (const t of [.092, .218, .35, .481, .605, .738, .873, .964]) {
    const p = between(west, bend, t);
    fired.strut(position(p, apex - .49), position(p, apex + .553), .558);
    metal.strut(position(p, apex + .532), position(p, apex + .634), .649);
    const [x, z] = p, d = .3245, y = apex + .634;
    metal.quad([x - d, y, z - d], [x - d, y, z + d], [x + d, y, z + d], [x + d, y, z - d]);
  }
}

export const bankA08: ShanghaiSite = {
  key: 'bankA08',
  ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('Yuhang Road shikumen frontage', [-1198, 4], lots, material);
    const plan = outline(way);
    if (plan.length !== bays.length || Math.abs(length(plan[7], plan[8]) - 100.19) > .1 ||
        Math.abs(length(plan[3], plan[4]) - 34.42) > .1) {
      throw Error('Review the Jiulong corner and the Emei Road clearance on way/1377249998');
    }
    // The mapped western end cuts 2.06 m into the 6 m carriageway of
    // way 177592890. Pull just its two end points back past the kerb.
    for (const i of [11, 12]) {
      plan[i][0] += 2.75;
      plan[i][1] -= 1.3;
    }
    const grade = new Members(g, exteriorFinish(finish('grey river brick', 0x978d7e, .023, .84, .071), 'brick'));
    const fired = new Members(g, exteriorFinish(finish('red brick heads', 0xac5841, .025, .81, .101), 'brick'));
    const stone = new Members(g, exteriorFinish(finish('pale stone surrounds', 0xd7c7ac, .037, .73, .135), 'ashlar'));
    const tile = new Members(g, exteriorFinish(finish('fired pan tiles', 0x5a5851, .046, .73, .042), 'tile'));
    const wood = new Members(g, finish('painted timber', 0x34372f, .042, .62, .056));
    const metal = new Members(g, finish('dark iron rain goods', 0x464446, .47, .43, .074));
    const upstairs = new Members(g, curtain(finish('upper living rooms', 0x52636a, .258, .242, .001), 'apartment'));
    const shop = new Members(g, curtain(finish('street transoms', 0x45545a, .252, .244, .001), 'entrance'));
    const lamp = new Members(g, finish('lane lamps', 0xffcb87, .088, .34, 1.93));

    function sheet(m: Members, f: Face, l: number, r: number, low: number, high: number, out = 0,
      u = 0, v = 0, w = r - l, h = high - low) {
      m.quad(f(r, low, out), f(r, high, out), f(l, high, out), f(l, low, out), u, v, u + w, v + h);
    }
    // Three-dimensional returns on projecting trim and inset jambs.
    // The far side is embedded in the masonry and has no duplicate cap.
    function returns(m: Members, f: Face, l: number, r: number, lo: number, hi: number, a: number, b: number) {
      const p = f(l, lo, a), q = f(r, lo, a), s = f(r, hi, a), t = f(l, hi, a);
      const P = f(l, lo, b), Q = f(r, lo, b), S = f(r, hi, b), T = f(l, hi, b);
      m.quad(p, P, T, t);
      m.quad(q, s, S, Q);
      // Door thresholds already have a full stone slab at foot level.
      if (lo !== foot) m.quad(p, q, Q, P);
      m.quad(t, T, S, s);
    }
    function mould(m: Members, f: Face, l: number, r: number, lo: number, hi: number, d: number, back = -.009) {
      sheet(m, f, l, r, lo, hi, d);
      returns(m, f, l, r, lo, hi, back, d);
    }

    // The sill, sash and timber divisions sit inside a masonry opening.
    // UVs run in whole rooms across the row, with a separate group per
    // house so adjacent windows need not light up in unison.
    function casement(f: Face, x: number, w: number, lo: number, hi: number,
      cell: number, street: boolean, lower = false) {
      const l = x - w / 2, r = x + w / 2;
      const inset = street ? -.174 : -.102;
      const count = !street ? 2 : lower ? 3 : 4;
      returns(grade, f, l, r, lo, hi, 0, inset);
      sheet(lower && street ? shop : upstairs, f, l, r, lo, hi, inset, 5 * cell + .08,
        lower ? .081 : 1.081, count - .16, .878);
      // The outer jambs and rails meet the reveal. Keep the thin glazing
      // bars on the face of the pane, with deep rails on the street side.
      const frame = inset + .028;
      for (let j = 0; j <= count; j++) {
        const u = l + j * w / count;
        const thick = j === 0 || j === count ? .083 : j === 2 ? .061 : .038;
        sheet(wood, f, Math.max(u - thick / 2, l), Math.min(u + thick / 2, r), lo, hi, frame);
      }
      for (const y of [lo + .034, hi - .412, hi - .032]) {
        if (street && y === hi - .412) wood.strut(f(l, y, frame + .008), f(r, y, frame + .008), .088, 4, .062);
        else sheet(wood, f, l, r, y - .031, y + .031, frame + .006);
      }
      if (street && !lower) {
        const y = lo + (hi - lo - .41) / 2;
        sheet(wood, f, l, r, y - .013, y + .013, frame + .007);
      }
      if (street) {
        mould(stone, f, l - .117, r + .117, lo - .107, lo + .012, .132, inset - .014);
        mould(fired, f, l - .165, r + .165, hi, hi + .228, .058);
        for (const u of [l - .069, r + .069]) mould(fired, f, u - .064, u + .064, lo + .015, hi, .031);
        mould(stone, f, x - .096, x + .096, hi - .041, hi + .283, .093);
      }
    }

    function gate(f: Face, x: number, w: number, ornate: boolean) {
      const l = x - w / 2, r = x + w / 2;
      // One intermediate block divides the 393 mm rise from street
      // ground to the stone threshold into two approximately equal steps.
      mould(stone, f, l - .158, r + .158, -.382, -.154, .302);
      returns(stone, f, l, r, foot, 3.08, 0, -.243);
      sheet(wood, f, l, r, foot, 2.62, -.243);
      sheet(shop, f, l, r, 2.62, 3.08, -.243, 3, .21, 3, .59);
      for (const y of [.176, 2.61, 3.044]) wood.strut(f(l, y, -.202), f(r, y, -.202), .082, 4, .11);
      for (const side of [-1, 1]) {
        const u = x + side * (w / 2 + .098);
        mould(stone, f, u - .105, u + .105, foot, 3.19, .094);
        mould(stone, f, u - .13, u + .13, foot, .431, .135);
        const leaf = x + side * .25 * w;
        const jamb = x + side * (w / 2 - .052);
        wood.strut(f(jamb, .138, -.214), f(jamb, 2.637, -.214), .072);
        sheet(wood, f, leaf - .02, leaf + .02, 2.612, 3.07, -.221);
        const handle = x + side * .118;
        mould(metal, f, handle - .032, handle + .032, 1.104, 1.224, -.151, -.247);
      }
      wood.strut(f(x, .138, -.207), f(x, 2.637, -.207), .084);
      mould(stone, f, l - .239, r + .239, 3.082, 3.266, .137);
      if (ornate) {
        mould(fired, f, l - .32, r + .32, 3.266, 3.38, .176);
        const top = f(x, 3.686, .068);
        stone.triangle(f(l - .252, 3.38, .068), f(r + .252, 3.38, .068), top);
        for (const u of [l - .292, r + .292]) stone.strut(f(u, 3.363, .071), top, .075, 4, .184);
      }
    }

    // An actual through passage at the Lane 133 end. Its mouths on
    // the two non-parallel edges are joined after laying out the bays.
    const openings: Face[] = [];
    function bay(i: number, j: number, f: Face, span: number) {
      const street = i >= 3 && i <= 10, w = span / 2;
      const cell = i * 31 + j;
      const win = Math.min(street ? 2.28 : 1.42, span * .54);
      const brick = street && i !== 7 ? fired : grade;
      const floor = (l: number, r: number, high: number) => {
        sheet(stone, f, l, r, foot, .514);
        sheet(brick, f, l, r, .514, high);
      };
      if (span < 2.84 || i === 14 || i === 15) {
        floor(-w, w, eave);
        return;
      }
      sheet(brick, f, -w, w, beam, 4.491);
      sheet(brick, f, -w, -win / 2, 4.491, 6.69);
      sheet(brick, f, win / 2, w, 4.491, 6.69);
      sheet(brick, f, -w, w, 6.69, eave);
      casement(f, 0, win, 4.491, 6.69, cell, street);
      if ((i === 8 && j === 1) || (i === 13 && j === 23)) {
        openings.push(f);
        mould(stone, f, -1.605, 1.605, -.382, -.154, .314);
        for (const side of [-1, 1]) {
          floor(side < 0 ? -w : 1.438, side < 0 ? -1.438 : w, 3.28);
          const u = side * 1.62;
          mould(stone, f, u - .18, u + .18, foot, 3.28, .19);
          mould(stone, f, u - .224, u + .224, 3.012, 3.277, .247);
        }
        sheet(brick, f, -w, w, 3.28, beam);
        mould(stone, f, -1.852, 1.852, 3.28, 3.665, .215);
        mould(wood, f, -1.94, 1.94, 3.667, 3.761, .285);
      } else if (street && (i !== 7 || j % 4 !== 1)) {
        const single = span < 3.84 || cell % 5 === 2;
        const x = single ? 0 : (j % 2 ? -1 : 1) * span * .235;
        const width = single ? 1.52 : 1.248;
        const l = x - width / 2, r = x + width / 2;
        const a = x < 0 ? r : -w, b = x < 0 ? w : l;
        if (single) {
          floor(-w, l, 3.08);
          floor(r, w, 3.08);
        } else {
          floor(x < 0 ? -w : r, x < 0 ? l : w, 3.08);
          const centre = (a + b) / 2;
          floor(a, a + .42, 3.08);
          floor(b - .42, b, 3.08);
          floor(a + .42, b - .42, .868);
          sheet(brick, f, a + .42, b - .42, 2.81, 3.08);
          casement(f, centre, b - a - .84, .868, 2.81, cell, true, true);
        }
        sheet(brick, f, -w, w, 3.08, beam);
        gate(f, x, width, single);
      } else {
        const w0 = Math.min(.33 * span, street ? 1.43 : .717);
        floor(-w, -w0, beam);
        floor(w0, w, beam);
        floor(-w0, w0, street ? .94 : .832);
        if (!street) sheet(stone, f, -w0, w0, .832, .94);
        sheet(brick, f, -w0, w0, 2.892, beam);
        casement(f, 0, 2 * w0, .94, 2.892, cell, street, true);
      }
      if (street && j % 3 === 0) {
        const u = -w + .125;
        metal.strut(f(u, .18, .224), f(u, 7.31, .224), .093, 6);
        for (const y of [.46, 3.69, 6.942]) metal.strut(f(u, y, -.012), f(u, y, .223), .047);
      }
    }

    g.extrude({ points: plan }, -.378, foot + .378, stone.material);
    for (let i = 0; i < plan.length; i++) {
      const a = plan[i], b = plan[(i + 1) % plan.length];
      const f = front(a, b), half = length(a, b) / 2;
      const pitch = 2 * half / bays[i];
      for (let j = 0; j < bays[i]; j++) {
        const x = (j + .5) * pitch - half;
        bay(i, j, (u, y, d) => f(x + u, y, d), pitch);
      }
      mould(stone, f, -half, half, beam - .034, beam + .081, .081);
      mould(wood, f, -half, half, eave - .239, eave, .244);
      metal.strut(f(-half, eave - .104, .281), f(half, eave - .104, .281), .123, 6);
    }
    const [south, north] = openings;
    for (const side of [-1, 1]) {
      const u = side * 1.438;
      const a = south(u, foot), b = north(-u, foot);
      const c = north(-u, 3.28), d = south(u, 3.28);
      if (side === 1) grade.quad(a, d, c, b);
      else grade.quad(a, b, c, d);
    }
    wood.quad(south(-1.438, 3.28), north(1.438, 3.28), north(-1.438, 3.28), south(1.438, 3.28));
    for (const t of [.122, .5, .879]) {
      const [x,,z] = south(0, 0), [u,,v] = north(0, 0);
      const p = between([x, z], [u, v], t);
      metal.strut(position(p, 3.193), position(p, 3.296), .208, 8);
      lamp.strut(position(p, 3.123), position(p, 3.203), .16, 8);
      const rim = (i: number): Vec3 => [p[0] + .08 * Math.sin(i * Math.PI / 4), 3.123,
        p[1] + .08 * Math.cos(i * Math.PI / 4)];
      for (let i = 1; i < 7; i++) lamp.triangle(rim(0), rim(i + 1), rim(i));
    }

    roof(plan, tile, fired, metal);
    for (const batch of [grade, fired, stone, tile, wood, metal, upstairs, shop, lamp]) batch.flush();
    return group();
  },
};
