import { oilKey, oilLots } from './space-shanghai-banks31-dongjiadu-oil-plan';
import { archedShop, ridge, sash, shell, shop, windows } from './space-shanghai-banks31-dongjiadu-oil-yard';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { between, front, length, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

function rails(m: Wharf['m'], f: Face, u: number, y: number, w: number, d = .798) {
  box(m.ochre, u, y, d / 2, w, .199, d, f);
  box(m.iron, u, y + 1.021, d - .046, w, .092, .118, f);
  panel(m.zinc, u, y + .541, d - .108, w - .138, .785, f);
  for (const s of both) {
    const x = u + (w / 2 - .043) * s;
    m.iron.strut(f(x, y + .032, d - .046), f(x, y + 1.059, d - .046), .083);
    m.iron.strut(f(x, y + 1.014, d - .046), f(x, y + 1.014), .083);
  }
}

// Two street elevations of the L block. Large stone portals belong to
// Zhongshan South Road. Arcades and small balconies turn down the lane.
function corner(k: Wharf) {
  const { m } = k;
  const p = shell(k, 858839005, 13.286);
  const rear = [p[2], p[3], p[4], between(p[5], p[4], .269)];
  k.g.extrude({ points: rear }, 13.343, 2.691, m.red.material);
  k.g.extrude({ points: rear }, 16.019, .184, m.slate.material);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    if (i === 5) {
      for (const u of [-w * .302, .013, w * .302])
        shop(m, f, u, w * .239, 5.429, true);
      for (let j = 0; j < 8; j++) {
        const u = (j - 3.5) * w / 8;
        for (const h of [6.141, 9.805]) sash(m, f, u, h, 2.428, 2.691);
      }
      box(m.ochre, 0, 5.729, .231, w + .114, .44, .582, f);
    } else if (i === 4) {
      for (let j = 0; j < 8; j++) {
        const u = (j - 3.5) * w / 8;
        archedShop(m, f, u, 4.066);
        for (const y of [7.693, 10.716]) {
          sash(m, f, u, y, 2.217, 2.222, true);
          if (j >= 2) rails(m, f, u, y, 2.704);
        }
        if (j >= 2) sash(m, f, u, 13.825, 2.111, 1.644);
      }
      box(m.red, -w * .231, 10.677, .427, 2.471, 9.121, .988, f);
      for (let j = -3; j <= 3; j++)
        panel(m.ochre, -w * .231 + j * .331, 10.71, .939, .134, 8.934, f);
      box(m.pale, 0, 7.075, .139, w, .119, .428, f);
    } else {
      const h = i === 2 || i === 3 ? 15.917 : 13.192;
      windows(m, f, w, 5.105, i === 2 || i === 3 ? 3 : 2, h, Math.round(w / 4.443), i === 0);
    }
    box(m.ochre, 0, 13.183, .123, w + .067, .139, .298, f);
  });
  const north = front(p[0], p[1]);
  box(m.red, -1.34, 14.282, -4.664, 6.073, 2.118, 7.654, north);
  box(m.pale, -1.34, 15.316, -4.664, 6.33, .149, 7.837, north);
}

// View across the 10B gable. Three floors of recessed windows and shallow
// balconies support the larger steel factory sash and rooftop conservatory.
function gallery(k: Wharf) {
  const { m } = k, lower = 11.765, roof = 21.418;
  const p = shell(k, 858839006, roof);
  const f = front(p[0], p[1]), width = length(p[0], p[1]);
  const pitch = (width - 2.751) / 8;
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) * pitch;
    shop(m, f, u, 2.358, 4.124);
    for (const y of [4.536, 8.044]) {
      sash(m, f, u, y, 2.286, 2.57);
      rails(m, f, u, y, 2.467, .834);
    }
    box(m.red, u - pitch * .5, lower / 2, .147, .689, lower, .427, f);
    panel(m.light, u - pitch * .5, 3.077, .368, .101, .564, f);
  }
  box(m.pale, 0, lower, .423, width, .263, .893, f);
  panel(m.light, 0, lower - .154, .874, width - .41, .086, f);
  const span = (width - 5.719) / 6;
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * span;
    sheet(m.glass, f, lower + .413, roof - .716, u - span / 2, u + span / 2, .163, 3 * i, 0, 3 * i + 3, 3);
    for (const s of both) {
      jamb(m.pale, f, u + s * (span - .246) / 2, lower + .178, roof - .289, .253, .515, .071);
      panel(m.iron, u + s * span / 6, 16.131, .224, .106, 8.25, f);
    }
    for (let j = 0; j <= 8; j++) {
      const y = lower + .429 + j * 1.021;
      panel(m.iron, u, y, .259, span - .386, .09, f);
    }
    box(m.iron, u, 17.993, .431, span * .33, .149, .662, f);
  }
  for (const y of [18.848, 20.839]) box(m.pale, 0, y, .226, 6 * span, .381, .611, f);
  for (let i = 1; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % p.length], w = length(a, b);
    windows(m, front(a, b), w, 4.136, 5, roof, Math.round(w / 4.931), i === 1);
  }
  const terrace = turn(f, 0, -5.559, 0);
  box(m.slate, 0, roof + .137, 0, 23.899, .19, 8.776, terrace);
  for (const side of both) {
    const face = turn(terrace, 0, 3.947 * side, side < 0 ? Math.PI : 0);
    sheet(m.glass, face, roof + .198, 25.244, -11.467, 11.467, 0, 0, 0, 18, 1);
    panel(m.iron, 0, 24.279, .073, 22.941, .096, face);
    for (let j = -9; j <= 9; j++)
      jamb(m.iron, face, j * 1.271, roof + .141, 25.919, .09, .148, -.045);
    const end = turn(terrace, side * 11.439, 0, -side * Math.PI / 2);
    sheet(m.glass, end, roof + .127, 25.239, -3.97, 3.97, 0, 0, 0, 6, 1);
    for (let j = -3; j <= 3; j++)
      jamb(m.iron, end, j * 1.309, roof + .111, 25.899, .112, .136, -.04);
    box(m.iron, side * 11.449, 25.936, 0, .166, .151, 8.261, terrace);
    box(m.iron, 0, 25.946, side * 4.033, 23.327, .134, .169, terrace);
  }
  box(m.glass, 0, 25.309, 0, 23.116, .196, 8.086, terrace);
  for (let i = -6; i <= 6; i++)
    box(m.iron, 1.909 * i, 25.393, 0, .091, .139, 8.15, terrace);
}

