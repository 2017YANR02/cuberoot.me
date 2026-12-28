import { block, front, length, panel, scaled, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Nos. 9 and 11 form one reconstructed Mediterranean house at the north
// end of Lane 379, Huimin Road. Do not extend the three flat-roofed
// houses to its south into this lot, or join it to either EBA tower.
// https://www.openstreetmap.org/way/1267812604
// https://www.meet-in-shanghai.net/cn/district-level-cultural-relics-protection-point/lane-379-of-huimin-road-872651/
// The right edge of the municipal photo shows the cream stucco, three
// unequal round heads under a gable, tiled hood and shaded loggia.
// https://www.meet-in-shanghai.net/cn/uploads/2025/06/12/1933039686169645058.jpg
// The pale party coping crosses the red roof at the centre of the pair.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214178/439107
// Three gallery levels including the attic, open since December 2025.
// https://www.shanghai.gov.cn/nw15343/20251212/ed4ed027806c4267ad25d4f68c3f6206.html
// https://zjj.wenhuayun.cn/frontVenue/venueDetail.do?venueId=5ba159b61bf5410ea2b19a8c993da3e0
// Heights, arch spacing, the mirrored wing, return elevations and
// interior lighting are estimated from the 17.48 m south elevation.
const way = 1267812604;
const sill = .071, floor = 4.128, eaves = 8.127, peak = 11.876;
const signs = [-1, 1] as const;

export const bankT09: ShanghaiSite = {
  key: 'bankT09',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Liu Xiaoqing Art Museum Huimin Lane 379', [1147, -520], lots, material);
    const plan = outline(way);
    if (plan.length !== 4 || Math.abs(length(plan[0], plan[1]) - 17.48) > .06 ||
        Math.abs(length(plan[1], plan[2]) - 15.12) > .06 || plan[0][0] <= plan[1][0])
      throw Error('Check the paired Huimin Lane gables and south loggia alignment');
    const mats = {
      lime: new Members(g, finish('warm lime render', 0xf2e8d1, .034, .798, .084)),
      stone: new Members(g, finish('spiral columns and coping', 0xd6c4a4, .075, .726, .117)),
      grey: new Members(g, finish('granite steps', 0x89857c, .133, .718, .058)),
      tile: new Members(g, exteriorFinish(finish('clay pantiles', 0xae5034, .04, .731, .062), 'tile')),
      fired: new Members(g, finish('ridge and barrel caps', 0xcc7046, .048, .687, .08)),
      timber: new Members(g, finish('dark chestnut casements', 0x462c23, .146, .529, .057)),
      glass: new Members(g, finish('shaded panes', 0x364853, .346, .23, .059)),
      lit: new Members(g, finish('gallery windows', 0xb6976b, .208, .357, 1.041)),
      lamp: new Members(g, finish('porch lanterns', 0xffda9e, .174, .34, 1.82)),
    };
    const { lime, stone, grey, tile, fired, timber, glass, lit, lamp } = mats;
    const south = front(plan[0], plan[1]), half = length(plan[0], plan[1]) / 2;
    const back = length(plan[1], plan[2]), centre = 4.145;
    function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, z: number) {
      panel(g, f, [w, h, z], [x, y, d], m.material);
    }
    function face(m: Members, f: Face, l: number, r: number, lo: number, hi: number, d = 0) {
      m.quad(f(l, lo, d), f(r, lo, d), f(r, hi, d), f(l, hi, d));
    }
    function jambs(f: Face, l: number, r: number, y: number, top: number, d: number) {
      stone.quad(f(l, y), f(l, y, d), f(l, top, d), f(l, top));
      stone.quad(f(r, y), f(r, top), f(r, top, d), f(r, y, d));
    }
    // A continuous arch includes the spandrel and its curved soffit.
    // A glazed head closes a window. Porch arches stay open to the
    // recessed wall and the gallery doors behind the arcade.
    function arch(f: Face, x: number, spring: number, top: number, radius: number,
      rise: number, d: number, fill?: Members, count = 12, ceiling?: number) {
      const point = (i: number, z = 0) => {
        const t = i * Math.PI / count;
        return f(x - radius * Math.cos(t), spring + rise * Math.sin(t), z);
      };
      const crown = (i: number) => f(x - radius * Math.cos(i * Math.PI / count), top);
      for (let i = 0; i < count; i++) {
        const a = point(i), b = point(i + 1), c = point(i + 1, d), e = point(i, d);
        lime.quad(a, b, crown(i + 1), crown(i));
        stone.quad(b, a, e, c);
        if (ceiling !== undefined) lime.quad(c, e, [e[0], ceiling, e[2]], [c[0], ceiling, c[2]]);
        if (fill) {
          fill.triangle(f(x, spring, d), c, e);
          timber.strut(point(i, d + .041), point(i + 1, d + .041), .089);
        }
      }
    }
    // Deep timber-framed apertures with stone reveals and projecting
    // sills. Adjacent bays share the edge of the plaster, never a back.
    function bay(f: Face, l: number, r: number, lo: number, hi: number, width: number,
      bottom: number, head: number, rise: number, panes: Members, lights: number) {
      const x = (l + r) / 2, a = x - width / 2, b = x + width / 2, d = -.218;
      face(lime, f, l, a, lo, hi);
      face(lime, f, b, r, lo, hi);
      face(lime, f, a, b, lo, bottom);
      jambs(f, a, b, bottom, head, d);
      face(panes, f, a, b, bottom, head, d);
      if (rise) arch(f, x, head, hi, width / 2, rise, d, panes, 9);
      else {
        face(lime, f, a, b, head, hi);
        stone.quad(f(b, head), f(a, head), f(a, head, d), f(b, head, d));
      }
      box(stone, f, x, bottom - .054, -.028, width + .187, .122, .409);
      for (let i = 0; i <= lights; i++) {
        const u = a + i * width / lights;
        timber.strut(f(u, bottom, d + .036), f(u, head, d + .036), i && i < lights ? .073 : .112);
      }
      for (const y of [bottom + .046, head - .036])
        timber.strut(f(a, y, d + .071), f(b, y, d + .071), .082);
      if (lights > 1) {
        const y = head - .446;
        timber.strut(f(a, y, d + .069), f(b, y, d + .069), .053);
      }
    }

    // Two opposing twist directions on each set of slender supports.
    // Rotate the fluted section itself so the ribs also read in silhouette.
    function column(x: number, sign: number) {
      const bottom = 5.017, top = 6.612, depth = -.191;
      const vertex = (i: number, j: number): Vec3 => {
        const t = i * Math.PI / 6, h = j / 16;
        const a = t + sign * Math.PI * h * .78;
        const r = .129 + .024 * Math.cos(3 * t) + .009 * Math.sin(Math.PI * h);
        return south(x + r * Math.cos(a), bottom + (top - bottom) * h, depth + r * Math.sin(a));
      };
      for (let j = 0; j < 16; j++) {
        for (let i = 0; i < 12; i++)
          stone.quad(vertex(i, j), vertex(i, j + 1), vertex(i + 1, j + 1), vertex(i + 1, j));
      }
      box(stone, south, x, bottom - .053, depth, .329, .173, .381);
      box(lime, south, x, top + .037, depth, .339, .139, .369);
      box(stone, south, x, top + .139, depth, .42, .091, .442);
    }

    // Return the floor and ceiling to the inner doors. The two ground
    // entrances have low segmental arches. Each has three smaller upper
    // arches borne on fluted columns above a solid balcony parapet.
    function porch(sign: number) {
      const x = sign * centre / 2, l = x - 1.877, r = x + 1.877;
      const d = -1.689, spring = 2.448, archBase = 6.77;
      jambs(south, l, r, sill, spring, d);
      arch(south, x, spring, floor, 1.877, .708, d, undefined, 16);
      for (const upper of [false, true]) {
        const y = upper ? floor : sill, h = upper ? eaves : floor;
        const start = upper ? 4.981 : y;
        const top = upper ? 7.598 : 3.211;
        if (upper) {
          jambs(south, l, r, start, archBase, d);
          face(lime, south, l, r, floor, start);
          box(stone, south, x, start - .057, -.173, r - l + .045, .159, .57);
          box(lime, south, x, (start + floor) / 2, -.278, r - l, start - floor - .025, .477);
          const w = (r - l) / 3;
          for (let i = 0; i < 3; i++) {
            const mid = l + (i + .5) * w;
            arch(south, mid, archBase, eaves, w / 2, .814, -.414, undefined, 12, top);
            if (i) column(l + i * w, i === 1 ? sign : -sign);
          }
          // Inner face of the arcade and the soffit behind the arches.
          lime.quad(south(r, top, -.414), south(l, top, -.414),
            south(l, top, d), south(r, top, d));
          for (const side of signs) {
            const u = side < 0 ? l : r;
            const a = south(u, archBase, -.414), b = south(u, archBase, d);
            const c = south(u, top, d), e = south(u, top, -.414);
            if (side < 0) lime.quad(a, b, c, e);
            else lime.quad(a, e, c, b);
          }
        } else {
          box(grey, south, x, -.279, .592, r - l + .373, .253, 1.202);
          box(stone, south, x, -.141, .39, r - l + .313, .164, .808);
          box(stone, south, x, -.005, .172, r - l + .158, .152, .387);
        }
        const a = x - 1.073, b = x + 1.073;
        face(stone, south, l, a, y, h, d);
        face(stone, south, b, r, y, h, d);
        face(stone, south, a, b, y + 2.677, h, d);
        face(upper ? lit : glass, south, a, b, y, y + 2.677, d);
        for (let j = 0; j <= 4; j++) {
          const u = a + (b - a) * j / 4;
          timber.strut(south(u, y, d + .032), south(u, y + 2.68, d + .032), j % 2 ? .052 : .112);
        }
        for (const v of [.092, .587, 2.223, 2.644])
          timber.strut(south(a, y + v, d + .047), south(b, y + v, d + .047), .087);
        for (const side of signs) {
          box(timber, south, x + side * .527, y + .332, d + .038, 1.001, .48, .111);
          const pull = x + side * .143;
          box(stone, south, pull, y + 1.183, d + .146, .053, .343, .068);
          for (const v of [1.047, 1.319])
            box(stone, south, pull, y + v, d + .063, .04, .043, .153);
        }
        // Wall lights are anchored in the recess, clear of the lintel.
        for (const side of signs) {
          const u = x + side * 1.45;
          box(timber, south, u, top - .87, d + .069, .256, .531, .164);
          box(lamp, south, u, top - .87, d + .191, .185, .401, .121);
        }
      }
    }

    g.extrude({ points: plan }, -.419, sill + .419, grey.material);
    // Keep the slab edges behind the plaster to prevent flickering
    // along the string course when seen from across the river.
    const slab = { points: scaled(plan, .986) };
    g.extrude(slab, floor - .186, .186, stone.material);
    g.extrude(slab, eaves - .119, .119, stone.material);
    for (const sign of signs) {
      porch(sign);
      const a = sign * (centre + half) / 2, span = (half - centre) / 2;
      bay(south, a - span, a + span, sill, floor, 2.537, .92, 2.876, 0, sign > 0 ? lit : glass, 4);
      const inner = .784;
      bay(south, a - span, a - inner, floor, eaves, .665, 5.323, 6.465, .36, glass, 1);
      bay(south, a - inner, a + inner, floor, eaves, 1.316, 5.158, 6.693, .703, lit, 2);
      bay(south, a + inner, a + span, floor, eaves, .665, 5.323, 6.465, .36, glass, 1);
      // A short tiled drip over each of the two paired ground windows.
      box(timber, south, a, 2.951, .158, 2.998, .128, .41);
      for (let i = -7; i <= 7; i++)
        fired.strut(south(a + i * .195, 3.125, -.026), south(a + i * .195, 2.981, .451), .172, 6);
      const left = sign * centre / 2 - 1.877, right = left + 3.754;
      if (sign < 0) face(lime, south, -centre, left, sill, eaves);
      else face(lime, south, right, centre, sill, eaves);
    }
    face(lime, south, -centre / 2 + 1.877, centre / 2 - 1.877, sill, eaves);
    box(stone, south, 0, floor - .09, .046, centre * 2, .204, .203);

    for (const i of [1, 2, 3]) {
      const a = plan[i], b = plan[(i + 1) % 4], f = front(a, b), span = length(a, b);
      const count = i === 2 ? 4 : 3;
      for (let j = 0; j < count; j++) {
        const l = j * span / count - span / 2, r = l + span / count;
        for (const upper of [false, true]) {
          const lo = upper ? floor : sill, top = upper ? eaves : floor;
          const stairs = i !== 2 && j === 1;
          const pane = (i + 2 * j + Number(upper)) % 3 === 0 ? lit : glass;
          bay(f, l, r, lo, top, stairs ? .967 : 1.746, lo + (stairs ? 1.33 : .907),
            lo + 2.809, upper && !stairs ? .57 : 0, pane, stairs ? 1 : 3);
        }
      }
      box(stone, f, 0, floor - .11, .03, span, .177, .137);
      if (i !== 2) {
        const upper = peak - .114;
        lime.triangle(f(-span / 2, eaves), f(span / 2, eaves), f(0, upper));
        for (const s of signs) {
          for (let j = 0; j < 5; j++)
            box(timber, f, s * .672, eaves + 1.069 + j * .127, .039, .903, .094, .121);
          stone.strut(f(s * span / 2, eaves - .061), f(0, upper), .227, 4, .287);
        }
      }
    }
    roof();

    function roof() {
      // Both gables rise into the front pitch. The triangular cheek
      // planes end at the valley, rather than continuing through the ridge.
      const rise = peak - eaves, ridge = -back / 2;
      const wingTop = eaves + 1.676, valley = ridge * (wingTop - eaves) / rise;
      const w = half + .117;
      // Short dormers over the loggias stop where their caps meet the
      // main roof. Each cheek starts at the slope, without a rear wall.
      const setBack = -2.638, base = eaves + rise * setBack / ridge;
      const dormerWidth = .987, head = base + .97, tip = head + .474;
      const returnD = ridge * (head - eaves) / rise, tipD = ridge * (tip - eaves) / rise;
      for (const sign of signs) {
        const x = sign * (centre + half) / 2, width = (half - centre) / 2;
        const a = south(x - width, eaves), b = south(x + width, eaves);
        const crown = south(x, wingTop), end = south(x, wingTop, valley);
        const span = .623, y = wingTop - span * (wingTop - eaves) / width;
        const left = south(x - span, y), right = south(x + span, y);
        lime.triangle(a, south(x - span, eaves), left);
        lime.triangle(south(x + span, eaves), b, right);
        lime.triangle(left, right, crown);
        bay(south, x - span, x + span, eaves, y, .531, eaves + .238, eaves + .739, .271, glass, 1);
        tile.triangle(a, crown, end);
        tile.triangle(crown, b, end);
        stone.strut(a, crown, .158, 4, .216);
        stone.strut(crown, b, .158, 4, .216);
        fired.strut(crown, end, .137, 6);
        // The cross gables shed water to each side. The barrel courses
        // shorten at the diagonal valley on the main slope.
        for (let j = 1; j <= 13; j++) {
          const z = -.241 * j, run = width * (1 - z / valley);
          for (const side of signs)
            fired.strut(south(x, wingTop, z), south(x + side * run, eaves + rise * z / ridge, z), .074, 4, .085);
        }
        const u = sign * centre / 2;
        const dormer: Face = (s, h, d = 0) => south(u + s, h, setBack + d);
        const l = dormer(-dormerWidth, head), r = dormer(dormerWidth, head);
        const apex = dormer(0, tip), tail = south(u, tip, tipD);
        const a1 = south(u - dormerWidth, head, returnD);
        const b1 = south(u + dormerWidth, head, returnD);
        bay(dormer, -dormerWidth, dormerWidth, base, head, 1.374, base + .223,
          head - .115, 0, sign < 0 ? lit : glass, 3);
        lime.triangle(l, r, apex);
        lime.triangle(dormer(-dormerWidth, base), l, a1);
        lime.triangle(dormer(dormerWidth, base), b1, r);
        tile.quad(l, apex, tail, a1);
        tile.quad(apex, r, b1, tail);
        stone.strut(l, apex, .149, 4, .186);
        stone.strut(apex, r, .149, 4, .186);
        fired.strut(apex, tail, .126, 6);
      }
      const depth = back + .128;
      tile.quad(south(-w, eaves), south(w, eaves), south(w, peak, ridge), south(-w, peak, ridge));
      tile.quad(south(-w, peak, ridge), south(w, peak, ridge), south(w, eaves, -depth), south(-w, eaves, -depth));
      // Barrel tile caps cast thin shadows in addition to the coursed
      // ceramic shader. Stop each front run at the outline of its gable.
      for (let i = -35; i <= 35; i++) {
        const x = i * .248;
        const t = Math.max(0, 1 - Math.abs(Math.abs(x) - (centre + half) / 2) / ((half - centre) / 2));
        const start = valley * t;
        if (i) {
          fired.strut(south(x, eaves + rise * start / ridge, start), south(x, peak, ridge), .074, 4, .085);
          fired.strut(south(x, eaves, -depth), south(x, peak, ridge), .074, 4, .085);
        }
      }
      fired.strut(south(-w, peak, ridge), south(w, peak, ridge), .26, 8);
      for (const x of [-half, 0, half]) {
        const apex = south(x, peak + .064, ridge);
        stone.strut(south(x, eaves + .036), apex, .192, 4, .192);
        stone.strut(apex, south(x, eaves + .036, -depth), .192, 4, .192);
      }
      for (let i = 0; i < 4; i++) {
        const a = plan[i], b = plan[(i + 1) % 4];
        box(lime, front(a, b), 0, eaves - .092, .034, length(a, b) + .086, .212, .342);
      }
    }
    for (const m of Object.values(mats)) m.flush();
    return group();
  },
};
