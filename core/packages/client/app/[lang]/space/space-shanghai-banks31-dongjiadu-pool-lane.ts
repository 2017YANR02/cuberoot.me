import { printSign } from './space-bund-chen-square-inscriptions';
import { poolLaneKey, poolLots } from './space-shanghai-banks31-dongjiadu-oil-plan';
import { ridge, sash, shell, shop, windows } from './space-shanghai-banks31-dongjiadu-oil-yard';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { between, front, length, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';

// Low café terraces immediately south of the water feature. The outdoor
// tables face north. The service side is less than a metre from the row
// of old tenements and does not get a projecting canopy or a balcony.
function terrace(k: Wharf, way: number, tall: boolean) {
  const { m } = k, h = tall ? 8.214 : 4.268;
  const p = shell(k, way, h), width = length(p[0], p[1]);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    if (i === 2) {
      const n = Math.floor(w / 3.927);
      for (let j = 0; j < n; j++) {
        const u = (j + .5 - n / 2) * w / n;
        panel(m.zinc, u, 2.491, .096, 1.753, 1.145, f);
        if (tall) sash(m, f, u, 5.036, 1.811, 1.576);
      }
      return;
    }
    const n = i ? 2 : 4;
    for (let j = 0; j < n; j++) {
      const u = (j + .5 - n / 2) * w / n;
      shop(m, f, u, w / n - .442, 3.899);
      if (tall) sash(m, f, u, 4.686, w / n - .468, 2.812);
    }
    box(m.red, 0, 3.931, .438, w + .179, .235, .87, f);
    panel(m.light, 0, 3.874, .881, w - .376, .042, f);
    for (let j = 0; j <= 4; j++)
      m.iron.strut(f(w * (j / 4 - .5), h + .049, .021), f(w * (j / 4 - .5), h + 1.049, .021), .079);
    for (const y of [.435, 1.052])
      m.iron.strut(f(-w / 2, h + y, .021), f(w / 2, h + y, .021), .061);
  });
  const f = front(p[0], p[1]);
  if (tall) {
    box(m.zinc, 1.067, h + .496, -4.138, width * .535, .954, 4.619, f);
    top(m.ochre, -3.148, 5.184, -6.562, -1.679, h + .998, f);
    return;
  }
  box(m.blue, 0, h + .114, -3.891, width - .536, .129, 7.151, f);
  for (const u of [-5.535, -1.843, 1.843, 5.535]) {
    box(m.iron, u, h + .581, -2.355, .161, .84, .153, f);
    box(m.pale, u, h + 1.012, -2.355, 1.526, .112, 1.078, f);
    for (const s of both) box(m.wood, u + s * 1.023, h + .396, -2.355, .421, .546, .722, f);
    box(m.bronze, u, h + .493, -.384, 2.966, .693, .446, f);
  }
}

function laneDoors(m: Wharf['m'], f: Face, w: number) {
  const span = w / 6;
  for (let j = 0; j < 6; j++) {
    const x = (j + .5 - 3) * span;
    const e = turn(f, x, 0, 0);
    for (const s of both) {
      box(m.wood, s * .588, 1.868, .071, 1.173, 3.409, .161, e);
      panel(m.bronze, s * .297, 1.679, .173, .053, .673, e);
      panel(m.iron, s * .592, 2.752, .184, .858, .86, e);
      jamb(m.ochre, e, s * 1.324, .177, 3.568, .318, .336);
    }
    if (j % 3 === 2) {
      box(m.pale, 0, 3.716, .196, 3.162, .346, .443, e);
      panel(m.light, 0, 3.521, .408, 2.567, .059, e);
    } else {
      box(m.red, 0, 3.777, .12, 2.673, .338, .427, e);
    }
    sash(m, f, x, 4.837, 2.375, 1.977, true);
    for (const s of both) panel(m.wood, x + s * 1.431, 5.823, .149, .371, 2.098, f);
  }
}

// Contrasting grey masonry and ridges across the row. Set the five fire
// separations through to the hips so the warehouse reads as small houses.
function lane(k: Wharf) {
  const { m } = k, height = 7.423;
  const p = shell(k, 859488815, height, true);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    if (i === 2) laneDoors(m, f, w);
    else {
      const count = i === 0 ? 8 : 3;
      windows(m, f, w, 1.077, 2, 7.374, count, false, false);
    }
    box(m.slate, 0, 4.142, .119, w, .205, .521, f);
  });
  const line = (j: number, rear: boolean) => between(rear ? p[3] : p[0], rear ? p[2] : p[1], j / 6);
  for (let j = 0; j < 6; j++) {
    const q: Plan = [line(j, false), line(j + 1, false), line(j + 1, true), line(j, true)];
    ridge(m, q, 0, height, j === 1 || j === 4 ? 1.567 : 1.296, 0, true);
    if (j % 2) box(m.blue, 0, height + .529, -3.396, .481, 1.11, .553, front(q[0], q[1]));
  }
}

// The western gable can be seen straight across the plaza from
// Zhongshan South Road. The two cottages have perpendicular ridges.
function house(k: Wharf, west: boolean) {
  const { m } = k, height = west ? 7.126 : 7.746;
  const p = shell(k, west ? 859488809 : 859488808, height);
  const index = west ? 3 : 0;
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    if (i === index && west) {
      shop(m, f, 0, 6.825, 3.524);
      box(m.iron, 0, 3.511, .449, 7.051, .175, .96, f);
      box(m.pale, 0, 3.65, .452, 7.123, .092, .979, f);
      printSign(k.g, f, k.font, '1905', [0, 3.505, .959], .582, .118, m.pale.material);
      for (const j of [-2.381, -1.016, 1.016, 2.381])
        jamb(m.pale, f, j, .215, 3.391, .083, .176);
      for (const s of both) {
        sash(m, f, s * 1.699, 4.051, 1.287, 1.859);
        for (const i of both) jamb(m.pale, f, s * 1.699 + i * .698, 3.985, 5.957, .108, .154);
        box(m.bronze, s * 3.974, 1.992, .193, .232, 1.273, .316, f);
        panel(m.light, s * 3.974, 2.126, .364, .114, .809, f);
      }
      printSign(k.g, f, k.font, '1905 里', [0, 7.626, .19], 3.773, 1.032, m.light.material);
      printSign(k.g, f, k.font, '10', [-4.391, 5.796, .176], 1.472, 1.371, m.light.material);
      printSign(k.g, f, k.font, 'B', [-3.229, 6.029, .176], .479, .857, m.light.material);
    } else {
      const n = w < 9 ? 2 : 3;
      windows(m, f, w, 4.045, 1, height, n, i !== 2, i === 0 && west);
      if (!(i === 0 && west)) {
        for (let j = 0; j < n; j++)
          sash(m, f, (j + .5 - n / 2) * w / n, .974, 1.91, 2.137, true);
      }
    }
  });
  ridge(m, p, index, height, west ? 2.227 : 1.714, 0, false, west);
}

export const poolLane: ShanghaiSite = {
  key: poolLaneKey, ways: poolLots,
  build(lots, material, font) {
    const k = wharf('Cool Docks lane', [220, 3577], lots, material, font);
    terrace(k, 859488810, false);
    terrace(k, 859488811, true);
    lane(k);
    house(k, false);
    house(k, true);
    return k.complete();
  },
};
