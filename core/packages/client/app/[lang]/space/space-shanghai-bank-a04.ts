import { CylinderGeometry, type Mesh } from 'three';
import type { Vec3 } from './space-state';
import { block, front, length, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// CPIC, 400 Wusong Road. OSM way/1377218201 is the larger building
// in parcel 661678410. Leave the separate block on Emei Road in place.
// https://m.cpic.com.cn/c/2021-05-31/1740868.shtml
// The Esri oblique shows the oval stack, horizontal white strips, roof
// enclosure and plant wells. The outline below is the ground survey.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214187/439068
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214187/439069
// https://100loujia.com/single-property_9700.html lists 21 levels.
// The 3 + 18 split, heights, lobby and mechanical details are inferred.
const threshold = .184, spring = 12.56, floors = 18, pitch = 3.58;
const roof = spring + floors * pitch;
const count = 48;

export const bankA04: ShanghaiSite = {
  key: 'bankA04',
  ways: [1377218201],
  build(lots, material) {
    const { g, outline, finish, group } = block('Wusong Road CPIC Tower', [-1330, 68], lots, material);
    const survey = outline(1377218201);
    if (survey.length !== 16 || Math.abs(length(survey[0], survey[1]) - 46.33) > .3) {
      throw Error('Review the Wusong Road frontage of CPIC Tower');
    }
    // The western frontage defines the long axis of the ellipse.
    const angle = Math.atan2(survey[1][0] - survey[0][0], survey[1][1] - survey[0][1]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const lot: Plan = survey.map(([x, z]) => [c * x - s * z, c * z + s * x]);
    const stone = new Members(g, exteriorFinish(finish('podium granite', 0xb2a596, .085, .55, .071), 'cladding'));
    const white = new Members(g, exteriorFinish(finish('porcelain spandrels', 0xd9dcd5, .265, .35, .109), 'aluminium'));
    const frame = new Members(g, finish('satin metal', 0x98a5a7, .59, .31, .083));
    const dark = new Members(g, finish('graphite recesses', 0x202e37, .25, .52, .026));
    const office = new Members(g, curtain(finish('teal ribbon windows', 0x345c65, .472, .214, .004), 'laminate'));
    const shops = new Members(g, curtain(finish('podium glazing', 0x567883, .363, .22, .006), 'entrance'));
    const clear = new Members(g, regentGlass(finish('vestibule doors', 0xa2c3c8, .22, .145, .002)));
    const light = new Members(g, finish('recessed lights', 0xffdfa9, .055, .405, 1.74));
    const plant = new Members(g, exteriorFinish(finish('plant screens', 0x677578, .37, .51, .043), 'louvre'));
    const box = (batch: Members, at: Vec3, size: Vec3) => g.box(size, at, batch.material);

    function entry(f: Face) {
      const fit = (batch: Members, at: Vec3, size: Vec3) => panel(g, f, size, at, batch.material);
      // Set the transparent doors inside the opening. A lit lobby with
      // returns, back wall and counter closes the view into the plinth.
      fit(stone, [0, 2.47, -5.71], [11.23, 4.64, .29]);
      fit(white, [0, 4.657, -2.86], [11.45, .24, 5.85]);
      fit(dark, [0, 2.59, -5.49], [7.48, 2.86, .21]);
      fit(frame, [0, .69, -3.91], [4.23, 1.03, .794]);
      fit(white, [0, 1.205, -3.91], [4.38, .085, .907]);
      fit(light, [0, .368, -3.507], [4.1, .045, .039]);
      for (const side of [-1, 1]) {
        fit(stone, [5.56 * side, 2.43, -2.69], [.38, 4.6, 6.03]);
        fit(white, [5.53 * side, 2.43, .313], [.62, 4.59, .243]);
        fit(light, [5.255 * side, 2.44, .437], [.049, 4.15, .025]);
        for (const d of [-1.67, -3.33, -4.96]) {
          fit(light, [2.53 * side, 4.536, d], [3.35, .065, .115]);
        }
      }
      const glassZ = -.873;
      clear.quad(f(-5.41, threshold, glassZ), f(5.41, threshold, glassZ),
        f(5.41, 4.59, glassZ), f(-5.41, 4.59, glassZ));
      for (let i = -4; i <= 4; i++) {
        fit(frame, [1.34 * i, 2.363, glassZ], [i % 2 ? .082 : .145, 4.363, .152]);
      }
      for (const y of [.26, 3.32, 4.462]) fit(frame, [0, y, glassZ + .047], [10.85, .157, .147]);
      for (const side of [-1, 1]) {
        // Knee rails on the fixed sidelights leave the two door pairs clear.
        fit(frame, [side * 4.02, 1.087, glassZ + .03], [2.624, .079, .129]);
        fit(dark, [side * 4.02, .346, glassZ + .029], [2.624, .094, .093]);
        fit(frame, [side * 5.351, .171, .798], [.052, .039, 1.167]);
      }
      for (const u of [-1.455, -1.225, 1.225, 1.455]) {
        frame.strut(f(u, 1.05, -.616), f(u, 2.124, -.616), .039, 8);
        for (const y of [1.13, 2.044]) frame.strut(f(u, y, -.899), f(u, y, -.608), .033, 6);
      }
      fit(stone, [0, -.17, .714], [11.37, .673, 1.462]);
      fit(dark, [0, -.224, 1.644], [11.62, .542, .428]);
      fit(stone, [0, -.299, 2.043], [11.86, .407, .433]);
      for (const [d, h] of [[1.373, .166], [1.795, .047], [2.194, -.095]]) {
        fit(frame, [0, h, d], [11.172, .014, .031]);
      }
      // A cantilever over the short stair, with a folded edge and
      // narrow parallel light pockets on its underside.
      fit(dark, [0, 4.287, 1.466], [12.53, .296, 3.49]);
      fit(white, [0, 4.358, 3.211], [12.59, .308, .182]);
      fit(frame, [0, 4.176, 3.234], [12.51, .072, .119]);
      for (const side of [-1, 1]) {
        fit(white, [6.245 * side, 4.36, 1.489], [.159, .298, 3.396]);
        frame.strut(f(5.13 * side, 4.393, 3.05), f(5.13 * side, 5.359, -.05), .098, 8);
      }
      for (let i = -5; i <= 5; i++) {
        fit(frame, [i * 1.082, 4.133, 1.694], [.089, .079, 2.824]);
        fit(light, [i * 1.082, 4.091, 1.694], [.056, .017, 2.783]);
      }
    }

    // Retain every surveyed chord around the south bow, and both long
    // diagonal edges of the low wing between Maolin and Emei roads.
    g.extrude({ points: lot }, -.536, threshold + .536, stone.material);
    g.extrude({ points: lot }, spring - .322, .335, plant.material);
    for (let i = 0; i < lot.length; i++) {
      const a = lot[i], b = lot[(i + 1) % lot.length];
      const w = length(a, b), f = front(b, a);
      const bays = Math.max(2, Math.round(w / 2.84));
      const fit = (batch: Members, at: Vec3, size: Vec3) => panel(g, f, size, at, batch.material);
      const panes = (left: number, right: number, bottom: number, top: number, row: number, n: number) => {
        const glass = row ? office : shops;
        const u = 48 * i + (left > 0 ? 18 : 0);
        glass.quad(f(right, bottom), f(right, top), f(left, top), f(left, bottom), u, row, u + 2 * n, row + 1);
        // Single lengths continue through the spandrels wherever the
        // lower frontage and the upper two floors share their glazing grid.
        if (row > 0 && (i !== 0 || row !== 1)) return;
        const stop = i === 0 && row === 0 ? top : spring;
        for (let j = 0; j < n; j++) {
          const x = left + (right - left) * (j + .5) / n;
          frame.strut(f(x, bottom, .017), f(x, stop, .017), .062, 4, .078);
        }
      };
      const rows = [threshold - .044, 4.81, 8.62, spring];
      for (let j = 0; j < 3; j++) {
        const lo = rows[j], hi = rows[j + 1];
        if (!i && !j) {
          const n = Math.round((w / 2 - 5.6) / 2.82);
          panes(-w / 2, -5.53, lo, hi, 0, n);
          panes(5.53, w / 2, lo, hi, 0, n);
          for (const side of [-1, 1]) {
            fit(stone, [side * (w / 2 + 5.53) / 2, .462, .052], [w / 2 - 5.53, .622, .31]);
            for (let k = 1; k < n; k++) {
              const x = side * (5.53 + k * (w / 2 - 5.53) / n);
              fit(stone, [x, 2.471, .071], [.339, 4.73, .406]);
            }
          }
          entry(f);
        } else {
          panes(-w / 2, w / 2, lo, hi, j, bays);
          for (let k = 1; k < bays; k++) {
            const x = w * (k / bays - .5);
            if (!j) fit(stone, [x, 2.47, .064], [.337, 4.715, .411]);
            else if (j === 1) dark.strut(f(x, lo, .041), f(x, spring, .041), .117, 4, .149);
          }
          if (!j) fit(stone, [0, .461, .052], [w, .627, .317]);
        }
        fit(j === 1 ? white : stone, [0, hi - .263, .036], [w, .654, .389]);
        fit(frame, [0, hi - .507, .232], [w - .036, .083, .147]);
        if (j === 1) fit(dark, [0, hi - .604, .081], [w - .097, .095, .217]);
      }
      fit(stone, [-w / 2, 6.34, .019], [.436, 12.391, .482]);
      fit(white, [0, spring + .132, .084], [w, .334, .432]);
    }

    // Generate the glass and the returns from the same angles. The
    // continuous floor bands project in front of the recessed mullions.
    const oval = (i: number, d: number): Point => {
      const t = i * 2 * Math.PI / count;
      return [-1.1 + (16.04 + d) * Math.cos(t), -1.31 + (24.57 + d) * Math.sin(t)];
    };
    const at = (i: number, y: number, d = 0): Vec3 => {
      const [x, z] = oval(i, d);
      return [x, y, z];
    };
    const ring = (d: number): Plan => Array.from({ length: count }, (_, i) => oval(i, d));
    const fold: Point[] = [[-.058, -.483], [.334, -.444], [.431, -.377], [.431, .343], [-.065, .403]];
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      office.quad(at(i, spring), at(i, roof), at(next, roof), at(next, spring),
        i * 2, 4, i * 2 + 2, 4 + floors);
      dark.strut(at(i, spring, .017), at(i, roof, .017), .109, 4, .108);
      // Seat the centre frame on the glass chord inside the ellipse.
      const a = oval(i, .013), b = oval(next, .013);
      const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      frame.strut([x, spring, z], [x, roof, z], .064);
      for (let j = 1; j <= floors; j++) {
        const y = spring + j * pitch;
        for (let k = 1; k < fold.length; k++) {
          const [d0, h0] = fold[k - 1], [d1, h1] = fold[k];
          const member = k === 1 ? dark : k === 2 ? frame : white;
          member.quad(at(i, y + h0, d0), at(i, y + h1, d1), at(next, y + h1, d1), at(next, y + h0, d0));
        }
      }
    }
    g.extrude({ points: ring(.156) }, roof - .169, .395, plant.material);
    g.extrude({ points: ring(.211), holes: [ring(-.42)] }, roof + .182, .83, white.material);
    // Long low enclosure, three east mechanical bays and the smaller
    // bank of vents at the southern end of the oval roof.
    box(stone, [-2.54, roof + 1.71, -.82], [10.63, 3.11, 26.11]);
    box(white, [-2.54, roof + 3.284, -.82], [10.98, .236, 26.47]);
    for (const z of [-11.975, -4.545, 2.885, 10.315]) {
      box(white, [6.424, roof + 1.592, z], [7.41, 2.819, .218]);
    }
    box(white, [10.124, roof + 1.526, -.83], [.203, 2.698, 22.43]);
    for (const x of [-9.235, -5.225, -1.215, 2.795, 6.805]) {
      box(white, [x, roof + 1.319, 15.189], [.176, 2.298, 5.5]);
    }
    for (const z of [-8.26, -.83, 6.6]) {
      box(dark, [6.49, roof + .422, z], [6.61, .53, 7.02]);
      box(plant, [6.49, roof + 1.549, z], [6.14, 1.912, 6.7]);
      for (const side of [-1, 1]) {
        const h = z + side * 1.517;
        g.add(new CylinderGeometry(1.299, 1.354, .23, 16), dark.material, [6.49, roof + 2.557, h]);
        for (let k = 0; k < 3; k++) {
          const t = k * Math.PI / 3, dx = 1.26 * Math.cos(t), dz = 1.26 * Math.sin(t);
          frame.strut([6.49 - dx, roof + 2.677, h - dz], [6.49 + dx, roof + 2.677, h + dz], .061);
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -7.23 + i * 4.01;
      box(plant, [x, roof + 1.078, 15.22], [3.5, 1.83, 3.72]);
      box(frame, [x, roof + 2.009, 15.22], [3.74, .129, 3.91]);
    }
    // Low service enclosure and a pair of roof vents along Maolin Road.
    // Use the actual edge of the diagonal annex for their common axis.
    const wing = front(lot[0], lot[15]);
    const service = (batch: Members, at: Vec3, size: Vec3) => panel(g, wing, size, at, batch.material);
    service(stone, [-13.1, spring + 1.328, -10.28], [11.12, 2.72, 8.57]);
    service(frame, [-13.1, spring + 2.716, -10.28], [11.52, .18, 8.88]);
    service(plant, [-13.1, spring + 1.39, -5.977], [9.76, 1.91, .154]);
    for (const x of [-22.31, -27.59]) {
      service(dark, [x, spring + .172, -9.61], [4.17, .433, 5.18]);
      service(plant, [x, spring + 1.03, -9.61], [3.88, 1.483, 4.81]);
      for (let i = 0; i < 7; i++) {
        service(frame, [x, spring + 1.811, -11.59 + i * .66], [3.72, .153, .243]);
      }
    }
    for (const batch of [stone, white, frame, dark, office, shops, clear, light, plant]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(angle);
    return result;
  },
};
