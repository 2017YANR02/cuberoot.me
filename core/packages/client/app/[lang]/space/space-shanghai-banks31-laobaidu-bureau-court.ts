import { bureauBikes } from './space-shanghai-banks31-laobaidu-bureau-bikes';
import { right, type BureauKit } from './space-shanghai-banks31-laobaidu-bureau-kit';
import { bureau } from './space-shanghai-banks31-laobaidu-bureau-plan';
import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { capitals } from './space-shanghai-banks31-laobaidu-letters';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import type { Face } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const { main: [l, b, r, t], west, garden, hedge, gate, planes } = bureau;

// The building is identifiable from the long, see-through roof sign.
// Keep the open framework and its two runs of raised lettering legible
// in the city at distance. The wording dates to the frontage photo.
// https://www.21boya.cn/dianping/images/upload/coverimg/202401/203785689565a79c3e1e2ec.jpg
export function signFrame(k: BureauKit, y: number) {
  const { site, box, at, enamel, label, aluminium, ivory } = k;
  const { g, finish } = site;
  const rail = new Members(g, finish('Open sign grille', 0x9b978e, .265, .572, .066));
  const first = new Members(g, finish('Fired red lettering', 0x992838, .19, .48, .393));
  const last = new Members(g, finish('Red channel letters', 0x982937, .194, .485, .389));
  const width = r - l - 1.042, depth = t - b - .506;
  const front = at(l + .119, t - .207), side = at(l + .119, b + .299, -right);
  const h = 2.962;
  function support(f: Face, length: number, n: number) {
    for (let i = 0; i <= 14; i++) {
      const v = y + .04 + i * (h - .093) / 14;
      sheet(rail, f, v - .034, v + .035, 0, length, .026);
      box(aluminium, f, length / 2, v - .033, -.032, length, .062, .086);
    }
    for (let j = 0; j <= n; j++) {
      const u = j * (length - .115) / n + .058;
      sheet(rail, f, y - .174, y + h, u - .061, u + .061, .043);
      box(aluminium, f, u, y - .253, -.078, .107, h + .253, .152);
      aluminium.strut(f(u, y - .294, -1.724), f(u, y + h - .049, -.147), .074);
    }
  }
  support(front, width, 12);
  support(side, depth, 5);
  for (const [i, c] of (['建', '设', '国', '际', '一', '流', '金', '融', '城'] as const).entries())
    glyph(i < 5 ? first : last, front, c, 8.216 + 2.857 * i, y + 1.684, .182, 1.923);
  capitals(enamel, front, 'LUJIAZUI', 3.215, y + 1.995, .166, .419, .196, .137);
  capitals(enamel, front, 'FINANCIAL CITY', 3.226, y + 1.246, .166, .428, .197, .136);
  // Full enamel backing behind the strokes lets the distant pass
  // keep the badge rather than half of the smaller wall plaque.
  box(enamel, front, 6.622, y + .513, .126, .857, 2.006, .112);
  for (let i = 0; i < 3; i++) {
    const x = 6.318 + i * .179;
    box(ivory, front, x, y + .638 + i * .177, .194, .057, 1.759 - .177 * i, .025);
    box(ivory, front, (x + 6.944) / 2, y + .638 + i * .177, .196, 6.944 - x, .057, .025);
  }
  label(ivory, side, '上海陆家嘴金融城发展局', depth * .53, y - .629, .206, depth - 2.059, .629);
  for (const [i, ch] of (['不', '忘', '初', '心', '牢', '记', '使', '命'] as const).entries()) {
    const u = .793 + 1.421 * i + (i > 3 ? 1.039 : 0);
    if (ch === '不' || ch === '心') label(enamel, side, ch, u, y + 1.49, .151, 1.164, 1.126);
    else glyph(enamel, side, ch, u, y + 1.49, .153, 1.214);
  }
  rail.flush(); first.flush(); last.flush();
}

