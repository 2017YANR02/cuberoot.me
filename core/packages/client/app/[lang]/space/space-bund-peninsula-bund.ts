import { front, length, type Face } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { either, offset, type Hotel } from './space-bund-peninsula-kit';
import { level, lobbyTop, type Bay, type Facades } from './space-bund-peninsula-front';

// The two flag towers are intentionally different distances from the road.
// The glazed centre looks out over a much deeper recess on the south side.
export function bundFront(site: Hotel, facades: Facades) {
  const { g, outline, finish, m, rect, box, inscription, oval } = site;
  const { rooms, lightwell, coping, uplight, sconce, grille, display, balcony, base, doors } = facades;
  const e = outline(177929888);

  function shop(f: Face, w: number, south: boolean) {
    const opening = w * .247, canopy = opening + .74;
    const sidePane = opening / 6, threshold = .138, head = 3.784;
    for (const s of either) {
      const x = s * w * .36, sideWidth = 2.14;
      display(f, x, sideWidth, 7.48, true, south ? 'CHANEL' : '');
      rect(f, x, 7.48, lobbyTop, sideWidth, 0, m.stone);
      rect(f, x, -.38, .22, sideWidth, 0, m.base);
      for (const [a, b] of [[opening / 2, Math.abs(x) - sideWidth / 2], [Math.abs(x) + sideWidth / 2, w / 2]]) {
        rect(f, s * (a + b) / 2, -.38, 1.072, b - a, 0, m.base);
        rect(f, s * (a + b) / 2, 1.072, lobbyTop, b - a, 0, m.stone);
      }
      sconce(offset(f, s * .222 * w, .387), 0, 3.79);
      uplight(f, s * .222 * w, 8.24, .441);
      box(f, s * (opening - sidePane) / 2, (threshold + head) / 2, -.177, sidePane, head - threshold, .293, m.shop);
    }
    rect(f, 0, -.38, threshold, opening, 0, m.base);
    rect(f, 0, head, lobbyTop, opening, 0, m.metal);
    doors(f, opening - 2 * sidePane, threshold, head - threshold, .491);
    grille(f, opening - .39, 4.98, 7.16, true);
    box(f, 0, 4.033, .376, canopy, .602, 1.107, m.metal);
    box(f, 0, 4.375, .406, canopy + .189, .092, 1.158, m.brass);
    box(f, 0, 3.754, .427, canopy - .122, .071, 1.126, m.brass);
    for (const s of either) for (let i = 0; i < 2; i++)
      rect(f, s * (canopy / 2 - .522 - .41 * i), 3.89, 4.193, .288, .937, m.brass);
    if (south) inscription(f, 'CHANEL', 4.038, 2.32, .27, .945, m.light);
    else rect(f, 0, 4.005, 4.044, 2.42, .944, m.brass);
    box(f, 0, .06, .065, opening + .26, .154, 1.575, m.reveals);
  }

  function flagTower(f: Face, w: number, south: boolean) {
    shop(f, w, south);
    rooms(f, w, [[-w * .36, 1.943], [0, w * .247, 'ribbon'], [w * .36, 1.943]], 0, 8, 40);
    for (const s of either) {
      const x = w * .207 * s;
      box(f, x, 20.461, .166, .159 * w, 41.46, .432, m.stone);
      box(f, x, .33, .196, .16 * w, 1.422, .446, m.base);
      box(f, x, 40.864, .198, .136 * w, 1.139, .497, m.trim);
      box(f, x, 24.255, .384, .042 * w, 33.61, .098, m.shaft);
      for (const side of either) {
        const u = x + side * w * .021;
        rect(f, u, 1.095, 40.225, .046, .447, m.reveals);
        rect(f, u + .039, 1.095, 40.225, .021, .448, m.trim);
      }
      for (const y of [level(6), 40]) coping(f, w * .216, y, y === 40, s * .392 * w);
    }
    coping(f, w * .258, 40, true);
    balcony(f, w * .244, level(6), .721, 2);
    const mast = f(0, 40.125, -2.46);
    g.box([1.326, 1.111, 1.326], f(0, 39.714, -2.46), m.reveals);
    bundFlag(g, finish, mast, 9.84, 3.16);
  }

  function arcade(f: Face, w: number) {
    const bays: Bay[] = [[-5.337, 3.772, 'french'], [0, 3.772, 'french'], [5.337, 3.772, 'french']];
    rooms(f, w, bays, 0, 8, 40);
    for (let i = 0; i < 7; i++) balcony(f, w - .14, level(i), .967, 6);
    coping(f, w, 40, true);
    for (const s of either) {
      const local = offset(f, s * 5.337);
      lightwell(local, 0, .31, 7.346, 3.772, m.shop, 1, .46, .137, 2.851);
      rect(local, 0, 7.346, lobbyTop, 3.772, 0, m.stone);
      rect(local, 0, -.38, .31, 3.772, 0, m.base);
      rect(f, s * 7.7615, -.38, lobbyTop, 1.077, 0, m.stone);
      rect(f, s * 2.669, -.38, lobbyTop, 1.564, 0, m.stone);
      sconce(f, s * 2.669, 2.534);
      box(f, s * 2.955, 4.29, 1.605, .103, .166, 3.859, m.brass);
    }
    doors(f, 3.772, .218, 3.961, .703);
    lightwell(f, 0, 4.179, 7.346, 3.772, m.glass[1], 2);
    rect(f, 0, 7.346, lobbyTop, 3.772, 0, m.stone);
    rect(f, 0, -.38, .218, 3.772, 0, m.base);
    box(f, 0, 4.398, 1.794, 7.193, .758, 3.954, m.metal);
    box(f, 0, 4.794, 1.798, 7.421, .101, 4.035, m.brass);
    box(f, 0, 4.023, 1.885, 7.258, .101, 3.875, m.brass);
    inscription(f, 'THE PENINSULA', 4.405, 4.353, .327, 3.791, m.light);
    for (const s of either) {
      for (let i = 0; i < 3; i++) {
        box(f, s * (2.631 + .356 * i), 4.377, 3.787, .169, .528, .069, m.brass);
        box(f, s * 2.68, 3.994, .71 + 1.219 * i, .142, .09, .142, m.opal);
      }
      const planter = offset(f, s * 4.515, 1.451);
      box(planter, 0, .364, 0, 1.561, .667, 1.479, m.base);
      box(planter, 0, .733, 0, 1.694, .129, 1.603, m.brass);
      g.beam(planter(0, .7), planter(s * .183, 2.24), .138, m.metal);
      for (let i = 0; i < 3; i++) oval(planter((i % 2 ? -.25 : .269) * s, 1.37 + i * .672),
        .985 - .114 * i, .629, .84 - .102 * i, i === 2 ? m.shoot : m.leaf, 1);
    }
    box(f, 0, .057, 1.004, 7.996, .128, 3.526, m.reveals);
    box(f, 0, .167, .352, 7.347, .102, 2.133, m.trim);
    site.cap([e[13], [65, -21.8], [65, -4.976], e[12]], 0, m.paving);
    box(f, 2.725, 1.708, .083, .691, .525, .125, m.metal);
    inscription(offset(f, 2.725), '32', 1.708, .406, .296, .158, m.opal);
  }

  e.forEach((p, i) => {
    if (i === 1) return; // shared full-depth party wall with the hotel tower
    const q = e[(i + 1) % e.length], f = front(q, p), w = length(q, p);
    if (i === 8 || i === 14) return flagTower(f, w, i === 8);
    if (i === 12) return arcade(f, w);
    let bays: Bay[] = [];
    if (i === 17) bays = [[-7.261, .993], [-3.061, 3.883], [3.061, 3.883], [7.261, .993]];
    else if (i === 5) bays = [[-10.343, 1.052], [-6.36, 3.749], [0, 3.75], [6.36, 3.749], [10.343, 1.052]];
    else if (i === 2) bays = [[-9.12, 2.123], [-3.136, 3.678], [3.136, 3.678], [9.12, 2.123]];
    else if (i === 11) bays = [[-2.521, 1.656], [2.521, 1.656]];
    else if (i === 13 || i === 0 || w > 3.5) bays = [[0, 1.92]];
    const lower = bays.filter(([, width]) => width > 1.3);
    base(f, w, lower, lobbyTop, i === 11 || i === 13);
    rooms(f, w, bays, 0, 8, 40);
    coping(f, w, 40, true);
    if (i !== 2 && i !== 11 && i !== 13) coping(f, w, level(6));
    if (i === 17 || i === 5) {
      for (let j = 0; j < bays.length - 1; j++) uplight(f, (bays[j][0] + bays[j + 1][0]) / 2);
    }
  });
  facades.parapet(e, 40, .797);
  for (const [a, b] of [[38.526, 68.866], [39.078, 63.988]]) {
    const z = b > 67 ? 5.337 : -38.097;
    for (const x of [a + 1.914, b - 2.063]) {
      g.box([1.833, 1.427, 1.881], [x, 39.872, z], m.reveals);
      g.box([2.161, .155, 2.163], [x, 40.655, z], m.trim);
      oval([x, 41.013, z], .871, .594, .923, m.leaf, 1);
    }
  }
}
