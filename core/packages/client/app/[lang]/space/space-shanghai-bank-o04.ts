import { CylinderGeometry, type Material } from 'three';
import {
  between, block, front, length, localFace, panel, scaled, sides, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qiantan 11-01, B-1 on the Linyao / Wenle corner. The district plan
// locates its NE chamfer and the offset link to B-3. The north office
// is almost square, unlike the longer west frontage of B-2.
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2023/265/317046.html
// https://www.whb.cn/zhuzhan/cs/20230523/522605.html
// B1 leasing diagram, 13 storeys, 4.5 m typical. Site photography shows
// the exposed glazed roof truss and the break in the upper fins.
// https://www.fanghuitong.net/loupan/1423.html
// https://www.quanhuaoffice.com/office/3375.html
const levelTwo = 5.1;
const typical = 4.5;
const floor = (index: number) => index ? levelTwo + (index - 1) * typical : 0;
const roof = floor(13), crown = roof + 4.32;

export const bankO04: ShanghaiSite = {
  key: 'bankO04',
  ways: [1375762980],
  build(lots, material) {
    const { g, finish, outline, group } = block('Qiantan Shang B1', [-2553, 10228], lots, material);
    g.group.position.y = -1;
    const survey = outline(1375762980);
    if (survey.length !== 4 || Math.abs(survey[0][0] + 25.4) > .1 || Math.abs(survey[2][1] - 13.7) > .1) {
      throw Error('Recheck the Qiantan Shang B1 chamfer and south bridge connection');
    }
    const point = (u: number, v: number): Point =>
      between(between(survey[0], survey[1], u), between(survey[3], survey[2], u), v);
    const plot = (p: Plan) => p.map(([u, v]) => point(u, v));
    // Fit the planning diagram to the four OSM corners. The setback depths,
    // core, parapet height, fin sections and occupied offices are estimates.
    const podium = plot([[.086,.076],[.828,.076],[.927,.176],[.927,.935],[.332,.935],
      [.332,.882],[.092,.882],[.092,.636],[.058,.636]]);
    const shaft = plot([[.052,.022],[.856,.022],[.978,.144],[.978,.976],[.021,.976],[.021,.609]]);
    const upper = plot([[.064,.029],[.854,.029],[.969,.145],[.969,.964],[.375,.964],
      [.108,.89],[.108,.375],[.042,.247]]);

    const glass = curtain(finish('blue office units', 0x4d7191, .41, .199, .019), 'laminate');
    const clear = architecturalGlass(finish('outer low iron screen', 0xaed2ea, .214, .184, .002));
    const blade = finish('aluminium fin tips', 0xd9e3eb, .57, .278, .156);
    const side = finish('satin anodised reveals', 0x838f9c, .618, .339, .074);
    const steel = finish('recessed transoms', 0x243140, .46, .348, .069);
    const stone = finish('forecourt and exposed slabs', 0xc5beb2, .071, .649, .061);
    const warm = finish('warm rooms', 0xad8660, .204, .312, .91);
    const cool = finish('cool rooms', 0x8099af, .293, .235, .832);
    const light = finish('ceiling luminaires', 0xffebc5, .102, .333, 1.686);
    const plant = finish('roof equipment screens', 0x515d65, .386, .548, .081);
    exteriorFinish(plant, 'louvre');
    exteriorFinish(blade, 'aluminium');
    exteriorFinish(stone, 'promenade');
    const batches = new Map<Material, Members>();
    function batch(m: Material) {
      let b = batches.get(m);
      if (!b) batches.set(m, b = new Members(g, m));
      return b;
    }
    function sheet(f: Face, a: number, b: number, y: number, top: number, d: number, m: Material,
      u = 0, v = 0, units = 1) {
      batch(m).quad(f(a, top, d), f(a, y, d), f(b, y, d), f(b, top, d), u, v + 1, u + units, v);
    }
    function cap(f: Face, a: number, b: number, y: number, inner: number, outer: number, m: Material) {
      batch(m).quad(f(a, y, inner), f(a, y, outer), f(b, y, outer), f(b, y, inner));
    }
    function fin(f: Face, x: number, y: number, head: number, width: number, depth: number) {
      const a = x - width / 2, b = x + width / 2;
      sheet(f, a, b, y, head, depth, blade);
      for (const [u, near, far] of [[a, -.023, depth], [b, depth, -.023]]) {
        batch(side).quad(f(u, y, near), f(u, y, far), f(u, head, far), f(u, head, near));
      }
      cap(f, a, b, head, -.023, depth, side);
      cap(f, a, b, y, depth, -.023, steel);
    }

    // Standard curtain wall modules follow the individual face lengths.
    // A tenant group occupies several panes. Its ceiling sits forward of
    // the back glass but behind the transparent outer sheet and fin tips.
    function offices(plan: Plan, first: number, stop: number) {
      sides(plan, (a, b, face, span) => {
        const f = front(a, b), l = -span / 2, r = span / 2;
        const bays = Math.max(2, Math.round(span / 1.516)), step = span / bays;
        const high = first === 10;
        for (let k = first; k < stop; k++) {
          const y = floor(k), head = floor(k + 1);
          const sill = y + .519, ceiling = head - .393;
          sheet(f, l, r, y, sill, 0, steel);
          sheet(f, l, r, sill, ceiling, -.298, glass, 51 * face, k, bays);
          sheet(f, l, r, ceiling, head, 0, side);
          // A black weather seal below the projecting sill catches the
          // tower shadow even when a whole floor is only a few pixels.
          cap(f, l, r, sill, -.298, .214, side);
          cap(f, l, r, ceiling, .135, -.298, steel);
          for (const [u, a, b] of [[l, .135, -.298], [r, -.298, .135]]) {
            batch(side).quad(f(u, sill, a), f(u, sill, b), f(u, ceiling, b), f(u, ceiling, a));
          }
          sheet(f, l, r, sill - .104, sill, .214, steel);
          cap(f, l, r, sill - .104, .214, 0, steel);
          sheet(f, l, r, y + .092, y + .203, .035, side);
          cap(f, l, r, y + .203, 0, .035, side);
          for (let j = 0; j < bays;) {
            const id = 13 * j + 11 * k + face * 29 + (3 * k * j) % 37;
            const next = Math.min(bays, j + 2 + (id % 4));
            const left = l + j * step + .049, right = l + next * step - .049;
            const occupied = id % 17 < (high ? 9 : 6);
            if (occupied) {
              const shade = (id % 5) * .232;
              const tone = (id + face) % 7 < 3 ? warm : cool;
              const bottom = sill + .676 + shade;
              sheet(f, left, right, bottom, ceiling, -.213, tone);
              cap(f, left, right, bottom, -.213, -.298, steel);
              sheet(f, left + .117, right - .117, ceiling - .293, ceiling - .139, -.143, light);
              cap(f, left + .117, right - .117, ceiling - .293, -.143, -.225, light);
              for (let bay = j; bay < next; bay++) {
                const u = l + (bay + .5) * step;
                const lift = .62 + ((bay * 17 + id) % 7) * .081;
                const x0 = u - step * .38, x1 = u + step * .37;
                cap(f, x0, x1, sill + lift, -.303, -.022, side);
                sheet(f, x0, x1, sill + .286, sill + lift, -.022, steel);
                cap(f, x0, x1, sill + .286, -.022, -.303, steel);
              }
            }
            j = next;
          }
          sheet(f, l, r, sill, ceiling, .135, clear);
        }
        // The folded upper storeys have a wider fin rhythm and clear end
        // panels. Keep the folded return facing Yaolong Road legible.
        for (let j = 1; j < bays; j++) {
          const x = l + step * j;
          const breakLine = high && (face === 5 || face === 0) && j <= Math.ceil(bays * .285);
          if (breakLine) {
            batch(steel).strut(f(x, floor(first), .088), f(x, roof, .088), .105);
          } else {
            const strong = j % (high ? 2 : 3) === 0;
            fin(f, x, floor(first) - .023, floor(stop) + .037, strong ? .169 : .092, strong ? .452 : .283);
          }
        }
        batch(side).strut(f(l, floor(first)), f(l, floor(stop)), .252);
      });
    }

    // Two inset storeys under the office stack. The south opening is for
    // the B-3 bridge, owned by that building, at world Y = 4.10 m.
    function door(f: Face, center: number, y: number, width: number, head: number) {
      const left = center - width / 2, right = center + width / 2;
      sheet(f, left, right, y, head, -1.036, warm);
      sheet(f, left, right, y, head, -.379, clear);
      for (const s of [-1, 1]) {
        panel(g, f, [.124, head - y, 1.127], [center + s * width / 2, (y + head) / 2, -.499], side);
        panel(g, f, [.047, head - y, .108], [center + s * width / 4, (y + head) / 2, -.376], steel);
      }
      panel(g, f, [width + .126, .155, 1.121], [center, head - .056, -.49], steel);
      panel(g, f, [width - .133, .061, .058], [center, head - .152, -.172], light);
    }
    g.extrude({ points: plot([[.007,.007],[.99,.007],[.99,.99],[.007,.99]]) }, -.095, .201, stone);
    g.extrude({ points: scaled(podium, 1.003) }, levelTwo - .34, .34, side);
    g.extrude({ points: shaft }, floor(2) - .512, .512, steel);
    sides(podium, (a, b, i, span) => {
      const f = front(a, b), l = -span / 2, r = span / 2;
      const n = Math.max(1, Math.round(span / 1.69));
      for (let k = 0; k <= 1; k++) {
        const y = k ? levelTwo : .101;
        const head = floor(k + 1) - (k ? .508 : .333);
        const bridge = k === 1 && i === 3, entry = k === 0 && i === 8;
        const center = bridge ? l + length(b, point(.41, .935)) : 0;
        const opening = bridge ? 3.15 : 5.83;
        const wall = (left: number, right: number) => {
          const count = Math.max(1, Math.round((right - left) / 1.69));
          sheet(f, left, right, y, head, 0, glass, i * 37, k, count);
          sheet(f, left + .05, right - .05, y + .6, head - .46, .045, i % 3 ? warm : cool);
          sheet(f, left, right, y, head, .154, clear);
          for (let j = 1; j < count; j++) fin(f, left + (right - left) * j / count, y, head, .067, .193);
        };
        if (entry || bridge) {
          const lintel = y + (bridge ? 3.875 : 3.745);
          wall(l, center - opening / 2);
          wall(center + opening / 2, r);
          sheet(f, center - opening / 2, center + opening / 2, lintel, head, 0, glass);
          door(f, center, y, opening, lintel);
          if (bridge) {
            // Cover the seated end of the B-3 deck at the flush joint.
            panel(g, f, [2.72, .016, .263], [center, y - .004, -.012], blade);
          }
          if (entry) {
            panel(g, f, [8.25, .241, 1.665], [0, lintel + .176, .761], steel);
            panel(g, f, [8.04, .079, .092], [0, lintel + .044, 1.477], light);
          }
        } else wall(l, r);
        if (span > 9 && !bridge && !entry) {
          panel(g, f, [span, .119, .214], [0, head - .394, .102], steel);
        }
      }
      if (i === 0 || i === 2 || i === 8) {
        for (let j = 1; j < n; j += 5) {
          const x = l + j * span / n;
          if (i === 8 && Math.abs(x) < 4.33) continue;
          g.add(new CylinderGeometry(.319, .319, floor(2) - .547, 12, 1, true), blade,
            f(x, (floor(2) - .383) / 2, .757));
        }
      }
    });
    offices(shaft, 2, 10);
    g.extrude({ points: scaled(shaft, 1.005) }, floor(10) - .265, .265, side);
    offices(upper, 10, 13);
    g.extrude({ points: scaled(upper, 1.005) }, roof - .282, .282, steel);

    // The west return of the upper screen is set in from the lower
    // corner. The glass guard follows the two different west bearings.
    const terrace = plot([[.108,.411],[.038,.411],[.027,.61],[.027,.968],[.247,.968],[.247,.928]]);
    for (let i = 1; i < terrace.length; i++) {
      const a = terrace[i - 1], b = terrace[i], f = front(a, b), w = length(a, b);
      const y = floor(10);
      sheet(f, -w / 2, w / 2, y + .031, y + 1.176, 0, clear);
      panel(g, f, [w, .122, .166], [0, y + .047, 0], steel);
      panel(g, f, [w, .069, .092], [0, y + 1.158, 0], side);
      const spans = Math.ceil(w / 2.35);
      for (let j = 0; j < spans; j++) {
        const x = w * (j / spans - .5);
        batch(side).strut(f(x, y + .047), f(x, y + 1.159), .063);
      }
    }

    // Exposed crown frame. A transparent veil turns back over the notch
    // above the western terrace. The service core stays to the east.
    sides(upper, (a, b, i, span) => {
      const f = front(a, b), n = Math.max(1, Math.round(span / 1.518));
      const left = -span / 2, right = span / 2;
      sheet(f, left, right, roof - .018, crown, 0, clear);
      for (const y of [roof + .183, crown - 1.03, crown - .129]) {
        panel(g, f, [span, .172, .187], [0, y, -.022], side);
      }
      for (let j = 0; j < n; j++) {
        const u = left + span * j / n;
        fin(f, u, roof - .078, crown, j % 3 ? .073 : .152, j % 3 ? .102 : .216);
        if (j % 3 === 0) {
          const end = left + span * Math.min(n, j + 3) / n;
          batch(blade).strut(f(u, roof + .119, -.064), f(end, crown - .148, -.064), .126);
          // Recess the transverse frames behind the parapet. Diagonal
          // sections at the clipped corner are shorter than the main bays.
          const x = (u + end) / 2;
          const depth = Math.min(3.61, span * .31);
          const seat = f(x, crown - 1.03, -depth);
          batch(side).strut(f(x, roof - .058, -depth), seat, .191);
          batch(blade).strut(seat, f(x, crown - 1.03, -.017), .208);
          batch(side).strut(f(x, roof + .127, -.097), seat, .116);
          if (i === 5 || i === 0) {
            panel(g, f, [end - u, .091, .107], [x, crown - 1.162, -.041], cool);
          }
        }
      }
    });
    const core = plot([[.343,.221],[.804,.221],[.804,.738],[.343,.738]]);
    g.extrude({ points: core }, roof - .047, 3.212, plant);
    sides(core, (a, b, i, span) => {
      const f = front(a, b);
      for (let j = 0; j < 6; j++) panel(g, f, [span, .094, .182], [0, roof + .38 + .482 * j, .041], steel);
      const u = i === 0 || i === 2 ? .212 : .359;
      for (const s of [-1, 1]) {
        panel(g, f, [.239, 3.33, .247], [s * span * u, roof + 1.65, .064], side);
      }
    });
    for (const u of [.412, .552, .698]) for (const v of [.365, .61]) {
      const [x, z] = point(u, v);
      g.add(new CylinderGeometry(1.746, 1.829, .438, 14), side, [x, roof + 3.352, z]);
      g.add(new CylinderGeometry(1.455, 1.452, .138, 14), steel, [x, roof + 3.612, z]);
      const grille = localFace(x, z, Math.atan2(core[1][1] - core[0][1], core[1][0] - core[0][0]));
      for (let j = -5; j <= 5; j++) {
        const d = j * .253;
        panel(g, grille, [2 * Math.sqrt(1.453 ** 2 - d * d), .055, .077], [0, roof + 3.69, d], side);
      }
    }
    batches.forEach(b => b.flush());
    return group();
  },
};