function approach(k: BureauKit) {
  const { frame, at, box, aluminium, ivory, charcoal, enamel, lamp } = k;
  const mid = (gate[0] + gate[2]) / 2;
  const f = at(mid, (gate[1] + gate[3]) / 2);
  box(charcoal, f, 0, -.382, 0, 1.051, 2.271, .979);
  for (let i = -3; i <= 3; i++) {
    const x = .127 * i;
    box(aluminium, f, x, .018, .501, .076, 1.667, .045);
  }
  box(ivory, f, 0, 1.884, 0, 1.3, .109, 1.198);
  box(lamp, f, 0, 1.638, .519, .739, .118, .039);
  // Both moving sections are parked next to the posts, leaving 6.7 m
  // clear between them in the photographed approach.
  for (const [a, x] of bureau.gateEnds) {
    const n = 7;
    for (let j = 0; j <= n; j++) {
      const u = a + (x - a) * j / n;
      box(charcoal, frame, u, .149, -1.308, .067, 1.306, .512);
      box(aluminium, frame, u, 1.412, -1.308, .077, .078, .548);
      if (j === n) continue;
      for (const z of [-1.558, -1.059]) {
        const v = a + (x - a) * (j + 1) / n;
        aluminium.strut(frame(v, 1.156, z), frame(u, .414, z), .043);
        aluminium.strut(frame(u, 1.156, z), frame(v, .414, z), .043);
      }
      if (j % 3 === 0) aluminium.strut(frame(u, .133, -1.492), frame(u, .133, -1.118), .187, 8);
    }
    box(charcoal, frame, (a + x) / 2, 1.493, -1.311, x - a + .146, .068, .584);
  }
  const side = at(west, -1.231, -right);
  box(ivory, side, 0, -.384, .104, .801, 3.839, .394);
  box(aluminium, side, 0, 3.337, .269, 1.09, .171, .73);
  box(charcoal, side, 0, .148, .307, .654, 2.682, .075);
  for (let j = -1; j <= 1; j++) {
    const u = j * .191;
    box(aluminium, side, u, .201, .361, .042, 1.16, .082);
  }
  const badge = at(west - .146, -.637);
  box(ivory, badge, -.132, .037, .08, .531, 3.148, .181);
  box(enamel, badge, -.128, 2.472, .201, .47, .393, .088);
  for (const [i, n] of [8, 7].entries()) digit(ivory, badge, n, -.129 + (i - .5) * .183, 2.669, .257, .239);
  for (const [i, text] of [...'陆家嘴金融城'].entries()) {
    const y = 2.22 - i * .381;
    if (text === '金' || text === '融' || text === '城') glyph(charcoal, badge, text, -.124, y, .193, .321);
    else k.label(charcoal, badge, text, -.124, y, .194, .376, .346);
  }
  box(enamel, side, 2.127, 1.435, .034, 1.352, .489, .067);
  box(aluminium, side, 2.127, 2.081, .035, 1.356, .427, .069);
  for (let i = 0; i < 3; i++) {
    const y = 2.15 + .108 * i;
    sheet(ivory, side, y, y + .027, 1.576, 2.625, .082);
  }
  capitals(ivory, side, 'LUJIAZUI', 2.129, 1.747, .076, .102, .043, .114);
  capitals(ivory, side, 'FINANCIAL CITY', 2.129, 1.591, .076, .083, .038, .116);
  box(aluminium, side, 2.931, 3.446, .029, 5.224, .063, .08);
  box(k.paint, side, 2.863, 4.683, .027, 5.324, .072, .076);
  for (const [u, y] of [[1.269, 3.331], [4.575, 3.357]]) {
    box(charcoal, side, u, y, .116, .372, .084, .267);
    box(lamp, side, u, y - .036, .159, .251, .042, .164);
  }
  const entry = at(-24.184, -3.504, -right);
  box(charcoal, entry, 0, -.372, .063, 1.943, 3.966, .152);
  for (const s of [-1, 1]) {
    sheet(k.pane, entry, .194, 3.118, .429 * s - .392, .429 * s + .392, .158);
    box(aluminium, entry, .147 * s, .822, .194, .047, .707, .064);
  }
  box(aluminium, entry, 0, 3.361, .901, 2.083, .661, 1.942);
  box(lamp, entry, 0, 3.256, .838, .815, .116, .176);
  box(ivory, frame, -31.991, -.361, -.951, 11.973, .399, 20.842);
  for (const x of [-34.276, -28.513]) {
    box(ivory, frame, x, .036, -.831, .109, .016, 20.418);
    for (let i = -3; i <= 3; i++) box(aluminium, frame, x, .039, i * 2.576, .132, .028, .371);
  }
}

