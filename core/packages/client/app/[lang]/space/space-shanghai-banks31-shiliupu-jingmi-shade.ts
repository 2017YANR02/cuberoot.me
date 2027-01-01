import { between, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import { path, strip, type Jingmi } from './space-shanghai-banks31-shiliupu-jingmi-kit';
import { shelters } from './space-shanghai-banks31-shiliupu-jingmi-plan';

function marker(k: Jingmi, g: Face) {
  const white = k.add(k.finish('Enamelled entrance', 0xe3e7e5, .186, .422, .158));
  const round = (i: number) => {
    const a = (Math.floor(i / 5) + (i % 5) / 4) * Math.PI / 2;
    const sx = i < 5 || i >= 15 ? 1 : -1, sy = i < 10 ? 1 : -1;
    return g(2.399 * sx + .133 * Math.cos(a), 1.71 + .733 * sy + .133 * Math.sin(a));
  };
  white.chain(Array.from({ length: 20 }, (_, i) => round(i)), .048, 4, true, .104);
  for (const x of [-2.26, -.527, .988, 2.33]) white.strut(g(x, -.42), g(x, .872), .083);
  for (const x of [-.866, .531, .861]) box(g, white, x, 1.71, 0, .067, 1.728, .107);
  const stroke = (x: number, y: number, width: number) => box(g, white, x, y, 0, width, .047, .091);
  for (const y of [1.043, 1.326, 1.573]) stroke(-.997, y, 3.044);
  for (const y of [1.951, 2.238, 2.411]) stroke(-.162, y, 1.378);
  for (const [x, y] of [[-2.069, 1.554], [-1.703, 1.04], [-.541, 1.321], [.184, 1.045], [.059, 2.41]])
    box(g, white, x, y, .018, .189, .119, .104);
  white.chain([g(-2.528, 1.902), g(-1.748, 2.064), g(-.865, 1.897), g(-.307, 2.112), g(.082, 1.932),
    g(.54, 2.112)], .072);
  white.chain([g(-2.528, 2.177), g(-1.748, 2.287), g(-.865, 2.143)], .062);
  box(g, white, -1.737, 2.074, .024, .147, .649, .126);
  for (const [i, ch] of (['静', '谧'] as const).entries()) {
    const x = 1.325 + .741 * i;
    handLetter(white, g, ch, x, 2.107, .055, .713, .647);
    k.sign(g, white, i ? '园' : '花', x, 1.303, .057, .669, .654);
    for (const j of [-1, 1]) {
      const u = x + .213 * j;
      box(g, white, u, 1.717, -.015, .028, 1.73, .046);
    }
  }
}

// The two chevron covers at Waima Road and Maojiayuan Road shelter the
// entrances. No basement geometry or vehicle route is attached here.
function shelter(k: Jingmi, p: Plan) {
  const { f, white, frame, lobby } = k;
  k.island(strip(p, -2.437, 2.437), .439, k.roof);
  const edge = (i: number, side: number, h: number) => {
    const a = offsetPoint(p, i, side * 2.183);
    return f(a[0], h, a[1]);
  };
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[Math.min(i + 1, p.length - 1)];
    const mid = between(a, b, .719);
    for (const s of [-1, 1]) {
      white.strut(edge(i, s, 3.107), f(mid[0], 3.468, mid[1]), .091);
      if (i % 4 === 0 || i === p.length - 1) frame.strut(edge(i, s, .381), edge(i, s, 3.146), .142);
      if (i === 0) continue;
      white.strut(edge(i - 1, s, 3.116), edge(i, s, 3.116), .112);
      frame.strut(edge(i - 1, s, 1.531), edge(i, s, 1.531), .063);
      const r = f(p[i - 1][0], 3.424, p[i - 1][1]), q = f(a[0], 3.424, a[1]);
      const u = edge(i - 1, s, 3.057), v = edge(i, s, 3.057);
      if (s > 0) lobby.quad(r, u, v, q);
      else lobby.quad(u, r, q, v);
    }
  }
  const last = p.length - 1;
  k.pavingBlock(f, k.dark, p[last][0], 2.538, p[last][1], 2.756, 2.522);
  box(f, k.plant, p[last][0], 2.702, p[last][1], 2.887, .384, 2.741);
}

function trellis(k: Jingmi) {
  const { f, timber } = k;
  const p = path([[37.349, 34.922], [42.073, 32.494], [47.179, 30.977],
    [51.331, 31.349], [55.363, 32.527], [60.139, 32.084], [63.467, 33.829]], .671);
  for (let i = 0; i < p.length; i++) {
    const pt = (j: number, d: number, y: number) => {
      const a = offsetPoint(p, j, d);
      return f(a[0], y, a[1]);
    };
    const edge = 1.041 + .317 * Math.sin(i / 7.651);
    timber.strut(pt(i, -edge, 3.719), pt(i, edge, 3.719), .065);
    if (!i) {
      for (const s of [-1, 1]) timber.strut(pt(0, s * edge, -.42), pt(0, s * edge, 3.798), .146, 6);
      continue;
    }
    const last = 1.041 + .317 * Math.sin((i - 1) / 7.651);
    for (const s of [-1, 1]) {
      timber.strut(pt(i - 1, s * last, 3.743), pt(i, s * edge, 3.743), .082);
      timber.strut(pt(i - 1, s * last, 3.719), pt(i, 0, 3.719), .058);
      if (i % 8 === 0 || i === p.length - 1) timber.strut(pt(i, s * edge, -.42), pt(i, s * edge, 3.794), .13, 6);
    }
  }
}

export function shade(k: Jingmi) {
  marker(k, shift(k.f, 10.608, 59.826, Math.PI / 2));
  for (const line of shelters) shelter(k, path(line, 1.237));
  trellis(k);
}
