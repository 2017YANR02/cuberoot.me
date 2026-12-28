import * as THREE from 'three';
import { front, length, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { either, offset, type Hotel } from './space-bund-peninsula-kit';
import { level, lobbyTop, type Bay, type Facades } from './space-bund-peninsula-front';

// The Shanghai Planning Bureau describes three heights rising from the Bund
// towards Yuanmingyuan Road. The eastern wings use 40 m, the next terraces
// use 50 m and the square rooftop landing deck reaches the last 60 m datum.
export function hotelTowers(site: Hotel, facades: Facades) {
  const { g, outline, box, rect, m, cap, inscription, drum } = site;
  const { base, rooms, coping, balcony, uplight } = facades;
  const core = outline(177929849), tower = outline(446944635);
  core.forEach((p, i) => {
    if (i === 4) return;
    const q = core[(i + 1) % core.length], f = front(q, p), w = length(p, q);
    if (i === 3 || i === 5) {
      const bays: Bay[] = [[-4.51, 3.134, 'french'], [0, 3.134, 'french'], [4.51, 3.134, 'french']];
      if (i === 5) base(f, w, bays);
      else rect(f, 0, -.38, lobbyTop, w, 0, m.stone);
      rooms(f, w, bays, 0, 11, 50);
      for (let floor = 0; floor <= 9; floor++) {
        balcony(f, 11.79, level(floor), .788, 3);
      }
      coping(f, w, 50, true);
      return;
    }
    if (w < 3) {
      rect(f, 0, -.38, 50, w, 0, m.stone);
      coping(f, w, 50, true);
      return;
    }
    const bays: Bay[] = [[-11.039, 1.944], [-7.493, 1.07], [-3.183, 3.956],
      [3.183, 3.956], [7.493, 1.07], [11.039, 1.944]];
    const west = i === 0;
    if (i === 7) base(f, w, bays.filter(([, width]) => width > 1.3));
    else rect(f, 0, -.38, west ? level(2) : lobbyTop, w, 0, m.stone);
    rooms(f, w, bays, west ? 2 : 0, west ? 9 : 11, 50);
    for (const s of either) {
      const x = s * 9.054;
      box(f, x, 25, .012, 1.698, 49.971, .407, m.stone);
      box(f, x, 25.076, .178, .823, 49.621, .149, m.shaft);
      if (!west) {
        uplight(f, x, 8.244, .341);
        uplight(f, s * 6.104, 8.34);
      }
    }
    if (!west) uplight(f, 0, 8.34);
    coping(f, w, 50, true);
  });
  cap(core, 49.964, m.roof);
  sides(tower, (p, q, i, w) => {
    const f = front(p, q);
    const crown: Bay[] = [[-10.38, 1.88, 'ribbon'], [-6.962, 1.086], [-3.034, 3.924, 'ribbon'],
      [3.034, 3.924, 'ribbon'], [6.962, 1.086], [10.38, 1.88, 'ribbon']];
    rooms(f, w, crown, 11, 2, 59.47, true, 49.951);
    for (const s of either) {
      const x = s * 8.517;
      box(f, x, 54.37, .113, 1.538, 8.848, .381, m.stone);
      coping(f, 6.094, 50.336, false, s * (w / 2 - 3.047));
      for (let k = 0; k < 13; k++)
        rect(f, s * 3.034 + (k - 6) * .264, 56.296, 57.016, .109, .033, m.metal);
    }
    coping(f, w + .27, 57.308);
    coping(f, w + .35, 59.477, true);
    if (i === 0 || i === 1) inscription(f, 'THE PENINSULA', 58.008, 10.21, .936, .021, m.sign, .078);
  });
  cap(tower, 59.449, m.roof);
  const [cx, cz] = [11.15, -22.789];
  drum(cx, cz, 59.401, 59.832, 11.437, m.base, 11.545, 52);
  drum(cx, cz, 59.828, 59.973, 11.47, m.pad, 11.47, 52);
  for (const [r, w, mat] of [[10.648, .346, m.trim], [6.69, .262, m.light]] as const) {
    g.add(new THREE.RingGeometry(r - w, r, 60).rotateX(-Math.PI / 2), mat, [cx, 59.993, cz]);
  }
  const toEast = localFace(cx, cz, -Math.PI / 2);
  box(toEast, 0, 59.984, 0, 4.202, .031, .91, m.trim);
  for (const s of either) box(toEast, s * 2.525, 59.984, 0, .85, .03, 7.331, m.trim);
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    const x = cx + 11.279 * Math.cos(a), z = cz + 11.279 * Math.sin(a);
    drum(x, z, 59.964, 60.061, .174, m.base, .167, 6);
    drum(x, z, 60.056, 60.143, .129, i % 5 ? m.light : m.red, .092, 6);
  }
  terrace(site, facades, core);
}