export function bureauCourt(k: BureauKit) {
  const { box, frame, site, ivory, charcoal, aluminium } = k;
  const trim = new Members(site.g, bedding(site.finish('Boxwood', 0x414830, .043, .873, .021)));
  const tree = courtyardTrees(site, 'Plane leaves', 0x46562d, .022, .741);
  const [a, b, x, z] = garden;
  const [p, q, m, n] = bureau.westBed;
  box(ivory, frame, (p + m) / 2, -.365, (q + n) / 2, m - p, .835, n - q);
  box(trim, frame, (p + m) / 2, .464, (q + n) / 2, m - p - .149, .334, n - q - .158);
  tree([...frame(p + .619, .735, q + 1.368), 2.143, 2.624, 1.742, 1.5, .569, 1, 3819]);
  box(ivory, frame, (a + x) / 2, -.365, (b + z) / 2, x - a, .83, z - b);
  box(charcoal, frame, (a + x) / 2, .463, (b + z) / 2, x - a - .197, .063, z - b - .182);
  const [l, h, r, t] = hedge;
  box(ivory, frame, (l + r) / 2, -.373, (t + h) / 2, r - l, .644, t - h);
  const sections = 19;
  for (let i = 0; i < sections; i++) {
    const w = (r - l) / sections, deep = t - h - .099;
    box(trim, frame, l + w * (i + .5), .227, (t + h) / 2, w + .009, 1.918 + .051 * Math.sin(i * 4.1), deep);
  }
  box(trim, frame, (a + x) / 2, .517, z - .574, x - a - .358, .342, .823);
  for (let j = 0; j < 6; j++) {
    const u = a + 1.568 + j * 1.568;
    tree([...frame(u, .518, z - 1.198), .162, 1.11 + .17 * Math.sin(j * 4.49), .743, .548, j, 1, 3401 + j]);
  }
  tree([...frame(x - .883, .489, z - .946), 2.139, 3.647, 2.037, 1.553, .551, 2, 11441]);
  for (const [i, [x, z]] of planes.entries()) {
    box(charcoal, frame, x, .013, z, 1.237, .075, 1.198);
    for (let j = 0; j < 9; j++) box(aluminium, frame, x - .518 + .129 * j, .086, z, .079, .017, 1.154);
    tree([...frame(x, .062, z), 5.669, 4.761 + .644 * Math.cos(3.21 * i),
      2.711, 1.803, .957 * i, 2, 3289 + i]);
  }
  box(ivory, frame, -2.812, -.369, 7.872, 47.473, .419, 2.906);
  // The kerb widens from 4 to 5.5 m toward the east. Carry the paving
  // under the front row of bicycles and each of the four cast gratings.
  const lip = (x: number, y: number) => frame(x, y, 11.091 + x * .031);
  ivory.quad(lip(a, .063), lip(r, .063), frame(r, .063, 9.311), frame(a, .063, 9.311));
  ivory.quad(lip(a, -.359), lip(r, -.359), lip(r, .063), lip(a, .063));
  for (let i = 0; i < 17; i++) {
    const x = 17.54 - 2.683 * i;
    aluminium.strut(frame(x, .05, 8.563), lip(x, .065), .025);
  }
  approach(k);
  bureauBikes(k);
  trim.flush();
}
