import type { Material } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import {
  block, counterclockwise, front, length, localFace, panel, planPoint, sides, wall, wordmark,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// One OSM outline includes both hotels on 50-01. The short return on
// Chuntiao Road belongs only to the southern hotel. The two roofs and the
// lower link can be distinguished in Esri World Imagery, z19 439055/214362.
// https://www.openstreetmap.org/way/1332566567
// https://www.shbtpm.com/info/detail/65128
// https://www.blissoffice.com.cn/index/Article/show/catid/5/id/206.html
// https://www.artyzen.com/sc/hotels/the-shang-by-artyzen-qiantan-shanghai/
// https://www.artyzen.com/sc/hotels/artyzen-habitat-qiantan-shanghai/
const way = 1332566567;
const grade = .21, deck = 11.85, pitch = 3.1;
const north = deck + (15 - 3) * pitch;
const south = deck + (20 - 3) * pitch;

export const bankF04: ShanghaiSite = {
  key: 'bankF04',
  ways: [way],
  build(lots, material, font) {
    const { g, finish, outline, group } = block('Qiantan Artyzen Habitat and The Shang', [-2214, 11489], lots, material);
    const footprint = outline(way);
    const [se, ne] = footprint.slice(4);
    const heading = Math.atan2(ne[0] - se[0], se[1] - ne[1]);
    // Metres west of Yangsi West Road are negative. Local z runs south.
    const frame = localFace(ne[0], ne[1], heading);
    const p = (x: number, z: number) => planPoint(frame, x, z);
    const mainWidth = length(ne, footprint[0]);
    const end = length(ne, se) - .56;
    const west = .5 - mainWidth, east = -.5;
    const wing = .5 - length(footprint[3], se);
    const elbow = end - length(footprint[2], footprint[3]) + 1;
    const make = (m: Material) => new Members(g, m);
    const iron = make(finish('Recessed graphite frame', 0x242d38, .42, .32, .042));
    const rib = make(exteriorFinish(finish('Pewter fins', 0x657385, .47, .32, .077), 'aluminium'));
    const silver = make(exteriorFinish(finish('Satin champagne', 0xbab9b1, .37, .37, .089), 'aluminium'));
    const glass = make(curtain(finish('Curtained guest rooms', 0x43607b, .29, .215, .001), 'guestbay'));
    const lobby = make(curtain(finish('Meeting rooms and lounge', 0x526775, .22, .216, .001), 'entrance'));
    const violet = make(outlineLight(finish('Violet channels', 0xe347ed, .09, .37, 2.66)));
    const light = make(finish('Warm white light', 0xffe2b3, .18, .36, 1.68));
    const blue = make(finish('Blue script', 0x6ad7fb, .16, .34, 1.48));
    const hedge = make(bedding(finish('Living wall', 0x4c653f, .018, .89, .071)));

    function box(m: Members, x: number, z: number, y: number, w: number, d: number, h: number) {
      panel(g, frame, [w, h, d], [x, y, z], m.material);
    }
    function slab(m: Members, plan: Plan, lo: number, hi: number) {
      g.extrude({ points: plan.map(([x, z]) => p(x, z)) }, lo, hi - lo, m.material);
    }
    const rect = (x0: number, z0: number, x1: number, z1: number): Plan =>
      [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

    // Each bay has its own integer UV address, so curtains and lamps vary
    // independently across the short west wing, the stair and the two hotels.
    let address = 0;
    function facade(a: Point, b: Point, count: number, top: number, cap: number, lit: boolean, core = false) {
      const f = front(p(...a), p(...b));
      const w = length(a, b), step = w / count, floors = Math.round((top - deck) / pitch);
      const mid = (deck + cap) / 2, height = cap - deck;
      const rail = (u: number, d: number, width: number, depth: number, m: Members) =>
        panel(g, f, [width, height, depth], [u, mid, d], m.material);
      for (let i = 0; i < count; i++) {
        const u = step * (i + .5) - w / 2;
        const key = address++;
        const span = core ? 1.68 : step * .584;
        const left = u - span / 2, right = u + span / 2;
        // Stair towers have a narrow ribbon of glazing between broad
        // silver returns. The guest floors have split transoms and deep fins.
        sheet(glass, f, deck, top, left, right, .027, key, 0, key + 1, floors);
        rail(u + (core ? 0 : span * .063), .069, .078, .106, iron);
        for (const s of [-1, 1]) {
          const blade = (step - span) / 2;
          const edge = u + s * span / 2;
          rail(edge + s * blade / 2, .104, blade - .049, .204, core ? silver : rib);
          rail(edge + s * .023, .147, .112, .311, iron);
          if (core) {
            for (let j = 1; j < 4; j++)
              rail(edge + s * blade * j / 4, .228, .089, .094, rib);
          }
        }
        for (let k = 0; k < floors; k++) {
          const y = deck + k * pitch;
          sheet(iron, f, y + 2.13, y + 2.23, left, right, .084);
          sheet(rib, f, y + .053, y + .164, left, right, .096);
        }
      }
      for (let i = 0; i <= count; i++) {
        // The change of height above the south elevation shares one fin.
        if (i === count && a[0] === west && a[1] === end) continue;
        const u = -w / 2 + i * step;
        rail(u, .214, .218, .438, iron);
        if (!lit || i === 0 || i === count) continue;
        // The real strips climb different stretches of each pier and stop
        // short of the sign band. A narrow reveal stays visible by day.
        rail(u, .449, .129, .036, rib);
        const phase = (address * 7 + i * 17) % 31;
        let y = deck + (phase % 5) * .99;
        for (let j = 0; y < top - .6; j++) {
          const h = 2.72 + ((phase * 3 + j * 11) % 13) * .83;
          sheet(violet, f, y, Math.min(y + h, top - .17), u - .123, u + .123, .477);
          y += h + 1.82 + ((phase + 7 * j) % 8) * .73;
        }
      }
      for (let k = 1; k <= floors; k++) {
        const y = deck + k * pitch;
        sheet(iron, f, y - .052, y + .029, -w / 2, w / 2, .212);
      }
      panel(g, f, [w + .34, .16, .58], [0, cap - .021, .18], silver.material);
      return f;
    }

    // The Shàng, 568 Yangsi West Road. The two blind ends flank the long
    // east elevation, photographed from the north at street level.
    // https://dynamic-media-cdn.tripadvisor.com/media/photo-o/23/f7/5b/f1/hotel-exterior.jpg
    const n0 = .54, n1 = 40.7, nCap = north + 3.28;
    slab(iron, rect(west, n0, east, n1), deck, nCap);
    const nFace = facade([east, n0], [east, n1], 11, north, nCap, true);
    facade([west, n1], [west, n0], 10, north, nCap, false);
    facade([west, n0], [east, n0], 1, north, nCap, false, true);
    facade([east, n1], [west, n1], 1, north, nCap, false, true);
    panel(g, nFace, [15.33, 2.03, .13], [5.6, north + 1.67, .451], iron.material);
    printSign(g, nFace, font, 'THE SHANG', [5.6, north + 1.67, .531], 14.9, 1.48, light.material);

    // Habitat at 596. The western three bays have a lower parapet than
    // the four bays under the illuminated inscription facing Chuntiao Road.
    // https://mma.prnasia.com/media2/1885975/1__Artyzen_Habitat_Qiantan_Shanghai.jpg
    const s0 = 55.72, low = south + 1, high = south + 3.72;
    const southPlan: Plan = [[west, s0], [east, s0], [east, end], [wing, end], [wing, elbow], [west, elbow]];
    slab(iron, southPlan, deck, low);
    slab(iron, rect(west, s0, east, end), low, high);
    facade([west, s0], [east, s0], 1, south, high, false, true);
    facade([east, s0], [east, end], 8, south, high, true);
    const sFace = facade([east, end], [west, end], 4, south, high, true);
    facade([west, end], [wing, end], 3, south, low, true);
    facade([wing, end], [wing, elbow], 4, south, low, false);
    facade([wing, elbow], [west, elbow], 1, south, low, false, true);
    facade([west, elbow], [west, s0], 3, south, high, false);
    panel(g, sFace, [14.36, 2.91, .13], [0, south + 1.77, .444], iron.material);
    wordmark(g, sFace, font, 'ARTYZEN', [0, south + 2.43, .515], 13.7, 1.12,
      light.material, { weight: 0, spacing: .42, curveSegments: 2 });
    printSign(g, sFace, font, 'habitat', [0, south + 1.05, .52], 11.71, 1.08, blue.material, .34);

    // A perimeter only below grade avoids a second cap against the podium.
    wall(g, counterclockwise(footprint), -.46, grade, silver.material);
    g.extrude({ points: footprint }, grade, deck - grade, iron.material);
    sides(footprint, (a, b, i, w) => {
      const f = front(a, b), bays = Math.round(w / 1.79);
      sheet(lobby, f, grade, 5.13, -w / 2, w / 2, .037, 0, 0, bays, 1);
      sheet(lobby, f, 5.13, 9.63, -w / 2, w / 2, .038, 0, i + 1, bays, i + 2);
      for (let j = 0; j < bays; j++) {
        const u = -w / 2 + w * j / bays;
        const pier = j % 4 === 0;
        panel(g, f, [pier ? .33 : .117, deck - grade, pier ? .43 : .187],
          [u, (grade + deck) / 2, .104], pier ? silver.material : rib.material);
      }
      panel(g, f, [w, .36, .39], [0, 5.13, .126], silver.material);
      panel(g, f, [w, .44, .46], [0, deck - .205, .2], silver.material);
      for (let j = 0; j < 7; j++)
        sheet(rib, f, 9.71 + j * .223, 9.85 + j * .223, -w / 2, w / 2, .077);
      sheet(light, f, 11.21, 11.30, -w / 2, w / 2, .12);
    });

    // Hotel access from Chuntiao Road runs up the west side of the L.
    // https://www.artyzen.com/wp-content/uploads/2022/03/TSQTN_Hotel-Fact-Sheet_SC.pdf
    // The through canopy and V support sit above the two lower door hoods.
    const entry = (station: number, wide: boolean) => {
      const f: Face = (u, y, d = 0) => wide ? frame(-mainWidth - d, y, station + u) : frame(d, y, station - u);
      const span = wide ? 25.6 : 10.8, depth = wide ? 8.4 : 3.3;
      panel(g, f, [span + 3, .28, depth + .71], [0, grade - .09, depth / 2], silver.material);
      const h = wide ? 7.22 : 4.19;
      const hood = wide ? 13.14 : span;
      panel(g, f, [hood, .32, depth], [0, h, depth / 2], silver.material);
      panel(g, f, [hood - .18, .06, depth - .16], [0, h - .18, depth / 2], iron.material);
      for (let i = -4; i <= 4; i++) {
        const u = hood * i / 10;
        panel(g, f, [.089, .051, depth - .43], [u, h - .22, depth / 2], light.material);
      }
      if (wide) {
        for (const s of [-1, 1]) {
          silver.strut(f(1.06, .35, depth - .42), f(1.06 + 2.26 * s, h - .15, depth - .42), .334, 4, .5);
          panel(g, f, [6.96, .26, 2.82], [s * 6.92, 4.26, 1.41], silver.material);
          panel(g, f, [6.5, .048, .09], [s * 6.92, 4.11, 2.31], light.material);
          for (const dx of [-1.68, 1.68])
            panel(g, f, [.16, 3.71, .56], [s * 6.92 + dx, 2.13, .59], silver.material);
          panel(g, f, [3.55, .17, .56], [s * 6.92, 3.25, .59], silver.material);
        }
        panel(g, f, [5.2, .33, .9], [0, .42, 1], rib.material);
        panel(g, f, [4.92, .72, .72], [0, .93, 1], hedge.material);
        panel(g, f, [.86, .26, .72], [1.06, .39, depth - .42], rib.material);
        wordmark(g, f, font, 'ARTYZEN', [11.58, 2.17, .684], 1.94, .21,
          light.material, { depth: .035, weight: 0, spacing: .22, slant: .095, curveSegments: 1 });
        printSign(g, f, font, 'habitat', [11.58, 1.88, .7], 1.81, .215, blue.material, .23);
      }
      for (const s of [-1, 1]) {
        const x = s * (span / 2 - 1.22);
        panel(g, f, [2.34, 3.69, .51], [x, 2.12, .42], hedge.material);
        panel(g, f, [2.55, .28, .78], [x, .41, .54], rib.material);
      }
      const x = wide ? 6.92 : 0;
      for (let j = 0; j < 10; j++) {
        const arc = (k: number) => f(x + 1.53 * Math.cos(k * Math.PI / 10), .31, .42 + 1.53 * Math.sin(k * Math.PI / 10));
        const a = arc(j), b = arc(j + 1);
        const door = front([a[0], a[2]], [b[0], b[2]]);
        const half = 1.53 * Math.sin(Math.PI / 20);
        sheet(lobby, door, .33, 3.23, -half, half, 0, j / 10, 0, (j + 1) / 10, 1);
        panel(g, door, [half * 2 + .022, .29, .16], [0, 3.32, .044], iron.material);
        if (j % 2 === 0) panel(g, door, [.085, 2.94, .089], [-half, 1.79, .021], silver.material);
      }
    };
    entry(62, false);
    entry(47.94, true);

    // Flat roofs with a run of louvred plant on the west and separate
    // circular fan curbs on the service side. Equipment dimensions inferred.
    function roof(z: number, h: number, units: number) {
      box(rib, -10.38, z, h + .096, 18.46, 31, .19);
      box(silver, -15.46, z - 4.3, h + 1.31, 6.44, 17.32, 2.49);
      box(iron, -15.46, z - 4.3, h + 2.59, 6.58, 17.54, .162);
      for (let j = 0; j < 9; j++)
        box(rib, -12.13, z - 4.3, h + .52 + j * .22, .25, 16.82, .104);
      for (let j = 0; j < units; j++) {
        const station = z - 12.2 + j * 4.71;
        box(silver, -6.49, station, h + .75, 5.68, 3.78, 1.18);
        for (const x of [-7.82, -5.16]) {
          const fan: Plan = Array.from({ length: 10 }, (_, k) => {
            const a = k * Math.PI / 5;
            return [x + 1.08 * Math.cos(a), station + 1.08 * Math.sin(a)];
          });
          slab(iron, fan, h + 1.34, h + 1.57);
          for (const dz of [-.42, 0, .42]) box(rib, x, station + dz, h + 1.602, 1.89, .09, .077);
        }
      }
      for (const x of [-11.1, -10.54])
        rib.strut(frame(x, h + .38, z - 13.71), frame(x, h + .38, z + 13.71), .257, 6);
    }
    roof(20.52, nCap, 6);
    roof(73.58, high, 5);
    box(rib, wing + 6.48, end - 7.9, low + .96, 9.1, 9.24, 1.92);
    for (let i = 0; i < 8; i++)
      box(silver, wing + 6.48, end - 10.99 + i * .87, low + 2.08, 8.2, .44, .33);
    for (const m of [iron, rib, silver, glass, lobby, violet, light, blue, hedge]) m.flush();
    return group();
  },
};
