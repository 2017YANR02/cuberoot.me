import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { entrance } from './space-shanghai-banks31-laobaidu-xinmiao-gate';
import { both, laneKit, right, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import { xinmiao } from './space-shanghai-banks31-laobaidu-xinmiao-plan';
import { deck, roof } from './space-shanghai-banks31-laobaidu-xinmiao-roof';
import { block, length, planPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const { key, way, anchor, heading, gateZ, footprint, south, turn, step, east, end, wing } = xinmiao;
const pitch = 3.538, level = .169;

function classes(k: LaneKit, f: Face, w: number, n: number, phase: number) {
  const { box, ivory, trim, paint } = k;
  for (let i = 0; i < 3; i++) {
    const y = level + i * pitch;
    for (let j = 0; j < n; j++) {
      const x = w * ((j + .5) / n - .5), panes = phase === 1 ? 4 : 5;
      const width = w / n - .514;
      windowBay(k, f, x, y + .819, width, 2.133, panes, i * 7 + 3 * j + phase, ivory, true);
      sheet(phase === 1 ? trim : k.aluminium, f, y + .868, y + .926, x - width / 2, x + width / 2, .129);
      for (const s of both) box(paint, f, x + s * (width / 2 + .154), y + .429, .066, .168, 2.783, .142);
    }
    box(trim, f, 0, y + .308, .024, w, .21, .064);
    box(paint, f, 0, y + 3.227, .043, w + .046, .438, .128);
    box(ivory, f, 0, y + .692, .096, w, .093, .299);
  }
}

function hall(k: LaneKit) {
  const { at, paint, trim, aluminium, ivory, box } = k;
  const f = at(east, gateZ, right);
  const w = south - end, u = gateZ - (south + end) / 2;
  for (let i = 0; i < 3; i++) {
    const y = level + i * pitch;
    if (i === 0) {
      sheet(k.charcoal, f, y, y + 2.872, -2.146, 2.158, .021);
      sheet(k.pane, f, y + .15, y + 2.746, -2.084, 2.082, .043, 3, 0, 7, 1);
      for (const x of [-2.031, -1.106, 0, 1.106, 2.031]) box(ivory, f, x, y, .078, .083, 2.853, .115);
      for (const v of [.158, 2.148, 2.746]) box(ivory, f, 0, y + v, .093, 4.193, .095, .142);
      box(paint, f, 0, 2.947, .163, 4.767, .34, .728);
      box(k.bulb, f, 0, 2.893, .271, 1.985, .073, .124);
      box(k.stone, f, 0, -.376, .239, 4.789, .599, .596);
    } else {
      box(trim, f, u, y + .011, .014, w, 2.749, .032);
      windowBay(k, f, 0, y + .766, 2.031, 1.954, 4, 6 * i + 2, ivory);
      cage(k, f, 0, y + .684, 2.118, 2.036);
    }
    for (const s of both) {
      windowBay(k, f, 3.551 * s, y + .91, .958, 1.747, 2, 7 + i + s, ivory);
      if (s < 0 && !i) cage(k, f, 3.551 * s, y + .882, 1.029, 1.828);
    }
    box(trim, f, u, y + 3.181, .031, w, .207, .071);
  }
  const west = at(0, step / 2, -right);
  const back = at(wing / 2, 0, Math.PI);
  for (let i = 0; i < 3; i++) {
    const y = level + i * pitch;
    for (const [side, span] of [[west, step], [back, wing]] as const)
      box(trim, side, 0, y + 3.145, .035, span, .228, .091);
    for (const x of [-2.263, 2.361]) windowBay(k, west, x, y + .894, 2.782, 1.915, 3, 5 * i, ivory, true);
    for (let j = 0; j < 9; j++) {
      const x = (j - 4) * 3.628;
      windowBay(k, back, x, y + 1.261, j % 3 ? 2.515 : 1.434, 1.443, j % 3 ? 3 : 2, 9 * i + j, ivory, true);
      if (j % 4 === 1) cooler(k, back, x, y + .399, i + j);
    }
  }
  for (const x of [-3.672, 3.71]) {
    box(aluminium, west, x, level, .196, .102, deck, .095);
    box(aluminium, f, x + .918, level, .126, .107, deck, .124);
  }
}

function yard(k: LaneKit) {
  const { slab, box, frame, ivory, turf } = k;
  slab(k.stone, [[-14.927, -5.423], [-9.371, 24.055], [38.019, 24.055], [38.019, -5.423]], -.373, .018);
  slab(turf, [[-13.412, -4.137], [-8.082, 22.697], [16.34, 22.697], [16.34, 10.641],
    [-1.466, 10.641], [-1.466, -4.137]], .019, .079);
  for (let i = 0; i < 5; i++) box(ivory, frame, 1.211, .081, 14.126 + i * 1.311, 17.968, .016, .061);
  for (const x of [-7.744, 10.155]) box(ivory, frame, x, .083, 16.751, .075, .016, 5.411);
  for (const s of both) {
    box(k.trim, frame, 34.683, .017, gateZ + s * 2.993, 5.176, .171, 1.262);
    box(turf, frame, 34.683, .168, gateZ + s * 2.993, 5.013, .304, 1.129);
  }
  const tree = courtyardTrees(k.site, 'Yard canopy', 0x455a33, .012, .771);
  const westStrip = [[-11.148, -.116], [-10.077, 6.415], [-8.896, 11.343], [-7.103, 20.844]];
  for (const [i, [x, z]] of westStrip.entries()) {
    const h = 5.106 + .727 * Math.sin(i * 2.734);
    tree([...frame(x, .068, z), 3.081, h, 2.719, 2.584, i * .716, i % 2 ? 2 : 1, 9287 + i]);
  }
  box(k.trim, frame, 11.726, .015, -3.981, 33.842, .252, 1.625);
  box(turf, frame, 11.726, .23, -3.981, 33.542, .447, 1.386);
}

export const laobaiduXinmiao: ShanghaiSite = {
  key, ways: [way],
  build(lots, material) {
    const site = block('Xinmiao garden', anchor, lots, material);
    const k = laneKit(site, heading, 'school');
    const edge = site.outline(way);
    if (edge.length !== footprint.length ||
      edge.some((p, i) => length(p, planPoint(k.frame, ...footprint[i])) > .047))
      throw Error('Recheck the L-shaped roof of 9 Pudian Lane');
    k.slab(k.stone, footprint, -.382, level + .131);
    k.slab(k.paint, footprint, level + .119, deck);
    classes(k, k.at(turn / 2, step), turn, 5, 1);
    classes(k, k.at((east + turn) / 2, south), east - turn, 3, 2);
    classes(k, k.at(turn, (step + south) / 2, -right), south - step, 2, 3);
    classes(k, k.at(wing, end / 2, right), end, 2, 4);
    hall(k);
    roof(k);
    yard(k);
    entrance(k);
    return k.done();
  },
};
