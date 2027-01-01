import { yellow } from './space-shanghai-banks31-laobaidu-pudian-yellow-plan';
import { ground, pitch, stairs } from './space-shanghai-banks31-laobaidu-pudian-yellow-stair';
import { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { both, laneKit, right, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Unlabelled building south of Xinmiao. The roof, the pale upper floor,
// the metal stairs and the lower gable are visible from the southeast.
// https://oss.gooood.cn/uploads/2023/10/026-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x925.jpg
// https://www.gooood.cn/k-wah-riverside-e18-residence-by-atelier-ping-jiang-eid-arch-tianhua-architecture-design-ltd-aedas.htm
const { key, anchor, heading, width, depth, core, rear, returnWall, back, east, requires } = yellow;
const roof = ground + pitch * 6;

function frontage(k: LaneKit) {
  const f = k.at(width / 2, depth);
  const { paint, trim, stone, charcoal, ivory, aluminium, terracotta, box } = k;
  const w = width / 9;
  box(stone, f, 0, -.379, .083, width, .703, .224);
  for (let j = 0; j < 9; j++) {
    const x = w * (j - 4);
    if (j === 4 || j === 1) {
      sheet(charcoal, f, .182, ground - .239, x - 1.337, x + 1.344, .124);
      sheet(k.pane, f, .291, ground - .359, x - 1.236, x + 1.236, .149, j, 0, j + 3, 1);
      for (const s of both) {
        box(ivory, f, x + s * .071, .261, .212, .065, 2.364, .077);
        box(aluminium, f, x + s * .254, 1.044, .321, .046, .723, .041);
      }
      box(stone, f, x, -.379, .472, 2.937, .622, .917);
      box(aluminium, f, x, 2.761, .681, 3.19, .188, 1.282);
      box(k.bulb, f, x, 2.724, .681, 1.337, .059, .188);
    } else windowBay(k, f, x, .769, 2.251, 1.775, 3, j + 3, aluminium, true);
    for (let i = 1; i <= 6; i++) {
      const y = ground + (i - 1) * pitch;
      const xw = x - .253, panes = i === 6 ? 2 : 3;
      const height = i === 6 ? 1.439 : 1.571;
      windowBay(k, f, xw, y + .856, i === 6 ? 1.318 : 1.662, height, panes, j * 7 + i, ivory, true);
      if (i < 6 && (j + i) % 4) cooler(k, f, x + 1.013, y + .452, i + j);
      if (i === 1 && j % 3 === 2) cage(k, f, xw, y + .796, 1.773, 1.701);
    }
    if (j % 3 === 2) {
      box(stone, f, x + 1.442, .218, .237, .136, roof - .09, .122);
      for (let i = 0; i < 7; i++) box(aluminium, f, x + 1.442, ground - .181 + i * pitch, .169, .179, .067, .25);
    }
  }
  for (let i = 0; i < 6; i++) {
    const y = ground + i * pitch;
    box(i === 0 ? stone : i === 1 ? trim : i <= 3 ? terracotta : paint, f, 0, y - .167, .152,
      width + .254, .224, .372);
    sheet(charcoal, f, y - .249, y - .193, -width / 2, width / 2, .054);
  }
}

function ends(k: LaneKit) {
  const { at, box, trim, aluminium, charcoal, ivory, stone } = k;
  const west = at(0, depth / 2, -right);
  const eastEnd = at(width, depth / 2, right);
  for (let i = 0; i < 7; i++) {
    const y = i ? ground + pitch * (i - 1) : .215;
    for (const s of both) {
      const x = s * 3.199;
      windowBay(k, west, x, y + .81, 1.746, 1.527, 2, 13 + i + s, ivory, true);
      if (s === 1 && i % 2 === 0) cooler(k, west, x - 1.539, y + .614, i + s);
    }
    if (i) {
      sheet(charcoal, west, y, y + .063, -5.974, 5.974, .112);
      box(trim, eastEnd, 0, y, .018, depth + .009, pitch, .051);
      sheet(stone, eastEnd, y + pitch - .055, y + pitch - .012, -depth / 2, depth / 2, .064);
    }
  }
  const service = at(east, 5.753, right);
  windowBay(k, service, 2.736, .752, 2.318, 1.734, 3, 18, ivory, true);
  windowBay(k, service, -3.069, .752, 2.243, 1.734, 3, 24, ivory, true);
  box(charcoal, service, -.082, .113, .054, 1.643, 2.627, .192);
  sheet(aluminium, service, .17, 2.591, -.773, .607, .168);
  box(ivory, service, -.612, 1.015, .213, .063, .413, .116);
  box(aluminium, service, -.083, 2.728, .465, 2.041, .179, .904);
  box(k.bulb, service, -.081, 2.681, .27, .78, .061, .223);
}

function gallery(k: LaneKit) {
  const y = 14.297, high = 15.687;
  const { at, slab, frame, trim, box, aluminium, stone, ivory, charcoal } = k;
  slab(trim, rear, -.378, y);
  const e = -.352, t = back - .251, mid = back / 2;
  const west = .064, u = east + .261;
  for (const s of both) {
    const a = mid + s * (back / 2 - .251), b = mid;
    const l = s < 0 ? e : u, r = s < 0 ? u : e;
    stone.quad(frame(l, y, a), frame(r, y, a), frame(r, high, b), frame(l, high, b), 0, 0, u - e, 3.121);
    box(charcoal, frame, (e + u) / 2, y - .18, a, u - e, .177, .141);
    for (let i = 0; i < 34; i++) {
      const x = west + i * (east - west) / 33;
      aluminium.strut(frame(x, y + .021, a), frame(x, high + .015, b), .042);
    }
  }
  box(aluminium, frame, (u + e) / 2, high - .047, mid, u - e, .081, .216);
  trim.triangle(frame(east, y - .023, .019), frame(east, y - .023, back), frame(east, high, mid));
  trim.triangle(frame(west, y - .023, back), frame(west, y - .023, .019), frame(west, high, mid));
  const f = at((east + west) / 2, back, Math.PI), w = (east - west) / 12;
  for (let i = 0; i < 5; i++) {
    const y0 = .186 + 2.817 * i;
    for (let j = 0; j < 12; j++) {
      const x = (j - 5.5) * w;
      windowBay(k, f, x, y0 + .923, 1.537, 1.366, 2, 3 * i + j, ivory);
      if (j % 4 === 1) cooler(k, f, x + 1.12, y0 + .448, i + j);
    }
    box(stone, f, 0, y0 + 2.561, .07, east - west, .124, .18);
    if (i < 4) for (const a of [at(west, mid, -right), at(east, mid, right)]) {
      windowBay(k, a, 0, y0 + .764, 1.997, 1.723, 3, 11 + i, ivory, true);
      sheet(aluminium, a, y0, y0 + .086, t / 2, -t / 2, .079);
    }
  }
}

function plant(k: LaneKit) {
  const { box, stone, at, frame, charcoal, aluminium, trim } = k;
  const top = 20.912;
  box(charcoal, frame, width / 2, roof - .018, depth / 2, width, .087, depth);
  for (const side of both) {
    box(trim, frame, width / 2, roof, side > 0 ? depth - .081 : .089, width, top - roof, .174);
    box(stone, frame, side < 0 ? .091 : width - .097, roof, depth / 2, .191, top - roof, depth);
  }
  box(stone, frame, 3.243, roof + .016, 4.117, 4.694, 2.213, 5.583);
  box(trim, frame, 3.243, roof + 2.157, 4.117, 4.864, .183, 5.787);
  const f = at(3.243, 6.941);
  box(charcoal, f, 0, roof + .087, .023, 1.116, 1.924, .077);
  for (let j = 0; j < 6; j++) {
    const x = 8.146 + 1.096 * j;
    box(trim, frame, x, roof + .054, 4.115, .86, .781, 2.127);
    box(aluminium, frame, x, roof + .809, 4.115, .903, .068, 2.166);
    for (let i = 0; i < 8; i++) box(charcoal, frame, x, roof + .866, 3.232 + i * .254, .683, .043, .133);
  }
  for (const z of [2.146, 2.62]) {
    box(aluminium, frame, 13.614, roof + .193, z, 14.925, .143, .109);
    for (let i = 0; i < 7; i++) box(stone, frame, 6.374 + 2.381 * i, roof + .022, z, .149, .209, .174);
  }
}

export const pudianYellow: ShanghaiSite = {
  key, ways: [], requires,
  build(lots, material) {
    const k = laneKit(block('Pudian yellow house', anchor, lots, material), heading, 'house');
    k.slab(k.stone, core, -.381, ground + pitch);
    k.slab(k.stone, returnWall, -.378, ground);
    k.slab(k.terracotta, core, ground + pitch, ground + pitch * 3);
    k.slab(k.paint, core, ground + pitch * 3, ground + pitch * 5);
    k.slab(k.ivory, core, ground + pitch * 5, roof);
    frontage(k);
    gallery(k);
    ends(k);
    plant(k);
    stairs(k);
    return k.done();
  },
};
