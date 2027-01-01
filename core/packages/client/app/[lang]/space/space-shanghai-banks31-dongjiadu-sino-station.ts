import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  bottom, metroLevel, metroPlan, metroRamp, station, stationDepth, stationRoof,
} from './space-shanghai-banks31-dongjiadu-sino-plaza-plan';
import { ground, southWay } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { stairHead } from './space-shanghai-banks31-dongjiadu-sino-station-well';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

function ramp(k: Landscape) {
  const corner = (i: number, base = false): Vec3 => {
    const p = metroPlan[i], [x, z] = k.project(p);
    return [x, base ? ground - .079 : metroLevel(p[1]) + .013, z];
  };
  k.granite.quad(corner(0), corner(3), corner(2), corner(1));
  for (const [i, j] of [[1, 2], [3, 0]]) {
    k.granite.quad(corner(i), corner(j), corner(j, true), corner(i, true));
    const point = (t: number, h: number): Vec3 => {
      const p = metroPlan[i];
      const z = metroRamp.high + (metroRamp.low - metroRamp.high) * t;
      const [x, v] = k.project([p[0] + (i === 1 ? -.119 : .119), z]);
      return [x, metroLevel(z) + h, v];
    };
    for (const y of [.117, .665, .967])
      k.steel.strut(point(0, y), point(1, y), .058, 6);
    for (let n = 0; n <= 16; n++)
      k.steel.strut(point(n / 16, .012), point(n / 16, .968), n % 4 ? .026 : .061, 4);
  }
}

function sign(k: Landscape, f: Face, font: Font, ink: Members, blue: Members, letters: Members, above: boolean) {
  const y = stationRoof + (above ? .562 : -.328), z = above ? .146 : -3.247;
  const x = above ? .297 : 0, w = above ? 3.403 : 4.019, h = above ? .537 : .279;
  const g = turn(f, x, z, 0);
  box(k.steel, 0, y, -.029, w + .092, h + .06, .148, g);
  box(ink, 0, y, .039, w, h, .067, g);
  if (!above) {
    for (const s of both) box(k.steel, 1.447 * s, stationRoof - .112, 0, .047, .229, .052, g);
  }
  const i = -.433 * w, scale = above ? 1 : .647;
  panel(blue, i, y, .089, .288 * scale, .285 * scale, g);
  inscription(k, g, font, '9', [i, y, .108], .167 * scale, .207 * scale, letters);
  inscription(k, g, font, '号线', [i + .397 * scale, y + .042 * scale, .09], .347 * scale, .169 * scale, letters);
  inscription(k, g, font, '小南门站', [0, y + .06 * scale, .09], .936 * scale, .223 * scale, letters);
  inscription(k, g, font, '1号口', [.392 * w, y + .046 * scale, .09], .486 * scale, .191 * scale, letters);
  if (above) {
    inscription(k, g, font, 'LINE 9', [i + .399, y - .097, .098], .242, .058, letters);
    inscription(k, g, font, 'XIAONANMEN STATION', [0, y - .111, .098], .873, .057, letters);
    inscription(k, g, font, 'EXIT', [.392 * w, y - .098, .098], .261, .068, letters);
  } else {
    panel(letters, 0, y - .081, .091, .816, .016, g);
  }
}

// Both signs appear in the 2025 street photograph. The pendant sign
// is further inside, with a much shallower face than the masonry plaque.
// https://commons.wikimedia.org/wiki/File:Exit_1_of_Xiaonanmen_Station_in_Shanghai_2025.jpg
export function metro(k: Landscape, font: Font, blue: Members, enamel: Members) {
  const { b } = station(k.outline(southWay));
  const f = localFace(...b.centre, b.angle);
  const r = b.w / 2, y = stationRoof, d = stationDepth;
  const dark = blue;
  const letters = k.paint('Station lettering', 0xf3f1df, .108, .601, .823);
  const { steel, paving, light } = k;
  stairHead(k, f, dark, enamel);
  for (const s of both) {
    const g = turn(f, s * (r - .031), -d / 2, s * Math.PI / 2);
    box(paving, 0, (y + bottom) / 2, 0, d, y - bottom, .091, g);
    box(steel, 0, bottom + .248, .073, d - .139, .418, .116, g);
    for (let i = 1; i < 8; i++) panel(steel, 0, bottom + i * .467, .052, d - .181, .011, g);
    for (let i = 1; i < 10; i++) panel(steel, d * (i / 10 - .5), 2.39, .059, .011, 3.281, g);
    panel(dark, s * .167, 2.281, .082, .743, .977, g);
    panel(paving, s * .167, 2.281, .099, .701, .934, g);
    panel(blue, s * .167, 2.543, .109, .486, .217, g);
    for (let j = 0; j < 6; j++) panel(steel, s * .167, 2.362 - .073 * j, .117, .478, .026, g);
    const x = s * 1.673;
    for (const z of [-3.587, -6.732])
      box(steel, x, y - .362, z, .039, .741, .043, f);
    box(steel, x, y - .678, -5.186, .139, .085, 3.743, f);
    box(light, x, y - .732, -5.186, .073, .055, 3.696, f);
    box(dark, x, y - .721, -3.296, .152, .123, .063, f);
    box(letters, x, y - .738, -3.249, .082, .079, .044, f);
  }
  for (let j = 0; j < 6; j++) {
    const z = -4.015 - j * .784;
    box(steel, 0, y - .077, z, b.w - .119, .087, .041, f);
  }
  for (let j = 0; j < 7; j++)
    box(paving, 0, y - .028 - .043 * j, -.197, b.w - .078, .038, .102, f);
  sign(k, f, font, dark, steel, letters, true);
  sign(k, f, font, dark, steel, letters, false);
  const x = -2.164, h = y + .572;
  for (let i = 0; i < 36; i++) {
    const a = Math.PI * i / 18, b = Math.PI * (i + 1) / 18;
    const p = (q: number, r: number, z: number) => f(x + r * Math.cos(q), h + r * Math.sin(q), z);
    enamel.triangle(f(x, h, .142), p(a, .437, .142), p(b, .437, .142));
    paving.triangle(f(x, h, .174), p(a, .378, .174), p(b, .378, .174));
    if (i > 1 && i < 16 || i > 19 && i < 34)
      enamel.strut(p(a, .311, .203), p(b, .311, .203), .064, 6);
  }
  enamel.chain([[-.359, -.042], [-.237, -.042], [-.111, .106], [0, -.029],
    [.109, .106], [.224, -.042], [.352, -.042]].map(([u, v]) => f(x + u, h + v, .22)), .072);
  ramp(k);
}
