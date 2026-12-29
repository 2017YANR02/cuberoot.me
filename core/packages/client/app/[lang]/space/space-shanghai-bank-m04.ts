import * as THREE from 'three';
import { between, block, front, length, offsetPoint, onFace, panel, planPoint, scaled, wordmark, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 1050 East Daming Road. The corner photograph shows nine pairs of windows
// above the five-storey shops. The 26th floor in listings is a nominal number.
// https://www.lezubangong.com/loupan/l495
// https://m.fang.com/3f/news/bj/01_48002835.html
// https://www.quanhuaoffice.com/office/634.html
export const bankM04: ShanghaiSite = {
  key: 'bankM04',
  ways: [1279602004],
  build(lots, material, font) {
    const { g, group, finish, outline } = block('Greenland North Bund Centre', [401, -3], lots, material);
    g.group.position.y = -1.002;
    const plan = outline(1279602004);
    if (plan.length !== 7) throw Error('Review the two shared walls at East Daming Road 1050');
    const skin = scaled(plan, .996);
    const street = front(skin[0], skin[1]);
    const west = front(skin[6], skin[0]);
    const closed = [skin[6], ...skin, skin[0], skin[1]];
    const width = length(skin[0], skin[1]);
    const podium = 22.1, floors = 18, pitch = 4.1, roof = podium + floors * pitch;
    const stone = finish('ivory granite', 0xdecbb0, .07, .66, .164);
    const shadow = finish('quoin returns', 0xb09c85, .09, .72, .103);
    const spandrel = finish('bronze spandrels', 0x533f39, .32, .44, .032);
    const steel = finish('charcoal frames', 0x222c34, .51, .39);
    const lamp = finish('amber uplights', 0xffc579, .27, .28, 1.12);
    const enamel = finish('vermilion lettering', 0xcf3926, .29, .38, .87);
    const office = new Members(g, curtain(finish('blue grey glass', 0x7894a2, .42, .22, .064), 'laminate'));
    const pearl = new Members(g, finish('cool blinds', 0xa9bcca, .25, .36, .521));
    const honey = new Members(g, finish('warm blinds', 0xc4b18f, .24, .39, .831));
    const foyer = new Members(g, curtain(finish('lobby panes', 0x577887, .34, .24, .196), 'entrance'));
    const bronze = new Members(g, spandrel);
    const mullions = new Members(g, steel);
    const sills = new Members(g, stone);
    const glow = new Members(g, lamp);

    // Two walls below the fifth floor meet the Gongping Road shops on M01.
    // Keep the reveals on this side of the parcel and omit those shop windows.
    const partyBase = (factor: number) => {
      const p = scaled(plan, factor);
      // The shop pilasters turn the corner by up to 415 mm. Stop the
      // plinth inside the two returns rather than filling the shared corner.
      p[0] = between(p[0], p[1], .009);
      const notch = front(p[5], p[6]);
      const end = length(p[5], p[6]) / 2;
      const edge = between(p[5], p[4], .023);
      return [...p.slice(0, 5), edge, planPoint(notch, end + .463, -.472),
        planPoint(notch, end - .612, -.472), planPoint(notch, end - .612), p[6]];
    };
    g.extrude({ points: partyBase(.998) }, -.078, 1.113, shadow);
    g.extrude({ points: partyBase(.991) }, .97, podium - 1.11, spandrel);
    g.extrude({ points: scaled(plan, .952) }, podium - .018, roof - podium - .32, steel);
    g.extrude({ points: partyBase(.997) }, 13.014, .575, stone);
    g.extrude({ points: partyBase(.9985) }, podium - .63, .63, stone);
    g.extrude({ points: scaled(plan, 1.015) }, roof - 1.19, 1.24, stone);
    g.extrude({ points: scaled(plan, 1.022) }, roof - .074, .185, shadow);
    g.extrude({ points: scaled(plan, .967) }, roof + .073, .091, steel);

    const glazing = (set: Members, face: Face, left: number, right: number, lo: number, hi: number,
      u: number, level: number, panes = 2, d = 0) => {
      set.quad(face(right, lo, d), face(right, hi, d), face(left, hi, d), face(left, lo, d),
        u + panes, level, u, level + 1);
    };
    // The office piers are continuous in front of the dark floor bands.
    // A smaller opening light occupies one third of each wide bay.
    const elevation = (i: number, offsets: number[], slitCount = 0) => {
      const face = front(skin[i], skin[(i + 1) % skin.length]);
      const left = offsets[0], right = offsets[offsets.length - 1];
      const joined = i === 5 || i === 6;
      const bottom = joined ? podium + .032 : 1.01;
      const bar = (set: Members, y: number, h: number, d: number, depth: number, l = left, r = right) => {
        // Miter both edges at the corners, including the re-entrant
        // southeast bay. End shop bands square at the party walls.
        const point = (along: number, out: number, height: number) => {
          const corner = along === left ? i + 2 : along === right ? i + 1 : 0;
          const shared = y < podium && ((i === 0 && along === right) || (i === 4 && along === left));
          if (shared) return face(along + (i === 0 ? -.356 : .476), height, out);
          if (!corner) return face(along, height, out);
          const [x, z] = offsetPoint(closed, corner, -out);
          return [x, height, z] as [number, number, number];
        };
        const low = y - h / 2, high = y + h / 2;
        const near = d + depth / 2, far = d - depth / 2;
        const a = point(l, near, low), b = point(r, near, low);
        const c = point(r, far, low), e = point(l, far, low);
        const A = point(l, near, high), B = point(r, near, high);
        const C = point(r, far, high), E = point(l, far, high);
        set.quad(a, b, B, A);
        set.quad(c, e, E, C);
        set.quad(A, B, C, E);
        set.quad(e, c, b, a);
      };
      for (let level = 0; level < floors; level++) {
        const base = podium + pitch * level;
        if (level % 2) {
          bar(bronze, base, 1.12, .047, .163);
          for (const y of [base - .53, base + .53]) bar(mullions, y, .094, .113, .124);
        } else if (level) {
          bar(bronze, base, .67, .032, .149);
          bar(sills, base, .397, .107, .273, offsets[slitCount], right);
        }
        bar(mullions, base + (level % 2 ? 1.62 : 2.89), .092, .05, .164);
      }
      if (!joined) {
        for (const y of [4.9, 9.1, 13.3, 17.7, 21.77]) {
          const lobby = i === 0 && y === 4.9;
          bar(bronze, y, lobby ? .35 : .86, .05, .16);
          if (y === 21.77 || y === 13.3) bar(sills, y, .64, .115, .345);
          else bar(mullions, y + (lobby ? .18 : .408), .104, .107, .142);
          bar(mullions, y - 1.32, .112, .071, .19);
        }
      }
      offsets.slice(1).forEach((b, k) => {
        const a = offsets[k], bayWidth = b - a;
        const narrow = k < slitCount;
        const u = 61 * i + k * 2;
        for (let level = 0; level < floors; level++) {
          const y = podium + pitch * level;
          // Adjacent suites share lights and blinds. The remaining rooms
          // retain the skyline reflection and occupancy shader at distance.
          const suite = Math.floor((k + level % 2) / 2);
          const pattern = Math.abs(Math.sin(13.801 * suite + 18.933 * i + 4.171 * level) * 181.83) % 1;
          const pane = pattern < .117 ? honey : pattern < .225 ? pearl : office;
          if (pane === office || narrow) {
            glazing(pane, face, a, b, y, y + pitch, u, level + 5, narrow ? 1 : 2);
          } else {
            // Recessed transoms divide an occupied suite into a blind,
            // reflected ceiling light and darker glass below the slab.
            const head = y + (level % 2 ? 3.207 : 3.095) - (k % 3) * .056;
            const sill = head - .164;
            const split = a + bayWidth * (bayWidth > 2.88 ? .376 : .5);
            glazing(pane, face, a, b, y, sill, u, level + 5);
            glazing(pane, face, a, split, sill, head, u, level + 5);
            glazing(pane === honey ? glow : pearl, face, split, b, sill, head, u, level + 5);
            glazing(bronze, face, a, b, head, y + pitch, u, level + 5);
          }
        }
        if (!joined) {
          const levels = [1.005, 4.9, 9.1, 13.3, 17.7, podium];
          levels.slice(1).forEach((hi, story) => {
            const set = story < 3 ? foyer : office;
            const l = i === 4 && a === left ? a + .476 : a;
            const r = i === 0 && b === right ? b - .356 : b;
            glazing(set, face, l, r, levels[story], hi, u, story, narrow ? 1 : 2);
          });
        }
        const divided = bayWidth > 2.88 && !narrow;
        if (!narrow) {
          const x = a + bayWidth * (divided ? .376 : .5);
          const lo = i === 0 && k >= 9 && k <= 11 ? 7.12 : bottom;
          panel(g, face, [.112, roof - 1 - lo, .177], [x, (lo + roof - 1) / 2, .045], steel);
        }
        if (k) {
          const pier = narrow ? 1.43 : k === slitCount && slitCount ? 1.17 : bayWidth < 2.4 ? .69 : .914;
          const nose = narrow ? .515 : .394;
          const top = roof - 1.057, foot = narrow ? 13.146 : bottom;
          panel(g, face, [pier, top - foot, nose + .135], [a, (top + foot) / 2, (nose - .135) / 2], shadow);
          panel(g, face, [pier - .081, top - foot + .05, .135],
            [a, (top + foot) / 2 + .006, nose - .033], stone);
          if (narrow) {
            panel(g, face, [.582, 12.405, .445], [a, 7.151, .133], stone);
          } else if (!joined) {
            panel(g, face, [pier + .101, .368, nose + .22], [a, 1.188, nose / 2 - .019], shadow);
          }
          if (!narrow) {
            for (let pair = 1; pair < floors / 2; pair++) {
              const y = podium + pitch * 2 * pair;
              bar(sills, y, .302, nose + .01, .136, a - pier / 2, a + pier / 2);
            }
          }
        }
      });
      const side = i % 2 ? .129 : .17;
      const start = i === 4 ? podium + .032 : bottom;
      panel(g, face, [.172, roof - start - .949, side * 2],
        [left + .054, (roof + start - .949) / 2, .01], steel);
      if (i === 4) panel(g, face, [.172, podium - .81, side * 2], [left + .528, podium / 2 + .596, .01], steel);
    };

    // Street elevation, recessed stair slots to the east and a narrow
    // glazed corner to the west. The river face follows the L-shaped return.
    const cut = -width / 2 + 15.96;
    const fullBay = (width / 2 - 1.39 - cut) / 8;
    const streetCuts = Array.from({ length: 6 }, (_, i) => -width / 2 + 2.66 * i);
    for (let b = 0; b <= 8; b++) streetCuts.push(cut + b * fullBay);
    streetCuts.push(width / 2);
    elevation(0, streetCuts, 6);
    const counts = [0, 6, 3, 1, 5, 4, 5];
    for (let i = 1; i < skin.length; i++) {
      const w = length(skin[i], skin[(i + 1) % skin.length]);
      const wrap = i === 6 || i === 1 ? 1.38 : 0;
      const bays = Array.from({ length: counts[i] + 1 }, (_, k) =>
        -w / 2 + wrap + (w - wrap * 2) * k / counts[i]);
      if (wrap) { bays.unshift(-w / 2); bays.push(w / 2); }
      elevation(i, bays);
    }

    // Bronze revolving vestibule, stepped granite landing and suspended
    // glass roof at the office entrance on East Daming Road.
    const entry = cut + 4.5 * fullBay;
    const opening = 3 * fullBay;
    const door = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) =>
      panel(g, street, [w, h, d], [entry + x, y, z], mat);
    door(0, .472, 1.113, opening + 3.2, 1.112, 2.38, shadow);
    for (let i = 0; i < 6; i++) {
      const top = (6 - i) * .147, toe = -.017 - .003 * i;
      const depth = 2.453 + i * .413;
      door(0, (top + toe) / 2, depth, opening + 3.093 - i * .014, top - toe, .442, shadow);
      door(0, top - .035, depth + .205, opening + 3.008, .061, .114, stone);
    }
    for (let i = 0; i <= 3; i++) {
      const x = (i - 1.5) * fullBay;
      door(x, 4.48, .51, .319, 1.626, .321, steel);
      for (const dx of [-.077, .077]) door(x + dx, 4.48, .679, .065, 1.332, .054, lamp);
      for (const sign of [-1, 1]) door(x, 4.48 + sign * .634, .717, .288, .066, .058, spandrel);
      if (i === 3) break;
      const centre = x + fullBay / 2;
      door(centre, 4.058, .302, fullBay - .58, .248, .408, steel);
      for (const dx of [-1.37, 0, 1.37]) door(centre + dx, 2.53, .242, .127, 3.065, .534, steel);
    }
    const radius = 1.389, segments = 16;
    const drum = (i: number, y: number) => {
      const a = Math.PI * (i / segments - .5);
      return street(entry + Math.sin(a) * radius, y, .243 + Math.cos(a) * radius);
    };
    for (const [y, height] of [[1.084, .153], [4.053, .317]]) {
      const cap = new THREE.CylinderGeometry(radius + .091, radius + .091, height, segments, 1, false,
        -Math.PI / 2, Math.PI);
      onFace(g, street, cap.translate(entry, y, .243), spandrel);
    }
    for (let i = 0; i <= segments; i++) {
      if (i < 5 || (i >= 11 && i < segments)) {
        glazing(foyer, (u, y) => drum(i + u, y), 0, 1, 1.077, 2.539, 7 + i, 0, 1);
        glazing(foyer, (u, y) => drum(i + u, y), 0, 1, 2.605, 4.012, 7 + i, 0, 1);
        glazing(bronze, (u, y) => drum(i + u, y), 0, 1, 2.539, 2.605, 7 + i, 0, 1);
      }
      if (i === 5 || i === 11) {
        bronze.strut(drum(i, 1.092), drum(i, 4.046), .1);
        glow.strut(drum(i, 2.639), drum(i, 2.884), .119);
      } else if (i === 2 || i === 14) mullions.strut(drum(i, 1.082), drum(i, 4.046), .057);
    }
    for (const sign of [-1, 1]) {
      const x = sign * fullBay;
      for (const dx of [-.126, .126]) {
        door(x + dx, 2.408, .465, .045, .963, .053, spandrel);
        for (const y of [2.007, 2.796]) door(x + dx, y, .222, .052, .069, .497, steel);
      }
    }
    door(-fullBay / 2, 3.392, .445, .388, .227, .061, steel);
    wordmark(g, street, font, '1050', [entry - fullBay / 2, 3.392, .469], .338, .124, stone,
      { depth: .031, weight: 0, curveSegments: 1, spacing: .081 });
    door(0, 7.084, 1.942, opening + 1.53, .16, 4.26, office.material);
    for (const d of [.64, 2.24, 4.034]) door(0, 7.086, d, opening + 1.6, .305, .212, steel);
    for (let i = -5; i <= 5; i++) {
      const x = i * (opening + 1.38) / 10;
      door(x, 7.085, 1.984, .157, .393, 4.255, steel);
      if (Math.abs(i) % 2 === 0) {
        mullions.strut(street(entry + x, 8.72, -.019), street(entry + x, 7.14, 3.96), .095, 6);
        glow.strut(street(entry + x, 6.884, .56), street(entry + x, 6.884, 3.91), .076);
      }
    }

    // The projecting metal cap and a setback louvred plant room are visible
    // above the skyline letters. Roof equipment placement is approximate.
    panel(g, street, [29.16, 2.47, 9.6], [2.14, roof + 1.2, -9.283], shadow);
    panel(g, street, [28.94, 2.086, 9.866], [2.14, roof + 1.286, -9.281], steel);
    for (let i = 0; i < 9; i++) {
      const y = roof + .375 + i * .226;
      for (const d of [-4.39, -14.17]) {
        mullions.strut(street(-12.6, y, d), street(16.88, y, d), .289, 4, .109);
      }
    }
    panel(g, street, [30.84, .328, 11.02], [2.123, roof + 2.537, -9.27], steel);
    panel(g, street, [29.72, .166, 10.4], [2.184, roof + 2.764, -9.35], shadow);
    for (const x of [-18.65, 20.73]) {
      for (let j = 0; j < 3; j++) {
        const d = -5.64 - j * 4.82;
        panel(g, street, [4.184, 1.215, 3.818], [x, roof + .707, d], shadow);
        for (const dx of [-.952, .952]) {
          const p = street(x + dx, roof + 1.302, d);
          g.add(new THREE.CylinderGeometry(.81, .833, .246, 12), steel, p);
          for (let t = -2; t <= 2; t++) {
            const r = Math.sqrt(.694 - .076 * t * t);
            mullions.strut(street(x + dx + t * .273, roof + 1.43, d - r),
              street(x + dx + t * .273, roof + 1.43, d + r), .056);
          }
        }
      }
    }

    // Raised roof letters. The compact city font lacks the first character.
    const sign = (face: Face, x: number) => {
      const y = roof + .719;
      panel(g, face, [13.375, 1.926, .433], [x, y, -.256], spandrel);
      wordmark(g, face, font, '地集团', [x + 2.905, y, -.085], 7.21, 1.875, enamel,
        { depth: .264, weight: 0, curveSegments: 1, spacing: .115 });
      const mark = (path: Point[]) => {
        const shape = new THREE.Shape(path.map(([u, v]) => new THREE.Vector2(u, v)));
        const geo = new THREE.ExtrudeGeometry(shape, { depth: .246, bevelEnabled: false });
        g.add(geo.rotateY(-Math.atan2(face(1, 0)[2] - face(0, 0)[2], face(1, 0)[0] - face(0, 0)[0])),
          enamel, face(x - 1.909, y, -.064));
      };
      mark([[-.68, .95], [-.48, .88], [-.78, .383], [-.57, .41], [-.39, .72], [-.21, .623],
        [-.705, -.111], [-.305, -.043], [-.299, -.229], [-.982, -.348], [-1, -.17],
        [-.719, .207], [-1,.178], [-1, .346]]);
      mark([[-1.03, -.653], [-.397, -.476], [-.381, -.65], [-.971, -.85]]);
      mark([[-.298, .904], [.771, .904], [.771, .238], [1.027, .238], [1.027, .067],
        [.448, .067], [.556, -.197], [.843, .052], [.984, -.09], [.673, -.325], [1.048, -.667],
        [.892, -.828], [.45, -.364], [.45, -.814], [.329, -.952], [-.012, -.952],
        [-.081, -.763], [.218, -.761], [.218, .067], [-.343, .067], [-.343, .238],
        [.55, .238], [.55, .406], [-.193, .406], [-.193, .569], [.55, .569],
        [.55, .731], [-.298, .731]]);
      mark([[-.293, -.081], [-.141, .034], [.097, -.171], [-.045, -.299]]);
      mark([[-.331, -.604], [.117, -.305], [.167, -.481], [-.24, -.785]]);
      mark([[-4.62, -.889], [-4.62, .576], [-3.017, 1.008], [-2.458, .58],
        [-3.617, .26], [-3.617, -.722], [-3.291, -.937]]);
      mark([[-3.495, -.619], [-3.495, .156], [-2.333, .485], [-1.798, .068],
        [-1.798, -.709], [-2.863, -.966]]);
    };
    sign(west, 2.361);
    sign(street, -17.069);
    for (const set of [office, pearl, honey, foyer, bronze, mullions, sills, glow]) set.flush();
    return group();
  },
};
