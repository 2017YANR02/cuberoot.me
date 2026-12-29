import { DoubleSide } from 'three';
import { between, block, front, length, planPoint, sides, wordmark, type Face, type Plan } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// OSM 1315336999 and node 12174947833. Huazhu lists floors 1 and 2 of
// Nos. 15–18, Lane 533, Jiming Road. The hotel also extends west into S02.
// https://m.huazhu.com/Hotel/Detail/9021850
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// https://img.huazhu.com/hdata_hcube/16a59fd42b017dcf363a8e6d63a2dd74.jpg
// The aerial pair gives the sequence of bays, roof condensers and blind
// screen. Estimate the returns, louvre pitch, light levels and rear glazing.
const way = 1315336999;
const floor = -.235, eave = 9.75, deck = 9.43;
const tau = Math.PI * 2;

export const bankS10: ShanghaiSite = {
  key: 'bankS10', ways: [way],
  build(lots, material, font) {
    const site = block('JI Hotel Shanghai Qiantan Yaohua Road', [-2390, 9296], lots, material);
    const { g, finish, outline } = site;
    const plan = outline(way);
    const grade = -1 - g.group.position.y, footing = grade - .08;
    const width = length(plan[4], plan[5]);
    const axis = front(plan[4], plan[5]);
    // Stations start at the meeting with S02 and run east for 64.3 m.
    const street: Face = (u, y, d) => axis(u - width / 2, y, d);
    const m = {
      stone: new Members(g, finish('Limestone panels', 0xd5cfc4, .046, .76, .021)),
      frame: new Members(g, finish('Blackened bronze', 0x322e2e, .49, .34, .01)),
      slate: new Members(g, finish('Shadow boxes', 0x35404a, .32, .32, .021)),
      metal: new Members(g, finish('Roof and panel joints', 0x858483, .32, .58, .014)),
      bronze: new Members(g, finish('Champagne battens', 0xb29170, .58, .34, .059)),
      glass: new Members(g, regentGlass(finish('Glazing', 0x91a8b6, .19, .16))),
      warm: new Members(g, finish('Dusk lobby', 0xe4a266, .054, .61, .45)),
      amber: new Members(g, finish('Cove lighting', 0xffc675, .08, .27, 1.62)),
      opal: new Members(g, finish('Illuminated lettering', 0xfff6ed, .12, .25, 2.06)),
      leaf: new Members(g, finish('Bamboo screen', 0x48583a, .034, .83, .009)),
    };
    const face = (b: Members, at: Face, l: number, r: number, y: number, top: number, d: number) =>
      b.quad(at(l, y, d), at(r, y, d), at(r, top, d), at(l, top, d), 0, 0, r - l, top - y);
    const box = (b: Members, u: number, y: number, d: number, w: number, h: number, t: number) =>
      solid(b, street, [u, y, d], [w, h, t]);

    // Alternating horizontal bed joints are visible even in the narrower
    // strips flanking the portal. Keep the reveals clear of this cladding.
    function stonework(at: Face, l: number, r: number, lo = floor, hi = 9.51) {
      face(m.stone, at, l, r, lo, hi, 0);
      const n = Math.max(1, Math.round((r - l) / .91));
      for (let i = 0; i < n; i++) {
        const a = l + i * (r - l) / n, b = l + (i + 1) * (r - l) / n;
        if (i) face(m.metal, at, a - .007, a + .007, lo, hi, .009);
        for (let y = 9.378 - (i % 2) * .326; y > lo; y -= .721) {
          if (y + .011 < hi) face(m.metal, at, a, b, y, y + .011, .008);
        }
      }
    }

    function ribs(at: Face, l: number, r: number, lo: number, hi: number, n: number,
      b: Members, d: number, depth: number) {
      const pitch = (r - l) / n;
      for (let i = 0; i < n; i++) {
        solid(b, at, [l + (i + .5) * pitch, (lo + hi) / 2, d], [pitch * .43, hi - lo, depth]);
      }
    }

    // Return the mullions into a real recess. The east end of the lot
    // narrows to zero, so keep backing planes within 0.7 m of the street.
    function shop(at: Face, l: number, r: number, count: number, hotel = false) {
      const c = (l + r) / 2, w = r - l;
      const panel = (b: Members, u: number, y: number, d: number, x: number, h: number, z: number) =>
        solid(b, at, [u, y, d], [x, h, z]);
      for (const edge of [l + .11, r - .11]) {
        panel(m.frame, edge, (8.54 + floor) / 2, -.208, .22, 8.54 - floor, .965);
      }
      panel(m.frame, c, 8.268, -.207, w, .544, .961);
      panel(m.frame, c, 4.65, -.216, w - .34, 1.8, .815);
      panel(m.frame, c, floor + .125, -.122, w - .34, .25, .635);
      if (hotel) ribs(at, l + .235, r - .235, 3.77, 5.53, 76, m.bronze, .221, .114);
      else {
        for (const y of [3.86, 5.46]) panel(m.slate, c, y, .203, w - .42, .044, .074);
      }
      const a = l + .218, b = r - .218;
      for (const [lo, hi] of [[floor + .234, 3.76], [5.54, 8.01]]) {
        const pitch = (b - a) / count, mid = (lo + hi) / 2;
        for (let j = 0; j < count; j++) {
          const start = a + pitch * j, end = start + pitch;
          const eastDoor = count === 15 && j === count - 1 && lo < 1;
          const lit = (hotel && lo < 1) || eastDoor;
          face(lit ? m.warm : m.slate, at, start, end, lo, hi, -.65);
          if (lo > 1) {
            const draw = j % 5 === 1 ? .74 : j % 4 === 2 ? .36 : .13;
            face(j % 3 === 0 ? m.metal : m.frame, at, start, start + draw * pitch, lo, hi, -.48);
            if (j % 3 === 0) panel(m.frame, start + pitch / 2, hi - .51, -.042, pitch, .068, .185);
          } else if (eastDoor) {
            panel(m.frame, start + pitch / 2, 2.817, -.042, pitch, .112, .184);
            panel(m.bronze, start + .125, 1.178, .086, .042, .631, .061);
          } else if (lit) {
            // Warm horizontal reveals above the shelving in the lobby.
            panel(m.amber, start + pitch / 2, hi - .35, -.605, pitch, .051, .056);
            panel(m.bronze, start + pitch / 2, lo + .449, -.483, pitch, .898, .214);
            if (j < 3) for (const offset of [1.42, 1.97, 2.52]) {
              panel(m.frame, start + pitch / 2, lo + offset, -.542, pitch, .052, .185);
            }
          }
          face(m.glass, at, start, end, lo, hi, -.104);
        }
        for (let i = 0; i <= count; i++) {
          panel(m.frame, a + pitch * i, mid, -.038, i % 3 === 0 ? .116 : .062, hi - lo, .191);
        }
        for (const y of [lo, hi]) panel(m.frame, c, y, -.277, w - .389, .087, .876);
      }
      stonework(at, l, r, 8.54);
    }

    function screen(l: number, r: number) {
      const c = (l + r) / 2, w = r - l;
      face(m.slate, street, l, r, floor, 9.37, -.3);
      for (const u of [l + .178, r - .178]) box(m.frame, u, 4.57, .058, .356, 9.61, .905);
      box(m.frame, c, 9.277, .052, w, .244, .907);
      box(m.frame, c, 3.824, .001, w - .63, .232, .692);
      ribs(street, l + .36, r - .36, 3.917, 9.16, 22, m.frame, .022, .528);
      for (const u of [l + .521, c, r - .521]) box(m.frame, u, 1.708, -.05, .127, 3.882, .427);
      face(m.glass, street, l + .333, r - .333, floor, 3.73, -.172);
      stonework(street, l, r, 9.38);
    }

    // Fabricated channel letters match the photographed physical sign.
    // 季 is absent from sign-font.json. Fold its strokes on this fascia.
    function sign(c: number) {
      const ink = m.opal.material;
      for (const [i, letter] of [...'全季酒店'].entries()) {
        const x = c + (i - 1.5) * 1.258;
        if (letter !== '季') {
          wordmark(g, street, font, letter, [x, 4.675, .304], .862, .713, ink,
            { weight: 0, depth: .053, curveSegments: 2 });
          continue;
        }
        const strokes: Plan[] = [
          [[.305, .356], [-.298, .301]], [[-.351, .197], [.343, .197]],
          [[0, .331], [0, -.009]], [[-.062, .205], [-.196, .097], [-.36, .027]],
          [[.066, .206], [.198, .094], [.351, .033]], [[-.211, -.021], [.21, -.021], [0, -.135]],
          [[0, -.113], [0, -.301], [-.035, -.341], [-.145, -.341]], [[-.347, -.176], [.346, -.176]],
        ];
        for (const stroke of strokes) {
          m.opal.chain(stroke.map(([u, y]) => street(x + u, 4.675 + y, .331)), .054);
        }
      }
      const badge: Face = (u, y) => street(c + 2.509 + u, 5.038 + y, .344);
      m.opal.chain(Array.from({ length: 20 }, (_, k) => badge(.184 * Math.cos(tau * k / 20),
        .184 * Math.sin(tau * k / 20))), .024, 4, true);
      for (const s of [-.061, .061]) m.opal.strut(badge(s, -.101), badge(s, .101), .031);
      m.opal.strut(badge(-.061, 0), badge(.061, 0), .031);
      box(m.frame, c, 3.285, -.408, 2.12, .446, .119);
      wordmark(g, street, font, 'JI HOTEL', [c, 3.285, -.336], 1.968, .211, ink,
        { weight: 0, depth: .019, curveSegments: 2, spacing: .117 });
    }

    function revolvingDoor(c: number) {
      const radius = 1.267, centre = -1.813;
      const point = (a: number, y: number, r = radius) =>
        street(c + r * Math.cos(a), y, centre + r * Math.sin(a));
      const disc = Array.from({ length: 32 }, (_, i) =>
        planPoint(street, c + 1.316 * Math.cos(tau * i / 32), centre + 1.316 * Math.sin(tau * i / 32)));
      g.extrude({ points: disc }, 2.652, .277, m.frame.material);
      g.extrude({ points: disc }, floor, .039, m.metal.material);
      for (const base of [0, Math.PI]) {
        const angles = Array.from({ length: 9 }, (_, i) => base - .792 + i * .198);
        for (let k = 1; k < angles.length; k++) {
          const a = angles[k - 1], b = angles[k];
          m.glass.quad(point(a, floor), point(a, 2.67), point(b, 2.67), point(b, floor));
        }
        for (const a of [base - .792, base, base + .792]) {
          m.frame.strut(point(a, floor), point(a, 2.684), .083);
        }
        for (const y of [floor + .075, 2.621]) m.frame.chain(angles.map(a => point(a, y)), .088);
      }
      for (let k = 0; k < 3; k++) {
        const a = .41 + k * tau / 3;
        m.glass.quad(point(a, floor, 0), point(a, 2.65, 0), point(a, 2.65), point(a, floor));
        m.frame.strut(point(a, floor), point(a, 2.661), .081);
        for (const y of [floor + .112, .871]) {
          m.frame.strut(point(a, y, 0), point(a, y), .078);
        }
      }
      m.frame.strut(street(c, floor, centre), street(c, 2.67, centre), .118, 8);
    }

    // Three opal globes above the reception desk are visible through the
    // entry drum. https://img.huazhu.com/hdata_hcube/12a6781efacc8eb0fb2d5f0c3316c791.jpg
    function globe(u: number, y: number, d: number, r: number) {
      const p = (i: number, j: number) => {
        const a = i * tau / 8, b = (j - 2) * tau / 8;
        return street(u + r * Math.cos(a) * Math.cos(b), y + r * Math.sin(b),
          d + r * Math.sin(a) * Math.cos(b));
      };
      m.bronze.strut(street(u, y + r, d), street(u, 3.403, d), .016);
      for (let i = 0; i < 8; i++) {
        m.amber.triangle(p(i, 0), p(i, 1), p(i + 1, 1));
        for (let j = 1; j < 3; j++) {
          m.amber.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j));
        }
        m.amber.triangle(p(i, 3), p(i, 4), p(i + 1, 3));
      }
    }

    function entrance(l: number, r: number) {
      const c = (l + r) / 2, w = r - l;
      for (const s of [-1, 1]) {
        const u = c + s * (w / 2 - .154);
        box(m.frame, u, 4.85, -.793, .308, 10.17, 2.309);
        box(m.metal, u, 4.83, .373, .064, 10.13, .046);
        box(m.frame, c + 1.91 * s, 1.258, -1.788, .081, 2.987, .091);
        face(m.glass, street, c + 1.23 * s, c + (w / 2 - .29) * s, floor, 3.014, -1.831);
      }
      box(m.frame, c, 9.838, -.785, w + .07, .243, 2.283);
      box(m.metal, c, 9.864, .372, w - .295, .064, .045);
      box(m.frame, c, 3.609, -.758, w - .47, .205, 2.169);
      box(m.frame, c, 4.62, -.049, w - .58, 1.917, .361);
      ribs(street, l + .321, r - .321, 3.723, 5.559, 44, m.bronze, .171, .185);
      box(m.amber, c, 3.748, .275, w - .646, .059, .059);
      face(m.slate, street, l + .238, r - .238, 5.55, 9.81, -.445);
      face(m.glass, street, l + .238, r - .238, 5.55, 7.85, -.253);
      ribs(street, l + .314, r - .314, 5.54, 9.817, 19, m.frame, -.053, .523);
      box(m.frame, c, 5.597, .107, w - .52, .093, .313);
      box(m.frame, c, 3.173, -1.787, w - .38, .638, .248);
      // Limestone lobby floor and deep returns, with lit reception desk
      // behind the revolving leaves. Lift the finish clear of the slab.
      box(m.stone, c, floor - .086, -1.842, w - .37, .208, 4.885);
      box(m.metal, c, grade - .015, .669, w - .35, .156, .594);
      face(m.warm, street, l + .38, r - .24, floor, 3.47, -4.218);
      box(m.amber, c, 3.135, -4.087, w - .728, .094, .115);
      box(m.stone, c + 1.477, floor + .504, -3.681, 2.292, 1.008, .817);
      box(m.amber, c + 1.477, floor + .147, -3.263, 2.284, .071, .073);
      box(m.bronze, c + 1.477, floor + 1.035, -3.681, 2.359, .096, .868);
      for (const u of [c + 1.016, c + 1.879]) {
        box(m.frame, u, floor + 1.191, -3.487, .417, .237, .061);
        box(m.metal, u, floor + 1.199, -3.448, .375, .199, .025);
      }
      globe(c - .927, 2.397, -3.568, .225);
      globe(c - .535, 2.748, -3.428, .181);
      globe(c - 1.38, 2.634, -3.624, .193);
      for (const s of [-1, 1]) {
        const u = c + s * (w / 2 - .332);
        box(m.bronze, u, 1.632, -3.04, .137, 3.741, 2.367);
        box(m.amber, u - s * .087, 2.982, -3.041, .055, .071, 2.319);
      }
      revolvingDoor(c);
      sign(c);
    }

    // The east end of the wedge is very acute. Intersect the two inside
    // corners of the coping with the tower party walls instead of letting
    // rectangular end caps enter S02 and S03.
    function streetCap(b: Members, lo: number, hi: number, depth: number, out: number) {
      const [x, z] = planPoint(street, 0, 1), [u, v] = plan[5];
      const mitre = (i: number, j: number) => {
        const a = plan[i], q = plan[j];
        const reach = (a[0] - q[0]) * (x - u) + (a[1] - q[1]) * (z - v);
        return between(a, q, depth / reach);
      };
      const points = [mitre(5, 0), mitre(4, 3), plan[4], planPoint(street, width, out),
        planPoint(street, 0, out), plan[5]];
      g.extrude({ points }, lo, hi - lo, b.material);
    }

    // The courtyard and west return are the only other exposed facades.
    // The 27 m west party wall and both north-east edges meet S02 and S03.
    g.extrude({ points: plan }, footing, floor - footing, m.metal.material);
    // The fascia masks the full thickness of the slab at its outer edge.
    g.extrude({ points: plan }, deck - .06, .06, m.metal.material);
    sides(plan, (a, b, i, span) => {
      const at = front(a, b), h = span / 2;
      if (i === 0 || i === 1) {
        stonework(at, -h, -h + 1.74);
        shop(at, -h + 1.74, h - 1.74, i ? 10 : 7);
        stonework(at, h - 1.74, h);
      } else if (i === 4) {
        streetCap(m.frame, 9.36, 9.674, .178, .108);
        streetCap(m.metal, 9.614, eave, .211, .167);
        return;
      } else {
        face(m.slate, at, -h, h, floor, deck, -.013);
        return;
      }
      const run = i === 1 ? span - .012 : span;
      solid(m.frame, at, [0, 9.517, -.035], [run, .313, .285]);
      solid(m.metal, at, [0, eave - .068, -.022], [run, .136, .377]);
    });
    stonework(street, 0, 1.19);
    entrance(1.19, 7.41);
    stonework(street, 7.41, 9.13);
    shop(street, 9.13, 18.95, 10, true);
    stonework(street, 18.95, 20.33);
    box(m.frame, 20.922, 4.648, -.043, 1.184, 9.766, .426);
    stonework(street, 21.514, 23.13);
    shop(street, 23.13, 33.41, 9);
    stonework(street, 33.41, 35.36);
    screen(35.36, 42.68);
    stonework(street, 42.68, 44.62);
    shop(street, 44.62, 60.26, 15);
    stonework(street, 60.26, width);

    // The aerial shows individual pale condenser cabinets on the south
    // edge. Stop before the wedge becomes narrower than their footprints.
    for (let i = 0; i < 28; i++) {
      const u = 22.57 + i * 1.325, d = -1.014, y = deck + .49;
      for (const s of [-1, 1]) box(m.frame, u + s * .312, deck + .062, d, .088, .124, .524);
      box(m.stone, u, y, d, 1.009, .742, .469);
      const ring = Array.from({ length: 12 }, (_, j) =>
        street(u - .107 + .293 * Math.cos(tau * j / 12), y + .293 * Math.sin(tau * j / 12), d + .239));
      for (let j = 0; j < ring.length; j++) {
        m.slate.triangle(street(u - .107, y, d + .239), ring[j], ring[(j + 1) % ring.length]);
      }
      m.metal.chain(ring, .032, 4, true);
      for (const dy of [-.145, -.045, .055, .155]) {
        face(m.metal, street, u - .331, u + .117, y + dy, y + dy + .021, d + .249);
      }
    }
    for (const u of [8.7, 11.3, 13.9]) {
      box(m.metal, u, deck + .631, -5.14, 2.26, 1.262, 1.35);
      for (let j = 0; j < 9; j++) box(m.slate, u, deck + .139 + j * .121, -4.453, 2.14, .047, .121);
      box(m.stone, u, deck + 1.297, -5.14, 2.318, .084, 1.402);
    }

    // A stepped condenser screen sits above the hotel roof. The three
    // bays use different cabinet widths and grille spacing, matching the
    // irregular service edge seen in the aerial rather than one long box.
    for (const [u, w, h, d] of [[5.3, 3.2, .92, -4.92], [17.1, 4.7, 1.28, -4.96], [31.6, 2.6, .74, -4.9]]) {
      box(m.metal, u, deck + h / 2 + .08, d, w, h, 1.18);
      box(m.stone, u, deck + h + .16, d, w + .18, .16, 1.34);
      const count = Math.max(3, Math.floor(w / .62));
      for (let j = 0; j < count; j++) {
        const x = u + (j + .5) * w / count - w / 2;
        box(m.slate, x, deck + .15 + h * .48, d - .612, .044, h * .68, .028);
      }
    }

    // A narrow bamboo screen masks only the ground-floor glass of the
    // hotel, leaving the entrance and the bronze register above it clear.
    m.leaf.material.side = DoubleSide;
    for (let i = 0; i < 51; i++) {
      const u = 7.986 + i * .231, d = .456 + .142 * Math.sin(i * 7.29);
      const h = 1.78 + .72 * Math.sin(i * 1.128) + .216 * Math.cos(i * .594);
      m.leaf.strut(street(u, grade - .022, d), street(u + .064, h, d), .027);
      for (let j = 0; j < 18; j++) {
        const a = j * 2.4 + i * 1.35, y = h - (h - grade - .133) * j / 18;
        const x = Math.cos(a), z = Math.sin(a);
        const root = street(u + .064 * (1 - j / 18), y, d);
        const fork = street(u + .186 * x, y + .193, d + .137 * z);
        m.leaf.triangle(root, fork, street(u + .316 * x, y + .107, d + .235 * z));
        for (const s of [-1, 1]) {
          const dx = .126 * x - s * .154 * z, dz = .124 * z + s * .153 * x;
          m.leaf.triangle(fork, street(u + dx, y + .279, d + dz),
            street(u + dx * 1.65, y + .094, d + dz * 1.64));
        }
      }
    }
    for (const b of Object.values(m)) b.flush();
    return site.group();
  },
};