function terrace(site: Hotel, facades: Facades, core: Plan) {
  const { g, box, rect, cap, oval, m, drum, inscription } = site;
  const { rooms, coping, balcony, lightwell } = facades;
  const setback: Plan = [core[5], [51.38, -34.792], [51.38, -30.042],
    [53.099, -30.042], [53.099, -15.052], [51.38, -15.052], [51.38, -10.334], core[4]];
  sides(setback, (p, q, i, w) => {
    const f = front(p, q);
    if (i === 7) return;
    if (i === 3) {
      rect(f, 0, 39.196, 40.609, w, 0, m.stone);
      rect(f, 0, 47.284, 50, w, 0, m.stone);
      lightwell(f, 0, 40.609, 47.284, 8.779, m.glass[1], 4, .272, .145, 3.406);
      for (const s of either) {
        rect(f, s * (w + 8.779) / 4, 40.609, 47.284, (w - 8.779) / 2, 0, m.stone);
        box(f, s * 5.916, 45.011, .111, 2.908, 10.577, .385, m.stone);
        rect(f, s * 6.003, 40.284, 49.845, .06, .315, m.reveals);
      }
      balcony(f, 8.683, 44.165, .921, 3);
      inscription(f, 'THE PENINSULA', 48.688, 8.017, .887, .029, m.sign, .068);
      coping(f, 8.844, 47.965);
    } else if (w > 3) {
      const bays: Bay[] = w > 6 ? [[-4.367, 1.661], [0, 3.5], [4.367, 1.661]] : [[0, 3.347]];
      rooms(f, w, bays, 9, 2, 50, true, 39.196);
    } else rect(f, 0, 39.196, 50, w, 0, m.stone);
    coping(f, w, 50, false);
  });
  cap(setback, 49.961, m.roof);
  const deck: Plan = [[24.045, -34.49], [51.032, -34.49], [51.032, -10.598], [24.045, -10.598]];
  cap(deck, 50.026, m.wood);
  sides(deck, (p, q, i, w) => {
    if (i === 3) return;
    const f = front(p, q);
    const n = Math.round(w / 1.576);
    box(f, 0, 50.086, 0, w, .127, .145, m.metal);
    box(f, 0, 51.136, 0, w, .066, .078, m.metal);
    for (let k = 0; k < n; k++) box(f, w * (k / n - .5), 50.601, 0, .058, 1.059, .063, m.dark);
  });
  const salon: Plan = [[23.336, -29.55], [44.384, -29.55], [44.384, -15.627], [23.336, -15.627]];
  sides(salon, (p, q, i, w) => {
    if (i === 3) return;
    const f = front(p, q);
    const bays: Bay[] = i === 1 ? [[-4.26, 3.279], [0, 3.28, 'pair'], [4.26, 3.279]] :
      [[-7.345, 3.739], [-2.446, 3.739], [2.446, 3.739], [7.345, 3.739]];
    rooms(f, w, bays, 11, 1, 54.728, true, 50.016);
    box(f, 0, 53.513, .301, w - .49, .213, .839, m.red);
    coping(f, w + .03, 54.728);
    if (i !== 1) {
      box(f, 0, 50.356, .704, 11.814, .636, .85, m.base);
      for (let k = 0; k < 13; k++) {
        const x = (k - 6) * .87;
        g.beam(f(x, 50.57, .676), f(x + .176, 52.068, .732), .038, m.brass);
        oval(f(x + .12, 51.696 + .096 * (k % 3), .692), .544, .912, .437, k % 2 ? m.leaf : m.shoot);
      }
    }
  });
  cap(salon, 54.698, m.roof);
  g.box([12.615, 1.946, 7.603], [31.597, 55.606, -22.646], m.stone);
  g.box([12.942, .142, 7.889], [31.597, 56.632, -22.646], m.trim);
  function lounge(f: Face, seed: number) {
    const [x, , z] = f(0, 0);
    drum(x, z, 50.017, 50.65, .248, m.metal, .089, 8);
    drum(x, z, 50.625, 50.702, .447, m.wood, .459, 12, true);
    drum(x, z, 50.697, 50.843, .06, m.opal, .064, 7);
    drum(x + .079, z + .082, 50.697, 50.809, .047, m.light, .049, 6);
    drum(x - .105, z - .086, 50.697, 50.872, .065, m.red, .081, 6);
    for (const sign of either) {
      const angle = .183 * Math.sin(seed * 3.863 + sign * 1.157);
      const a = Math.sin(angle), b = Math.cos(angle);
      const u = sign * (.953 + .065 * Math.cos(seed + sign));
      const chair: Face = (k, y, d = 0) => f(u + k * b - d * a, y, .093 * Math.sin(seed) + k * a + d * b);
      box(chair, 0, 50.432, 0, .703, .166, .746, m.red);
      box(chair, sign * .307, 50.729, 0, .125, .559, .731, m.red);
      box(chair, sign * .366, 50.957, 0, .074, .082, .859, m.wood);
      for (const s of either) {
        box(chair, 0, 50.637, s * .388, .791, .073, .064, m.wood);
        box(chair, sign * .328, 50.48, s * .383, .057, .916, .061, m.wood);
        box(chair, -sign * .276, 50.33, s * .382, .058, .621, .061, m.wood);
      }
    }
  }
  for (const s of either) {
    for (let i = 0; i < 5; i++)
      lounge(localFace(27.683 + 4.688 * i, -22.505 + s * 10.266, .132 * Math.sin(i + s)), i + s * 3);
    for (let i = 0; i < 3; i++)
      lounge(localFace(49.752, -22.54 + s * (1.853 + 3.33 * i), Math.PI / 2 - .092 * s), i + s * 6);
    const u = 44.965, v = -22.559 + s * 6.096;
    g.box([.811, .626, 1.818], [u, 50.323, v], m.base);
    for (let i = 0; i < 5; i++) {
      const z = v + (i - 2) * .33;
      g.beam([u, 50.613, z], [u + .186, 52.364, z + .157], .031, m.brass);
      oval([u + .098, 51.864 + .103 * Math.sin(i * 3.8), z], .274, .986, .412, i % 3 ? m.leaf : m.shoot);
    }
  }
}

