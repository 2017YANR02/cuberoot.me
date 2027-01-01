import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { capitals } from './space-shanghai-banks31-laobaidu-letters';
import { at, bays, both, east, lobby, pavement, wing, type HotelKit } from './space-shanghai-banks31-laobaidu-pudong-hotel-kit';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

function palm(k: HotelKit, f: Face, x: number) {
  const { shade, granite, palm } = k;
  const z = 1.092;
  granite.strut(f(x, .04, z), f(x, .799, z), .859, 8);
  shade.strut(f(x, .751, z), f(x, .863, z), .918, 8);
  // The two pots share a small leaf batch, including their central stems,
  // so the foliage stays attached to the door in the distant pass.
  palm.strut(f(x, .839, z), f(x, 1.998, z), .093);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, r = 1.416 - .174 * (i % 5);
    const leaf = (t: number, off: number) => {
      const d = .041 + r * t * t;
      const h = .825 + (.621 + .087 * (i % 4)) * t + (1.29 - .28 * r) * Math.sin(2.824 * t);
      return f(x + d * Math.cos(a) - off * Math.sin(a), h, z + d * Math.sin(a) + off * Math.cos(a));
    };
    shade.strut(leaf(0, 0), leaf(.425, 0), .034);
    for (let j = 0; j < 2; j++) {
      const t = .246 + .372 * j, w = j === 0 ? .087 : .191, v = j === 0 ? .191 : .023;
      const a = leaf(t, -w), b = leaf(t, w), c = leaf(t + .372, v), d = leaf(t + .372, -v);
      palm.quad(a, b, c, d);
      palm.quad(d, c, b, a);
    }
  }
}

// Entrance and east return from the hotel photos at
// https://www.chinaholiday.com/big5/city_173/66923.html
function entrance(k: HotelKit) {
  const { box, glass, silver, steel, shade, screen, amber, granite } = k;
  const f = at(17.426, 50);
  for (const [a, b, n] of [[-17.426, -12.276, 3], [-12.276, -8.24, 3], [-8.24, 9.514, 10]]) {
    const side = a < -9, d = side ? .298 : .047, w = b - a;
    const h = wing + (b < -10 ? 2.826 : side ? 1.444 : .409);
    box(shade, f, (a + b) / 2, .013, (d - .031) / 2, w, h, d);
    sheet(glass, f, .176, h - .091, a, b, d, 0, 0, n, 7);
    if (side) sheet(screen, f, .176, h - .091, a, b, d + .021, 0, 0, n, 7);
    for (let i = 0; i <= n; i++) {
      if (i === n && b < -10) continue;
      const x = a + i * w / n;
      box(side ? steel : silver, f, x, .137, d + .036, .099, h - .126, .122);
    }
    for (let i = 1; i < (side ? 16 : 10); i++) {
      const y = side ? i * (h - .186) / 16 : i * lobby / 3;
      box(steel, f, (a + b) / 2, y, d + .041, w, .129, .143);
    }
    box(silver, f, (a + b) / 2, h, d, w + .041, .278, .743);
  }
  box(granite, f, 0, -.353, .562, 14.796, .443, 1.184);
  box(steel, f, 0, .089, .373, 13.287, .101, .752);
  box(shade, f, 0, .19, .286, 6.624, 3.696, .504);
  sheet(glass, f, .188, 3.357, -3.143, 3.143, .557, 0, 0, 5, 1);
  sheet(screen, f, .188, 3.357, -3.143, 3.143, .574, 0, 0, 5, 1);
  for (let i = -3; i <= 3; i++) box(silver, f, i * 1.044, .188, .587, .087, 3.174, .106);
  for (const s of both) {
    palm(k, f, s * 6.251);
    box(silver, f, 3.263 * s, .196, .443, .187, 3.506, .38);
    box(steel, f, s * .228, .812, .682, .036, .861, .066);
    for (const y of [.8, 1.628]) box(steel, f, s * .228, y, .638, .043, .043, .129);
  }
  box(steel, f, 0, 3.361, .49, 6.694, .427, .342);
  box(amber, f, 0, 3.318, .591, 6.247, .047, .084);
  for (const x of [-5.285, 5.285]) box(amber, f, x, 1.173, .217, .139, 1.436, .115);
  const y = lobby + .246;
  box(shade, f, 0, y, 2.636, 13.832, .145, 5.362);
  for (let j = -5; j <= 5; j++) {
    const x = j * 1.214;
    box(steel, f, x, y - .274, 2.616, .102, .483, 5.468);
    if (j < 5) {
      for (let i = 0; i < 5; i++) {
        const z = .641 + i * 1.005;
        box(screen, f, x + .607, y - .049, z, 1.063, .232, .879);
        if (i === 1 || i === 3) box(amber, f, x + .607, y - .08, z, .742, .037, .054);
      }
    }
  }
  for (let i = 0; i <= 5; i++) box(steel, f, 0, y - .181, .135 + 1.005 * i, 13.609, .287, .083);
  for (const s of both) box(granite, f, s * 6.897, y - .254, 2.718, .183, .66, 5.433);
  box(silver, f, 0, y - .264, 5.408, 13.941, .675, .199);
  box(steel, f, 0, y - .316, 5.459, 13.994, .059, .302);
  for (const [j, ch] of (['浦', '东', '大', '酒', '店'] as const).entries()) {
    const x = (j - 2) * 2.455;
    box(steel, f, x, y + .338, 5.308, .091, .943, .124);
    glyph(k.gilded, f, ch, x, y + 1.596, 5.468, 1.974);
  }
}

