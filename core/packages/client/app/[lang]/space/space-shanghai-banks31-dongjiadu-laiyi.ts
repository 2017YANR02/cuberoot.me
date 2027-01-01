import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { between, front, length, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The building between Linjiang Garden and Lunda has a pale sphere on the
// river gable, a long barrel roof and a band of small windows at the eave.
// No tenant has been inferred from the nearest street number.
const longBlock = 1286966215, annex = 1286966216, returnBlock = 289656300;
const lobby = 4.706, deck = 30.892;

function entrance(k: StreetBlock, f: Face, w: number) {
  const { m } = k;
  const half = w / 2;
  for (const s of both) {
    jamb(m.stone, f, s * (half - .416), .168, deck, .836, .293);
    jamb(m.trim, f, s * 4.125, .168, deck, 1.502, .531);
    panel(m.roof, s * 3.79, 14.172, .555, .106, 27.819, f);
    for (const u of [4.934, 6.637])
      jamb(m.stone, f, s * u, lobby, deck - 3.602, .538, .217);
    jamb(m.stone, f, s * 6.22, deck - 3.19, deck - .781, 2.637, .365);
    box(m.stone, s * 3.018, 2.482, .69, 1.103, 4.991, 1.497, f);
    box(m.trim, s * 3.014, .484, .811, 1.298, .947, 1.705, f);
    box(m.lamp, s * 3.032, 2.834, 1.492, .132, .821, .14, f);
    for (const u of [1.11, 2.279]) jamb(m.iron, f, s * u, .18, lobby, .107, .197);
    box(m.bronze, s * .219, 1.439, .319, .047, .847, .152, f);
  }
  box(m.iron, 0, 4.317, 1.252, 6.112, .326, 2.643, f);
  box(m.trim, 0, 4.634, 1.329, 6.516, .341, 2.792, f);
  box(m.lamp, 0, 4.14, 2.37, 5.476, .071, .089, f);
  box(m.roof, 0, -.108, 1.15, 7.085, .613, 2.493, f);
  box(m.stone, 0, -.159, 2.592, 7.471, .49, .447, f);
  const n = 7, step = (deck - 3.511 - lobby) / n;
  for (let j = 0; j < n; j++) {
    const y = lobby + j * step;
    sheet(m.door, f, y, y + step, -3.328, 3.328, .412, 0, j, 4, j + 1);
    box(m.trim, 0, y + .391, .395, 6.962, .766, .882, f);
    panel(m.roof, 0, y + .792, .849, 6.963, .095, f);
    panel(m.iron, 0, y + 1.879, .437, .093, step - .752, f);
  }
  for (const y of [deck - 3.495, deck - .531]) {
    box(m.stone, 0, y, .313, w + .378, .676, .768, f);
    box(m.trim, 0, y - .348, .368, w + .456, .123, .804, f);
  }
  for (let i = -5; i <= 5; i++)
    jamb(m.stone, f, i * 1.307, deck - 3.169, deck - .75, .681, .356);
}

function crown(k: StreetBlock, f: Face, depth: number) {
  const { m } = k;
  const hi = deck + 2.25;
  box(m.plant, 0, deck + .989, -depth * .57, 10.49, 2.128, depth * .632, f);
  const profile = (i: number, z: number) => {
    const a = (i / 8 - .5) * 1.693;
    return f(6.814 * Math.sin(a), hi - 4.758 + 6.842 * Math.cos(a), z);
  };
  const back = -depth * .879, start = -depth * .262;
  for (let i = 0; i < 8; i++) {
    m.trim.quad(profile(i, start), profile(i + 1, start), profile(i + 1, back), profile(i, back));
    m.plant.triangle(f(0, hi - .292, start), profile(i + 1, start), profile(i, start));
    m.plant.triangle(f(0, hi - .292, back), profile(i, back), profile(i + 1, back));
  }
  for (let i = 0; i <= 7; i++) {
    const z = start + (back - start) * i / 7;
    m.stone.chain(Array.from({ length: 9 }, (_, j) => profile(j, z)), .084);
  }
  const z = -4.709;
  box(m.roof, 0, deck + .488, z, 6.33, .937, 6.241, f);
  for (const u of [-2.061, 0, 2.061]) {
    for (const side of both)
      box(m.stone, u, deck + 2.278, z + side * 1.795, .354, 2.832, .38, f);
  }
  loft(m.trim, f, 0, z, ellipse(5.971, 5.971, 16), [[deck + 3.441, .866], [deck + 3.784, 1]]);
  const rows = Array.from({ length: 8 }, (_, i): [number, number] => {
    const a = -1.09 + i * .361;
    return [deck + 6.156 + 2.71 * Math.sin(a), Math.cos(a)];
  });
  loft(m.trim, f, 0, z, ellipse(5.42, 5.42, 16), rows);
  loft(m.roof, f, 0, z, ellipse(5.483, 5.483, 16), [[deck + 6.307, 1], [deck + 6.395, 1]]);
  box(m.lamp, 0, deck + 8.894, z, .139, .178, .139, f);
  for (const s of both) {
    box(m.plant, s * 7.121, deck + .466, -16.142, 1.295, 1.117, 13.591, f);
    for (let j = 0; j < 6; j++) {
      const v = -11.16 - j * 2.124;
      top(m.iron, s * 7.12 - .496, s * 7.12 + .496, v - .741, v + .741, deck + 1.052, f);
    }
  }
}

function office(k: StreetBlock, p: Plan, floors: number, height: number, river: boolean) {
  const { m } = k;
  k.footing(p, .186);
  const ground = river ? lobby : 3.783;
  const pitch = (height - ground) / (floors - 1);
  sides(p, (a, b, i, w) => {
    const f = front(a, b), count = Math.max(3, Math.round(w / 3.264));
    sheet(m.door, f, .18, ground, -w / 2, w / 2, 0, 0, 2 * count, 1);
    sheet(m.glass, f, ground, height, -w / 2, w / 2, 0, 0, 2 * count, floors - 1);
    const main = river && i === 1;
    if (main) entrance(k, f, w);
    for (let j = 0; j < floors; j++) {
      if (!j && main) continue;
      const y = j ? ground + (j - 1) * pitch : .197;
      panel(m.stone, 0, y + .406, .129, w, .977, f);
      panel(m.trim, 0, y + .868, .182, w, .159, f);
    }
    if (!main) {
      for (let j = 0; j <= count; j++) {
        const u = (j / count - .5) * (w - 1.147);
        jamb(m.stone, f, u, .166, height, 1.189, .337);
        if (j < count) panel(m.iron, u + (w - 1.147) / count / 2, height * .499, .086, .075, height - .374, f);
      }
      if (i === 3) box(m.roof, 0, ground - .588, .848, 6.014, .244, 1.943, f);
    }
  });
  const centre = between(p[0], p[2], .5);
  k.slab(scaled(p, 1.021, centre), height - .353, .449, m.trim);
  k.slab(scaled(p, 1.012, centre), height + .08, .121, m.roof);
  const edge = front(p[1], p[2]), d = length(p[0], p[1]);
  if (river) crown(k, edge, d);
  else {
    const f = turn(edge, 0, -d / 2, 0);
    box(m.plant, 0, height + .847, 0, 9.591, 1.413, d * .61, f);
    box(m.trim, 0, height + 1.629, 0, 10.15, .212, d * .641, f);
    for (const u of [-3, 0, 3]) {
      box(m.roof, u, height + 1.84, 0, 2.407, .239, d * .449, f);
      top(m.iron, u - .912, u + .912, -d * .182, d * .182, height + 1.979, f);
    }
  }
}

export const laiyiSite: ShanghaiSite = {
  key: 'dongjiaduLaiyi', ways: [longBlock, annex, returnBlock],
  build(lots, material, font) {
    const k = streetBlock('Laiyi Wharf Street offices', [304, 4312], lots, material, font, 0xc9c4b5);
    office(k, k.outline(longBlock), 9, deck, true);
    office(k, k.outline(annex), 4, 12.561, false);
    office(k, k.outline(returnBlock), 7, 22.4, false);
    return k.complete();
  },
};
