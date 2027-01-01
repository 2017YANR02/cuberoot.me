import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { capitals } from './space-shanghai-banks31-laobaidu-letters';
import {
  block, length, localFace, panel, planPoint, type Face,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 400 Zhangyang Road. The billboard framework and the box-office doors
// are visible in the Shanghai Normal University theatre photograph.
// https://yscm.shnu.edu.cn/aa/76/c5998a174710/page.htm
const anchor: [number, number] = [1095.4, 2814.15];
const way = 1356107953;
const both = [-1, 1] as const;
const heading = Math.atan2(-14.7, 32.1) + Math.PI;
const f = localFace(-Math.sin(heading) * 29.44, Math.cos(heading) * 29.44, heading);
const side = (u: number, d: number, a: number) => localFace(...planPoint(f, u, d), heading + a);
const bay = 3.756, centre = 2.77;
const edge = (i: number) => centre + (i - 3.5) * bay;

function kit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    stone: add(exteriorFinish(finish('Steps', 0xb0ada6, .049, .719, .042), 'cladding')),
    wall: add(exteriorFinish(finish('Slate panels', 0x58595d, .117, .538, .047), 'cladding')),
    black: add(finish('Black steel', 0x242629, .343, .392, .018)),
    silver: add(finish('Aluminium', 0x929a9f, .417, .373, .037)),
    wood: add(finish('Terrace timber', 0x8d593b, .022, .783, .065)),
    pane: add(curtain(finish('Office windows', 0x495862, .192, .291, .012), 'crease')),
    doors: add(curtain(finish('Lobby doors', 0x394849, .168, .248, .014), 'entrance')),
    green: add(bedding(finish('Terrace planting', 0x435c37, .018, .799, .018))),
    red: add(finish('Red enamel', 0xba2023, .148, .446, .827)),
    light: add(finish('Marquee lamps', 0xffcc8d, .088, .368, 1.649)),
    paper: add(finish('Billboard', 0xd9d7cd, .026, .776, .286)),
    ink: add(finish('Poster ink', 0x262a34, .058, .635, .138)),
  };
  function box(m: Members, face: Face, u: number, d: number, y: number, w: number, depth: number, h: number) {
    panel(g, face, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function sign(m: Members, text: string, x: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [x, y, d], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, sign, done };
}
type Kit = ReturnType<typeof kit>;

function marquee(k: Kit) {
  // Discrete rectangular LED cells. The narrow letter contours of the
  // large-format sign font collapse at this distance from the pavement.
  const rows = {
    L: [16, 16, 16, 16, 16, 16, 31], A: [14, 17, 17, 31, 17, 17, 17],
    N: [17, 25, 25, 21, 19, 19, 17], X: [17, 17, 10, 4, 10, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14], C: [14, 17, 16, 16, 16, 17, 14],
    E: [31, 16, 16, 30, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
  };
  const letters = ['L', 'A', 'N', 'X', 'I', 'N', 'C', 'I', 'N', 'E', 'M', 'A'] as const;
  letters.forEach((ch, i) => {
    const x = centre + (i - 5.5) * .687 + (i < 6 ? -.327 : .327);
    rows[ch].forEach((row, j) => {
      const y = 6.011 + (3 - j) * .082;
      for (let q = 0; q < 5; q++) {
        if ((row & (16 >> q)) === 0) continue;
        const u = x + (q - 2) * .105;
        sheet(k.red, f, y - .036, y + .036, u - .046, u + .046, -.044);
      }
    });
  });
}

function entrance(k: Kit) {
  const { box, stone, black, wall, silver, doors, light, wood } = k;
  // The steps stay inside the north boundary. Both service lanes run
  // without interruption along the old cinema, including the east corner.
  const width = bay * 7 + .811;
  box(stone, f, centre, -3.379, -.429, width, 2.079, 1.383);
  for (let i = 0; i < 6; i++) {
    const d = .279 + .345 * i;
    box(stone, f, centre, -d - .172, -.441, width, .351, .601 + .132 * i);
    box(silver, f, centre, -d + .006, .113 + .132 * i, width, .056, .049);
  }
  for (let i = 0; i <= 7; i++) {
    const x = edge(i);
    box(black, f, x, -3.634, .946, .547, 1.217, 4.759);
    box(stone, f, x, -3.469, .959, .353, 1.261, 4.733);
    box(silver, f, x, -3.442, .939, .473, 1.313, .137);
    box(wall, f, x, -3.833, 5.661, .428, .838, 8.403);
    if (i === 7) continue;
    const c = x + bay * .5;
    sheet(doors, f, .947, 5.729, x + .194, x + bay - .194, -4.062, i * 4, 0, i * 4 + 4, 1);
    for (const u of [-1.631, -1.101, 0, 1.101, 1.631])
      box(black, f, c + u, -3.969, .967, .092, .213, 4.814);
    for (const y of [1.006, 3.954, 4.675, 5.635])
      box(black, f, c, -3.961, y, 3.33, .217, .119);
    for (const s of both) {
      box(black, f, c + s * .561, -3.928, 1.048, .999, .133, .147);
      for (const y of [1.912, 2.569]) silver.strut(f(c + s * .146, y, -3.991), f(c + s * .146, y, -3.723), .046, 6);
      wood.strut(f(c + s * .146, 1.798, -3.724), f(c + s * .146, 2.689, -3.724), .104, 8);
    }
    box(black, f, c, -3.749, .932, 2.323, .55, .045);
    box(light, f, c, -3.797, 4.039, 2.049, .114, .068);
  }
  for (const x of [edge(0) + .118, edge(6) + .089, edge(7) - .281]) {
    const p = (i: number, h: number) => f(x, .163 + i * .132 + h, -.407 - i * .345);
    for (const i of [0, 3, 6]) silver.strut(p(i, -.133), p(i, .89), .061, 7);
    for (const h of [.432, .904]) silver.strut(p(-.267, h), p(6.342, h), .064, 7);
  }
  box(black, f, centre, -2.203, 5.656, width + .932, 4.062, .582);
  box(stone, f, centre, -2.201, 6.189, width + .971, 4.128, .197);
  for (let i = 0; i <= 14; i++) {
    const x = edge(i / 2);
    box(silver, f, x, -2.147, 5.538, .106, 3.821, .148);
    if (i < 14) box(light, f, x + bay / 4, -2.021, 5.631, .424, .226, .049);
  }
  box(black, f, centre, -.161, 5.572, width + .843, .217, .856);
  marquee(k);
  for (const s of both) {
    for (let i = 0; i < 29; i++) {
      const x = centre + s * (4.882 + i * .297);
      const h = .094 + .285 * (.5 + .5 * Math.cos(.583 * i));
      sheet(k.red, f, 6.014 - h / 2, 6.014 + h / 2, x - .067, x + .067, -.044);
    }
  }
}

function frontWall(k: Kit) {
  const { box, wall, silver, black, pane, red, light, sign } = k;
  for (let i = 0; i < 7; i++) {
    const x = edge(i + .5);
    sheet(pane, f, 6.346, 13.761, x - bay / 2, x + bay / 2, -4.072, i, 0, i + 2, 2);
    box(wall, f, x, -3.744, 6.349, 2.014, 1.062, 7.391);
    box(wall, f, x, -3.773, 11.218, bay - .491, .924, 2.382);
    box(black, f, x, -3.397, 11.116, 1.988, .549, .037);
    for (const s of both) {
      const c = x + s * 1.289;
      box(black, f, c + s * .329, -3.884, 6.377, .093, .412, 7.391);
      for (const y of [7.537, 8.896, 10.253, 11.368])
        box(black, f, c, -3.949, y, .583, .274, .099);
      box(silver, f, x + s * .973, -3.209, 6.418, .024, .054, 7.282);
    }
    const ch = ['', '兰', '馨', '', '悦', '立', '方'][i];
    if (ch) {
      const y = 12.078;
      if (ch === '馨') {
        glyph(black, f, ch, x + .052, y - .05, -3.081, 1.762);
        glyph(red, f, ch, x, y, -3.054, 1.75);
      } else {
        sign(black, ch, x + .052, y - .05, -3.081, 1.726, 1.691);
        sign(red, ch, x, y, -3.054, 1.712, 1.68);
      }
    }
  }
  for (const [x, w] of [[-14.036, 7.068], [16.733, 1.668]]) {
    box(wall, f, x, -3.833, -.434, w, 1.111, 14.398);
    box(black, f, x, -3.279, 13.861, w + .123, .497, .226);
  }
  box(black, f, -14.074, -3.279, .193, 5.308, .457, 4.895);
  sheet(k.doors, f, .346, 4.688, -16.475, -11.666, -3.036, 0, 0, 4, 1);
  for (let i = 0; i <= 4; i++) box(silver, f, -16.479 + i * 1.204, -3.026, .348, .122, .13, 4.391);
  box(black, f, -14.059, -1.961, 4.982, 6.934, 2.641, .357);
  box(light, f, -14.059, -.793, 4.967, 6.511, .107, .057);
  box(k.stone, f, -14.047, -1.891, -.448, 6.766, 2.766, .789);
  box(black, f, -11.111, -3.247, 1.734, .986, .244, .668);
  for (const x of [-11.118, -10.874]) {
    const pt = (i: number, w: number, h: number) =>
      f(x + w * Math.cos(i * Math.PI / 6), 2.067 + h * Math.sin(i * Math.PI / 6), -3.087);
    for (let i = 0; i < 12; i++)
      k.stone.quad(pt(i, .056, .116), pt(i, .092, .154), pt(i + 1, .092, .154), pt(i + 1, .056, .116));
  }
  sheet(k.stone, f, 1.916, 2.215, -11.328, -11.289, -3.086);
  sheet(k.stone, f, 1.996, 2.032, -11.474, -11.251, -3.086);
  k.stone.quad(f(-11.474, 2.029, -3.086), f(-11.437, 2.029, -3.086),
    f(-11.292, 2.216, -3.086), f(-11.329, 2.216, -3.086));
  for (let i = 0; i < 7; i++) {
    const u = -16.559 + i * .841;
    box(black, f, u, -3.264, 5.774, .129, .314, 7.362);
    if (i < 6) sheet(pane, f, 5.833, 13.125, u + .067, u + .779, -3.215, i, 0, i + 1, 2);
  }
  box(silver, f, -14.038, -3.161, 9.823, 5.07, .136, .143);
}

// Keep the terrace furnishings behind the existing north kerb. The timber
// railing and red canvas shades match the north-facing office terrace.
function terrace(k: Kit) {
  const { box, black, red, green, wood, silver } = k;
  const left = edge(0) - .331, right = edge(7) + .334;
  box(wood, f, centre, -.378, 6.353, right - left, .318, .817);
  for (let i = 0; i < 4; i++)
    sheet(black, f, 6.524 + .196 * i, 6.554 + .196 * i, left, right, -.216);
  for (let i = 0; i <= 14; i++) {
    const x = left + (right - left) * i / 14;
    box(wood, f, x, -.371, 6.345, .127, .431, .943);
    if (i === 14) continue;
    const u = x + (right - left) / 28;
    const h = .337 + .176 * Math.sin(x * 4.49);
    box(green, f, u, -.481, 7.062, 1.814, .477, h * .756);
    for (let j = 0; j < 19; j++) {
      const a = j * 2.396 + i * 1.443, dx = u + .853 * Math.sin(a);
      const d = -.47 + .187 * Math.cos(a), w = .072 + .056 * Math.sin(j + .965);
      const y = 7.091 + h * (.83 + .357 * Math.sin(i * 7.83 + j * .881));
      const p = f(dx, 7.064, d), q = f(dx + .161 * Math.cos(a), y + .146, d + .13 * Math.sin(a));
      for (const s of both) {
        const b = f(dx + s * w, y, d + .077);
        green.triangle(p, b, q);
        green.triangle(p, q, b);
      }
    }
    if (i % 3 === 1) {
      for (const s of both) {
        red.triangle(f(u, 6.811, -.208), f(u + .182 * s, 6.667, -.203), f(u + .274 * s, 6.956, -.197));
        red.triangle(f(u, 6.811, -.208), f(u + .274 * s, 6.956, -.197), f(u + .182 * s, 6.667, -.203));
      }
    }
  }
  for (const s of both) {
    const u = centre + s * 7.314, v = -1.826;
    black.strut(f(u, 6.389, v), f(u, 9.281, v), .077, 8);
    box(wood, f, u, v, 7.049, 1.467, .907, .111);
    for (const t of both) {
      const x = u + t * 1.141;
      box(wood, f, x, v, 6.827, .53, .62, .076);
      for (const z of both) {
        const d = v + z * .25;
        for (const a of both) silver.strut(f(x + .231 * a, 6.371, d), f(x + .166 * a, 6.827, d), .046);
        silver.strut(f(x + .227 * t, 6.831, d), f(x + .313 * t, 7.326, d), .052);
      }
      for (let i = 0; i < 3; i++) box(wood, f, x + t * (.238 + i * .033), v, 6.975 + .144 * i, .063, .606, .104);
    }
    const points: Vec3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      points.push(f(u + Math.cos(a) * 2.107, 8.979, v + Math.sin(a) * 1.357));
    }
    const peak = f(u, 9.334, v);
    points.forEach((p, i) => {
      const q = points[(i + 1) % 16];
      red.triangle(p, peak, q);
      red.triangle(p, q, peak);
      red.quad(p, q, [q[0], 8.776, q[2]], [p[0], 8.776, p[2]]);
      black.strut(peak, p, .037);
    });
    box(silver, f, u, v, 9.319, .187, .186, .08);
  }
}

function billboard(k: Kit) {
  const { box, black, silver, paper, red, light } = k;
  const left = edge(0) + .261, right = edge(7) - .261;
  const face = -4.56, base = 15.62, top = 23.366;
  for (let i = 0; i <= 10; i++) {
    const x = left + (right - left) * i / 10;
    box(silver, f, x, -6.207, 13.884, .621, 3.814, .317);
    black.strut(f(x, 14.097, face - .162), f(x, top, face - .162), .128);
    black.strut(f(x, 14.097, -7.897), f(x, top - .219, face - .251), .135);
    if (i % 5 === 0) box(black, f, x, face - .987, 14.069, .803, 1.749, 1.687);
    if (i === 10) continue;
    const b = left + (right - left) * (i + 1) / 10;
    silver.strut(f(x, 14.167, face - .122), f(b, base, face - .122), .087);
    silver.strut(f(x, base, face - .179), f(b, 14.167, face - .179), .089);
    black.strut(f(x, base + 2.756, face - .398), f(b, top - .247, face - .398), .115);
  }
  for (let i = 0; i <= 5; i++)
    box(black, f, centre, face - .287, base - .084 + i * (top - base) / 5, right - left + .384, .313, .187);
  box(black, f, centre, face, base, right - left + .268, .423, top - base);
  // The source photo contains an advert. The local artwork uses original
  // projection rays, a film reel and the theatre name in the city typeface.
  sheet(paper, f, base + .833, top - .097, left, right, face + .222);
  const x = centre + 6.84, y = 19.939;
  const p = (i: number, r: number, d: number) => f(x + r * Math.cos(i * Math.PI / 18), y + r * Math.sin(i * Math.PI / 18), face + d);
  for (let i = 0; i < 36; i++) {
    red.triangle(f(x, y, face + .244), p(i, 2.685, .244), p(i + 1, 2.685, .244));
    if (i % 2 === 0) paper.quad(p(i, 1.997, .277), p(i, 2.067, .277), p(i + 2, 2.067, .277), p(i + 2, 1.997, .277));
  }
  for (let i = 0; i < 6; i++) {
    const [a, b, c] = p(i * 6, 1.229, .296);
    const inner = localFace(a, c, heading);
    const q = (j: number) => inner(.582 * Math.cos(j * Math.PI / 6), b + .582 * Math.sin(j * Math.PI / 6));
    for (let j = 0; j < 12; j++) paper.triangle([a, b, c], q(j), q(j + 1));
  }
  red.triangle(f(x + 1.172, y - .594, face + .255), f(right, y - 2.749, face + .255), f(right, y - 1.296, face + .255));
  black.triangle(f(x + 2.783, y - .351, face + .292), f(right, y - .78, face + .292), f(right, y + .399, face + .292));
  capitals(k.ink, f, 'LANXIN', centre - 4.157, 21.264, face + .273, 2.416, 1, .183);
  capitals(k.ink, f, 'CINEMA', centre - 4.157, 18.408, face + .273, 2.416, 1, .183);
  for (let i = 0; i < 9; i++) {
    const x = left + (i + .5) * (right - left) / 9;
    black.strut(f(x, base + .315, face + .168), f(x, base + .328, face + 1.563), .079);
    box(black, f, x, face + 1.547, base + .289, .553, .271, .298);
    box(light, f, x, face + 1.441, base + .541, .429, .177, .09);
  }
}

// Narrow window bays follow the lanes. The tall central auditorium has no
// regular apartments, so only the lower rooms and east wing carry glazing.
function facade(k: Kit, face: Face, w: number, bays: number, tall: boolean, exit: number) {
  const { box, wall, black, silver, doors, pane, stone, light } = k;
  const pitch = w / bays, top = tall ? 16.898 : 14.068;
  for (const y of [.591, 5.109, 9.483, top - .324]) {
    box(black, face, 0, .053, y, w + .087, .169, .189);
    box(silver, face, 0, .107, y + .15, w + .133, .244, .077);
  }
  for (let i = 0; i <= bays; i++) {
    const x = -w / 2 + i * pitch;
    box(wall, face, x, .043, -.39, .289, .216, top + .373);
    if (i === bays) continue;
    const l = x + .436, r = x + pitch - .446, c = (l + r) / 2;
    if (i === exit) {
      box(stone, face, c, .173, -.438, r - l + .484, .542, .681);
      sheet(doors, face, .236, 3.872, l, r, .059, 0, 0, 3, 1);
      for (const u of [l, c, r]) box(silver, face, u, .067, .236, .082, .115, 3.66);
      box(black, face, c, .167, 3.892, r - l + .316, .526, .226);
      box(light, face, c, .189, 3.848, r - l - .577, .067, .065);
      for (const s of both) black.strut(face(c + .12 * s, 1.19, .122), face(c + .12 * s, 2.014, .122), .056);
    } else if (i % 3 === 0) {
      sheet(black, face, 1.309, 3.418, l, r, .032);
      for (let j = 0; j < 8; j++) box(silver, face, c, .046, 1.371 + j * .264, r - l, .118, .059);
    } else if (tall || i % 2 === 0) {
      sheet(pane, face, 1.106, 4.261, l, r, .046, i * 3, 0, i * 3 + 3, 1);
      for (let j = 1; j < 3; j++) box(black, face, l + j * (r - l) / 3, .067, 1.081, .083, .132, 3.194);
      box(silver, face, c, .069, 1.013, r - l + .136, .187, .107);
    }
    if (i < 2 || i >= bays - 2 || tall) {
      for (const y of [6.376, 10.732]) {
        sheet(pane, face, y, y + 2.33, l, r, .062, i * 2, 0, i * 2 + 2, 1);
        box(black, face, c, .071, y, .083, .096, 2.341);
        box(silver, face, c, .078, y - .124, r - l + .16, .197, .137);
      }
    } else {
      for (let j = 0; j < 3; j++) box(black, face, c + (j - 1) * .712, .04, 6.054, .066, .231, 6.887);
    }
    if (tall) {
      sheet(pane, face, 14.618, 16.053, l, r, .04, i, 0, i + 1, 1);
      box(silver, face, c, .077, 14.529, r - l + .25, .195, .095);
    }
  }
}

function roof(k: Kit) {
  const { box, wall, stone, black, silver } = k;
  // Tall blank fly tower, dark roof and a separate stair volume towards
  // the east. The screen and its truss have their own height above the foyer.
  box(wall, f, 3.461, -31.462, 13.926, 24.639, 36.774, 5.587);
  box(black, f, 3.461, -31.462, 19.491, 24.812, 36.954, .276);
  box(wall, f, -13.236, -27.524, 13.911, 8.62, 46.324, 2.897);
  box(silver, f, -13.236, -27.524, 16.799, 8.811, 46.524, .103);
  box(wall, f, -13.842, -8.802, 16.889, 5.593, 7.521, 1.453);
  box(silver, f, -13.842, -8.802, 18.326, 5.815, 7.733, .212);
  for (const s of both) {
    const x = 3.461 + s * 12.198;
    box(black, f, x, -31.462, 14.087, .329, 36.856, 5.653);
    box(silver, f, x, -31.462, 19.743, .218, 36.855, .163);
    for (let i = 0; i < 9; i++) {
      const u = 3.461 + (i - 4) * 2.916;
      box(black, f, u, -31.462 + s * 18.399, 14.028, .174, .26, 5.662);
    }
  }
  for (let i = 0; i < 10; i++) {
    const u = 3.461 + (i - 4.5) * 2.411;
    box(wall, f, u, -31.462, 19.748, 2.307, 36.316, .043);
  }
  for (const d of [-49.611, -13.333]) {
    box(black, f, 3.462, d, 19.763, 24.288, .197, .283);
    box(silver, f, 3.462, d, 20.036, 24.327, .228, .077);
  }
  box(black, f, -13.257, -31.739, 16.832, 7.856, 36.357, .202);
  for (let i = 0; i < 8; i++) {
    const d = -16.227 - i * 4.463;
    box(wall, f, -13.236, d, 17.023, 7.694, 4.287, .248);
    box(silver, f, -16.732, d, 17.263, .128, 4.557, .228);
    box(silver, f, -16.469, d, 17.262, .14, 4.557, .124);
    if (i % 3 === 2) {
      box(stone, f, -13.199, d, 17.229, 4.288, 3.941, .797);
      for (let j = 0; j < 5; j++) box(black, f, -13.199, d + (j - 2) * .683, 18.017, 3.701, .287, .093);
    }
  }
  for (let side = 0; side < 2; side++) {
    const d = side === 0 ? -10.173 : -54.937;
    const n = side === 0 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const x = side === 0 ? -5.866 + i * 5.589 : -13.183 + i * 5.696;
      box(stone, f, x, d, 13.966, 4.318, 3.184, 1.017);
      box(black, f, x, d, 14.983, 4.241, 3.089, .116);
      for (const s of both) {
        const p = (j: number, r: number) => f(x + s * 1.019 + r * Math.cos(Math.PI * j / 7),
          15.115, d + r * Math.sin(Math.PI * j / 7));
        for (let j = 0; j < 14; j++) {
          silver.quad(p(j, .957), p(j, .817), p(j + 1, .817), p(j + 1, .957));
          if (j % 2 === 0) silver.triangle(p(j, .093), p(j + 1, .646), p(j, .779));
        }
      }
    }
    box(silver, f, 1.392, d - 1.842, 14.038, 29.837, .194, .232);
  }
}

export const laobaiduLanxin: ShanghaiSite = {
  key: 'laobaiduLanxin', ways: [way],
  build(lots, material, font) {
    const site = block('Lanxin Yuelifang Theatre', anchor, lots, material);
    const plan = site.outline(way);
    if (plan.length !== 4 || length(plan[0], planPoint(f, -17.646, 0)) > .151)
      throw Error('Recheck Zhangyang Road theatre and side lanes');
    const k = kit(site, font);
    k.box(k.wall, f, 0, -31.512, -.436, 35.094, 54.621, 14.499);
    entrance(k);
    frontWall(k);
    terrace(k);
    billboard(k);
    facade(k, side(17.547, -31.512, -Math.PI / 2), 54.621, 12, false, 8);
    facade(k, side(-17.547, -27.523, Math.PI / 2), 46.327, 11, true, 2);
    facade(k, side(0, -58.824, Math.PI), 35.094, 8, false, 4);
    roof(k);
    return k.done();
  },
};
