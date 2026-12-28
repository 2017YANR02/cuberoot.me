import * as THREE from 'three';
import { between, block, front, length, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qiantan 49-03, south-east of the Pingjiaqiao / Gaoqing West junction.
// https://www.openstreetmap.org/way/1332566580
// https://ghzyj.sh.gov.cn/xycrgspd/20191102/0032-938276.html
// https://www.pudong.gov.cn/zwgk/14475.gkml_ywl_cxjsgl/2022/286/29437/1b6251cadaa84ab5a6d07cfa6afec884.pdf#page=3
// West roof planting and the pale eastern service deck are read from
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214361/439052
// and the next tile south. The stepped white frame, champagne screens and
// recessed blue-grey openings use the neighbourhood view from Crystal Mansion
// https://www.taiwu.com/xiaoqu/E00116405.html as a visual reference only.
// The 5,000–5,172 m² programme fits three 1,396 m² plates and a shorter
// fourth floor. Heights, openings, interiors, roof plant and light are estimates.
const way = 1332566580;
const levels = [0, 4.68, 8.61, 12.54, 16.4];

export const bankF05: ShanghaiSite = {
  key: 'bankF05',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Qiantan 49-03 Community Centre', [-2452.27, 11449.12], lots, material);
    const plan = outline(way);
    const [se, sw, , , , , nw, ne] = plan;
    const south = front(se, sw), half = length(se, sw) / 2;
    // The OSM west wing projects 4.7 m towards Pingjiaqiao Road. Keep
    // both of its returns and the 3 m jog back to the market frontage.
    const axis: Face = (x, y, z = 0) => south(x - half, y, z);
    const upper: Plan = [se, between(sw, se, 10.3 / (2 * half)), between(nw, ne, 6.7 / length(nw, ne)), ne];
    const m = {
      shell: new Members(g, exteriorFinish(finish('Pearl ceramic rainscreen', 0xe4e0d7, .132, .493, .088), 'cladding')),
      brass: new Members(g, finish('Champagne fins', 0xb49777, .412, .342, .112)),
      steel: new Members(g, finish('Graphite glazing bars', 0x303b42, .338, .388, .053)),
      shade: new Members(g, finish('Recessed rooms', 0x344b58, .064, .514, .106)),
      pane: new Members(g, architecturalGlass(finish('Shop and clinic glass', 0x83adb9, .18, .152, .01))),
      sage: new Members(g, finish('Roof beds and market green', 0x54704d, .026, .796, .116)),
      room: new Members(g, finish('Drawn flax shades', 0xd4b487, .032, .712, .435)),
      light: new Members(g, galleryLight(finish('Opal diffusers', 0xffecc4, .033, .341, 1.46))),
      granite: new Members(g, exteriorFinish(finish('Granite steps and roof', 0x999993, .057, .747, .064), 'promenade')),
    };
    const box = (mat: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], mat.material);
    const sheet = (mat: Members, f: Face, l: number, r: number, low: number, high: number, z: number) =>
      mat.quad(f(r, low, z), f(r, high, z), f(l, high, z), f(l, low, z), 0, 0, r - l, high - low);
    // Jambs and glazing bars terminate against stone and glass. Build
    // their three exposed faces with open ends, including the reveals.
    function jamb(mat: Members, f: Face, l: number, r: number, low: number, high: number, z: number) {
      sheet(mat, f, l, r, low, high, z);
      mat.quad(f(l, low, z), f(l, high, z), f(l, high, -.162), f(l, low, -.162));
      mat.quad(f(r, low, -.162), f(r, high, -.162), f(r, high, z), f(r, low, z));
    }
    function transom(f: Face, l: number, r: number, y: number) {
      const lo = y - .032, hi = y + .032;
      sheet(m.steel, f, l, r, lo, hi, -.056);
      m.steel.quad(f(l, hi, -.162), f(l, hi, -.056), f(r, hi, -.056), f(r, hi, -.162));
      m.steel.quad(f(l, lo, -.056), f(l, lo, -.162), f(r, lo, -.162), f(r, lo, -.056));
    }
    const cap = (points: Plan, y: number, depth: number, mat: Members) =>
      g.extrude({ points }, y - depth, depth, mat.material);
    const rectangle = (l: number, r: number, n: number, s: number): Plan =>
      [[l,n],[r,n],[r,s],[l,s]].map(([x,z]) => planPoint(axis, x, z));

    // Plinth penetrates the ground at world Y = -1. The back wall is
    // recessed so clear panes show jambs, soffits and the shop displays.
    cap(plan, 0, .48, m.granite);
    cap(rectangle(3.9, 35.1, -33.6, -2.12), levels[3] - .15, levels[3] - .15, m.shade);
    cap(rectangle(12.6, 35, -34, -2.12), levels[4] - .15, levels[4] - levels[3] - .15, m.shade);

    function doorway(f: Face, x: number, width: number, market: boolean) {
      const edge = width / 2;
      box(m.granite, f, x, -.218, 1.39, width + .94, .41, 2.82);
      box(m.granite, f, x, -.292, 3.028, width + 1.33, .265, .47);
      box(m.steel, f, x, 3.48, 1.185, width + .91, .178, 2.63);
      box(market ? m.sage : m.brass, f, x, 3.715, 2.475, width + .93, .53, .157);
      box(m.light, f, x, 3.373, 2.35, width + .76, .04, .058);
      // The two independent entrances share a rain hood section. The
      // side returns are transparent and the sliding leaves overlap.
      for (const sign of [-1, 1]) {
        const u = x + sign * (edge - .09);
        box(m.shell, f, u, 1.675, .54, .24, 3.35, 1.51);
        m.pane.quad(f(u, .07, -.14), f(u, 3.34, -.14), f(u, 3.34, -.92), f(u, .07, -.92));
        box(m.steel, f, u, 1.674, -.91, .087, 3.35, .097);
        box(m.brass, f, x + sign * .156, 1.12, -.762, .045, .76, .082);
        box(m.steel, f, x + sign * 1.26, 1.3, -.84, .071, 2.6, .118);
        box(m.light, f, x + sign * 1.25, 3.365, .86, .33, .062, .178);
        sheet(m.pane, f, x + Math.min(0, sign * 1.26), x + Math.max(0, sign * 1.26), .05, 2.59, -.85 + sign * .031);
      }
      for (let i = 0; i <= 14; i++) {
        box(m.brass, f, x + width * (i / 14 - .5), 3.359, 1.29, .054, .065, 1.84);
      }
      for (const y of [.113, 2.618]) box(m.steel, f, x, y, -.86, width, .094, .154);
      sheet(m.pane, f, x - edge, x + edge, 2.66, 3.38, -.844);
      sheet(m.pane, f, x - edge, x - 1.27, .046, 2.59, -.91);
      sheet(m.pane, f, x + 1.27, x + edge, .046, 2.59, -.91);
    }

    function elevation(f: Face, span: number, edge: number, level: number) {
      const ground = level === 0, top = level === 3;
      const north = !top && edge === 6, west = !top && edge === 3;
      const entrance = ground && (north || west);
      const base = levels[level], head = levels[level + 1] - .27;
      const sill = base + (ground ? .13 : top ? .34 : .57), lintel = head - (ground ? .55 : .18);
      const bays = entrance ? north ? 7 : 3 : Math.max(1, Math.round(span / (level >= 2 ? 2.67 : 4.17)));
      const pitch = span / bays;
      // Continuous floor returns, with a fine shadow line under each
      // projecting sill. The upper two floors read as narrower upright bays.
      const doorBay = entrance ? north ? 4 : 1 : -1;
      const sillRun = (l: number, r: number) => {
        box(m.shell, f, (l + r) / 2, (base + sill) / 2, -.074, r - l, sill - base, .37);
        box(m.steel, f, (l + r) / 2, sill + .023, .011, r - l, .046, .263);
      };
      if (entrance) {
        sillRun(-span / 2, doorBay * pitch - span / 2 + .408);
        sillRun((doorBay + 1) * pitch - span / 2, span / 2);
      } else sillRun(-span / 2, span / 2);
      box(ground ? m.steel : m.shell, f, 0, (lintel + head) / 2, -.076, span, head - lintel, .45);
      box(m.shell, f, 0, head + .137, .039, span + .16, .269, .334);
      const depth = ground ? 1.78 : 1.39;
      for (let i = 0; i < bays; i++) {
        const l = i * pitch - span / 2, r = l + pitch, x = (l + r) / 2;
        const seed = (i * 13 + edge * 23 + level * 7) % 19;
        const active = seed < (ground ? 13 : top ? 6 : 9);
        const pier = level === 2 || top ? .285 : .408;
        const back = active ? m.room : m.shade;
        sheet(back, f, l, r, base, head, -depth);
        if (active) {
          sheet(m.light, f, l + .28, r - .34, lintel - .19, lintel - .11, -depth + .041);
          sheet(m.shade, f, l + .12, l + pitch * .39, base, sill + .63, -depth + .032);
        }
        // Recessed partition stops at the mullion. It reads in parallax
        // through oblique views, including when the lights are off.
        const u = l + .03;
        m.shade.quad(f(u, base, -.15), f(u, head, -.15), f(u, head, -depth), f(u, base, -depth));
        jamb(m.shell, f, l, l + pier, sill, lintel, .215);
        if (i === doorBay) {
          doorway(f, x + pier / 2, pitch - pier - .09, north);
          continue;
        }
        sheet(m.pane, f, l + pier, r, sill, lintel, -.162);
        const split = x + pier / 2 + (seed % 3 - 1) * .095;
        jamb(m.steel, f, split - .0345, split + .0345, sill, lintel, -.0355);
        transom(f, l + pier, r, lintel - .61);
        if (level === 2 || top) {
          jamb(m.brass, f, l + pier, l + pier + .088, sill, lintel, .146);
          if (top) {
            // The recessed plant screen is echoed on the head of the
            // terrace windows, leaving a seated eye-level view below.
            for (let k = 1; k < 5; k++) {
              const v = l + pier + (pitch - pier) * k / 5;
              box(m.brass, f, v, lintel - .678, .004, .056, 1.356, .212);
            }
          }
        }
        if (ground && (north || west || edge === 1)) {
          box(m.granite, f, x + .18, .48, -.95, pitch - .76, .92, .79);
          box(m.brass, f, x + .18, .982, -.94, pitch - .65, .094, .87);
          for (const sign of [-1, 1]) {
            box(sign > 0 ? m.sage : m.room, f, x + .18 + sign * pitch * .207, 1.139, -.89, pitch * .365, .226, .58);
            box(m.light, f, x + .18 + sign * pitch * .207, 2.95, -.94, .46, .109, .266);
          }
        } else if (!ground && seed % 3 === 1) {
          const drop = (lintel - sill) * (.23 + .035 * seed);
          sheet(m.granite, f, l + pier, r, lintel - drop, lintel, -.36);
          box(m.brass, f, x + pier / 2, lintel - drop, -.36, pitch - pier, .038, .041);
        }
      }
    }

    for (let floor = 0; floor < 4; floor++) {
      const footprint = floor === 3 ? upper : plan;
      cap(footprint, levels[floor + 1], .27, m.granite);
      footprint.forEach((a, index) => {
        const b = footprint[(index + 1) % footprint.length];
        elevation(front(a, b), length(a, b), index, floor);
      });
    }

    // Terrace only on the west. Return the guard at the two corners to
    // the upper wall instead of running a second parapet through it.
    const garden = [upper[1], ...plan.slice(1, 7), upper[2]];
    garden.slice(1).forEach((b, i) => {
      const a = garden[i], f = front(a,b), w = length(a,b);
      const y = levels[3], posts = Math.ceil(w / 2.15);
      box(m.shell, f, 0, y + .134, -.032, w, .268, .32);
      sheet(m.pane, f, -w/2, w/2, y + .268, y + 1.113, -.087);
      box(m.brass, f, 0, y + 1.144, -.086, w, .062, .089);
      for (let n = 0; n < posts; n++) {
        box(m.steel, f, w * (n / posts - .5), y + .687, -.108, .048, .86, .076);
      }
    });
    for (const [x,z,w,d] of [[3.45,-10.73,4.92,18.55], [1.68,-27.23,10.13,9.54]]) {
      box(m.granite, axis, x, 12.719, z, w, .358, d);
      box(m.sage, axis, x, 12.923, z, w - .33, .09, d - .33);
      for (let i = 0; i < 13; i++) {
        const h = .302 + (i % 5) * .064;
        const bush = new THREE.IcosahedronGeometry(1).scale(.82, h, .746);
        g.add(bush, m.sage.material, axis(x + w * .31 * Math.sin(i * 2.39), 12.92 + .41 * h, z + d * .807 * (i / 12 - .5)));
      }
    }

    const roof = levels[4];
    upper.forEach((a, i) => {
      const b = upper[(i + 1) % upper.length], f = front(a,b), span = length(a,b);
      box(m.shell, f, 0, roof + .287, -.065, span, .574, .315);
      box(m.brass, f, 0, roof + .607, -.044, span + .14, .066, .354);
    });
    box(m.shell, axis, 15.5, roof + 1.38, -7.43, 6.45, 2.76, 8.66);
    box(m.granite, axis, 15.5, roof + 2.829, -7.43, 6.71, .138, 8.91);
    box(m.steel, axis, 15.5, roof + 1.081, -3.078, 1.31, 2.162, .104);
    for (const x of [21.8, 27.1, 32.4]) {
      box(m.granite, axis, x, roof + .18, -28.4, 4.26, .36, 6.52);
      box(m.shell, axis, x, roof + .944, -28.4, 3.84, 1.168, 6.17);
      for (const z of [-27.07, -29.73]) {
        g.add(new THREE.CylinderGeometry(1.064, 1.064, .084, 12), m.steel.material, axis(x, roof + 1.57, z));
        for (let bar = -3; bar <= 3; bar++) {
          const width = 2 * Math.sqrt(1.064 ** 2 - (bar * .26) ** 2);
          box(m.granite, axis, x, roof + 1.638, z + bar * .26, width, .062, .067);
        }
      }
      for (let k = 0; k < 6; k++) box(m.steel, axis, x, roof + .52 + k * .153, -25.31, 3.43, .084, .114);
    }
    for (const z of [-32.6,-24.3]) {
      for (let i = 0; i < 7; i++) box(m.steel, axis, 27.1, roof + .25 + .242 * i, z, 16.48, .164, .115);
      for (let j = -2; j <= 2; j++) box(m.brass, axis, 27.1 + j * 4.03, roof + .913, z, .107, 1.826, .18);
    }
    for (const mat of Object.values(m)) mat.flush();
    return group();
  },
};
