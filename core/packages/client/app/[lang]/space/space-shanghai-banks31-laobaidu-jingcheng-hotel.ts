import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { at, both, frame, rail, right, type JcKit } from './space-shanghai-banks31-laobaidu-jingcheng-kit';
import { jingcheng } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { capitals } from './space-shanghai-banks31-laobaidu-letters';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import type { Face, Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// The hotel occupies floors 1–3 of no. 3. Older listings show the
// unrefurbished frontage with a blue sign and an open lift shaft.
// https://m.huazhu.com/Hotel/Detail/8916416
// https://dimg04.c-ctrip.com/images/0206a12000cdhk60pEAC5.jpg
// https://dimg04.c-ctrip.com/images/0222912000ftc28p2938F.jpg
const { east, entrance: entry, link: { ring, height } } = jingcheng;
const avenue = at(east, 0, right), side = at(east, ring[1][1], Math.PI);
const lobby = .455, soffit = 3.997, overhang = 3.633;
const l = -ring[2][1], r = -ring[1][1], span = r - l, mid = (l + r) / 2;

function door(k: JcKit) {
  const { box, charcoal, clear, aluminium, trim } = k;
  const arc: Face = (t, y, d = 0) => avenue(entry + Math.sin(t) * (1.365 + d), y, .057 + Math.cos(t) * (1.365 + d));
  const n = 24, angle = (i: number) => Math.PI * i / (n / 2);
  const outline: Plan = [];
  for (let j = 0; j < n; j++) {
    const a = angle(j), b = angle(j + 1), open = (j + 2) % 12 < 4;
    outline.push([east + .057 + 1.421 * Math.cos(a), -entry - 1.421 * Math.sin(a)]);
    sheet(charcoal, arc, 3.063, 3.416, a, b, .05);
    sheet(aluminium, arc, 3.106, 3.139, a, b, .069);
    if (!open) {
      sheet(clear, arc, lobby, 3.117, a, b, 0);
      sheet(charcoal, arc, lobby, lobby + .146, a, b, .019);
      sheet(trim, arc, 1.523, 1.559, a, b, .019);
    }
    if (!((j + 1) % 3) || !((j + 2) % 6))
      charcoal.strut(arc(a, lobby), arc(a, 3.09), .082, 6);
  }
  k.slab(charcoal, outline, 3.339, 3.53);
  box(charcoal, avenue, entry, lobby, .057, .168, 2.854, .168);
  for (let i = 0; i < 3; i++) {
    const f = at(east + .057, -entry, right + i * Math.PI * 2 / 3 - .294);
    sheet(clear, f, lobby, 3.112, .023, 1.308, 0);
    box(charcoal, f, .664, lobby, 0, 1.307, .141, .076);
    box(charcoal, f, 1.289, lobby, 0, .07, 2.662, .079);
    box(trim, f, .847, 1.482, .063, .89, .069, .074);
  }
}

function reception(k: JcKit) {
  const { box, paint, trim, stone, charcoal, clear, lamp } = k;
  // The transparent lobby has an interior four metres deep. The two
  // masonry returns stop just short of the neighbouring tower walls.
  const back = east - ring[0][0];
  k.slab(stone, ring, -.373, lobby);
  k.slab(stone, [[ring[0][0], ring[9][1]], [ring[0][0], ring[4][1]], ...ring.slice(5, 9)], lobby, soffit);
  box(trim, avenue, mid, lobby, -back + .057, span, soffit - lobby, .117);
  for (const u of [l + .112, r - .112])
    box(paint, avenue, u, lobby, -back / 2, .225, soffit - lobby, back);
  box(stone, avenue, mid, soffit - .188, -1.917, span, .192, 4.47);
  for (const u of [l + 1.318, entry - 8.742, entry - 3.051, entry + 3.352, 4.319, 12.857, r - 1.453]) {
    const w = u === entry + 3.352 ? 1.815 : .749;
    box(charcoal, avenue, u, lobby, -.131, w, soffit - lobby, .691);
    box(charcoal, avenue, u, lobby + .078, .208, w - .168, 3.168, .123);
    box(stone, avenue, u, lobby, -2.079, .29, 3.317, 3.654);
  }
  for (const [a, b] of [[l, entry - 1.339], [entry + 1.339, r]]) {
    const width = b - a, n = Math.ceil(width / 1.657);
    sheet(clear, avenue, lobby, 3.76, a, b, .039);
    for (let i = 0; i <= n; i++)
      box(charcoal, avenue, a + i * width / n, lobby, .039, .074, 3.32, .115);
    box(charcoal, avenue, (a + b) / 2, lobby, .032, width, .113, .136);
    box(charcoal, avenue, (a + b) / 2, 3.302, .033, width, .089, .136);
  }
  for (const u of [entry, entry - 5.906, entry + 6.878, 8.538, 17.191]) {
    sheet(lamp, avenue, 3.663, 3.756, u - 2.031, u + 2.031, -1.578);
    box(trim, avenue, u, 3.751, -1.633, 4.272, .067, .193);
    box(stone, avenue, u, lobby, -2.544, 3.966, .941, .969);
    box(paint, avenue, u, lobby + .914, -2.536, 4.122, .109, 1.074);
    for (let j = -3; j <= 3; j++) box(trim, avenue, u + j * .458, lobby, -2.047, .338, .926, .043);
    box(charcoal, avenue, u, 1.598, -back + .153, 4.172, 1.998, .172);
    for (let j = -2; j <= 2; j++) {
      const a = u + j * .793;
      box(j % 2 ? stone : trim, avenue, a, 1.719, -back + .245, .699, 1.729, .054);
      box(paint, avenue, a, 2.06, -back + .279, .438, 1.123, .046);
    }
    sheet(lamp, avenue, 3.469, 3.556, u - 2.031, u + 2.031, -back + .321);
    for (const s of both) {
      box(charcoal, avenue, u + s * 1.489, 1.433, -2.506, .149, .261, .146);
      box(trim, avenue, u + s * 1.489, 1.591, -2.451, .751, .442, .097);
    }
  }
  for (let i = 0; i < 3; i++) {
    const d = 2.428 - .339 * i, w = 8.24 - i * .416, h = lobby * (i + 1) / 3;
    box(stone, avenue, entry, .006, d / 2, w, h - .006, d);
    box(k.aluminium, avenue, entry, h - .062, d, w, .034, .058);
  }
  door(k);
}

function marquee(k: JcKit) {
  const { box, stone, charcoal, aluminium, sign, brass, lamp, label } = k;
  const front = (d: number, u: number, radius: number) => {
    const points: Plan = [[east - .077, -entry + u], [east - .077, -entry - u]];
    for (const s of [1, -1]) for (let i = 0; i <= 5; i++) {
      const t = (s === 1 ? i : 5 - i) * Math.PI / 10;
      points.push([east + d - radius + radius * Math.sin(t), -entry - s * (u - radius + radius * Math.cos(t))]);
    }
    return points;
  };
  box(charcoal, avenue, mid, 3.532, .311, span + .071, .741, .832);
  box(aluminium, avenue, mid, 4.237, .327, span + .101, .084, .877);
  for (let j = 0; j < 300; j++) {
    const a = l + .083 + j * .149;
    sheet(stone, avenue, 3.582, 4.173, a, a + .029, .739);
  }
  k.slab(charcoal, front(overhang, 5.426, .444), 3.757, 4.862);
  for (const y of [3.716, 4.848]) k.slab(stone, front(overhang + .063, 5.487, .492), y, y + .084);
  for (let i = -2; i <= 2; i++) {
    const u = entry + i * 2.245;
    if (Math.abs(i) === 1)
      box(stone, avenue, entry + 3.188 * i, 3.798, overhang + .009, .023, 1.04, .027);
    for (const d of i ? [1.054, 2.808] : [1.054])
      lamp.quad(avenue(u - .073, 3.695, d - .075), avenue(u + .073, 3.695, d - .075),
        avenue(u + .073, 3.695, d + .075), avenue(u - .073, 3.695, d + .075));
  }
  box(charcoal, avenue, entry, 3.252, overhang - .546, 3.428, .472, .259);
  capitals(lamp, avenue, 'JI HOTEL', entry, 3.511, overhang - .366, .344, .126);
  box(lamp, avenue, entry, 3.251, overhang - .384, 3.209, .037, .055);
  for (const s of both) box(lamp, avenue, entry + s * 1.603, 3.252, overhang - .38, .038, .311, .045);
  const u = entry + 3.304;
  for (const [i, ch] of [...'客厅'].entries()) label(k.ivory, avenue, ch, u - .309, 2.631 - .386 * i, .297, .313, .324);
  capitals(k.ivory, avenue, 'KETING', u, 1.821, .297, .174, .097);
  box(k.ivory, avenue, u - .018, 2.016, .286, 1.038, .036, .036);
  // These two vertical inscriptions survive the same reduction as each
  // corner pier. Keep their short strokes separate from the shopfront.
  for (const [i, ch] of (['京', '城', '大', '厦'] as const).entries())
    glyph(brass, avenue, ch, 21.377, 12.289 - 1.731 * i, .232, 1.042);
  box(charcoal, side, -.687, 8.612, -.035, 1.757, 5.931, .239);
  for (const [i, ch] of (['全', '季', '酒', '店'] as const).entries()) {
    glyph(k.blade, side, ch, -.717, 13.63 - 1.346 * i, .191, .993);
    const u = entry + (i - 1.5) * 1.252;
    glyph(charcoal, avenue, ch, u + .046, 4.265, overhang + .086, .671);
    glyph(sign, avenue, ch, u, 4.317, overhang + .132, .671);
  }
  for (const y of [9.164, 12.718]) box(aluminium, side, -.731, y, -.306, 1.514, .107, .511);
}

function curtainwall(k: JcKit) {
  const { box, charcoal, aluminium, rooms, paint } = k;
  k.slab(paint, ring, soffit, height);
  for (const floor of [0, 1]) {
    const y = 4.849 + floor * 3.709;
    const w = 29.68, a = -14.562, b = a + w;
    sheet(rooms, avenue, y, y + 2.993, a, b, .053, 3 * floor, 0, 3 * floor + 20, 1);
    for (const h of [0, .783, 2.211, 2.931]) box(charcoal, avenue, a + w / 2, y + h, .087, w, .083, .162);
    for (let i = 0; i <= 20; i++) {
      const u = a + w * i / 20;
      box(charcoal, avenue, u, y, .137, .099, 3.012, .136);
      if (!floor || ![1, 4, 8, 12, 13, 18].includes(i)) continue;
      // Tilted top-hung vents. The bottom frame kicks out over the street.
      const vent: Face = (x, h, d = 0) => avenue(u + x, y + h, d + .206 + (2.223 - h) * .291);
      sheet(k.pane, vent, .881, 2.189, .066, 1.419, .014, i, 0, i + 1, 1);
      for (const h of [.818, 2.155]) box(charcoal, vent, .741, h, 0, 1.371, .102, .101);
      for (const x of [.094, 1.394]) box(charcoal, vent, x, .817, .008, .09, 1.43, .124);
    }
    for (const s of both) {
      for (const h of [0, 1.13, 2.251])
        windowBay(k, avenue, s > 0 ? 17.871 : -16.272, y + h, s > 0 ? 4.295 : 2.502, .691, 3, h + 1, charcoal);
    }
    windowBay(k, side, 2.213, y + .681, 1.739, 1.747, 2, floor + 6, charcoal);
    box(k.stone, avenue, -19.761, y - .416, .032, 2.991, 3.705, .136);
    windowBay(k, at(east + .134, 0, right), -19, y + .784, 1.016, 1.613, 2, floor * 2 + 1, charcoal);
    for (let j = 1; j < 4; j++)
      sheet(k.trim, avenue, y - j * .164, y - j * .164 + .019, -14.548, 15.097, .023);
  }
  box(charcoal, avenue, -.243, 11.892, .389, span - 1.826, 1.182, .914);
  for (let i = 0; i < 70; i++)
    box(k.stone, avenue, -21.321 + i * .609, 11.909, .847, .032, 1.164, .103);
  box(aluminium, avenue, -.223, 13.062, .437, span - 1.705, .139, 1.007);
  rail(k, avenue, -.158, height, -.176, span - .733, 86);
}

function services(k: JcKit) {
  const { box, charcoal, stone, paint, aluminium, slab } = k;
  const west = at(ring[5][0], 0, -right);
  for (let j = 0; j < 3; j++) {
    const y = j * 4.109;
    for (let i = 0; i < 5; i++) {
      const u = -5.96 + i * 5.669, door = j === 0 && i === 2;
      windowBay(k, west, u, y + (door ? .199 : 1.189), 2.664, door ? 3.167 : 2.196, 3, j * 5 + i, charcoal, true);
      if (i !== 4) cooler(k, west, u + 2.268, y + .282, i * 4 + j, 1.078);
    }
    box(stone, west, 5.776, y + 3.912, .06, 27.326, .277, .156);
  }
  box(paint, west, 5.388, 3.548, 1.119, 7.092, .841, 2.39);
  box(aluminium, west, 5.388, 4.294, 1.145, 7.177, .136, 2.494);
  slab(stone, ring, height, height + .118);
  box(stone, frame, .713, height + .108, 11.378, 6.882, 2.658, 4.664);
  box(paint, frame, .713, height + 2.74, 11.378, 7.169, .229, 4.948);
  for (const x of [-8.179, -3.917, 1.331, 6.541]) {
    box(aluminium, frame, x, height + .116, 1.44, 2.819, 1.729, 4.229);
    box(charcoal, frame, x, height + 1.829, 1.44, 2.572, .127, 3.945);
    for (let j = 0; j < 7; j++) box(stone, frame, x, height + 1.942, -.331 + j * .582, 2.471, .097, .113);
  }
  rail(k, west, 5.722, height + .108, -.369, 26.925, 42);
}

export function jingchengHotel(k: JcKit) {
  reception(k);
  marquee(k);
  curtainwall(k);
  services(k);
}
