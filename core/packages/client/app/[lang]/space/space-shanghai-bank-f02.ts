import type { Mesh } from 'three';
import { block, front, panel, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// ECNU Qiantan School, teaching block only. The sports hall across the
// passage and the detached kindergarten are outside way/862246773.
// Plans L1, L4, L5, roof and photographs by Chen Hao and CreatAR Images:
// https://www.archcollege.com/48886.html
// https://www.archiposition.com/items/567a2d82e2
// https://www.openstreetmap.org/way/862246773
const way = 862246773;
const grade = .21, second = 4.71, pitch = 4.05;
const lowerRoof = second + 3 * pitch, upperRoof = lowerRoof + pitch;
const floor = (level: number) => level ? second + (level - 1) * pitch : grade;

// Coordinates follow the architect's drawing: +x from track to main gate,
// +z from junior high to primary. The east tip is clipped by Gaoqing West Rd.
const north: Plan = [
  [15.2, 0], [74.08, 0], [90.18, 22.34], [89.89, 40.91],
  [76.1, 40.91], [76.1, 27], [66.45, 13.45], [15.2, 13.45],
];
const south: Plan = [
  [76.1, 68.34], [90.54, 68.34], [90.14, 92.15], [92.75, 92.14],
  [92.84, 105.76], [15.2, 105.76], [15.2, 92.15], [76.1, 92.15],
];
const teaching: Plan = [
  [15.2, 40.91], [105.17, 40.91], [110.1, 48.02], [110.39, 67.9],
  [90.54, 68.34], [76.1, 68.34], [76.1, 71.45], [15.2, 71.45],
];

export const bankF02: ShanghaiSite = {
  key: 'bankF02', ways: [way],
  build(lots, material) {
    const anchor = lots.get('way/' + way)!.points[10];
    const { g, outline, finish, group } = block('Qiantan School teaching courts', anchor, lots, material);
    const ring = outline(way);
    const yaw = Math.atan2(-ring[11][1], ring[11][0]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const base: Plan = ring.map(([x, z]) => [x * c - z * s, x * s + z * c]);
    const white = finish('White render', 0xe7e6de, .05, .69, .025);
    const silver = exteriorFinish(finish('Aluminium fins', 0xb8c1c4, .54, .34, .033), 'aluminium');
    const bronze = finish('Copper screens', 0xaf7452, .59, .36, .046);
    const dark = finish('Window reveals', 0x35434b, .41, .41, .021);
    const paving = exteriorFinish(finish('Walkway tiles', 0xa49f94, .05, .75, .032), 'terrace');
    const sedum = finish('Planted roof', 0x758054, .016, .96, .013);
    const terra = finish('Clay steps', 0xbb674a, .04, .72, .078);
    const light = finish('Warm downlights', 0xffdfaa, .05, .31, 2.6);
    const glazing = curtain(finish('Classroom glazing', 0x537281, .29, .22, .003), 'crease');
    const glass = new Members(g, glazing), frame = new Members(g, dark);
    const shades = new Members(g, bronze), fins = new Members(g, silver);
    const luminaires = new Members(g, light);
    type Finish = typeof white;
    const slab = (plan: Plan, bottom: number, top: number, m: Finish) =>
      g.extrude({ points: plan }, bottom, top - bottom, m);
    const rect = (x: number, z: number, w: number, d: number, low: number, high: number, m: Finish) =>
      g.box([w, high - low, d], [x + w / 2, (low + high) / 2, z + d / 2], m);

    // One UV unit per pane and floor. Carry a different room index on
    // each elevation so the night shader does not mirror opposite wings.
    function sheet(batch: Members, f: Face, x: number, y: number, w: number, h: number,
      out: number, panes = 1, row = 0, start = 0) {
      const l = x - w / 2, r = x + w / 2;
      batch.quad(f(r, y, out), f(r, y + h, out), f(l, y + h, out), f(l, y, out),
        start + panes, row, start, row + 1);
    }
    function blade(batch: Members, f: Face, u: number, bottom: number, top: number,
      back: number, tip: number, width: number) {
      const l = u - width / 2, r = u + width / 2;
      sheet(batch, f, u, bottom, width, top - bottom, tip);
      batch.quad(f(l, bottom, tip), f(l, top, tip), f(l, top, back), f(l, bottom, back));
      batch.quad(f(r, bottom, back), f(r, top, back), f(r, top, tip), f(r, bottom, tip));
    }
    function rail(a: Point, b: Point, y: number, height: number, width: number, m: Finish) {
      panel(g, front(a, b), [Math.hypot(b[0] - a[0], b[1] - a[1]), height, width], [0, y, 0], m);
    }

    // The two outdoor courts stop at paving level. Keep the covered
    // passages open beneath the library and the east entrance.
    slab(base, -.46, grade, paving);
    slab(north, grade, upperRoof, white);
    slab(south, grade, lowerRoof, white);
    slab(teaching, second, upperRoof, white);
    slab([...teaching.slice(0, 3), [110.2, 58.6], [90.54, 58.6], ...teaching.slice(4)], grade, second, white);

    function classrooms(a: Point, b: Point, levels: number, seed: number, screened = false, skip = 0) {
      const f = front(a, b), span = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(span / (screened ? 10.3 : 8.65)));
      const bay = (span - .9) / n;
      for (let level = skip; level < levels; level++) {
        const sill = floor(level) + (screened ? .88 : .98);
        const h = floor(level + 1) - sill - (screened ? .32 : .54);
        for (let j = 0; j < n; j++) {
          const u = (j + .5 - n / 2) * bay;
          const w = bay - (screened ? .45 : 1.05);
          const panes = Math.max(2, Math.round(w / 1.14));
          sheet(frame, f, u, sill - .07, w + .15, h + .14, .024);
          sheet(glass, f, u, sill, w, h, .047, panes, level, seed + j * 10);
          sheet(fins, f, u, sill + h * .74, w, .069, .076);
          if (!screened) {
            panel(g, f, [w + .19, .122, .39], [u, sill - .12, .17], silver);
            blade(fins, f, u + w * .18, sill, sill + h, .055, .22, .085);
          }
        }
      }
      if (screened) {
        const count = Math.round(span / .97);
        for (let j = 0; j < count; j++) {
          const u = ((j + .5) / count - .5) * span;
          blade(shades, f, u, second + .04, upperRoof + .73, .09, j % 8 === 0 ? .86 : .54, .087);
        }
        panel(g, f, [span, .22, 1.02], [0, upperRoof + .78, .37], bronze);
        panel(g, f, [span, .17, .93], [0, second, .39], bronze);
      }
    }
    // Classrooms look into both courts. The southern galleries alternate
    // projecting solid balustrades instead of a continuous ribbon.
    for (const i of [0, 1, 2, 4, 5, 6]) classrooms(north[i], north[i + 1], 5, 100 * i);
    for (const i of [1, 3, 4, 6, 7]) classrooms(south[i], south[(i + 1) % south.length], 4, 800 + 100 * i);
    classrooms(teaching[0], [76.1, 40.91], 5, 1800, true);
    classrooms([89.89, 40.91], teaching[1], 5, 1900, true);
    classrooms(teaching[1], teaching[2], 5, 2000, true);
    classrooms(teaching[2], teaching[3], 5, 2100, true, 1);
    classrooms(teaching[3], teaching[4], 5, 2200, true, 1);
    classrooms(teaching[6], teaching[7], 5, 2300, true);
    const gallery = front(south[4], south[5]);
    for (let level = 1; level < 4; level++) {
      for (let j = 0; j < 5; j++) {
        const u = (j - 2) * 14.98 + (level % 2 ? -2.35 : 2.35);
        panel(g, gallery, [6.7, 1.38, 1.63], [u, floor(level) + .39, .74], white);
        panel(g, gallery, [6.85, .12, 1.74], [u, floor(level) + 1.1, .79], silver);
      }
    }

    // Two projecting white frames on either side of the glazed stair.
    // The north reading room sits a storey higher than the primary wing.
    function readingRoom(z: number, end: number, roof: number, seed: number) {
      const bottom = roof - 8.98, span = end - z;
      const west = front([1.74, end], [1.74, z]);
      rect(1.74, z, 13.46, span, bottom, roof, white);
      for (const y of [bottom, roof - .73]) rect(.12, z, 1.62, span, y, y + .73, white);
      for (const at of [z, end - .81]) rect(.12, at, 1.62, .81, bottom + .73, roof - .73, white);
      const n = Math.round((span - 1.62) / 1.18), bay = (span - 1.62) / n;
      const mid = (bottom + roof) / 2;
      for (let i = 0; i < n; i++) {
        const u = (i + .5 - n / 2) * bay, joint = mid + ((i % 15) < 7 ? -.27 : .24);
        const edge = i < 3 || i >= n - 3;
        const recess = edge ? .06 : i % 14 < 7 ? .48 : .28;
        sheet(glass, west, u, bottom + .73, bay, joint - .54 - bottom - .73, recess, 1, 3, seed + i);
        sheet(glass, west, u, joint + .54, bay, roof - .73 - joint - .54, recess, 1, 4, seed + i);
        sheet(fins, west, u, joint - .54, bay, 1.08, recess + .016);
        for (const y of [joint - 1.02, roof - 1.49]) sheet(fins, west, u, y, bay, .063, recess + .048);
        blade(fins, west, u - bay / 2, bottom + .73, roof - .73, 0, edge ? .19 : .89, .105);
      }
      blade(fins, west, span / 2 - .81, bottom + .73, roof - .73, 0, .19, .105);
      const inner = front([15.2, z], [15.2, end]);
      for (const y of [bottom + .81, bottom + 4.88]) {
        sheet(glass, inner, 0, y, span - 1.8, 2.66, .035, n, Math.round(y / 4), seed + 60);
        panel(g, inner, [span - 1.48, .19, .52], [0, y - .084, .19], silver);
      }
      for (let i = 0; i < 5; i++) {
        const u = z + 2.7 + i * (span - 5.4) / 4;
        g.beam([5.5, grade, u], [2.42, bottom + .16, u], 1.04, white, 1.31);
      }
      for (let i = 0; i < n; i += 2) {
        const u = z + 1.55 + i * bay;
        for (const x of [3.84, 7.7]) {
          const y = bottom - .024;
          luminaires.quad([x, y, u], [x + .24, y, u], [x + .24, y, u + .24], [x, y, u + .24]);
        }
      }
      rect(3.05, z + .3, 10.85, span - .6, roof, roof + .08, roof === upperRoof ? paving : sedum);
      rect(1.74, z, 13.46, .27, bottom - .31, bottom, white);
      rect(1.74, end - .27, 13.46, .27, bottom - .31, bottom, white);
      rect(1.74, z, .15, span, bottom - .075, bottom, silver);
      rect(.09, z, .16, span, roof, roof + .115, silver);
      // Narrow openings in the solid end returns, well behind the face
      // of the projecting frame.
      const endFace = z === 0 ? front([1.74, z], [15.2, z]) : front([15.2, end], [1.74, end]);
      for (const y of [bottom + 1.32, bottom + 5.49]) {
        sheet(frame, endFace, .15, y, 6.29, .69, .039);
        sheet(glass, endFace, .15, y + .05, 6.19, .59, .081, 6, Math.floor(y / 4), seed + 91);
      }
      for (const side of [1.75, 15.09]) rect(side, z, .13, span, roof, roof + .58, white);
      for (const edge of [z, end - .15]) rect(1.88, edge, 13.21, .15, roof, roof + .58, white);
    }
    readingRoom(0, 52, upperRoof, 2500);
    readingRoom(61.8, 105.76, lowerRoof, 2700);
    const bridge = front([2.1, 61.8], [2.1, 52]);
    rect(2.1, 52, 13.1, 9.8, 8.17, 16.84, white);
    for (let row = 0; row < 2; row++) {
      sheet(glass, bridge, 0, 8.39 + row * 4.05, 9.8, 3.83, .055, 9, row, 2800);
    }
    g.beam([1.81, 12.17, 52], [1.81, 8.12, 61.8], .52, white, .71);
    for (let i = 0; i < 8; i++) blade(fins, bridge, (i - 3.5) * 1.09, 8.39, 16.49, .06, .19, .081);
    const clerestory = front([15.2, 71.45], [15.2, 52]);
    sheet(glass, clerestory, 0, lowerRoof + .68, 19.18, 2.86, .056, 17, 4, 2860);
    for (let i = -8; i <= 8; i++) blade(shades, clerestory, i * 1.13, lowerRoof + .44, upperRoof + .74, .03, .46, .084);
    panel(g, clerestory, [19.45, .22, .83], [0, upperRoof + .78, .28], bronze);
    panel(g, clerestory, [19.45, .22, .83], [0, lowerRoof + .44, .28], white);

    // The track-side stand has open passages under its stepped deck.
    // Equipment rooms alternate with the through bays below the top walk.
    for (const [z, end] of [[0, 23.1], [41, 71.45], [92.15, 105.76]]) {
      rect(.56, z, 14.64, end - z, grade, 2.97, white);
      rect(8.7, z, 6.5, end - z, 2.97, z === 0 ? upperRoof - 8.98 : lowerRoof - 8.98, white);
      const f = front([.56, end], [.56, z]);
      sheet(glass, f, 0, 1.75, end - z - 3, .72, .04, Math.round(end - z), 0, 2900 + z);
      const back = front([8.7, end], [8.7, z]);
      sheet(glass, back, 0, second + .12, end - z - 1.46, 2.54, .04, Math.round(end - z), 1, 2900 + z);
      for (let i = 0; i < 6; i++) sheet(frame, f, 0, .51 + i * .097, 2.2, .052, .037);
    }
    for (const [z, end] of [[0, 41], [41, 71.45], [71.45, 105.76]]) {
      rect(.56, z, 14.64, end - z, 2.97, 3.33, white);
      for (let i = 0; i < 6; i++) {
        rect(1.02 + i * .76, z, .76, end - z, 3.33, 3.56 + i * .23, terra);
      }
      rect(5.58, z, 3.12, end - z, 3.33, second, terra);
      for (const y of [3.43, 4.43]) rect(.58, z, .121, end - z, y, y + .084, bronze);
      const guard = front([.64, end], [.64, z]);
      const n = Math.floor((end - z) / .254);
      for (let j = 0; j < n; j++) {
        sheet(shades, guard, ((j + .5) / n - .5) * (end - z), 3.33, .097, 1.13, .086);
      }
    }
    for (const z of [0, 22.8, 40.6, 71.18, 91.9, 105.35]) {
      rect(.5, z, 5.61, .38, 3.33, 4.73, white);
    }
    // Both portals to the track remain clear at grade. Behind the
    // spectator steps a level walkway crosses the two openings.
    for (const [z, end] of [[23.1, 41], [71.45, 92.15]]) {
      rect(8.7, z, 6.5, end - z, 3.33, second, terra);
      rect(14.96, z, .24, end - z, second, second + .39, white);
      const guard = front([15.2, z], [15.2, end]);
      for (const y of [second + .44, second + 1.16]) {
        panel(g, guard, [end - z, .075, .112], [0, y, -.1], dark);
      }
      const n = Math.ceil((end - z) / 1.12);
      for (let j = 0; j < n; j++) blade(frame, guard, (end - z) * ((j + .5) / n - .5), second + .39, second + 1.16, -.13, -.064, .061);
      for (const x of [2.48, 8.74, 13.73]) {
        for (const u of [z + 2.43, end - 2.43]) rect(x, u, .14, 1.84, 2.88, 2.97, light);
      }
      for (const u of [z + .54, end - .58]) {
        rect(10.56, u, 1.31, .87, grade, 2.97, white);
      }
    }

    // Recessed main entrance below the long copper classroom volume.
    const doors = front([110.2, 58.6], [90.54, 58.6]);
    sheet(glass, doors, 0, grade + .045, 19.53, 4.29, .042, 16, 0, 3070);
    for (let i = 0; i <= 16; i++) blade(fins, doors, (i - 8) * 1.22, grade, second, .05, .24, .089);
    for (const u of [-7.31, -2.44, 2.44, 7.31]) {
      for (const dx of [-.16, .16]) {
        panel(g, doors, [.055, .93, .11], [u + dx, 1.5, .33], bronze);
        for (const y of [1.11, 1.89]) panel(g, doors, [.055, .055, .295], [u + dx, y, .166], bronze);
      }
    }
    panel(g, doors, [19.65, .18, .38], [0, 3.19, .185], silver);
    panel(g, doors, [19.65, .2, .19], [0, grade + .115, .095], silver);
    panel(g, doors, [19.65, .11, 8.7], [0, second - .064, 4.36], terra);
    for (const u of [-8.95, 8.95]) panel(g, doors, [.68, 4.5, .68], [u, 2.46, 7.41], white);
    for (const v of [1.1, 4.3, 7.5]) panel(g, doors, [16.8, .064, .112], [0, second - .15, v], light);
    for (let i = 0; i < 2; i++) panel(g, doors, [19.42, .19, .5], [0, .088 - i * .095, 9.79 + i * .5], paving);
    const returnWall = front([110.1, 48.02], [110.2, 58.6]);
    sheet(glass, returnWall, 0, grade + .58, 9.11, 3.18, .055, 8, 0, 3100);
    for (let i = -4; i <= 4; i++) blade(fins, returnWall, i * 1.14, grade + .58, 3.97, .028, .19, .07);
    for (const y of [.74, 3.99]) panel(g, returnWall, [9.32, .12, .39], [0, y, .14], silver);

    // The junior court has a chamfer at its northeast corner. Leave both
    // gardens open to the sky, with seat walls around the planted beds.
    for (const [x, z, w, d] of [[22, 21, 15, 11], [60, 24, 10, 9], [26, 76, 11, 10], [48, 75, 20, 9]]) {
      const bed: Plan = [[x, z + 2], [x + w * .45, z], [x + w, z + 2.2],
        [x + w - 1.4, z + d - 2], [x + w * .3, z + d], [x + .75, z + d - 2.4]];
      slab(bed, grade, grade + .37, sedum);
      sides(bed, (a, b, i) => rail(a, b, grade + .21, .42, .41, i % 3 === 0 ? terra : white));
    }

    // The green lower roof wraps the south court. The taller central
    // roof carries a long clerestory, two stair heads and service tracks.
    slab(south, lowerRoof, lowerRoof + .085, sedum);
    slab(north, upperRoof, upperRoof + .085, paving);
    slab(teaching, upperRoof, upperRoof + .085, sedum);
    for (const [plan, roof] of [[north, upperRoof], [south, lowerRoof], [teaching, upperRoof]] as const) {
      sides(plan, (a, b) => rail(a, b, roof + .34, .68, .26, white));
    }
    // Narrow maintenance paths step around the roof gardens, with air
    // handling units tucked along the track side of the primary roof.
    for (const [x, z, w, d] of [[7.3, 63.48, 1.18, 36], [8.48, 98.3, 72.44, 1.18], [80.92, 69.98, 1.18, 29.5]]) {
      rect(x, z, w, d, lowerRoof + .08, lowerRoof + .16, paving);
    }
    for (const [x, z, w, d] of [[26.1, 60.22, 1.23, 7.32], [27.33, 66.31, 26.5, 1.23],
      [52.6, 63.34, 1.23, 2.97], [52.6, 62.11, 14.4, 1.23], [65.77, 63.34, 1.23, 2.97],
      [65.77, 66.31, 25.85, 1.23], [90.39, 60.22, 1.23, 6.09]]) {
      rect(x, z, w, d, upperRoof + .085, upperRoof + .14, paving);
    }
    for (const z of [66.55, 74.82, 83.1, 91.35]) {
      rect(3.68, z, 2.54, 3.91, lowerRoof + .08, lowerRoof + .26, paving);
      rect(3.94, z + .36, 1.93, 3.18, lowerRoof + .26, lowerRoof + 1.33, silver);
      for (let i = 0; i < 7; i++) rect(4.07, z + .51 + i * .43, 1.67, .18, lowerRoof + 1.33, lowerRoof + 1.37, dark);
    }
    rect(16.6, 54, 91.5, 5.82, upperRoof + .085, upperRoof + .14, paving);
    rect(35.8, 54.37, 31.56, 4.81, upperRoof + .14, upperRoof + 2.36, dark);
    for (const z of [54.37, 59.18]) {
      const f = z < 56 ? front([35.8, z], [67.36, z]) : front([67.36, z], [35.8, z]);
      sheet(glass, f, 0, upperRoof + .3, 31.56, 1.98, .035, 24, 5, 3200 + Math.round(z));
      for (let j = 0; j <= 24; j++) blade(fins, f, (j - 12) * 1.315, upperRoof + .14, upperRoof + 2.36, .04, .16, .076);
    }
    rect(35.46, 54.02, 32.24, 5.52, upperRoof + 2.36, upperRoof + 2.58, white);
    for (const x of [19.12, 89.5]) {
      rect(x, 54.08, 9.48, 5.53, upperRoof + .14, upperRoof + 3.04, white);
      rect(x - .22, 53.86, 9.92, 5.97, upperRoof + 3.04, upperRoof + 3.24, silver);
      for (const z of [54.08, 59.61]) {
        const f = z < 56 ? front([x, z], [x + 9.48, z]) : front([x + 9.48, z], [x, z]);
        sheet(glass, f, 0, upperRoof + 1.25, 8.25, 1.14, .04, 7, 5, Math.round(x * 31));
      }
    }
    for (const x of [28.74, 73.7, 83.2]) {
      rect(x, 54.24, 5.81, 4.86, upperRoof + .14, upperRoof + .96, silver);
      for (let i = 0; i < 9; i++) rect(x + .23 + i * .62, 54.55, .29, 4.24, upperRoof + .96, upperRoof + 1.07, dark);
    }
    for (const batch of [glass, frame, shades, fins, luminaires]) batch.flush();
    const result = group();
    // Only the site translation survives the preview and worker paths.
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