function hip(k: Wharf, wide: boolean) {
  const { m } = k, h = wide ? 9.226 : 9.715;
  const p = shell(k, wide ? 858839012 : 859488817, h);
  sides(p, (a, b, _i, w) => {
    const f = front(a, b);
    const n = Math.max(2, Math.round(w / 4.562));
    windows(m, f, w, 4.702, 1, h, n, !wide);
    if (wide) {
      for (let j = 0; j <= n; j++)
        jamb(m.iron, f, (j / n - .5) * (w - .294), .165, h, .267, .348);
      box(m.slate, 0, 4.721, .117, w, .288, .453, f);
    } else {
      for (let j = 0; j < n; j++) panel(m.ochre, (j + .5 - n / 2) * w / n, 4.691, .274, w / n - .235, .126, f);
    }
  });
  ridge(m, p, wide ? 0 : 3, h, wide ? 2.977 : 2.029, wide ? .184 : 0);
}

// The Waima service building has a taller plain stair tower at the north
// end and a low double gable facing the street. Keep a gap to the walk.
function river(k: Wharf) {
  const { m } = k, p = shell(k, 859488818, 7.913);
  const ord = (t: number) => [between(p[0], p[1], t), between(p[3], p[2], t)];
  const [a, b] = ord(.391), [c, d] = ord(.698);
  ridge(m, [a, c, d, b], 0, 7.917, 1.339);
  ridge(m, [c, p[1], p[2], d], 0, 7.917, 1.339);
  const wall: Plan = [p[0], a, b, p[3]];
  k.g.extrude({ points: wall }, 7.968, 10.384, m.red.material);
  k.g.extrude({ points: wall }, 18.34, .213, m.ochre.material);
  sides(p, (u, v, _i, w) => windows(m, front(u, v), w, 4.241, 1, 7.911, Math.round(w / 4.294), true));
  sides(wall, (u, v, _i, w) => {
    const f = front(u, v);
    const n = Math.round(w / 3.481);
    for (let j = 0; j < n; j++)
      for (let row = 0; row < 3; row++)
        sash(m, f, (j + .5 - n / 2) * w / n, 8.912 + row * 3.373, 1.214, 1.77);
  });
  const f = front(p[0], p[1]);
  for (const side of both) {
    box(m.ochre, side * 8.441, 2.127, .96, .497, 4.583, .518, f);
    box(m.light, side * 8.441, 2.756, 1.263, .186, .449, .08, f);
  }
  box(m.iron, 0, 4.307, .761, 17.484, .219, 1.743, f);
  panel(m.light, 0, 4.266, 1.646, 17.121, .053, f);
  k.g.extrude({ points: [planPoint(f, -9, -.069), planPoint(f, -9, 2.214),
    planPoint(f, 9, 2.213), planPoint(f, 9, -.061)] }, -.401, .574, m.ochre.material);
}

export const oilWorks: ShanghaiSite = {
  key: oilKey, ways: oilLots,
  build(lots, material, font) {
    const k = wharf('Cool Docks oil warehouses', [219, 3611], lots, material, font);
    corner(k);
    gallery(k);
    hip(k, true);
    hip(k, false);
    river(k);
    return k.complete();
  },
};
