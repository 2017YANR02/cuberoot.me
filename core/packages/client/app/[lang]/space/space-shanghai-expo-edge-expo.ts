import { both, frame, hotelKit, seq, TAU } from './space-shanghai-expo-intercontinental-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// EADG's hotel landscaping and the garden view show clipped evergreens
// with taller, rounded shrubs. The exact planting plan is unresolved.
// Estimate the west bed from five bays of the lobby glazing, keeping the
// foliage inside the strip between the podium and the arrival loop.
// https://www.ea-dg.com/case_show.php?id=239
// https://z.cdrst.com/foto/hotel-sf/17e5a/granderesp/intercontinental-shanghai-expo-an-ihg-hotel-general-123d5ce3.jpg
export const expoEdgeExpo: ShanghaiSite = {
  key: 'expoIntercontinentalWestGarden',
  ways: [],
  requires: [204303344],
  build(lots, material, font) {
    const { g, m, A, box, soft, oval, bar, complete } = hotelKit(lots, material, font);
    g.group.name = 'InterContinental Shanghai Expo west lobby planting';
    const shoots = material(0x688243, .016, .83, .121);
    const shade = material(0x304c31, .011, .87, .095);
    const bark = material(0x483629, .019, .86, .089);
    shoots.name = 'West garden fresh shoots';
    shade.name = 'West garden inner foliage';
    bark.name = 'West garden soil and stems';
    m.leaf.name = 'West garden clipped crowns';
    m.granite.name = 'West garden stone edging';

    // The ground outside is at -1 m, 562 mm below the lobby floor.
    const f = frame(A, -23.29, -12.55, Math.PI / 2, -.562);
    box(f, 0, .055, 0, 11.18, .202, 1.36, bark);
    for (const s of both) {
      box(f, s * 5.642, .08, 0, .11, .234, 1.58, m.granite);
      for (const i of seq(10)) {
        box(f, (i - 4.5) * 1.118, .08, s * .733, 1.111, .234, .112, m.granite);
      }
    }
    soft(f, 0, .539, .102, 11.116, .816, .982, .23, shade, 3);
    for (const i of seq(15)) {
      const x = (i - 7) * .725;
      const y = .858 + .041 * Math.cos(1.9 * i);
      oval(f, x, y, .1, .483, .249, .485, m.leaf, 10, 6);
      for (const s of both) {
        const drift = Math.sin(4.61 * i + s);
        oval(f, x + .123 * drift, y + .024 + .064 * drift, .1 + .317 * s,
          .341 + .057 * drift, .172, .215, drift > .24 ? shoots : m.leaf, 8, 4, .156 * drift);
        oval(f, x - .177 * drift, .673 + .094 * drift, .1 + .442 * s,
          .284, .188, .089, m.leaf, 6, 4, -.211 * drift);
      }
    }

    // Fork each stem below the hedge line. The branches meet the cores
    // of the crowns, with the outer tufts catching light above the seats.
    for (const [x, height, spread] of [[-4.26, 2.39, .81], [-1.17, 1.88, .67], [2.56, 2.58, .89], [4.51, 1.64, .56]]) {
      const fork = f(x, .781, -.351);
      bar(f(x + .063, .105, -.384), fork, .098, bark, 7);
      for (const i of seq(3)) {
        const u = x + (i - 1) * spread * .53;
        const v = i === 1 ? -.238 : .073;
        const y = height - (i === 1 ? .423 : .786 + i * .079);
        bar(fork, f(u, y, v), .054, bark, 6);
        oval(f, u, y, v, spread * .663, .436, .42, shade, 10, 6);
        for (const j of seq(7)) {
          const a = j * TAU / 7 + x;
          oval(f, u + spread * .421 * Math.cos(a), y + .14 + .088 * Math.sin(3 * a),
            v + .262 * Math.sin(a), spread * .38, .253, .222, j % 3 === 1 ? shoots : m.leaf, 8, 4, .28 * Math.sin(a));
        }
      }
    }
    return complete();
  },
};
