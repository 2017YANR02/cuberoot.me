import { block, front, length, panel, planPoint, ribbon, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// One survey ring from Zhapu Road to Wusong Road. The low shopfront links
// three very different upper volumes. The 12 m OSM fallback is not a height.
// https://www.openstreetmap.org/way/744535442
// https://www.shasds.cn/  16 levels, 3.7 m, 680 sqm typical office, photos 1/2/5
// https://www.hkslwds.cn/  B 11 levels and C 23 levels, 4 m, photos 1 and 3
// https://vanshidc.com/loupan/sen-lin-wan-tower.html  east elevation and entrance
const way = 744535442;

export const bankA02: ShanghaiSite = {
  key: 'bankA02',
  ways: [way],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Haining Road Aisi and Senlinwan', [-1499.6, 55.35], lots, material);
    const lot = outline(way);
    if (lot.length !== 4 || Math.abs(length(lot[3], lot[2]) - 158.894) > .02 ||
      Math.abs(length(lot[1], lot[2]) - 30.719) > .02) {
      throw new Error('Review the Haining Road and Wusong Road corner on way/744535442');
    }
    const stone = finish('pearl stone', 0xd0c8bc, .066, .66);
    const sill = finish('silver reveals', 0x9ba2a4, .45, .39);
    const granite = finish('polished red granite', 0x644f4b, .25, .44);
    const ink = finish('bronze channels', 0x372e30, .48, .39);
    const glass = finish('teal vision panes', 0x395966, .53, .26);
    const blue = finish('silver blue spandrels', 0x668795, .42, .32);
    const offices = finish('cool occupied bays', 0x849eaa, .23, .4, .93);
    const lamp = finish('lit blinds', 0xb09d85, .17, .48, 1.48);
    const red = finish('vermilion signs', 0xb23028, .24, .5, .42);
    type Finish = typeof stone;
    const road = front(lot[3], lot[2]), yard = front(lot[1], lot[0]);
    const wusong = front(lot[2], lot[1]), zhapu = front(lot[0], lot[3]);
    const deck = 13.46;
    // u increases towards Zhapu. All tower setbacks below are measured
    // back from the Haining frontage, estimated from the oblique views.
    const corner = (u: number, back: number) => planPoint(road, u, -back);
    function sheet(f: Face, a: number, b: number, y: number, top: number, d: number, m: Finish) {
      ribbon(g, [f(a, top, d), f(b, top, d)], [f(a, y, d), f(b, y, d)], m);
    }
    function box(f: Face, u: number, y: number, d: number, w: number, h: number, depth: number, m: Finish) {
      panel(g, f, [w, h, depth], [u, y, d], m);
    }
    function blade(f: Face, u: number, y: number, top: number, w: number, out: number, m: Finish) {
      box(f, u, (top + y) / 2, (out - .035) / 2, w, top - y, out + .035, m);
    }

    // Three-storey podium. Opposite the cinema the drum is centred just
    // west of the FamilyMart door. The rear court has narrow stone piers.
    g.extrude({ points: lot }, -.421, deck + .421, granite);
    function shop(a: number, b: number, i: number) {
      const w = b - a, mid = (a + b) / 2;
      box(road, mid, 2.112, .043, w - .21, 3.16, .154, ink);
      for (let j = 0; j < 4; j++) {
        const x = a + .174 + (w - .348) * j / 4;
        const end = x + (w - .348) / 4 - .044;
        sheet(road, x, end, .685, 3.562, .135, (i + j) % 5 === 1 ? lamp : glass);
        sheet(road, x, end, 3.044, 3.55, .143, i % 4 === 0 ? offices : blue);
      }
      box(road, mid, 3.04, .141, w - .32, .057, .075, sill);
      box(road, mid, 4.05, .128, w - .17, .824, .298, i % 7 === 2 ? red : i === 19 ? offices : ink);
      for (let j = -1; j <= 1; j++) blade(road, mid + j * (w - .348) / 4, .61, 3.596, .051, .166, sill);
      box(road, mid, .426, .08, w - .123, .416, .319, ink);
      box(road, mid, 4.428, .197, w - .074, .073, .478, sill);
      for (const hand of [-1, 1]) box(road, mid + hand * .126, 1.79, .198, .051, .88, .136, sill);
    }
    for (let i = 0; i < 20; i++) shop(-79.32 + 7.044 * i, -79.32 + 7.044 * (i + 1), i);
    shop(65.62, 71.32, 21);
    shop(71.32, 79.28, 22);
    const drum = 63.59;
    for (let i = 0; i < 4; i++) {
      const top = .144 * (4 - i);
      box(road, drum, (top - .393) / 2, .993 + i * .164, 15.37 + i * .052,
        top + .393, 2.14 + i * .319, ink);
    }
    box(road, 57.978, 4.05, .274, 6.82, .435, .061, stone);
    box(road, 68.47, 4.05, .266, 5.405, .672, .078, red);
    wordmark(g, road, font, '全家', [57.978, 4.05, .291], 1.079, .36, glass, { weight: 0, depth: .061, curveSegments: 1 });
    const arc: Plan = [];
    for (let i = 0; i <= 16; i++) {
      const t = Math.PI * i / 16;
      arc.push(planPoint(road, drum - 1.956 * Math.cos(t), 1.792 * Math.sin(t) - .043));
    }
    g.extrude({ points: arc }, 3.371, .438, ink);
    g.extrude({ points: arc }, .539, .071, sill);
    for (let i = 0; i < 16; i++) {
      const f = front(arc[i + 1], arc[i]), w = length(arc[i], arc[i + 1]);
      if (i < 5 || i > 10) sheet(f, -w / 2, w / 2, .594, 3.414, 0, glass);
      if ([0, 2, 4, 11, 13, 15].includes(i)) blade(f, 0, .582, 3.396, .072, .051, ink);
    }
    box(road, drum, 2.038, .031, 3.678, 2.876, .11, glass);
    blade(road, drum, .565, 3.397, .149, .388, granite);
    for (const sign of [-1, 1]) {
      box(road, drum + sign * .877, 2.051, .117, 1.449, 2.511, .132, offices);
    }

    // Deep inclined fins in the two-storey display strip, separate from
    // the glazed shop doors. The upper brown parapet stays continuous.
    for (let i = 0; i < 16; i++) {
      const x = -74 + 7.46 * i;
      box(road, x, 8.09, .055, 7.202, 6.96, .18, glass);
      for (let j = 0; j < 4; j++) {
        sheet(road, x - 3.5 + j * 1.76, x - 1.81 + j * 1.76, 4.792, 11.464,
          .16, (i + j) % 6 === 0 ? offices : blue);
      }
      g.beam(road(x - 3.61, 4.484, .176), road(x - 2.07, 11.729, .176), .482, granite, .655);
      box(road, x, 11.701, .146, 7.453, .235, .423, ink);
    }
    for (let i = 0; i < 15; i++) {
      const x = 44.48 + i * 2.302;
      sheet(road, x, x + 2.242, 4.722, 10.825, .049, i % 4 === 0 ? blue : glass);
      blade(road, x, 4.643, 10.923, .092, .121, ink);
    }
    box(road, 0, 13.282, .057, 158.88, .313, .312, ink);
    for (const x of [-48.2, 22.5, 46.87]) {
      box(road, x, 9.16, .374, 1.188, 8.734, .862, ink);
      box(road, x, 9.16, .798, .857, 8.261, .081, red);
    }
    for (const f of [zhapu, wusong]) {
      for (const hand of [-1, 1]) {
        box(f, hand * 9.05, 6.94, .091, 8.092, 10.083, .243, ink);
        for (let j = 0; j < 4; j++) {
          const x = hand * 9.05 - 3.874 + 1.971 * j;
          sheet(f, x, x + 1.846, 1.028, 11.794, .221, j === 2 ? offices : glass);
        }
      }
    }
    for (let i = 0; i < 35; i++) {
      const x = (i - 17) * 4.47;
      const w = i < 8 ? 1.81 : 3.953;
      box(yard, x, 6.641, .041, w, 11.992, .136, ink);
      for (let j = 0; j < 3; j++) {
        sheet(yard, x - w / 2 + .072, x + w / 2 - .072, 1.022 + j * 3.914, 4.295 + j * 3.914,
          .126, (i * 3 + j) % 8 === 0 ? lamp : blue);
      }
    }
    // The Wusong entrance photograph shows a six-rail glass canopy, central
    // silver pier, paired sliding leaves and three shallow granite treads.
    for (let i = 0; i < 3; i++) {
      const top = .167 * (3 - i);
      box(wusong, 0, (top - .404) / 2, .886 + .155 * i, 8.71 + .12 * i,
        top + .404, 1.95 + .3 * i, sill);
    }
    box(wusong, 0, 2.98, .04, 8.6, 5.27, .173, glass);
    for (const side of [-1, 1]) {
      blade(wusong, side * 4.185, .42, 5.91, .756, 1.232, granite);
      for (const u of [.413, 2.059]) {
        sheet(wusong, side * u - (side < 0 ? 1.604 : 0), side * u + (side > 0 ? 1.604 : 0),
          .535, 3.531, .148, u > 1 ? glass : lamp);
      }
      box(wusong, side * 2, 1.963, .157, 3.324, .083, .038, stone);
    }
    blade(wusong, 0, .468, 5.334, .758, .456, sill);
    box(wusong, 0, 3.632, .202, 7.701, .206, .426, sill);
    box(wusong, 0, 5.395, 1.177, 9.226, .135, 2.606, blue);
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * 1.673;
      box(wusong, u, 5.246, 1.127, .128, .196, 2.372, sill);
      for (const side of [-1, 1]) {
        g.beam(wusong(u, 5.222, 2.156), wusong(u + side * .145, 5.374, 2.336), .039, ink);
      }
    }

    // The long north and rear lights are grouped by office, with blinds
    // behind a projecting grid. The occupancy pattern is illustrative.
    function ribbonWindows(f: Face, span: number, n: number, levels: number, pitch: number, seed: number) {
      const bay = span / n;
      for (let i = 0; i < levels; i++) {
        const low = deck + i * pitch + .924, top = low + .554 * pitch;
        box(f, 0, (low + top) / 2, .012, span, top - low, .06, glass);
        box(f, 0, top + .018, .028, span + .067, .079, .114, ink);
        box(f, 0, low - .096, .09, span + .188, .219, .254, sill);
        for (let j = 0; j < n; j++) {
          const x = j * bay - span * .5, k = (i * 47 + Math.floor(j / 2) * 17 + i * j + seed) % 29;
          if (k < 12) sheet(f, x + .062, x + bay - .062, low + .028, top - .056, .056,
            k < 2 ? lamp : k < 5 ? offices : blue);
          if (k < 5) sheet(f, x + .079, x + bay - .079, top - .186 - .046 * k, top - .064, .075, sill);
        }
      }
      for (let j = 0; j <= n; j++) {
        blade(f, j * bay - span / 2, deck - .024, deck + levels * pitch, .076, .123,
          j % 5 === 0 ? sill : stone);
      }
    }
    function punched(f: Face, axes: number[], levels: number, pitch: number, width: number) {
      for (let i = 0; i < levels; i++) {
        const base = deck + i * pitch;
        axes.forEach((x, j) => {
          sheet(f, x - width / 2, x + width / 2, base + 1.036, base + pitch - .81,
            .037, (i * 5 + j * 9) % 17 < 3 ? offices : glass);
        });
        sheet(f, axes[0] - 1.42, axes[axes.length - 1] + 1.42, base + .36, base + .408, .024, sill);
      }
    }

    // Aisi's bowed street facade terminates in two tall stone blades.
    const aTop = deck + 13 * 3.7;
    const bow: Face = (u, y, d = 0) => road(63.3 + u, y, -1.397 - .0147 * u * u + d);
    const nose: Plan = Array.from({ length: 13 }, (_, j) => planPoint(bow, (j - 6) * 2.037));
    const aLeft = corner(51.078, 29.98), aRight = corner(75.522, 29.98);
    g.extrude({ points: [...nose, aRight, aLeft] }, deck - .152, aTop - deck + 2.539, stone);
    for (let j = 0; j < 12; j++) {
      const f = front(nose[j + 1], nose[j]), w = length(nose[j], nose[j + 1]);
      for (let i = 0; i < 13; i++) {
        const y = deck + 3.7 * i + .824;
        sheet(f, -w / 2, w / 2, y, y + 2.176, .041,
          (i * 7 + j * 3) % 19 < 3 ? lamp : j % 3 === 0 ? blue : glass);
      }
      blade(f, -w / 2 + .052, deck - .063, aTop + 2.311, .091, .124, sill);
    }
    for (const hand of [-1, 1]) {
      box(road, 63.3 + hand * 12.237, (deck + aTop + 4.36) / 2, -15.581,
        .978, aTop - deck + 4.512, 28.495, stone);
      const side = (u: number, y: number, d = 0) => road(63.3 + hand * (12.726 + d), y, -15.581 - hand * u);
      punched(side, [-9.59, 2.24, 4.26], 13, 3.7, 1.342);
      for (let j = -6; j <= 6; j++) {
        sheet(side, j * 2.14, j * 2.14 + .047, deck, aTop + 4.319, .016, sill);
      }
    }
    ribbonWindows(front(aLeft, aRight), 20.924, 10, 13, 3.7, 4);
    wordmark(g, bow, font, 'ACE', [0, aTop + 1.085, -.056], 6.75, 1.888, ink,
      { weight: 0, depth: .381, curveSegments: 2 });

    // The setback middle block has an uninterrupted run of horizontal
    // blue glazing, with small punched windows on the end walls.
    const bTop = deck + 8 * 4, bX = 5.4;
    box(road, bX, (bTop + deck + 1.94) / 2, -16.48, 52.341, bTop - deck + 2.18, 24.76, stone);
    const bNorth: Face = (u, y, d = 0) => road(bX + u, y, -4.1 + d);
    const bCourt: Face = (u, y, d = 0) => road(bX - u, y, -28.86 - d);
    ribbonWindows(bNorth, 48.736, 27, 8, 4, 8);
    ribbonWindows(bCourt, 48.21, 25, 8, 4, 12);
    for (const hand of [-1, 1]) {
      const flank: Face = (u, y, d = 0) => road(bX + hand * (26.1705 + d), y, -16.48 - hand * u);
      punched(flank, [-9.81, -6.65, -3.49, 0, 3.49, 6.65, 9.81], 8, 4, 1.689);
      box(road, bX + hand * 24.896, (bTop + deck + 3.9) / 2, -15.591, 2.41, bTop - deck + 4.01, 24.913, stone);
    }

    // C faces the Wusong footbridge. Two high end blades and a recessed
    // north curtain rise above a row of alternating metal and glass bands.
    const cTop = deck + 20 * 4, cX = -53.45;
    box(road, cX, (cTop + deck + 3.768) / 2, -15.41, 48.86, cTop - deck + 4.172, 27.72, stone);
    const cNorth: Face = (u, y, d = 0) => road(cX + u, y, -1.55 + d);
    const cCourt: Face = (u, y, d = 0) => road(cX - u, y, -29.27 - d);
    const cEnd: Face = (u, y, d = 0) => road(cX - 24.43 - d, y, -15.41 + u);
    const cWest: Face = (u, y, d = 0) => road(cX + 24.588 + d, y, -15.547 - u);
    for (const hand of [-1, 1]) {
      box(road, cX + hand * 22.46, (cTop + deck + 6.224) / 2, -15.547,
        4.256, cTop - deck + 6.434, 29.292, stone);
      box(cEnd, hand * 11.624, (cTop + deck + 7.215) / 2, .057, 5.51,
        cTop - deck + 7.481, 1.329, stone);
    }
    ribbonWindows(cCourt, 40.805, 21, 20, 4, 24);
    // The deep stack of sun breakers faces Zhapu Road between the towers.
    punched(cWest, [-9.63, -7.364, 7.364, 9.63], 20, 4, 1.372);
    box(cWest, 0, (deck + cTop) / 2, .039, 10.18, cTop - deck + .03, .157, glass);
    for (let i = 0; i < 20; i++) {
      const y = deck + 4 * i;
      box(cWest, 0, y + .52, .301, 10.047, .517, .722, stone);
      for (const sign of [-1, 1]) {
        sheet(cWest, sign * 2.52 - 2.237, sign * 2.52 + 2.237, y + .864, y + 3.74,
          .153, (i + sign) % 4 === 0 ? lamp : blue);
      }
    }
    for (const x of [-5.211, 0, 5.211]) blade(cWest, x, deck - .05, cTop + 3.655, .367, .739, stone);
    sheet(cNorth, -20.788, 20.788, deck, cTop, .05, glass);
    sheet(cEnd, -9.183, 9.183, deck, cTop, .214, glass);
    for (let i = 0; i < 20; i++) {
      const y = deck + 4 * i;
      box(cNorth, 0, y + .548, .061, 41.32, 1.107, .236, i < 10 ? stone : blue);
      box(cEnd, 0, y + .61, .215, 18.442, .917, .469, blue);
      for (let j = 0; j < 21; j++) {
        const x = -20.248 + j * 1.93;
        const k = (Math.floor(j / 2) * 17 + i * 7 + Math.floor(j / 3) * 11 + i * j) % 41;
        if (k < 25) sheet(cNorth, x + .043, x + 1.872, y + 1.189, y + 3.912, .104,
          k < 3 ? lamp : k < 9 ? offices : blue);
        if (k < 9) sheet(cNorth, x + .083, x + 1.83, y + 3.324 + .042 * k, y + 3.851, .125, sill);
      }
      for (const side of [-1, 1]) {
        sheet(cEnd, side * 7.61 - .68, side * 7.61 + .68, y + 1.312, y + 2.769, .275, offices);
        const x = side * (1.536 + 1.73 * (i % 3));
        sheet(cEnd, x - .793, x + .793, y + 1.213, y + 3.85, .287, i % 4 === 0 ? lamp : blue);
      }
    }
    for (let i = -10; i <= 10; i++) blade(cNorth, i * 1.93 - .944, deck - .01, cTop, .086, .208, sill);
    for (let i = -5; i <= 5; i++) blade(cEnd, i * 1.731, deck - .024, cTop + .025, .134, .506, sill);
    box(cNorth, 0, cTop + .442, .214, 41.376, .835, .558, ink);
    box(cEnd, 0, cTop + 2.018, .393, 17.919, 4.219, .853, stone);

    // The city font lacks 森. Set the lower 林 and the upper four strokes separately.
    const nameplate = { weight: 0, depth: .177, curveSegments: 1 };
    wordmark(g, cEnd, font, '林湾大厦', [1.564, cTop + 2.41, .791], 12.512, 2.106, ink, nameplate);
    wordmark(g, cEnd, font, '林', [-6.256, cTop + 1.943, .795], 2.832, 1.153, ink, nameplate);
    const stroke = (x: number, y: number, u: number, v: number, depth: number) => {
      g.beam(cEnd(x - 6.256, cTop + y, depth), cEnd(u - 6.256, cTop + v, depth), .137, ink, .192);
    };
    stroke(-1.173, 3.231, 1.173, 3.231, .874);
    stroke(0, 3.565, 0, 2.539, .881);
    for (const sign of [-1, 1]) stroke(.122 * sign, 3.206, sign * 1.197, 2.635, .884);

    // Recessed plant enclosures, louvred faces and paired exhaust stacks.
    function rooftop(u: number, back: number, y: number, width: number) {
      box(road, u, y + 1.31, -back, width, 2.932, 7.744, sill);
      for (let i = 0; i < 7; i++) {
        box(road, u, y + .35 + .306 * i, -back + 3.923, width - .398, .179, .214, ink);
      }
      for (const hand of [-1, 1]) {
        box(road, u + hand * width * .26, y + 3.051, -back, 2.67, .796, 3.36, ink);
        box(road, u + hand * width * .26, y + 3.529, -back, 2.91, .212, 3.58, sill);
      }
    }
    rooftop(63.3, 18.377, aTop + 2.387, 12.991);
    rooftop(bX, 16.19, bTop + 2.06, 21.83);
    rooftop(cX, 16.8, cTop + 3.97, 18.99);
    return group();
  },
};
