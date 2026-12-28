import { between, block, length, localFace, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Yaohua Riverside, the 32 m slab at the SE corner of parcel 19-1.
// https://www.openstreetmap.org/way/862247007
// https://962121.fgj.sh.gov.cn/wyweb/web/UploadFiles/pdf/2406044214398.pdf
// The project spans 27 to 31 floors. The short slab in the Eastday
// photograph has about 30 rows above its open base. The precise count,
// pitch and the four-storey shoulders here are estimates for this lot.
// https://www.shcngz.com/pages/news_detail.aspx?newsid=357
// https://m.cnhubei.com/content/2021-12/02/content_14293036.html
// https://www.jiemian.com/article/6915326.html
// The SK Tower view shows open screens above the last four rows. The
// oblique aerial places the stepped headhouse near the centre of the deck.
// https://pdskds021.51cbd.com/static/picture/11.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439050
const way = 862247007;
const ground = .21, lobby = 4.33, pitch = 2.95;
const shoulder = lobby + 26 * pitch, roof = shoulder + 4 * pitch;

export const bankX08: ShanghaiSite = {
  key: 'bankX08',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yaohua Riverside I Southeast', [-2529, 8790], lots, material);
    const [sw, nw, ne, se] = outline(way);
    const centre = between(between(sw, ne, .5), between(se, nw, .5), .5);
    const bearing = Math.atan2(se[1] + ne[1] - sw[1] - nw[1], se[0] + ne[0] - sw[0] - nw[0]);
    const axis = localFace(...centre, bearing);
    const half = (length(sw, se) + length(nw, ne)) / 4;
    const depth = (length(sw, nw) + length(se, ne)) / 4;
    const stone = new Members(g, exteriorFinish(finish('Buff stone', 0xd6c9b4, .067, .63, .078), 'ashlar'));
    const trim = new Members(g, finish('Pale limestone edging', 0xe7decd, .068, .54, .097));
    const dark = new Members(g, finish('Shaded loggias', 0x353c42, .144, .61, .016));
    const frame = new Members(g, finish('Bronze sash', 0x4a4541, .46, .37, .029));
    const grate = new Members(g, exteriorFinish(finish('Roof louvres', 0x948979, .45, .47, .069), 'louvre'));
    const rooms = new Members(g, curtain(finish('Blue grey windows', 0x667b88, .39, .192, .001), 'apartment'));
    const foyer = new Members(g, curtain(finish('Vestibule glass', 0x988979, .28, .215, .001), 'entrance'));
    const rail = new Members(g, architecturalGlass(finish('Clear rails', 0x91a5ac, .31, .178, .001)));
    const warm = new Members(g, finish('Warm downlights', 0xffd398, .09, .36, 1.27));
    const band = (m: Members, f: Face, a: number, b: number, y: number, z: number, t: number, h: number) =>
      m.strut(f(a, y, z), f(b, y, z), t, 4, h);
    const post = (m: Members, f: Face, x: number, z: number, w: number, t: number, lo: number, hi: number) =>
      box(m, f, x, (lo + hi) / 2, z, w, hi - lo, t);
    const south = localFace(...planPoint(axis, 0, depth), bearing);
    const north = localFace(...planPoint(axis, 0, -depth), bearing + Math.PI);
    const topHalf = half - 2.46, topDepth = depth - 1.37;

    // In plan the open base steps back well beyond the residential walls.
    // The canopy faces the garden and the two ends remain open colonnades.
    box(stone, axis, 0, ground - .47, 0, 2 * half + .77, .94, 2 * depth + .77);
    box(dark, axis, 0, (lobby + ground) / 2, 0, 18.9, lobby - ground, 2 * depth - 4.38);
    box(trim, axis, 0, lobby - .27, 0, 2 * half + .28, .54, 2 * depth + .23);
    for (const f of [north, south]) {
      sheet(foyer, f, ground, lobby - .54, -9.52, 9.52, -2.09, 11, 0, 25, 1);
      for (const k of pair) {
        for (const x of [2.81, 6.8, 10.74, half - .74])
          post(stone, f, k * x, -.68, x > 14 ? 1.35 : .79, 1.31, ground, lobby - .54);
        for (const x of [1.27, 4.8, 8.83]) post(frame, f, k * x, -2.08, .102, .19, ground, lobby - .54);
        band(warm, f, k * 3.37, k * 6.23, lobby - .587, -1.68, .103, .061);
      }
      band(frame, f, -9.52, 9.52, 3.09, -2.054, .18, .113);
    }
    for (const k of pair) {
      post(stone, axis, k * (half - .74), 0, 1.36, 1.68, ground, lobby - .54);
      post(frame, north, k * 2.57, 1.47, .19, .25, ground, 3.45);
      post(trim, north, k * .146, -1.823, .06, .079, 1.17, 2.13);
      const wall = localFace(...planPoint(axis, k * 9.53, 0), bearing - k * Math.PI / 2);
      const width = depth - 2.09;
      sheet(foyer, wall, ground, lobby - .54, -width, width, 0, 38, 0, 45, 1);
      for (let n = -3; n <= 3; n++)
        post(frame, wall, n * width / 3, .044, .123, .17, ground, lobby - .54);
      band(frame, wall, -width, width, 3.09, .078, .18, .113);
      band(warm, wall, -width + 1.51, width - 1.51, lobby - .589, 1.82, .17, .083);
    }
    box(stone, north, 0, .072, 1.35, 6.34, .306, 2.87);
    box(frame, north, 0, 3.493, .013, 5.97, .22, 4.31);
    band(warm, north, -2.26, 2.26, 3.347, 1.69, .098, .072);
    sheet(rail, north, ground, 3.04, -1.23, 1.23, -1.881);

    // The two pairs of recessed balconies flank the centre, where a
    // graphite transom joins two floors between the wider pale bands.
    function tier(first: number, count: number, w: number, d: number) {
      const base = lobby + first * pitch, cap = base + count * pitch;
      const upper = first > 0;
      const front = localFace(...planPoint(axis, 0, d), bearing);
      const back = localFace(...planPoint(axis, 0, -d), bearing + Math.PI);
      const west = localFace(...planPoint(axis, -w, 0), bearing + Math.PI / 2);
      const east = localFace(...planPoint(axis, w, 0), bearing - Math.PI / 2);
      box(dark, axis, 0, (cap + base) / 2, 0, 2 * w - 1.63, cap - base, 2 * d - 2.89);
      box(stone, axis, 0, cap - .095, 0, 2 * w + .19, .249, 2 * d + .19);
      const piers = [[2.96, 1.13], [5.03, .44], [6.79, .55], [9.46, .54], [11.94, .62]];
      if (!upper) piers.push([13.83, .65]);
      post(trim, front, 0, -.39, .59, 1.19, base, cap);
      post(grate, back, 0, -.315, 1.05, 1.14, base, cap);
      for (const k of pair) {
        for (const [x, width] of piers)
          post(x === 2.96 ? trim : stone, front, k * x, -.611, width, 1.234, base, cap);
        for (const x of [3.13, 5.68, 8.93, 11.81])
          post(x === 5.68 ? trim : stone, back, k * x, -.536, x === 5.68 ? 1.32 : .64, 1.29, base, cap);
        if (!upper) post(stone, back, k * 13.75, -.5, .76, 1.15, base, cap);
        // A vertical metal frame continues through the intermediate sills.
        for (const f of [front, back]) {
          post(stone, f, k * (w - .325), -.643, .65, 1.41, base, cap);
          post(frame, f, k * 1.641, -.345, .104, .32, base, cap);
          post(frame, f, k * 10.51, -.579, .101, .31, base, cap);
        }
      }
      // The western return is especially exposed from the river. A solid
      // wall with paired scoring separates the two glazed corner stacks.
      for (const f of [west, east]) {
        post(stone, f, 0, -.487, 2 * d - 8.82, 1.07, base, cap);
        for (const k of pair) {
          post(trim, f, k * (d - .55), -.438, 1.1, .988, base, cap);
          post(frame, f, k * (d - 2.45), -.209, .145, .28, base, cap);
          post(frame, f, k * (d - 3.34), -.25, .078, .211, base, cap);
          post(trim, f, k * (d - 4.27), -.37, .55, 1.061, base, cap);
          post(grate, f, k * (d - 4.63), .053, .157, .1, base, cap);
        }
      }
      for (let i = first; i < first + count; i++) {
        const y = lobby + pitch * i, high = y + pitch - .18;
        const double = i % 2 === 0;
        const glass = (f: Face, left: number, right: number, out: number, column: number, panes: number) =>
          sheet(rooms, f, y, high + .18, left, right, out, column, 46 + i, column + panes, 47 + i);
        glass(front, -w + .32, w - .32, -1.276, 250, 24);
        glass(back, -w + .32, w - .32, -.692, 283, 26);
        band(double ? trim : frame, front, -2.45, 2.45, y + .126, -.49, 1.32, double ? .85 : .56);
        band(stone, back, -w + .29, w - .29, y + .143, -.369, .83, double ? 1 : .79);
        band(dark, back, -2.91, 2.91, high - .22, -.183, .49, .235);
        sheet(rail, back, y + .54, y + 1.21, -2.76, 2.76, -.178);
        band(frame, back, -2.77, 2.77, y + 1.22, -.161, .078, .088);
        for (const k of pair) {
          const index = k > 0 ? 317 : 335;
          glass(front, k < 0 ? -6.63 : .23, k < 0 ? -.23 : 6.63, -.398, index, 5);
          glass(front, k < 0 ? -w + .46 : 11.88, k < 0 ? -11.88 : w - .46, -.327, index + 10, upper ? 1 : 3);
          band(stone, front, k * 2.37, k * (w - .39), y + .173, -.637, 1.358, double ? 1.12 : .946);
          band(frame, front, k * 3.52, k * 6.59, high - .123, -.237, .367, .127);
          band(frame, front, k * .254, k * 2.47, y + 1.024, -.293, .193, .085);
          for (const x of [4.23, 5.94, 12.85])
            sheet(frame, front, y + .58, high, k * x - .049, k * x + .049, -.241);
          band(frame, front, k * 7.04, k * 11.72, y + 1.246, -.14, .087, .076);
          sheet(rail, front, y + .635, y + 1.21, k * 9.38 - 2.29, k * 9.38 + 2.29, -.151);
          band(dark, front, k * 7.04, k * 11.72, high - .425, -.886, .66, .184);
          sheet(frame, front, y + .54, high, k * 8.1 - .045, k * 8.1 + .045, -1.241);
          sheet(frame, back, y + .53, high, k * 7.61 - .052, k * 7.61 + .052, -.593);
          if ((i * 17 + k * 13 + 37) % 11 < 2) {
            band(warm, front, k * 7.29, k * 8.87, high - .578, -.894, .083, .069);
            sheet(trim, front, high - 1.07, high - .49, k * 8.57 - .56, k * 8.57 + .56, -1.12);
          }
          for (const f of [west, east]) {
            const x = k * (d - 2.56), col = (f === west ? 358 : 371) + k * 3;
            // Two different depths for the fixed light and opening sash.
            // In a few rooms the return catches the interior light and
            // the raised blind casts a shadow behind the outer glass.
            const phase = (i * 7 + col * 3) % 19;
            if (phase < 4) {
              sheet(foyer, f, y + .24, high, x - 1.53, x + 1.53, -.729, col, i, col + 3, i + 1);
              sheet(rail, f, y + .38, high, x - 1.51, x + 1.51, -.317);
              sheet(stone, f, high - .31 - .23 * phase, high, x - 1.42, x + .11, -.59);
              band(warm, f, x + .31, x + 1.25, high - .114, -.553, .102, .065);
            } else {
              const meeting = x + k * .11;
              glass(f, x - 1.52, meeting + .048, -.432, col, 2);
              glass(f, meeting - .048, x + 1.52, -.326, col + 2, 1);
              if (phase < 9)
                sheet(grate, f, high - .153 * (phase - 2), high, x + .19, x + 1.36, -.277);
            }
            band(double ? stone : frame, f, x - 1.54, x + 1.54, y + .078, -.27, .622, double ? .881 : .547);
            band(frame, f, x - 1.51, x + 1.51, high - .135, -.157, .369, .102);
            sheet(frame, f, y + .931, y + 1.036, x - 1.45, x + 1.45, -.23);
          }
        }
        if (i % 3 === 0) {
          for (const f of [west, east]) {
            const span = d - 4.77;
            band(trim, f, -span, span, y + .109, .073, .237, .197);
            sheet(frame, f, y - .053, y + .009, -span, span, .077);
          }
        }
      }
    }
    tier(0, 26, half, depth);
    tier(26, 4, topHalf, topDepth);

    // The lower shoulders form two terraces. An open grille surrounds
    // the rooftop headhouse, keeping daylight visible through the crown.
    const cornice = roof + 5.16;
    for (const k of pair) {
      box(stone, axis, k * (half - .19), shoulder + .377, 0, .366, .741, 2 * depth);
      box(trim, axis, k * (topHalf - .207), roof + .59, 0, .392, 1.14, 2 * topDepth);
      box(stone, axis, 0, shoulder + .377, k * (depth - .24), 2 * half - .76, .741, .398);
      box(stone, axis, 0, roof + .59, k * (topDepth - .24), 2 * topHalf - .842, 1.14, .398);
      box(frame, axis, 0, roof + 1.205, k * (topDepth - .24), 2 * topHalf, .09, .496);
      const span = topHalf - .27, offset = k * (topDepth - .36);
      for (let n = -7; n <= 7; n++)
        post(n % 3 ? grate : trim, axis, span * n / 7, offset, .236, .488, roof + 1.24, cornice);
      for (const h of [roof + 2.82, roof + 4.22, cornice]) {
        band(h === cornice ? trim : grate, axis, -span - .17, span + .17, h, offset, .482, .179);
        box(grate, axis, k * span, h, 0, .331, .163, 2 * topDepth - 1.23);
      }
      for (let n = -3; n <= 3; n++)
        post(stone, axis, k * span, n * (topDepth - .36) / 4, .363, .234, roof + 1.16, cornice);
      box(grate, axis, k * 8.83, roof + .97, -.67, 4.03, 1.89, 4.27);
      box(frame, axis, k * 8.83, roof + 1.979, -.67, 4.19, .134, 4.41);
      for (let j = -4; j <= 4; j++)
        post(trim, axis, k * 8.83 + j * .47, 1.58, .109, .19, roof + .031, roof + 1.95);
    }
    box(stone, axis, 0, roof + 1.583, -.938, 8.94, 3.115, 6.93);
    box(grate, axis, 0, roof + 2.035, 2.56, 7.99, 1.57, .24);
    box(trim, axis, 0, roof + 3.244, -.938, 9.27, .207, 7.23);
    for (const part of [stone, trim, dark, frame, grate, rooms, foyer, rail, warm]) part.flush();
    return group();
  },
};
