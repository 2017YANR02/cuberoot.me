import { front, length, type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// The river-side foot gate, brick piers and utility lines frame the
// balcony. Do not place new rails across the existing central stair.
function gate(k: Street) {
  const { f, pier, dark, bronze, frame, roof, warm } = k;
  const g = shift(f, 13.196, -6.039, .104);
  for (const s of [-1, 1]) {
    box(g, roof, s * 2.934, 1.952, 0, .69, 3.731, .731);
    box(g, pier, s * 2.934, .458, 0, .843, .675, .873);
    box(g, dark, s * 2.934, 3.723, 0, .827, .235, .876);
    box(g, frame, s * 2.934, 3.867, 0, .966, .131, .961);
    for (let j = 0; j < 22; j++) {
      const h = .873 + j * .129;
      sheet(dark, g, h, h + .017, s * 2.934 - .343, s * 2.934 + .343, .377);
      const p = s * 2.934 + (j % 2 - .5) * .251;
      sheet(dark, g, h + .015, h + .132, p, p + .016, .383);
    }
    // Leave the gate open towards the yard.
    const leaf = shift(g, s * 2.574, -.127, -s * Math.PI / 2);
    for (const y of [.471, 1.598, 2.786, 3.013]) box(leaf, dark, s * 1.233, y, 0, 2.56, .089, .085);
    box(leaf, dark, s * 1.233, .987, 0, 2.421, 1.219, .068);
    for (let j = 0; j < 14; j++) {
      const u = s * j * .191;
      box(leaf, dark, u, 2.303, 0, .052, 1.584, .044);
    }
  }
  box(g, bronze, 2.934, 2.195, .413, .678, .472, .117);
  k.sign(g, warm, '348', 2.934, 2.196, .486, .528, .205);
  const fence = shift(g, -5.247, -.573, .214);
  box(fence, roof, 0, .539, 0, 4.596, .811, .413);
  for (let i = 0; i < 23; i++) {
    const x = (i - 11) * .198;
    box(fence, dark, x, 1.681, 0, .059, 1.563, .071);
  }
  for (const y of [1.139, 2.327]) box(fence, dark, 0, y, 0, 4.555, .069, .085);
}

function windowGrilles(k: Street, face: Face, span: number, count: number) {
  const { dark, frame, roof } = k;
  for (let i = 0; i < count; i++) {
    const x = span * ((i + .5) / count - .5);
    for (const s of [-1, 1]) cap(face, roof, x + s * .532, 1.511, .092, .089, .964, .146);
    for (let j = -2; j <= 2; j++) box(face, frame, x + j * .197, 1.509, .103, .028, .856, .032);
    for (const h of [1.129, 1.842]) box(face, dark, x, h, .116, 1.077, .055, .048);
  }
}

function utilities(k: Street, face: Face, u: number) {
  const { frame, dark, plant, roof } = k;
  const g = shift(face, u, 0);
  box(g, frame, 0, .934, .182, .626, 1.347, .334);
  for (const s of [-1, 1]) {
    box(g, roof, s * .142, .931, .357, .253, 1.209, .061);
    box(g, plant, s * .142, 1.255, .397, .179, .267, .035);
    box(g, dark, s * .063, .861, .415, .036, .183, .039);
    frame.chain([g(s * .127, 1.513, .135), g(s * .127, 2.033, .135), g(s * .295, 2.159, .135)], .051, 6);
  }
  box(g, frame, 0, 1.614, .223, .689, .101, .498);
}

function southWalk(k: Street) {
  const { f, hedge, bronze, pier, frame } = k;
  k.island([[5.171, -5.47], [7.638, -3.231], [91.75, -3.231], [95.771, -5.841],
    [96.651, -25.319], [4.035, -25.319], [2.014, -11.57]]);
  k.walk(7.86, 91.618, -3.399, 1.984, -1);
  k.tree(9.803, -12.182, 3.411, 4.387, 8.774);
  k.tree(57.291, -21.724, 4.938, 3.751, 7.382);
  k.tree(74.427, -9.039, 3.925, 4.643, 8.876);
  k.tree(85.387, -8.936, 4.559, 4.976, 7.867);
  k.lamp(66.617, -4.21, Math.PI * .472, 5.728);
  k.lamp(7.26, -5.512, .83, 4.965);
  const board = shift(f, 7.554, -5.157, -.378);
  box(board, frame, 0, 2.128, 0, .092, 3.962, .097);
  box(board, pier, 0, .324, 0, .291, .375, .286);
  box(board, bronze, 0, 3.889, .085, 2.782, .771, .106);
  const blue = k.add(k.finish('Baidu street plate', 0x184975, .28, .412, .236));
  box(board, blue, 0, 3.889, .128, 2.689, .69, .049);
  k.sign(board, k.warm, '白渡路', 0, 4.015, .173, 1.606, .318);
  k.sign(board, pier, 'BAIDU RD', 0, 3.711, .174, 1.42, .143);
  for (const [u, d] of [[32.457, -4.022], [42.186, -3.943], [54.443, -4.787], [60.48, -4.422]]) {
    box(f, bronze, u, .477, d, .857, .672, .512);
    box(f, pier, u, .799, d, .96, .106, .582);
    box(f, hedge, u, .928, d, .794, .328, .482);
  }
}

export const customsStreet = street('shiliupuCustoms', 'shiliupuBaiduStreet', [781767761, 781767762],
  [121.1, 3332.7], k => {
    southWalk(k);
    gate(k);
    const ring = k.outline(781767761);
    const ref = shift(front(ring[8], ring[7]), -length(ring[8], ring[7]) / 2, 0);
    const east = shift(ref, 7.09, -.85);
    const south = shift(ref, 26.76, -3.12);
    const quay = shift(ref, 0, -7.475, Math.PI / 2);
    for (const [face, width] of [[east, 14.18], [south, 9.1], [quay, 13.25]] as const) {
      windowGrilles(k, face, width, Math.floor(width / 3.11));
      k.plinth(face, width, .416, .093);
      box(face, k.frame, 0, 2.154, .265, width, .058, .072);
    }
    utilities(k, east, -3.5);
    utilities(k, south, 3.649);
    const annex = k.outline(781767762);
    const a = front(annex[0], annex[1]), w = length(annex[0], annex[1]);
    k.plinth(a, w, .362, .106);
    for (const y of [3.967, 7.712]) box(a, k.dark, 0, y, .138, w, .075, .124);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - .531);
      k.frame.strut(a(x, .214, .192), a(x, 11.867, .192), .119, 6);
    }
  });
