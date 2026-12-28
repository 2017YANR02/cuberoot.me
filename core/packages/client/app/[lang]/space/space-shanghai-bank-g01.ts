import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, type Face } from './space-shanghai-block';
import { axis, box, drum, pane, surface } from './space-shanghai-bund-cssc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';

// FEHORIZON Plaza, Houtan. The owner shows the two eight-bay wings, the
// cable-net atrium, its rear galleries and the paired four-bay roof houses.
// https://www.fehorizon.com/whhj.jhtml
// https://360panorama.fehorizon.com/  Overall A, atrium and roof garden
// https://www.hongxinjianfa.com/Uploads/File/20220706/220706111533984225.pdf#page=8
// The contractor gives 11 floors and 50 m above grade. Roof plant above
// that datum, recesses, the back elevation and the lighting are estimates.
const way = 862247017;
const pair = [-1, 1] as const;
const floor = .24, arcade = 8.82, parapet = 50;
const pitch = 4.28, sill = 9.94, paneHeight = 2.94, head = sill + 8 * pitch + paneHeight;

export const bankG01: ShanghaiSite = {
  key: 'bankG01', ways: [way],
  build(lots, material) {
    const { outline, finish, group, g } = block('FEHORIZON Plaza', [-3150, 8806], lots, material);
    // Order the two river corners by northing. The facade reads to the
    // southeast, with its positive depth towards the Huangpu.
    const plan = outline(way);
    const north = plan.reduce((p, q) => p[0] < q[0] ? p : q);
    const south = plan.reduce((p, q) => p[1] > q[1] ? p : q);
    const f = front(south, north), w = length(north, south);
    const depth = length(north, plan.reduce((p, q) => p[1] < q[1] ? p : q));
    const half = w / 2, wing = w * 8 / 22, opening = half - wing;
    const gallery = depth * .65;
    const stone = new Members(g, exteriorFinish(finish('Pale stone grid', 0xe7e5de, .045, .52, .127), 'cladding'));
    const granite = new Members(g, exteriorFinish(finish('Court paving', 0x979d9f, .055, .62, .066), 'court'));
    const dark = new Members(g, finish('Graphite window frames', 0x28343a, .48, .29, .041));
    const bronze = new Members(g, finish('Bronze portal and screens', 0x966641, .62, .33, .225));
    const office = new Members(g, curtain(finish('Blue green office IGUs', 0x45636b, .32, .19, .018), 'room'));
    const glass = new Members(g, architecturalGlass(finish('Cable net glass', 0x8ab6bc, .16, .15, .007)));
    const blind = new Members(g, heritageFinish(finish('Pearl roller shades', 0x829593, .07, .46, .45), 'display'));
    const warm = new Members(g, outlineLight(finish('Amber wall washers and coves', 0xffc576, .06, .33, 1.28)));
    const leaf = new Members(g, finish('Evergreen planting', 0x49673d, .01, .89, .061));

    // A continuous section through each pier and lintel gives every
    // opening four real reveals without closing off the interior court.
    function elevation(face: Face, span: number, bays: number, seed: number, inside = false) {
      const a = span / 2, step = span / bays, post = step * .303;
      const recess = inside ? .31 : .48, lobby = inside ? .66 : 3.24;
      pane(office, face, -a, a, arcade, head, -recess, seed, -.22, bays, 9.28);
      pane(office, face, -a, a, floor, arcade, -lobby, seed, 0, bays * 2, 2);
      surface(stone, face, -a, a, 0, -lobby, arcade);
      for (let i = 0; i <= bays; i++) {
        const x = -a + i * step, l = Math.max(-a, x - post / 2), r = Math.min(a, x + post / 2);
        pane(stone, face, l, r, arcade, parapet);
        stone.quad(face(l, arcade, 0), face(l, parapet, 0),
          face(l, parapet, -recess), face(l, arcade, -recess));
        stone.quad(face(r, arcade, -recess), face(r, parapet, -recess),
          face(r, parapet), face(r, arcade));
        box(stone, face, (l + r) / 2, (floor + arcade) / 2, -.61, r - l, arcade - floor, 1.22);
        pane(dark, face, l, r, floor, .56, .012);
        if (!inside) {
          // A second colonnade stands in front of the recessed lobby.
          // Narrow grazers sit behind the front faces of the stone piers.
          box(stone, face, (l + r) / 2, (floor + arcade) / 2, -2.64, (r - l) * .78, arcade - floor, .91);
          pane(warm, face, l + .1, r - .1, .64, arcade - .08, -2.15);
          pane(bronze, face, l + .09, r - .09, .56, .64, .025);
        }
        if (i === bays) break;
        const mid = x + step / 2, dx = (step - post) / 2;
        for (const sign of pair) {
          const u = mid + sign * dx * .64;
          pane(dark, face, u - .039, u + .039, arcade, head, -.133);
        }
        pane(dark, face, mid - .05, mid + .05, floor, arcade, .04 - lobby);
        pane(warm, face, mid - dx * .78, mid + dx * .78, arcade - .47, arcade - .29, .08 - lobby);
        if ((i + seed) % 3) pane(blind, face, mid - dx, mid + dx, 1.5, 6.9, .015 - lobby);
        for (let row = 0; row < 9; row++) {
          const y = sill + row * pitch;
          // Large offices share a shade position. A few desks and the
          // executive level remain dark even in the owner's night view.
          const room = Math.floor(i / 2) + row * 17 + seed;
          const v = Math.sin(room * 31.73 + row * 7.16) * 786.31;
          const value = v - Math.floor(v);
          const drop = row === 8 ? value * .76 : .4 + value * 1.73;
          if (value > .14) {
            pane(blind, face, mid - dx, mid + dx, y + paneHeight - drop, y + paneHeight, .05 - recess);
          }
          if (value < (row === 8 ? .37 : .74)) {
            const lightY = y + paneHeight - drop - .17;
            const fall = .22 + .47 * value;
            pane(warm, face, mid - dx * .86, mid + dx * .72, lightY - fall, lightY, .09 - recess);
            // Desks and side partitions are offset from the glass plane.
            if (row < 8 && i % 3) {
              const edge = mid + dx * (i % 2 ? -.66 : .12);
              pane(dark, face, edge, edge + .87, y + .2, y + .82, .12 - recess);
            }
          }
        }
      }
      for (let row = 0; row <= 9; row++) {
        const low = row ? sill + (row - 1) * pitch + paneHeight : arcade;
        const high = row === 9 ? parapet : sill + row * pitch;
        pane(stone, face, -a, a, low, high, .018);
        surface(stone, face, -a, a, .018, -recess, low);
        surface(stone, face, -a, a, -recess, .018, high);
        if (row === 9) break;
        for (const y of [high + .57, high + paneHeight - .58]) {
          pane(dark, face, -a, a, y - .048, y + .048, -.117);
        }
      }
      for (const y of [3.66, 4.88, 7.06]) pane(dark, face, -a, a, y, y + .127, .12 - lobby);
    }

    // The central rear block is seen through the full-height cable net.
    // Its gallery balustrades are set back behind the square stone piers.
    function bridges() {
      const rear = axis(f, 0, -gallery);
      const a = opening, step = 2 * a / 6;
      pane(office, rear, -a, a, floor, 49, -3.32, 88, 0, 12, 11);
      for (let i = 0; i <= 6; i++) {
        const x = (i - 3) * step;
        box(stone, rear, x, 24.62, -.52, .82, 48.76, 1.04);
      }
      for (let j = 0; j < 9; j++) {
        const y = sill - .62 + pitch * j;
        box(stone, rear, 0, y, -1.77, 2 * a, .86, 3.42);
        pane(bronze, rear, -a, a, y + 1.39, y + 1.5, -.82);
        pane(warm, rear, -a, a, y + 2.98, y + 3.21, -2.85);
        pane(glass, rear, -a, a, y + .41, y + 1.41, -.83);
      }
      box(dark, rear, 0, 4.57, -1.69, 2 * a, 8.66, 3.3);
      box(bronze, rear, 0, 6.68, .06, 18, .47, .63);
      pane(blind, rear, -6.72, 6.72, 2.86, 5.23, .1);
      for (let i = -12; i <= 12; i++) {
        const x = i * .52;
        box(bronze, rear, x, 4.05, .14, .11, 2.91, .25);
      }
      // Three pale bridges over the dark inlaid stone by the vestibule.
      box(dark, f, 0, .29, -9.18, 21.38, .075, 9.06);
      for (const x of [-5.8, 0, 5.8]) {
        box(stone, f, x, .33, -9.18, 4.78, .13, 9.28);
        for (const s of pair) {
          box(bronze, f, x + 2.37 * s, .41, -9.18, .086, .18, 9.32);
          for (const z of [-13.76, -4.6]) {
            box(stone, f, x + 2.37 * s, .73, z, .33, .84, .33);
            box(warm, f, x + 2.37 * s, 1.21, z, .29, .13, .29);
          }
        }
      }
      for (const s of pair) {
        const wall = axis(f, s * opening, -gallery / 2, s * Math.PI / 2);
        elevation(wall, gallery, 9, 98 + s, true);
        // The two dark lift banks interrupt the white interior grid.
        box(dark, wall, s * 2.1, 24.65, .44, 7.03, 48.82, .83);
        for (let j = -2; j <= 2; j++) {
          box(bronze, wall, s * 2.1 + j * 1.57, 24.63, .93, .14, 48.78, .17);
          pane(warm, wall, s * 2.1 + j * 1.57 - .035, s * 2.1 + j * 1.57 + .035, 1.1, 48.62, 1.024);
        }
      }
    }

    function entrance() {
      const a = opening - .61, net = axis(f, 0, -2.84);
      pane(glass, net, -a, a, 5.64, head);
      for (const s of pair) {
        const x = (a + 6.25) / 2;
        pane(glass, net, x * s - (a - 6.25) / 2, x * s + (a - 6.25) / 2, floor, 5.64);
        box(dark, net, 5.91 * s, 3.04, .03, .78, 5.61, 1.08);
      }
      for (let i = -8; i <= 8; i++) {
        const x = a * i / 9;
        dark.strut(net(x, Math.abs(x) < 6.25 ? 5.64 : floor, -.08), net(x, head, -.08), .058);
      }
      for (let j = 0; j <= 20; j++) {
        const y = 5.64 + (head - 5.64) * j / 20;
        dark.strut(net(-a, y, -.15), net(a, y, -.15), .064);
        for (let i = -8; i <= 8; i++) {
          const x = a * i / 9;
          pane(granite, net, x - .068, x + .068, y - .063, y + .063, .023);
        }
      }
      box(dark, net, 0, 5.55, .03, 12.6, .72, 1.08);
      pane(glass, net, -5.55, 5.55, floor, 5.22, -.66);
      for (let i = -4; i <= 4; i++) box(bronze, net, i * 1.37, 2.73, -.43, .1, 4.98, .23);
      box(bronze, net, 0, 3.23, -.42, 11.1, .18, .26);
      box(warm, net, 0, 4.86, -.39, 10.9, .076, .21);
      for (const x of [-4.11, -1.37, 1.37, 4.11]) {
        for (const s of pair) {
          box(bronze, net, x + s * .154, 1.53, -.32, .053, 1.34, .074);
        }
      }
      // Translucent drop-off canopy, corner ties and two feet on the drive.
      box(bronze, net, 0, .262, 5.85, 10.1, .044, 11.58);
      surface(glass, net, -8.86, 8.86, .22, 12.64, 5.34);
      for (const s of pair) {
        box(dark, net, s * 5.34, 2.73, 10.77, .77, 5, .83);
        box(dark, net, s * 8.78, 5.19, 6.41, .25, .43, 12.62);
        dark.strut(net(s * 8.73, 5.28, 12.5), net(s * a, 9.2, 2.7), .084);
      }
      for (let i = -4; i <= 4; i++) {
        box(granite, net, i * 1.96, 5.23, 6.41, .098, .24, 12.44);
      }
      for (let i = 0; i <= 6; i++) {
        const z = .18 + i * 2.08;
        box(dark, net, 0, 5.12, z, 17.7, .34, .19);
        if (i % 2) box(warm, net, 0, 4.94, z, 14.52, .046, .13);
      }
    }

    function roof() {
      const a = opening;
      box(stone, f, 0, 48.81, -2.26, 2 * a, 2.38, 4.52);
      box(granite, f, 0, 48.67, -(gallery + depth) / 2, 2 * a, .94, depth - gallery);
      surface(glass, f, -a, a, -gallery, -4.52, 49.14);
      for (let i = -4; i <= 4; i++) {
        box(granite, f, i * a / 4, 49.09, -(gallery + 4.52) / 2, .19, .59, gallery - 4.52);
      }
      for (let i = 0; i <= 11; i++) {
        box(dark, f, 0, 49.11, -4.52 - i * (gallery - 4.52) / 11, 2 * a, .21, .11);
      }
      for (const s of pair) {
        const x = (half + a) / 2 * s;
        box(granite, f, x, 48.62, -depth / 2, wing, 1.04, depth);
        box(stone, f, x, 49.47, -.31, wing, 1.06, .62);
        box(stone, f, s * (half - .31), 49.47, -depth / 2, .62, 1.06, depth);
        box(stone, f, s * (a + .34), 49.47, -gallery / 2, .62, 1.06, gallery);
        box(leaf, f, s * (half - 4.38), 49.21, -depth / 2, 5.65, .17, depth - 3.1);
        const plant = axis(f, s * 25.8, -depth / 2);
        box(dark, plant, 0, 51.68, 0, 16.88, 5.15, 33.88);
        box(stone, plant, 0, 54.46, 0, 17.6, 1.78, 34.6);
        box(stone, plant, s * 3.06, 56.49, -.32, 10.85, 2.33, 17.84);
        for (const side of pair) {
          for (const end of [true, false]) {
            const edge = end ? axis(plant, 0, side * 17.3, side > 0 ? 0 : Math.PI)
              : axis(plant, side * 8.8, 0, -side * Math.PI / 2);
            const width = end ? 17.6 : 34.6, count = end ? 4 : 8;
            for (let i = 0; i <= count; i++) {
              const u = (i / count - .5) * (width - .91);
              box(stone, edge, u, 51.38, -.48, .91, 4.53, .96);
            }
            for (let i = 0; i < 7; i++) {
              pane(granite, edge, -width / 2, width / 2, 49.48 + .53 * i, 49.56 + .53 * i, -.24);
            }
          }
          for (let i = 0; i < 4; i++) {
            box(granite, plant, 3.06 * s, 57.81, side * (1.27 + 1.98 * i), 8.24, .42, 1.22);
          }
        }
        // Low screened condensers behind each roof house and the return
        // pipes terminating at the plant wall.
        for (let j = 0; j < 3; j++) {
          const u = 4.17 * (j - 1);
          box(granite, plant, u, 49.82, -21.77, 3.55, 1.36, 3.51);
          drum(dark, plant, u, -21.77, 50.49, 50.75, 1.48, 1.35, 12);
          for (const side of pair) {
            granite.strut(plant(u + side, 50.16, -20.2), plant(u + side, 50.16, -16.8), .21, 6);
          }
        }
      }
      box(stone, f, 0, 49.47, .31 - depth, w, 1.06, .62);
    }

    box(granite, f, 0, -.17, 6.3 - depth / 2, w + 1.42, .82, depth + 14.5);
    surface(stone, f, -opening, opening, -gallery, -2.9, floor + .007);
    elevation(axis(f, 0, -depth, Math.PI), w, 22, 67);
    for (const s of pair) {
      const x = s * (half - wing / 2);
      elevation(axis(f, x, 0), wing, 8, 21 + 9 * s);
      elevation(axis(f, half * s, -depth / 2, -s * Math.PI / 2), depth, 14, 45 + 9 * s);
      box(leaf, f, x, .31, 1.61, wing - .42, .15, 3.47);
      for (let i = 0; i < 4; i++) {
        const u = x + (i - 1.5) * wing / 4;
        drum(stone, f, u, 2.18, .34, 1.75, .82, 1.18, 8);
        drum(bronze, f, u, 2.18, 1.75, 3.11, .14, .11, 6);
        for (let j = 0; j < 5; j++) {
          const angle = j * Math.PI * .5 + i * .43 + s;
          const r = j === 4 ? 0 : .67;
          const x = u + r * Math.cos(angle), z = 2.18 + r * Math.sin(angle);
          const y = j === 4 ? 4.02 : 3.27 + .23 * Math.cos(i * 3 + angle);
          drum(leaf, f, x, z, y - .92, y, .29, .89, 6, false, false);
          drum(leaf, f, x, z, y, y + .64, .89, .31, 6);
        }
      }
    }
    bridges();
    entrance();
    roof();
    for (const batch of [stone, granite, dark, bronze, office, glass, blind, warm, leaf]) batch.flush();
    return group();
  },
};
