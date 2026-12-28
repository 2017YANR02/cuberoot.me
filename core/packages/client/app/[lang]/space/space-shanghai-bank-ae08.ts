import { block, front, length, localFace, panel, planPoint, scaled, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 九庐, west end of the pair along Yincheng Road. OSM way 959022840
// bounds the compound. Its nine buildings have different floor counts.
// SIADR gives 100 m for the project. The 31 storeys here are estimated
// from balcony courses on the southwest tower in the aerial photograph.
// https://www.siadr.com/projectdetails/5fad057d72f5dd0312e2968b/
// https://i.ifeng.com/c/8C3WGjOhpKP
// https://x0.ifengimg.com/res/2021/6654A1E5C51C90C2480FFDE6C4D7109F3AA7F209_size1698_w1080_h719.png
// https://www.jsbeilida.cn/nd.jsp?id=65
export const bankAE08: ShanghaiSite = {
  key: 'bankAE08',
  ways: [1428265789],
  build(lots, material) {
    const { g, outline, finish, group } = block('Nove Mansion Yincheng West', [1072.45, 978.05], lots, material);
    const plan = outline(1428265789);
    if (plan.length !== 4 || Math.abs(length(plan[1], plan[2]) - 40.25) > .1 ||
        Math.abs(length(plan[0], plan[1]) - 18.5) > .1 || plan[1][0] >= plan[2][0])
      throw Error('Check Jiulu west tower bearing against Yincheng Road');
    const [a, b, c] = plan;
    const width = length(b, c), depth = length(a, b);
    const axis = localFace(0, 0, Math.atan2(c[1] - b[1], c[0] - b[0]));
    const onSite = (points: Plan): Plan => points.map(([x, z]) => planPoint(axis, x * width / 40.25, z * depth / 18.5));
    const first = 4.6, pitch = 3.07, roof = first + 30 * pitch;
    const pearl = new Members(g, finish('white balcony noses', 0xefece7, .055, .61, .155));
    const clay = new Members(g, finish('ceramic piers', 0xd5cec3, .105, .576, .105));
    const shadow = new Members(g, finish('recessed soffits', 0xb2aea9, .069, .706, .079));
    const silver = new Members(g, finish('rail caps', 0xc0c7c9, .53, .29, .113));
    const guards = new Members(g, finish('balcony glass', 0x8ca3b1, .387, .214, .134));
    const frames = new Members(g, finish('anodised bronze', 0x494746, .525, .418, .042));
    const windows = new Members(g, curtain(finish('living rooms', 0x4c687c, .311, .266, .092), 'apartment'));
    const doors = new Members(g, curtain(finish('entry glass', 0x475760, .3, .2), 'entrance'));
    const amber = new Members(g, finish('reading lamps', 0xf4ca92, .09, .47, .58));

    // The outer ribbon bows back at the centre of the long frontage.
    // Short returns at each end wrap round the recessed side windows.
    const loop = onSite([
      [17.64, 9.22], [10, 8.89], [0, 8.24], [-10, 8.89], [-17.64, 9.22],
      [-19.33, 8.64], [-20.06, 7.15], [-20.06, -1.66], [-19.47, -3.22],
      [-19.47, -6.91], [-18.79, -8.39], [-17.26, -9.02],
      [-7.78, -9.19], [0, -8.34], [7.78, -9.19], [17.26, -9.02],
      [18.79, -8.39], [19.47, -6.91], [19.47, -3.22], [20.06, -1.66],
      [20.06, 7.15], [19.33, 8.64],
    ]);
    const inside = scaled(loop, .78);
    const glazing = onSite([[18.31, 6.69], [-18.31, 6.69], [-18.31, -6.74], [18.31, -6.74]]);
    g.extrude({ points: scaled(loop, .976) }, -.47, .594, shadow.material);
    g.extrude({ points: scaled(loop, .951) }, .092, .196, clay.material);
    g.extrude({ points: loop }, first - .393, .48, pearl.material);
    g.extrude({ points: loop }, roof - .284, .44, pearl.material);

    // Balcony deck surfaces run behind the glazing line. Glass rails
    // stand on the exposed deck, independently of the recessed windows.
    for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length;
      const outside = front(loop[i], loop[j]), insideEdge = front(inside[i], inside[j]);
      const d = length(loop[i], loop[j]) / 2, s = length(inside[i], inside[j]) / 2;
      const strip = (m: Members, lo: number, hi: number, out = 0) =>
        m.quad(outside(d, lo, out), outside(d, hi, out), outside(-d, hi, out), outside(-d, lo, out));
      for (let k = 0; k < 30; k++) {
        const y = first + k * pitch;
        if (k) {
          strip(pearl, y - .358, y + .124);
          clay.quad(outside(d, y + .124), insideEdge(s, y + .124),
            insideEdge(-s, y + .124), outside(-d, y + .124));
          shadow.quad(outside(d, y - .358), outside(-d, y - .358),
            insideEdge(-s, y - .358), insideEdge(s, y - .358));
        }
        const z = k ? y + .124 : y + .087;
        strip(guards, z, y + 1.037);
        strip(silver, y + 1.037, y + 1.103);
      }
      strip(guards, roof + .156, roof + 1.011);
      strip(silver, roof + 1.011, roof + 1.097);
    }

    // The flank has a ceramic service bay and a narrow window. On the
    // long elevations the two apartments share a glazed centre recess.
    for (let i = 0; i < glazing.length; i++) {
      const p = glazing[i], q = glazing[(i + 1) % glazing.length];
      const f = front(p, q), span = length(p, q), side = i % 2 !== 0;
      const limits = side ? [0, .22, .47, .55, .81, 1] : [0, .17, .36, .5, .64, .83, 1];
      const bays = side ? 9 : 24;
      const x = (r: number) => span * (.5 - r);
      doors.quad(f(span / 2, .2), f(span / 2, first - .28),
        f(-span / 2, first - .28), f(-span / 2, .2), i * 32, 0, i * 32 + bays, 1);
      for (let k = 0; k < 30; k++) {
        const y = first + k * pitch;
        for (let l = 1; l < limits.length; l++) {
          const u = limits[l - 1], v = limits[l];
          const blind = side && (l === 2 || l === 4);
          const room = (k * 37 + l * 17 + k * l * 7 + i * 41) % 53;
          const m = blind ? clay : room < 3 ? amber : room < 8 ? guards : windows;
          m.quad(f(x(u), y), f(x(u), y + pitch), f(x(v), y + pitch), f(x(v), y),
            31 * i + Math.round(bays * u), k, 31 * i + Math.round(bays * v), k + 1);
        }
      }
      for (let l = 0; l < bays; l++) {
        if (side && [3, 4, 6, 7].includes(l)) continue;
        const pos = x(l / bays);
        const divider = l % 4 === 0;
        (divider ? clay : frames).strut(f(pos, .196, .041), f(pos, roof - .15, .041), divider ? .232 : .111);
      }
      if (!side) {
        for (const r of [.127, .272, .5, .728, .873])
          panel(g, f, [.49, 4.21, .795], [x(r), 2.27, .58], clay.material);
      }
    }

    // The paired end wings bear on stone piers above a recessed lobby.
    const entry = front(glazing[0], glazing[1]);
    panel(g, entry, [10.48, .311, 2.4], [0, 3.804, 1.068], frames.material);
    panel(g, entry, [10.19, .122, 2.3], [0, 3.669, 1.087], silver.material);
    for (const sign of [-1, 1]) {
      const x = sign * 2.35;
      panel(g, entry, [3.83, 3.42, .396], [x, 1.956, .13], frames.material);
      doors.quad(entry(x + 1.793, .318, .335), entry(x + 1.793, 3.53, .335),
        entry(x - 1.793, 3.53, .335), entry(x - 1.793, .318, .335), 151 + sign, 0, 153 + sign, 1);
      panel(g, entry, [.096, 3.19, .136], [x, 1.93, .348], silver.material);
      panel(g, entry, [2.77, .094, .21], [x, 3.586, 1.85], amber.material);
      panel(g, entry, [.533, 3.58, .579], [sign * 4.8, 1.998, 1.873], clay.material);
    }
    for (const x of [-9.7, 9.7]) {
      panel(g, axis, [8.7, 1.627, 4.91], [x, roof + .846, -.32], shadow.material);
      panel(g, axis, [8.94, .156, 5.186], [x, roof + 1.698, -.32], clay.material);
      for (let i = 0; i < 4; i++)
        panel(g, axis, [1.05, .17, 3.98], [x - 3 + 2 * i, roof + 1.795, -.32], frames.material);
    }
    panel(g, axis, [6.23, 3.195, 5.11], [0, roof + 1.631, -2.83], clay.material);
    panel(g, axis, [6.63, .155, 5.43], [0, roof + 3.2225, -2.83], pearl.material);
    for (let i = 0; i < 5; i++)
      panel(g, axis, [3.774, .123, .147], [0, roof + .887 + .3 * i, -.263], frames.material);

    for (const m of [pearl, clay, shadow, silver, guards, frames, windows, doors, amber]) m.flush();
    return group();
  },
};
