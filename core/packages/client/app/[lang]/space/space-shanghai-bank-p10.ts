import type { Material } from 'three';
import { length, localFace, panel, type Face } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { apartments, sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// South row of plot 10-01, Dongfang Huili. Only the long building on the
// east side of the entrance on Yongyao Road. The separate SW tower is not ours.
// https://www.openstreetmap.org/way/1332567952
// https://sh.focus.cn/zixun/e00bae4c58d6c342.html
// https://www.biwuke.com/znzlyj/fuwuinfo/45.html
// The 7F and 6F labels refer to the wings. The middle rises to 15F in the
// axonometric, and 6 x 4 + 14 x 4 + 5 x 3 gives the published 95 apartments.
// https://www.officexzw.com/uploads/images/20230707/d2accdd6020d7d96ee15d822052121c2.png
// https://www.sohu.com/a/388118828_120103975
// https://5b0988e595225.cdn.sohucs.com/images/20200415/8566cf8687d7437590e47aff82ee5a65.png
// Estate photo for the pale panels, balcony rails and recessed west stack:
// https://www.fang.com/xiaoqu/sh-1210190070/
// Heights in metres, core positions, interior lights and plant are estimates.
const way = 1332567952;
export const bankP10: ShanghaiSite = {
  key: 'bankP10', ways: [way],
  build(lots, material) {
    const kit = apartments('Dongfang Huili south stepped residences', [-2411.275, 10282.45], lots, material);
    const { g, outline, plaster, stone, shade, alloy, dark, post, glass, trim, white, skin } = kit;
    const lobbyGlass = new Members(g, kit.foyer);
    const warm = kit.finish('Warm diffusers and drawn curtains', 0xffd39c, .02, .59, .68);
    const lamp = new Members(g, warm);
    const planting = bedding(kit.finish('Green roof and entry beds', 0x5d7146, .02, .87, .014));
    const [sw, nw, ne, se] = outline(way);
    const width = (length(nw, ne) + length(sw, se)) / 2;
    const depth = (length(nw, sw) + length(ne, se)) / 2;
    const south = localFace(0, 0, Math.atan2(se[1] - sw[1], se[0] - sw[0]));
    const half = depth / 2, road = half, court = -half;
    const pavement = .21, entry = .31, first = 4.42;
    const stations = [-.5, -.14, .222, .5].map(f => f * width);
    const sections = [
      { floors: 7, height: 23.55, bays: 7 },
      { floors: 15, height: 49.95, bays: 7 },
      { floors: 6, height: 20.75, bays: 5 },
    ].map((section, i) => {
      const left = stations[i], right = stations[i + 1], roof = section.height - .73;
      return { ...section, i, roof, left, right, mid: (left + right) / 2, span: right - left,
        bay: (right - left) / section.bays, pitch: (roof - first) / (section.floors - 1) };
    });
    const box = (f: Face, m: Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m);
    const slab = (m: Material, x: number, z: number, w: number, d: number, low: number, high: number) =>
      box(south, m, x, (low + high) / 2, z, w, high - low, d);
    const rail = (f: Face, x0: number, x1: number, y: number, z: number) => {
      sheet(glass, f, y + .043, y + 1.037, x0, x1, z);
      trim.strut(f(x0, y + 1.065, z), f(x1, y + 1.065, z), .058, 4, .069);
      post.strut(f(x0, y + .071, z), f(x1, y + .071, z), .064);
    };

    // The plinth meets the pavement continuously. Each residential core opens
    // onto the north court. Shopfronts face the stadium to the south.
    slab(stone, 0, .2, width + 3.24, depth + 5.52, -.42, pavement);
    slab(alloy, 0, 0, width + .65, depth + .9, pavement, entry);
    slab(dark, 0, 0, width - .38, depth - 2.06, entry, first - .35);
    for (const s of sections) {
      const { i, mid, left, right, span, bays, bay } = s;
      const north: Face = (u, h, out = 0) => south(mid - u, h, court - out);
      const front: Face = (u, h, out = 0) => south(mid + u, h, road + out);
      for (const f of [front, north]) {
        const units = f === front ? bays : 5, pitch = span / units;
        for (let j = 0; j < units; j++) {
          const u = (j + .5) * pitch - span / 2;
          const door = f === north ? j === 2 : j === 1 || j === units - 2;
          const recess = door ? -.88 : -.4;
          const a = u - pitch / 2, b = u + pitch / 2;
          sheet(lobbyGlass, f, entry, first - .46, a, b, recess, a + 35 * i, 0, b + 35 * i, 4);
          box(f, stone, a + .19, 2.15, -.391, .38, 3.74, .97);
          box(f, dark, u, 3.225, recess + .038, pitch, .108, .104);
          if (door) {
            for (const sign of [-1, 1]) {
              box(f, alloy, u + sign * .065, 1.71, recess + .085, .08, 2.83, .115);
              box(f, dark, u + sign * 1.094, 1.71, recess + .085, .11, 2.83, .115);
            }
          } else {
            box(f, dark, u, 2.12, recess + .03, .073, 3.65, .15);
            box(f, stone, u, .478, -.23, pitch, .372, .46);
          }
          if (f === front && (i + j) % 3 !== 1) {
            lamp.strut(f(a + .5, 3.69, -.185), f(b - .18, 3.69, -.185), .068, 4, .095);
          }
        }
        box(f, stone, span / 2 - .161, 2.15, -.392, .322, 3.74, .956);
      }
      box(north, plaster, 0, 3.55, .73, 5.78, .33, 3.31);
      box(north, dark, 0, 3.37, .83, 5.39, .068, 2.99);
      box(north, warm, 0, 3.321, 1.94, 4.8, .054, .093);
      box(north, stone, 0, .259, 1.41, 5.63, .105, 2.46);
      for (const sign of [-1, 1]) {
        box(north, alloy, sign * 2.423, 1.855, 1.896, .175, 3.1, .175);
        const x = mid + sign * (span / 2 - 2.66);
        slab(stone, x, court - 1.68, 3.82, 1.22, pavement, .59);
        slab(planting, x, court - 1.68, 3.54, 1.08, .59, .93);
      }
      // Box out the rear lift and service zone independently of the glass
      // balcony line. Keep the west face of the tower clear above the wing.
      slab(dark, mid, -.38, span - 2.55, depth - 3.35, first - .39, s.roof - .18);
      slab(stone, mid, court + .2, 4.37, 1.82, first, s.roof);
      for (const sign of [-1, 1]) {
        slab(plaster, mid + sign * 2.25, court + .15, .24, 2.03, first, s.roof);
        slab(shade, mid + sign * 1.715, court - .746, .59, .145, first, s.roof);
      }

      for (let floor = 1; floor < s.floors; floor++) {
        const y = first + (floor - 1) * s.pitch, head = y + s.pitch - .39;
        const crown = floor >= s.floors - 2;
        const band = floor === 1 || crown ? .465 : .397;
        // The balcony fronts share a thin continuous slab. The sliding doors
        // sit 1.45 m back, with a glass rail between the projecting piers.
        slab(plaster, mid, 0, span - .032, depth + .098, y - band, y);
        rail(front, -span / 2 + .09, span / 2 - .09, y, -.151);
        box(north, stone, 0, y + .306, -.23, span - .04, .616, .62);
        sheet(skin, north, y + .671, head - .083, -.49, .49, .726, i * 11, floor, i * 11 + 1, floor + 1);
        for (let j = 0; j < bays; j++) {
          const u = -span / 2 + j * bay, v = u + bay, k = i * 22 + j;
          const seed = Math.floor(Math.abs(Math.sin(37 * k + 53 * floor) * 997)) % 23;
          sheet(skin, front, y, head + .04, u, v, -1.45, 2 * k, floor, 2 * k + 2, floor + 1);
          // The broad and narrow posts change register below the top pair
          // of floors, following the double-height frame in the street view.
          const heavy = crown ? j % 2 === 0 : (j + i) % 3 !== 1;
          const pier = j === 0 ? .285 : heavy ? .324 : .112;
          const px = u + (j === 0 ? pier / 2 : 0);
          box(front, heavy || !j ? plaster : dark, px, (y + head) / 2, -.724, pier, head - y, 1.528);
          post.strut(front(u + bay * .49, y, -1.406), front(u + bay * .49, head, -1.406), .069);
          trim.strut(front(u + bay * .5, y + .06, -.151), front(u + bay * .5, y + 1.08, -.151), .036);
          sheet(post, front, head - .124, head, u, v, -1.33);
          if (seed < 4) {
            sheet(white, front, head - .44 - .185 * seed, head, u + .18, v - .18, -1.32);
          } else if (seed === 8 || seed === 11) {
            sheet(lamp, front, head - .19, head - .11, u + .26, v - .22, -1.395);
          } else if (seed > 19) {
            const side = seed === 21 ? u + .19 : u + bay * .53;
            sheet(lamp, front, y + .21, head - .15, side, side + bay * .395, -1.41);
            sheet(white, front, y + .21, head - .15, side, side + .165, -1.34);
          }
        }
        box(front, plaster, span / 2 - .147, (y + head) / 2, -.721, .294, head - y, 1.534);

        // The court elevation has paired windows separated by vent strips.
        // Break at each stair core rather than repeating across the landing.
        for (const sign of [-1, 1]) {
          const n = i === 2 ? 2 : 3, step = (span / 2 - 2.32) / n;
          for (let j = 0; j < n; j++) {
            const x = sign * (2.32 + (j + .5) * step);
            const u = 89 + i * 17 + j * 2 + sign * 6;
            sheet(skin, north, y + .58, head + .06, x - step / 2, x + step / 2, -.38, u, floor, u + 2, floor + 1);
            box(north, j === 0 ? shade : plaster, x + sign * (step / 2 - .178), (head + y + .61) / 2,
              -.23, .36, head - y - .61, .72);
            post.strut(north(x, y + .58, -.337), north(x, head, -.337), .068);
            const room = Math.floor(Math.abs(Math.sin(41 * floor + 77 * u + 11 * i) * 719)) % 19;
            if (room < 4) sheet(white, north, head - .72, head, x - .76, x + .76, -.276);
            if (room > 15) {
              const a = room === 17 ? x - step * .34 : x + .064;
              sheet(lamp, north, y + .83, head - .22, a, a + step * .287, -.31);
            }
            sheet(post, north, head - .106, head, x - step * .465, x + step * .465, -.284);
          }
        }
      }

      // End gables carry one narrow balcony stack towards the courtyard.
      // On the centre block only start that stack above the adjacent roof.
      for (const dir of [-1, 1]) {
        const adjoining = sections[i + dir];
        const bottom = adjoining ? adjoining.height : entry;
        if (bottom >= s.height) continue;
        const end: Face = (u, h, out = 0) => south((dir < 0 ? left : right) + dir * out, h, -dir * u);
        const middle = dir * 3.97;
        box(end, stone, -dir * 2.606, (bottom + s.roof) / 2, -.599, depth - 5.24, s.roof - bottom, 1.205);
        box(end, plaster, dir * (half - .336), (bottom + s.roof) / 2, -.576, .67, s.roof - bottom, 1.19);
        box(end, shade, dir * 1.952, (bottom + s.roof) / 2, -.843, .59, s.roof - bottom, .39);
        if (!adjoining) {
          box(end, dark, middle, 2.12, -.24, 4.72, 3.74, .43);
          sheet(lobbyGlass, end, .4, 3.84, middle - 1.99, middle + 1.99, .019, 0, 0, 4, 3.44);
        }
        for (let floor = 1; floor < s.floors; floor++) {
          const y = first + (floor - 1) * s.pitch, head = y + s.pitch - .4;
          if (head < bottom) continue;
          const start = Math.max(bottom, y), a = middle - 2.23, b = middle + 2.23;
          const u = 180 + 4 * i + dir * 31;
          sheet(skin, end, start, head + .06, a, b, -1.12, u, floor, u + 3, floor + 1);
          box(end, plaster, middle, y - .204, -.447, 4.46, .405, 1.66);
          rail(end, a, b, y, .249);
          for (const x of [a, middle, b]) trim.strut(end(x, y, .249), end(x, y + 1.06, .249), .066);
          for (const x of [a, b]) {
            glass.quad(end(x, y + .05, .248), end(x, y + 1.05, .248), end(x, y + 1.05, -1.11), end(x, y + .05, -1.11));
            trim.strut(end(x, y + 1.065, .25), end(x, y + 1.065, -1.11), .058);
          }
          if ((floor + i * 3 + dir) % 4 === 1) sheet(lamp, end, start + .57, head - .24, a + .29, middle - .24, -1.076);
          sheet(skin, end, start + .32, head - .15, dir * 1.019 - .383, dir * 1.019 + .383, .028,
            u + 3, floor, u + 4, floor + 1);
        }
      }

      // Raised perimeter, two small green roof strips and screened plant.
      slab(alloy, mid, 0, span - .031, depth + .08, s.roof - .431, s.roof);
      for (const sign of [-1, 1]) {
        slab(plaster, mid, sign * (half - .128), span - .02, .345, s.roof - .39, s.height);
        slab(plaster, mid + sign * (span / 2 - .181), 0, .292, depth - .6, s.roof, s.height);
        slab(planting, mid + sign * span * .323, 1.25, span * .241, depth - 4.24, s.roof, s.roof + .193);
      }
      slab(stone, mid, -2.85, 6.34, 5.19, s.roof, s.height + 1.86);
      slab(alloy, mid, -2.85, 6.62, 5.48, s.height + 1.86, s.height + 2.08);
      slab(shade, mid, -.201, 5.53, .138, s.height + .32, s.height + 1.55);
      for (const sign of [-1, 1]) {
        const x = mid + sign * 1.56;
        slab(shade, x, 2.75, 2.4, 2.68, s.roof, s.roof + 1.17);
        for (let j = 0; j < 7; j++) slab(alloy, x, 1.6 + j * .38, 2.37, .17, s.roof + 1.17, s.roof + 1.24);
      }
    }
    lobbyGlass.flush();
    lamp.flush();
    return kit.build();
  },
};