function backDoor(k: HotelKit, f: Face) {
  const { box, shade, steel, silver } = k;
  box(shade, f, 0, -.285, .054, 3.173, 3.571, .153);
  for (const s of both) {
    box(steel, f, s * .701, .13, .164, 1.36, 2.984, .09);
    box(silver, f, s * .165, .98, .237, .064, .422, .085);
    for (let j = 0; j < 7; j++) sheet(shade, f, .272 + j * .1, .311 + j * .1, s * .701 - .48, s * .701 + .48, .224);
  }
  box(steel, f, 0, 3.417, .687, 4.253, .184, 1.446);
}

export function podium(k: HotelKit) {
  const { box, glass, silver, steel, shade, screen } = k;
  const f = at(49.353, 24.014, east);
  box(shade, f, 0, wing, -4.438, 10.463, 2.179, 8.9);
  sheet(glass, f, 12.834, wing + 2.14, -5.242, 5.231, .044);
  sheet(screen, f, 12.834, wing + 2.14, -5.242, 5.231, .074);
  for (let i = 0; i <= 5; i++) box(steel, f, 0, 12.816 + i * 2.044, .091, 10.51, .083, .098);
  for (const x of [-5.19, 5.19]) box(silver, f, x, 12.858, .094, .095, 10.254, .132);
  capitals(k.brass, f, 'PUDONG HOTEL', 0, 16.44, .166, .746, .316);
  // Incised loop above the English lettering on the green glass.
  for (let i = 0; i < 10; i++) {
    const p = (j: number, r: number) => f(r * Math.cos(j * Math.PI / 5), 18.821 + r * Math.sin(j * Math.PI / 5), .148);
    k.gilded.quad(p(i, .96), p(i, 1.104), p(i + 1, 1.104), p(i + 1, .96));
  }
  for (const s of both) sheet(k.gilded, f, 18.245 + .32 * s, 19.371 + .32 * s, .187 * s - .109, .187 * s + .109, .152);
  const g = at(44.856, 18.776, Math.PI);
  sheet(glass, g, pavement, wing + 2.13, -4.496, 4.496, .038, 0, 0, 5, 7);
  for (let i = 0; i < 6; i++) box(steel, g, -4.46 + 1.784 * i, .113, .086, .145, wing + 2.0, .183);
  for (let i = 0; i <= 10; i++) box(steel, g, 0, .267 + 2.279 * i, .094, 9.026, .122, .132);
  bays(k, at(49.353, 35.317, east), 11.603, 4, pavement, wing, 5, .513, .183, 4, true);
  bays(k, at(49.353, 24.017, east), 10.136, 4, pavement, 12.445, 3, .559, .243, 5, true);
  bays(k, at(40.36, 24.019, -east), 10.139, 4, pavement, wing, 5, .575, .283, 8, true);
  bays(k, at(17.834, 14.639, east), 28.963, 8, lobby, wing, 4, .614, .337, 9, true);
  bays(k, at(0, 25, -east), 49.622, 14, lobby, wing, 4, .663, .264, 10, true);
  bays(k, at(8.918, 0, Math.PI), 17.435, 5, lobby, wing, 4, .581, .308, 11, true);
  backDoor(k, at(5.498, 0, Math.PI));
  backDoor(k, at(17.834, 18.542, east));
  backDoor(k, at(0, 33.345, -east));
  entrance(k);
}