// The separate residential building has a cross-shaped crown and stacked
// corner balconies, with paired punched openings on the side elevations.
export function residences(site: Hotel, facades: Facades) {
  const { outline, m, rect, box } = site;
  const { rooms, base, doors, coping, sconce, lightwell, display, balcony, grille } = facades;
  const lower = outline(177929845), upper = outline(177929848);
  const side: Bay[] = [[-9.28, 2.698, 'pair'], [-3.084, 2.893, 'pair'], [3.084, 2.893, 'pair'], [9.28, 2.698, 'pair']];
  const frontBays: Bay[] = [[-5.536, 1.647], [-2.035, 2.588, 'pair'], [2.035, 2.588, 'pair'], [5.536, 1.647]];
  lower.forEach((p, i) => {
    const q = lower[(i + 1) % lower.length], f = front(q, p), w = length(p, q);
    if (i === 1) {
      const a = w / 2;
      for (const s of either) {
        display(f, s * 9.28, 2.698, 7.374);
        rect(f, s * 9.28, 7.374, lobbyTop, 2.698, 0, m.stone);
        rect(f, s * 9.28, -.38, .22, 2.698, 0, m.base);
        rect(f, s * (a + 10.629) / 2, -.38, lobbyTop, a - 10.629, 0, m.stone);
        rect(f, s * (3.644 + 7.931) / 2, -.38, lobbyTop, 7.931 - 3.644, 0, m.stone);
        sconce(f, s * 4.623, 3.646);
        lightwell(f, s * 2.707, .279, 3.84, 1.874, m.shop, 0, .52);
      }
      doors(f, 3.54, .279, 3.561, .67);
      lightwell(f, 0, 3.84, 7.374, 7.288, m.glass[1], 3, .46);
      grille(offset(f, 0, -.163), 6.849, 4.317, 7.124, false);
      rect(f, 0, 7.374, lobbyTop, 7.288, 0, m.stone);
      rect(f, 0, -.38, .279, 7.288, 0, m.base);
      box(f, 0, .078, .27, 9.047, .198, 3.091, m.reveals);
      box(f, 0, .215, .134, 8.268, .131, 2.307, m.paving);
      box(f, 0, 3.97, 2.122, 9.343, .486, 4.436, m.metal);
      box(f, 0, 4.21, 2.159, 9.572, .085, 4.497, m.brass);
      box(f, 0, 3.707, 2.196, 8.507, .066, 4.15, m.light);
      for (let j = -13; j <= 13; j++) {
        const u = j * .337;
        rect(f, u, 3.849, 4.076, .198, 4.354, m.brass);
        rect(f, u, 3.89, 4.038, .117, 4.364, m.metal);
      }
      for (const s of either) {
        box(f, s * 3.821, 1.971, .107, .218, 3.894, .341, m.metal);
        box(f, s * 3.812, .516, .111, .391, .901, .415, m.base);
        box(f, s * 3.821, 3.588, 1.869, .219, .21, 3.884, m.brass);
      }
    } else if (i >= 4 && i <= 6) {
      rect(f, 0, -.38, level(2), w, 0, m.stone);
    } else {
      const shopBays: Bay[] = i === 10 ? side : i === 14 ? frontBays : w > 4 ? [[0, 2.161]] : [];
      base(f, w, shopBays, lobbyTop, w > 4);
    }
    let bays: Bay[] = [];
    if (i === 1 || i === 10) bays = side;
    else if (i === 14 || i === 5) bays = frontBays;
    else if (i === 4 || i === 6 || i === 13 || i === 15) bays = [[0, 3.732, 'french']];
    else if (w > 3.39) bays = [[0, 1.394]];
    const first = i >= 4 && i <= 6 ? 2 : 0;
    rooms(f, w, bays, first, 8 - first, 39.875, false);
    if (bays[0]?.[2] === 'french') {
      for (let j = first; j < 8; j++) balcony(f, Math.min(5.811, w - .359), level(j), 1.273, 2, true);
    }
    coping(f, w, 39.875, true);
  });
  facades.parapet(lower, 39.875, .763);
  upper.forEach((p, i) => {
    const q = upper[(i + 1) % upper.length], f = front(q, p), w = length(p, q);
    const bays: Bay[] = w > 12 ? frontBays : [[0, w > 7 ? 3.71 : 1.817]];
    rooms(f, w, bays, 9, 2, 50.193, true, 39.106);
    if (i === 5 || i === 11) balcony(offset(f, 0), 7.429, level(9), .936, 3);
    coping(f, w, 42.073);
    coping(f, w, 50.193, true);
  });
  facades.parapet(upper, 50.193, .567);
}
