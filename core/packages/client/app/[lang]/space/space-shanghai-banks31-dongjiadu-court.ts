import { printSign } from './space-bund-chen-square-inscriptions';
import { arc, hall } from './space-shanghai-banks31-dongjiadu-hall';
import { casement, downpipe, millLobby, stairEaves } from './space-shanghai-banks31-dongjiadu-oil-masonry';
import { northWay, westOutline, westWay } from './space-shanghai-banks31-dongjiadu-oil-plan';
import { northFacade, northRoof } from './space-shanghai-banks31-dongjiadu-oil-stair';
import { gateCentre, gateSpan, gateWay } from './space-shanghai-banks31-dongjiadu-plan';
import { balcony, both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, post, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// No. 1 performance hall, the Waima Road gateway and the two street wings.
// Neither fountain footprint is owned by this site.
const hallWay = 404033607;

function gateway(k: Wharf, f: Face, w: number, d: number) {
  const { m } = k;
  const half = w / 2;
  box(m.pale, 0, 8.427, -d / 2, w + .264, 7.598, d + .78, f);
  box(m.iron, 0, 4.523, -d / 2, w + .438, .248, d + 1.717, f);
  for (const side of both) {
    box(m.light, side * (half - .697), 4.382, -d / 2, .076, .051, d, f);
    box(m.red, side * half, 2.237, -d / 2, .79, 4.621, d + .314, f);
    box(m.ochre, side * half, .111, -d / 2, .84, 1.012, d + .358, f);
  }
  for (const e of [f, turn(f, 0, -d, Math.PI)]) {
    const r = half - .315, y = 7.504;
    sheet(m.glass, e, y, 11.032, -r, r, .431, 0, 0, 6, 2);
    box(m.pale, 0, 6.93, .404, w + .33, .396, .47, e);
    printSign(k.g, e, k.font, '老码头', [0, 5.892, .483], 2.221, .702, m.iron.material);
    printSign(k.g, e, k.font, 'by CREATER', [0, 5.314, .482], 1.453, .197, m.iron.material);
    for (const j of both) {
      const p = j * (half - .682);
      m.iron.strut(e(p, 6.676, .617), e(p * .712, 4.734, .638), .039);
    }
    for (const h of [y, 11.034]) box(m.iron, 0, h, .502, w - .281, .193, .263, e);
    arc(m.iron, e, 0, y, .627, r - .353, 2.879, .145, 24);
    arc(m.iron, e, 0, y, .615, r - .916, 2.34, .091, 24);
    for (let j = 0; j <= 16; j++) {
      const a = Math.PI * j / 16, dx = Math.cos(a), dy = Math.sin(a);
      const s = 1 / Math.max(Math.abs(dx) / r, dy / 3.461);
      m.iron.strut(e((r - .843) * dx, y + 2.375 * dy, .599), e(dx * s, y + dy * s, .599), .047);
    }
    const l = e(-half, 12.108, .263), b = e(half, 12.108, .263), top = e(0, 13.514, .263);
    m.glass.triangle(l, b, top, 0, 0, 6, 0, 3, 1);
    m.iron.chain([l, top, b], .211);
  }
  const left = -half, right = half;
  m.slate.quad(f(left, 12.108, .263), f(0, 13.514, .263), f(0, 13.514, -d - .263), f(left, 12.108, -d - .263));
  m.slate.quad(f(0, 13.514, .263), f(right, 12.108, .263), f(right, 12.108, -d - .263), f(0, 13.514, -d - .263));
}

// The aerial from the northeast shows two separate glazed rooms beside
// the entrance gable. The south terrace is longer, with a raised rear bar.
function diningRoof(m: Wharf['m'], f: Face, w: number, d: number, side: number) {
  const inner = -side * w / 2;
  const length = side > 0 ? 7.243 : 8.749;
  const centre = inner + side * (length / 2 + .324), depth = d - 2.752;
  const g = turn(f, centre, -d / 2, 0);
  box(m.iron, 0, 11.941, 0, length + .273, .25, depth + .314, g);
  for (const s of both) {
    const face = turn(g, 0, s * depth / 2, s < 0 ? Math.PI : 0);
    sheet(m.glass, face, 11.987, 14.204, -length / 2, length / 2, .034, 0, 0, 5, 1);
    for (let j = -3; j <= 3; j++)
      box(m.iron, j * length / 6, 13.139, .053, .092, 2.322, .104, face);
    const a = face(-length / 2, 14.156), b = face(length / 2, 14.156), tip = face(0, 14.889);
    m.glass.triangle(a, b, tip);
    m.iron.chain([a, tip, b, a], .103);
    const flank = turn(g, s * length / 2, 0, -s * Math.PI / 2);
    sheet(m.shop, flank, 11.968, 14.179, -depth / 2, depth / 2, .027, 0, 0, 5, 1);
    for (let i = -2; i <= 2; i++)
      box(m.iron, i * depth / 5, 13.088, 0, .088, 2.254, .152, flank);
    const edge = (u: number, h: number, z: number) => g(u, h, (depth / 2 + .223) * z);
    const u = s * (length / 2 + .199);
    const l = edge(u, 14.122, s), r = edge(u, 14.122, -s);
    m.pale.quad(l, r, edge(0, 14.905, -s), edge(0, 14.905, s));
    m.iron.strut(l, r, .138);
    for (let i = -3; i <= 3; i++)
      m.ochre.strut(g(u, 14.149, i * depth / 6), g(0, 14.921, i * depth / 6), .063, 3);
    const front = turn(f, 0, -d / 2 + s * (d / 2 - .564), s > 0 ? 0 : Math.PI);
    const span = w - .946, n = Math.ceil(span / 1.823);
    for (let j = 0; j <= n; j++)
      box(m.iron, (j / n - .5) * span, 12.359, 0, .056, 1.084, .071, front);
    for (const h of [12.127, 12.879])
      box(m.iron, 0, h, 0, span + .103, .07, .08, front);
  }
  const deck = turn(f, inner + side * (length + 4.378), -d / 2, 0);
  box(m.ochre, 0, 11.862, 0, 6.554, .082, d - 1.846, deck);
  box(m.iron, side * 2.908, 12.352, 0, .304, .979, d - 1.87, deck);
  for (const u of both) {
    const z = u * 2.592;
    post(m.iron, 0, 12.288, z, .089, .784, 6, .084, deck);
    post(m.pale, 0, 12.721, z, .847, .104, 10, .847, deck);
    for (const s of both) box(m.wood, s * 1.13, 12.266, z, .535, .75, .678, deck);
    if (side < 0 && u < 0) continue;
    post(m.iron, 0, 13.437, z, .066, 1.819, 6, .055, deck);
    loft(m.pale, deck, 0, z, ellipse(3.377, 3.309, 8), [[13.879, 1], [13.993, 1], [14.433, .056]]);
  }
  if (side < 0) {
    const rear = turn(f, -w / 2 + 5.54, -d * .559, 0);
    box(m.zinc, 0, 12.619, 0, 8.536, 1.604, 5.469, rear);
    box(m.slate, 0, 13.482, 0, 8.882, .167, 5.683, rear);
    for (const u of [-2.76, -.984, .813, 2.542]) box(m.iron, u, 13.66, .372, 1.256, .282, 3.267, rear);
  }
}

function street(k: Wharf) {
  const { m } = k, p = k.outline(gateWay);
  const w = length(p[0], p[1]), d = length(p[1], p[2]), axis = front(p[0], p[1]);
  const centre = gateCentre, span = gateSpan;
  gateway(k, turn(axis, centre, 0, 0), span, d);
  for (const side of both) {
    const end = centre + side * span / 2;
    const width = w / 2 - side * end, x = end + side * width / 2;
    const f = turn(axis, x, 0, 0);
    const bays = side > 0 ? 4 : 7, step = width / bays;
    box(m.red, 0, 5.511, -d / 2, width, 12.014, d, f);
    box(m.pale, 0, 11.461, -d / 2, width + .11, .387, d + .45, f);
    box(m.slate, 0, 11.738, -d / 2, width, .2, d + .37, f);
    diningRoof(m, f, width, d, side);
    for (const e of [f, turn(f, 0, -d, Math.PI)]) {
      const streetSide = e === f;
      const transom = streetSide ? .29 : .204;
      sheet(m.shop, e, .26, 3.211, -width / 2 + .23, width / 2 - .23, .063, 0, 1, bays * 3, 2);
      for (const y of [3.821, 7.644]) {
        box(m.zinc, 0, y, .171, width - .079, 1.043, .445, e);
        box(m.pale, 0, y - .549, .181, width, .148, .557, e);
      }
      for (let j = 0; j < bays; j++) {
        const u = (j + .5 - bays / 2) * step;
        const pediment = j === 2 && side < 0;
        for (const y of [4.431, 8.235]) {
          const a = step * .349;
          sheet(m.glass, e, y, y + 2.354, u - a, u + a, .077, 0, 0, 4, 1);
          panel(m.iron, u, y + 1.917, .11, a * 2, .086, e);
          jamb(m.red, e, u, y, y + 2.389, .219, .122);
          if (streetSide && !pediment)
            balcony(m, e, u, y, step * .893, .875, j === 0 || j === bays - 1);
        }
        jamb(m.red, e, u - .459 * step, .037, 3.27, transom, .129);
        if (streetSide && pediment) {
          const half = step / 2;
          box(m.red, u, 12.094, .097, step - .017, 1.922, .628, e);
          const a = e(u - half, 13.047, .416), b = e(u + half, 13.047, .416), tip = e(u, 13.874, .416);
          m.red.triangle(a, b, tip);
          m.red.triangle(e(u + half, 13.047, -.215), e(u - half, 13.047, -.215), e(u, 13.874, -.215));
          m.slate.quad(a, tip, e(u, 13.874, -.215), e(u - half, 13.047, -.215));
          m.slate.quad(tip, b, e(u + half, 13.047, -.215), e(u, 13.874, -.215));
          m.pale.chain([a, tip, b], .169);
          arc(m.pale, e, u, 12.416, .451, .372, .372, .104, 16, 2 * Math.PI);
          arc(m.iron, e, u, 12.416, .456, .03, .03, .352, 16, 2 * Math.PI);
        }
      }
      box(m.pale, 0, 11.252, .52, width, .119, 1.141, e);
      panel(m.light, 0, 11.239, 1.101, width, .057, e);
      for (let j = 0; j < bays * 3; j++)
        box(m.iron, (j + .5) * step / 3 - width / 2, 11.123, .542, .077, .147, 1.144, e);
    }
    const endFace = turn(f, side * width / 2, -d / 2, -side * Math.PI / 2);
    for (const y of [1.96, 5.811, 9.332])
      sheet(m.glass, endFace, y - 1.08, y + 1.08, -d * .373, d * .373, .094, 0, 0, 7, 1);
  }
}

function signboard(k: Wharf, f: Face) {
  const { m } = k;
  box(m.iron, 0, 14.04, 0, 3.797, 10.337, .559, f);
  for (const side of both) {
    const e = side === 1 ? f : turn(f, 0, 0, Math.PI);
    for (const z of both) box(m.iron, z * 1.879, 14.04, .26, .143, 10.424, .336, e);
    for (let j = -7; j <= 7; j++) panel(m.zinc, j * .23, 14.04, .316, .079, 10.2, e);
    [...'老码头'].forEach((c, i) => printSign(k.g, e, k.font, c,
      [.064, 17.01 - i * 2.969, .403], 2.329, 2.413, m.light.material));
  }
}

function shopfront(m: Wharf['m'], f: Face, w: number, tall: boolean) {
  const y = tall ? 7.252 : 4.455;
  sheet(m.shop, f, .206, y - .42, -w / 2, w / 2, .097, 0, 0, 4, tall ? 2 : 1);
  for (const side of both) {
    box(m.ochre, side * (w / 2 - .323), (y - .397) / 2, .15, .689, y + .397, .645, f);
    jamb(m.iron, f, side * .943, .209, 3.518, .102, .2, .095);
  }
  box(m.ochre, 0, y - .321, .185, w + .126, .683, .735, f);
  panel(m.light, 0, y - .598, .568, w - .578, .061, f);
  box(m.iron, 0, 3.532, .187, w - 1.237, .178, .198, f);
}

function wings(k: Wharf, north: boolean) {
  const { m } = k, p = north ? k.outline(northWay) : westOutline(k.outline(westWay));
  const roof = north ? 13.518 : 20.893, lower = north ? 4.731 : 7.937;
  k.g.extrude({ points: p }, -.397, roof + .397, m.red.material);
  k.g.extrude({ points: p }, roof, .27, m.slate.material);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    const end = !north && i === 10, count = Math.max(1, Math.round(w / 4.724));
    const pitch = (roof - lower - .615) / 3;
    if (w > 3.1) {
      const n = Math.max(1, Math.round(w / (north ? 6.35 : 8.19)));
      const span = w / n;
      const stairSide = north && i === 3, millSide = !north && (i === 8 || i === 9);
      if (stairSide) {
        northFacade(m, f);
        stairEaves(m, f, w, roof);
      } else if (!end) {
        for (let j = 0; j < n; j++) {
          const e = turn(f, (j + .5 - n / 2) * span, 0, 0);
          if (millSide) millLobby(m, e, span);
          else shopfront(m, e, span - .656, !north);
        }
      }
      for (let j = 0; j < count; j++) {
        const u = (j + .5 - count / 2) * w / count;
        if (end && j === 1) continue;
        for (let row = end ? -1 : 0; row < 3; row++) {
          casement(m, f, j, row, u, lower + pitch * row, w / count, pitch * .789, stairSide, w < 20);
        }
        if ((millSide || end) && j % 2 === 0)
          downpipe(m, f, u + (end ? .07 : .31) * w / count, end ? 3.29 : 7.601, roof - .172);
      }
      if (millSide) box(m.red, 0, 7.585, .051, w, .327, .255, f);
    }
    box(m.ochre, 0, roof - .078, .072, w, .212, .332, f);
    panel(m.light, 0, roof - .176, .25, w, .089, f);
    if (end) {
      box(m.red, -w / 4, roof + 1.773, -3.29, w / 2, 3.533, 6.53, f);
      box(m.zinc, -w / 4, roof + 4.067, -3.29, w * .362, 1.242, 4.39, f);
      box(m.ochre, -w / 4, roof + 3.58, -3.29, w / 2 + .224, .194, 6.879, f);
      panel(m.light, -w / 4, roof + 3.548, .183, w / 2, .095, f);
      signboard(k, turn(f, -w / 2 - 1.875, -1.18, 0));
    }
  });
  if (north) {
    northRoof(m, front(p[3], p[0]), roof);
  } else {
    const e = front(p[9], p[10]);
    for (let j = 0; j < 4; j++) {
      box(m.zinc, 11.343 + j * 2.573, roof + .981, -4.732, 2.372, 1.426, 4.378, e);
      box(m.pale, 11.343 + j * 2.573, roof + 1.756, -4.732, 2.398, .142, 4.4, e);
    }
  }
}

export const courtyard: ShanghaiSite = {
  key: 'dongjiaduShikumen',
  ways: [hallWay, gateWay, northWay, westWay],
  build(lots, material, font) {
    const k = wharf('Cool Docks Shikumen', [200, 3537], lots, material, font);
    hall(k, hallWay);
    street(k);
    wings(k, true);
    wings(k, false);
    return k.complete();
  },
};
