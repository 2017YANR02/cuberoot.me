import { block, front, length, localFace, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Shanghai Unicom south base, the west podium adjoining the 23-storey tower.
// https://www.openstreetmap.org/way/1352905203
// https://www.sohu.com/a/191271167_99909300
// The project study gives six levels, 23.7 m and about 2800 m² per floor.
// This notched footprint measures 2859 m². The separate shop block is D04.
// https://cn.front-sci.com/index.php/ems/article/download/5739/5641#page=2
// The left return in photos 1 and 3 shows the buff plinth and blue-grey grid.
// https://www.bailoutong.com/listing/show-1338.html
// https://www.bailoutong.com/images/data/1338//16183653792415_3.jpg
// The pale gridded roof, planting strip, dark south edge and plant at the
// sides follow the aerial. Individual units, roof finishes, floor pitches,
// glazing, lighting and the Dalian Road side entrance are visual estimates.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439108
const way = 1352905203;
const bays = [6, 2, 1, 0, 7, 6];
const base = 9.2, roof = 23.7, deck = 23.22, landing = .156;

export const bankD10: ShanghaiSite = {
  key: 'bankD10', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Shanghai Unicom west podium', [1221, -426], lots, material);
    const plan = outline(way);
    const grade = -1 - g.group.position.y, footing = grade - .062;
    // D09 owns this entire party wall. Preserve both surveyed arrises.
    if (plan.length !== 6 || Math.abs(length(plan[3], plan[4]) - 31.95) > .2) {
      throw Error('Recheck the Unicom west podium junction with the office tower');
    }
    const batch = (label: string, color: number, metal: number, rough: number, light = 0) =>
      new Members(g, finish(label, color, metal, rough, light));
    const stone = batch('cream limestone', 0xd9c9aa, .07, .69, .012);
    const bronze = batch('champagne reveals', 0xb49a71, .47, .37, .02);
    const frame = batch('graphite mullions', 0x35454f, .41, .36, .008);
    const dark = batch('recesses and vents', 0x1f2e36, .09, .72);
    const cap = batch('pale metal', 0xd3d8d8, .34, .41, .014);
    const glass = batch('office glazing', 0x5f7889, .43, .22, .013);
    const foyer = batch('lobby glazing', 0x436170, .38, .22, .016);
    const light = batch('recessed lamps', 0xffdeaa, .09, .31, 1.89);
    const hedge = batch('roof planting', 0x58753f, .014, .89, .008);
    curtain(glass.material, 'laminate');
    curtain(foyer.material, 'entrance');

    const sides = plan.map((a, i) => {
      const b = plan[(i + 1) % plan.length], w = length(a, b);
      return { at: front(a, b), w, nx: (b[1] - a[1]) / w, nz: (a[0] - b[0]) / w };
    });
    // Intersect the two offset planes at each corner. Only the five exposed
    // elevations move with the section, including the short inside return.
    const corners = plan.map(([x, z], i) => {
      const p = sides[(i + 5) % 6], q = sides[i];
      const det = p.nx * q.nz - p.nz * q.nx;
      const a = i === 4 ? 0 : 1, b = i === 3 ? 0 : 1;
      const dx = (a * q.nz - b * p.nz) / det, dz = (b * p.nx - a * q.nx) / det;
      return (h: number, d: number): Vec3 => [x + dx * d, h, z + dz * d];
    });
    function band(m: Members, path: Point[], floor?: number) {
      for (let i = 0; i < 6; i++) {
        if (i === 3) continue;
        const a = corners[i], b = corners[(i + 1) % 6];
        for (let j = 1; j < path.length; j++) {
          const low = path[j - 1], high = path[j];
          const u = i * 41, v = floor ?? 0;
          m.quad(a(...low), a(...high), b(...high), b(...low), u + bays[i] * 5, v, u, v + 1);
        }
      }
    }
    // The anchor lies inside the visible kernel of the L-shaped plate.
    function plate(m: Members, y: number, offset: number) {
      for (let i = 0; i < 6; i++) {
        m.triangle([0, y, 0], corners[(i + 1) % 6](y, offset), corners[i](y, offset));
      }
    }
    plate(frame, landing, .09);
    band(frame, [[footing, .09], [landing, .09]]);
    band(dark, [[landing, -1.52], [base, -1.52]]);
    band(stone, [[8.28, -1.52], [8.28, .14], [9.01, .14], [9.08, .07]]);
    band(bronze, [[9.08, .07], [9.08, .23], [base, .23], [base, -.095]]);

    function pane(m: Members, at: Face, l: number, r: number, lo: number, hi: number,
      d: number, n: number, u: number, row: number) {
      m.quad(at(r, lo, d), at(r, hi, d), at(l, hi, d), at(l, lo, d), u + n, row, u, row + 1);
    }
    function bay(at: Face, l: number, r: number, n: number, u: number, blind: boolean) {
      const w = r - l, x = (l + r) / 2;
      // A low stone sill, a deep lintel and two independent recessed lights.
      solid(stone, at, [x, .476, -.261], [w, .64, .736]);
      solid(stone, at, [x, 4.54, -.232], [w, .768, .668]);
      for (const [bottom, top, row] of [[.796, 4.156, 0], [4.924, 8.28, 1]]) {
        if (blind && row === 0) {
          solid(stone, at, [x, (bottom + top) / 2, -.084], [w, top - bottom, .326]);
          for (let j = 1; j < 4; j++) pane(bronze, at, l, r, bottom + j * .84, bottom + j * .84 + .013, .084, 1, 0, 0);
          continue;
        }
        pane(foyer, at, l, r, bottom, top, -.365, n, u, row);
        for (const y of [bottom + .044, top - .044, top - .716]) {
          solid(frame, at, [x, y, -.328], [w, .078, .154]);
        }
        for (let k = 1; k < n; k++) {
          solid(frame, at, [l + k * w / n, (bottom + top) / 2, -.298], [.067, top - bottom, .176]);
        }
        for (const edge of [l + .043, r - .043]) {
          solid(bronze, at, [edge, (top + bottom) / 2, -.178], [.086, top - bottom, .436]);
        }
      }
    }

    function porch(at: Face, half: number) {
      // The lobby doors sit behind the stone line. The foot of the apron
      // meets the street and the two outer piers stay clear of the approach.
      const w = 2 * half;
      const approach = 6.52, run = .531, rise = (landing - grade) / 3;
      const apron = (x: number, z: number, width: number, depth: number, y: number) =>
        solid(frame, at, [x, (footing + y) / 2, z], [width, y - footing, depth]);
      apron(0, .925, w, 1.67, landing);
      const ramp: Face = (u, y, d = 0) =>
        at(u, y - (y - footing) / (landing - footing) * (landing - grade) * (d - 1.76) / approach, d);
      solid(frame, ramp, [0, (landing + footing) / 2, 1.76 + approach / 2],
        [4.36, landing - footing, approach]);
      for (const side of [-1, 1]) {
        const x = side * (half + 2.18) / 2;
        for (let j = 0; j < 3; j++) {
          const y = landing - j * rise, z = 1.76 + (j + .5) * run;
          apron(x, z, half - 2.18, run, y);
          solid(cap, at, [x, y, z + .219], [half - 2.26, .009, .021]);
        }
        const rail = (d: number, h: number) =>
          at(side * 2.094, landing - (landing - grade) * (d - 1.76) / approach + h, d);
        for (let j = 0; j <= 5; j++) {
          const d = 1.935 + j * 1.23;
          cap.strut(rail(d, -.019), rail(d, .922), .052, 6);
          cap.strut(rail(d, -.013), rail(d, .035), .113, 8);
        }
        cap.chain([rail(1.87, .64), rail(1.87, .933), rail(8.16, .933), rail(8.16, .64)], .063, 8);
        cap.strut(rail(1.87, .642), rail(8.16, .642), .039, 6);
      }
      pane(foyer, at, -half, half, landing, 4.084, -1.19, 10, 31, 0);
      pane(glass, at, -half, half, 4.59, 8.28, -.368, 10, 31, 1);
      for (let i = -4; i <= 4; i++) {
        const x = half * i / 5;
        solid(frame, at, [x, 6.433, -.31], [.094, 3.692, .208]);
        solid(bronze, at, [x, 2.115, -1.13], [.091, 3.93, .196]);
      }
      for (const side of [-1, 1]) {
        const x = side * (half - .37);
        solid(stone, at, [x, 2.12, -.504], [.74, 3.928, 1.628]);
        solid(bronze, at, [x, 2.096, .323], [.208, 1.44, .048]);
        solid(light, at, [x, 2.1, .351], [.074, 1.29, .018]);
        // Two pairs of glazed doors with separate bronze push bars.
        const door = side * half * .4;
        for (const sign of [-1, 1]) {
          const p = door + sign * .176;
          bronze.chain([at(p, 1.007, -1.20), at(p, 1.007, -.971),
            at(p, 1.937, -.971), at(p, 1.937, -1.20)], .04, 6);
          solid(bronze, at, [door + sign * half / 10, .234, -1.135], [half / 5 - .096, .124, .152]);
        }
      }
      solid(bronze, at, [0, 3.112, -1.134], [w, .103, .179]);
      solid(frame, at, [0, 7.573, -.319], [w, .076, .141]);
      solid(stone, at, [0, 4.342, -.193], [w, .526, 2.194]);
      solid(frame, at, [0, 4.265, 1.45], [w + .12, .254, 1.484]);
      solid(bronze, at, [0, 4.28, 2.202], [w + .18, .292, .128]);
      for (let i = -5; i <= 5; i++) {
        solid(cap, at, [i * half / 6, 4.124, 1.471], [.062, .038, 1.382]);
        if (i % 2 === 0) solid(light, at, [i * half / 6, 4.099, 1.462], [.05, .019, 1.094]);
      }
    }

    for (let i = 0; i < sides.length; i++) {
      const count = bays[i];
      if (!count) continue;
      const { at, w } = sides[i], pitch = w / count;
      const column = i === 5 ? 1.21 : .976;
      for (let j = 0; j <= count; j++) {
        const axis = (j - count / 2) * pitch;
        if (i === 5 && j === 3) continue;
        const end = j === 0 || j === count;
        // The two surveyed joints with D09 are slightly off square. Hold
        // the deeper stone returns 12 mm short of that plane.
        const joint = (i === 2 && j === 0) || (i === 4 && j === count) ? .012 : 0;
        const width = (end ? column * .5 : column) - joint;
        const x = axis + (j === 0 ? 1 : j === count ? -1 : 0) * (width / 2 + joint);
        solid(stone, at, [x, 4.218, -.214], [width, 8.124, .756]);
        for (let k = 1; k < 9; k++) {
          const y = landing + k * .904;
          pane(bronze, at, x - width / 2, x + width / 2, y, y + .012, .166, 1, 0, 0);
        }
        if (j === count || (i === 5 && j === 2)) continue;
        const blank = (i === 4 && j < 2) || i === 2;
        bay(at, axis + column / 2, axis + pitch - column / 2, 5, i * 41 + j * 5, blank);
      }
      if (i === 5) porch(at, pitch - column / 2);
    }

    // The Dalian Road setback is planted on either side of the approach.
    // Low planting and planter lengths are inferred from the aerial canopy.
    const west = sides[5].at;
    for (const side of [-1, 1]) {
      const centre = 15.44 * side;
      solid(stone, west, [centre, (footing + .07) / 2, 1.81], [12.24, .07 - footing, 1.82]);
      solid(dark, west, [centre, .082, 1.81], [12.01, .041, 1.59]);
      for (const sign of [-1, 1]) {
        solid(cap, west, [centre, .089, 1.81 + sign * .85], [12.24, .061, .117]);
        solid(cap, west, [centre + sign * 6.06, .089, 1.81], [.103, .061, 1.568]);
      }
      for (let k = 0; k < 18; k++) for (const row of [-1, 1]) {
        const phase = k * 2.4 + row * 1.94 + side * .38;
        const x = centre + (k - 8.5) * .643 + row * .096, z = 1.81 + row * .363;
        const h = .593 + .081 * Math.sin(phase) - .086 * row;
        const leaf = (i: number, y: number, r: number) => {
          const a = phase + (i % 7) * 2 * Math.PI / 7;
          return west(x + Math.cos(a) * r, y, z + Math.sin(a) * r * .91);
        };
        const peak = west(x + .08 * Math.cos(phase), h + .131, z);
        for (let i = 0; i < 7; i++) {
          const a = leaf(i, h, .369), b = leaf(i + 1, h, .369);
          hedge.quad(leaf(i, .092, .44), a, b, leaf(i + 1, .092, .44));
          hedge.triangle(a, peak, b);
        }
      }
    }

    // Continuous upper curtain. UV cells follow actual lites so the night
    // rooms turn at the returns and the four glass levels keep their pitch.
    for (let row = 0; row < 4; row++) {
      const h = base + 3.51 * row;
      band(glass, [[h, -.095], [h + 3.51, -.095]], row + 2);
      band(frame, [[h + .034, -.095], [h + .034, .019], [h + .112, .019], [h + .112, -.095]]);
      band(frame, [[h + .794, -.095], [h + .794, -.019], [h + .85, -.019], [h + .85, -.095]]);
      band(frame, [[h + 3.009, -.074], [h + 3.052, -.074]]);
    }
    for (let i = 0; i < sides.length; i++) {
      const { w, at } = sides[i], count = 5 * bays[i];
      for (let j = 1; j < count; j++) {
        const x = w * (j / count - .5);
        const pier = j % 5 === 0 && (i === 5 || i === 0);
        solid(frame, at, [x, 16.22, -.002], [.068, 14.04, .208]);
        if (pier) {
          solid(stone, at, [x, 16.355, .125], [.515, 14.31, .334]);
          for (let k = 0; k < 4; k++) {
            const y = 9.356 + k * 3.51;
            solid(bronze, at, [x, y + 1.716, .296], [.076, 3.44, .023]);
          }
        }
      }
      if (count) {
        for (const u of [-w / 2 + (i === 2 ? .092 : .08), w / 2 - (i === 4 ? .092 : .08)]) {
          solid(frame, at, [u, 16.22, -.01], [.16, 14.04, .25]);
        }
      }
    }
    band(frame, [[23.24, -.095], [23.24, .09], [23.604, .09], [23.604, -.426], [deck, -.426]]);
    band(cap, [[23.604, -.467], [roof, -.467], [roof, .164], [23.604, .164]]);
    plate(frame, deck, -.426);

    const yaw = Math.atan2(plan[1][1] - plan[0][1], plan[1][0] - plan[0][0]);
    const top = localFace(...plan[0], yaw);
    // The pale rectangle spans about 34 x 18 m. Its seams are visible in
    // the aerial, but its construction and exact roof levels are unknown.
    solid(dark, top, [23.48, deck + .208, 22.37], [34.91, .457, 18.84]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const x = 23.48 + (i - 2.5) * 5.765, z = 22.37 + (j - 1) * 6.144;
      solid(cap, top, [x, deck + .526, z], [5.683, .209, 6.067]);
      for (let k = -2; k <= 2; k++) solid(cap, top, [x + k * 1.123, deck + .643, z], [.043, .043, 5.975]);
    }
    // Roof garden and the long screened strip along the forecourt.
    solid(stone, top, [26.2, deck + .14, 34.5], [39.8, .339, 4.28]);
    solid(hedge, top, [26.2, deck + .319, 34.5], [39.44, .052, 3.92]);
    for (let i = 0; i < 36; i++) {
      const h = .31 + .071 * Math.sin(i * 2.18);
      solid(hedge, top, [7.09 + i * 1.09, deck + .329 + h / 2, 33.16], [1.064, h, .917]);
    }
    solid(dark, top, [30.5, deck + .285, 45.65], [46.22, .596, 5.432]);
    for (let j = 0; j < 28; j++) {
      solid(frame, top, [30.5, deck + .603, 43.08 + j * .19], [46.12, .075, .066]);
    }
    for (let i = 0; i < 12; i++) {
      solid(cap, top, [7.49 + i * 4.184, deck + .643, 45.65], [.105, .098, 5.433]);
    }
    function plant(x: number, z: number, width: number) {
      solid(dark, top, [x, deck + .59, z], [width, 1.21, 3.8]);
      solid(cap, top, [x, deck + 1.219, z], [width + .138, .11, 3.97]);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          solid(frame, top, [x, deck + .167 + j * .137, z + side * 1.924], [width - .152, .06, .102]);
        }
        for (const end of [-1, 1]) {
          solid(cap, top, [x + end * (width / 2 - .073), deck + .58, z + side * 1.917], [.113, 1.175, .149]);
        }
      }
    }
    for (const x of [11.92, 23.45, 34.98]) plant(x, 8.57, 10.91);
    for (const z of [18.76, 25.18, 31.6]) plant(3.29, z, 3.85);
    for (const layer of [stone, bronze, frame, dark, cap, glass, foyer, light, hedge]) layer.flush();
    return group();
  },
};
