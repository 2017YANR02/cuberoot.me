import { bureauCourt, signFrame } from './space-shanghai-banks31-laobaidu-bureau-court';
import { both, bureauKit, portal, right, type BureauKit } from './space-shanghai-banks31-laobaidu-bureau-kit';
import { bureau } from './space-shanghai-banks31-laobaidu-bureau-plan';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, length, planPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// Tangqiao Xinlu 87. Six storeys and a separate curved three-storey
// return, with the three Guoxin towers behind them. The 27 m estimate
// includes the roof sign and the service stair.
// https://www.21boya.cn/dianping/place/detail?id=5702
// https://www.time-weekly.com/wap-article/34511
const { main: [l, b, r, t], west, drum, low, east } = bureau;
const height = 22.483, first = 4.392, pitch = 3.471;
const mid = (l + r) / 2;
const width = r - l, depth = t - b;

function plinth(k: BureauKit, f: Face, w: number, d: number, h: number, light = false) {
  const { box, ivory, paint, aluminium, charcoal } = k;
  box(paint, f, 0, -.379, 0, w, h + .341, d);
  box(charcoal, f, 0, h - .047, 0, w - .09, .081, d - .077);
  box(ivory, f, 0, -.143, 0, w + .126, .569, d + .131);
  for (const s of both) {
    const u = s * (w / 2 - .057), v = s * (d / 2 - .063);
    box(light ? paint : ivory, f, u, h - .122, 0, .172, .293, d - .271);
    box(light ? paint : ivory, f, 0, h - .132, v, w + .066, .312, .178);
    box(aluminium, f, u, h + .155, 0, .216, .083, d - .198);
    box(aluminium, f, 0, h + .147, v, w + .103, .086, .224);
  }
}

function ribbonWindow(k: BureauKit, f: Face, x: number, y: number, w: number, phase: number, bars: boolean) {
  const { paint, charcoal, aluminium, box } = k;
  windowBay(k, f, x, y, w, 1.884, w > 1.63 ? 4 : 2, phase, aluminium, true);
  for (const s of both) box(paint, f, x + s * (w / 2 + .081), y - .067, .115, .119, 2.05, .268);
  if (!bars) return;
  const n = Math.ceil(w / .156);
  for (let i = 0; i <= n; i++) {
    const a = x - w / 2 + i * w / n;
    sheet(charcoal, f, y - .041, y + 1.905, a - .017, a + .017, .202);
  }
  for (const v of [.482, 1.368]) box(aluminium, f, x, y + v, .214, w, .04, .036);
}

function mainFront(k: BureauKit) {
  const { at, ivory, paint, aluminium, box, charcoal } = k;
  const front = at(0, t), back = at(0, b, Math.PI);
  const step = (width - 3.082) / 11;
  for (let j = 0; j < 5; j++) {
    const y = first + pitch * j;
    for (let i = 0; i < 11; i++) {
      const u = l + 3.055 + step * (i + .5);
      ribbonWindow(k, front, u, y + 1.179, 1.961, 3 * i + j * 5, j === 0);
      if (u < -7 || u > -2.81) ribbonWindow(k, back, -u, y + 1.161, 1.983, i * 7 + j + 12, false);
    }
    if (j > 2) {
      for (const u of [l + .831, l + 1.972]) windowBay(k, front, u, y + 1.169, .663,
        1.904, 1, 17 + j, aluminium);
    } else ribbonWindow(k, front, l + 1.572, y + 1.177, 1.939, j, j === 0);
    for (const f of [front, back]) {
      const x = f === front ? mid : -mid;
      box(paint, f, x, y + 3.128, .105, width, .449, .279);
      box(charcoal, f, x, y + 3.033, .159, width, .079, .204);
    }
    for (const u of [-9.111, 3.122, 9.845, 18.751]) cooler(k, back, -u, y - .036, Math.round(u + j + 19));
  }
  for (let i = 0; i < 12; i++) {
    const u = l + width * (i + .5) / 12;
    windowBay(k, front, u, 1.317, 2.577, 2.014, 4, i * 3 + 11, aluminium, true);
    if (u > -6.943 && u < -.882) continue;
    windowBay(k, back, -u, 1.237, 2.141, 2.184, 3, 9 + i, aluminium, true);
  }
  box(ivory, front, mid, 3.728, .051, width, 1.757, .148);
  box(ivory, front, mid, height - .628, .074, width, .754, .194);
  box(charcoal, front, mid, height - .669, .124, width, .071, .273);
  for (let i = 1; i < 17; i++) {
    const x = l + width * i / 17;
    sheet(aluminium, front, 3.761, 5.416, x - .011, x + .011, .132);
  }
  const left = at(l, 0, -right), end = at(r, 0, right);
  for (let j = 0; j < 5; j++) {
    const y = first + pitch * j + .863;
    if (j > 1) {
      windowBay(k, left, 2.137, y, .991, 1.749, 1, j + 9, aluminium, true);
      if (j !== 2) cooler(k, left, 1.626, y - .953, j);
    }
    for (const x of [-3.716, .136, 4.134])
      windowBay(k, end, x, y, 1.418, 2.035, 2, 8 + j + x, aluminium, true);
  }
  portal(k, end, 3.117);
  // The raised roof stair corresponds to 3D-GloBFP 2435:615244.
  const stair = at(-5.118, b, Math.PI);
  box(paint, stair, 0, 2.072, -2.973, 3.911, 22.712, 5.999);
  box(ivory, stair, 0, 24.736, -2.97, 4.138, .238, 6.162);
  box(charcoal, stair, 0, 24.961, -2.97, 3.516, .049, 5.539);
  for (let j = 0; j < 6; j++) windowBay(k, at(-5.118, b - .037, Math.PI), 0,
    first - .314 + pitch * j, 1.638, 1.431, 2, j + 31, aluminium, true);
  portal(k, at(-5.118, b - .038, Math.PI), 3.216);
  for (const v of [-4.847, 3.416]) {
    for (let j = 0; j < 3; j++) aluminium.strut(k.frame(-11.692, height + .086, v + .158 * j),
      k.frame(18.512, height + .086, v + .158 * j), .102, 6);
    for (let i = 0; i < 11; i++)
      box(ivory, k.frame, -11.454 + i * 2.973, height + .033, v + .149, .089, .135, .729);
  }
}

// Rounded aluminium bay at the river end. Continuous swept metal bands
// and individually glazed panes have concentric radii, including returns.
function tower(k: BureauKit) {
  const { at, box, charcoal, paint, ivory, aluminium, pane, lamp } = k;
  const { u, v, r } = drum, f = at(u, v);
  const divisions = 16;
  const p = (i: number, d: number, y: number) => {
    const a = Math.PI * i / divisions;
    return f(-d * Math.cos(a), y, d * Math.sin(a));
  };
  function curve(m: Members, radius: number, bottom: number, top: number) {
    for (let j = 0; j < divisions; j++) m.quad(p(j, radius, bottom), p(j + 1, radius, bottom),
      p(j + 1, radius, top), p(j, radius, top), j * .25, 0, (j + 1) * .25, 1);
  }
  curve(paint, r, -.366, 4.219);
  curve(pane, r, 4.182, 11.772);
  curve(paint, r + .048, 11.763, 12.684);
  curve(charcoal, r + .098, 12.672, 12.821);
  for (let i = 0; i <= divisions; i += 2)
    aluminium.strut(p(i, r + .032, 4.213), p(i, r + .032, 11.841), .061);
  for (let i = 0; i <= 8; i++) curve(aluminium, r + .056, 4.153 + .951 * i, 4.214 + .951 * i);
  for (let i = 0; i < divisions; i++) {
    charcoal.triangle(f(0, 12.821), p(i, r + .098, 12.821), p(i + 1, r + .098, 12.821));
    ivory.quad(p(i, r + .049, 11.748), p(i + 1, r + .049, 11.748),
      p(i + 1, r, 11.748), p(i, r, 11.748));
  }
  box(paint, f, 0, -.371, -.256, r * 2, 13.07, .518);
  box(charcoal, f, 0, 12.671, -.245, r * 2 + .134, .157, .501);
  const side = at(west, 0, -right);
  windowBay(k, side, -.564, 6.073, 2.469, 1.663, 3, 17, aluminium);
  box(ivory, side, -1.097, 3.532, .057, 2.689, .213, .213);
  box(lamp, side, -.837, 3.416, .082, 1.451, .115, .135);
}
function westWing(k: BureauKit) {
  const { at, box, charcoal, paint, ivory, aluminium } = k;
  const end = low[2], back = low[1], front = low[3];
  const x = (west + end) / 2, z = (back + front) / 2;
  plinth(k, at(x, z), end - west, front - back, 10.917, true);
  const lower = at((-24.183 + end) / 2, -3.448);
  plinth(k, lower, end + 24.183, 2.196, 9.893, true);
  plinth(k, at((-21 + end) / 2, -5.473), end + 21, 2.181, 9.451, true);
  const f = at(-21.41, front);
  box(paint, f, 0, -.326, .217, 3.881, 11.94, .527);
  for (let j = 0; j < 3; j++) {
    const u = at(-21.41, front + .481);
    windowBay(k, u, 0, 1.118 + j * pitch, 3.525, 2.042, 4, j + 28, aluminium, true);
    windowBay(k, at(-17.616, 6.449), 0, .938 + j * pitch, 2.883,
      2.141, 3, 2 * j + 27, aluminium, true);
  }
  box(paint, f, 3.801, -.36, .322, 3.992, 12.084, .553);
  box(ivory, f, 3.807, 11.676, .335, 4.097, .153, .659);
  box(charcoal, f, .031, 11.569, .261, 3.866, .09, .564);
  box(paint, f, -.031, 10.877, -1.821, 3.863, .638, 4.564);
  box(paint, f, 3.801, 10.688, -1.818, 3.992, .924, 4.418);
  for (const [x, z] of [[-17.693, 6.384], [-21.538, 6.287]])
    box(ivory, k.frame, x, .395, z, 3.919, .154, .265);
  for (const u of [-18.694, -15.872]) {
    const f = at(u, b - .023, Math.PI);
    for (let j = 0; j < 3; j++) windowBay(k, f, 0, 1.287 + 3.101 * j, 1.675, 1.701, 2, j * 7, aluminium);
  }
  const rear = at(-22.758, -4.548, Math.PI);
  box(charcoal, rear, 0, .009, .064, 1.482, 2.397, .132);
  windowBay(k, at(-22.758, -4.682, Math.PI), 0, 1.404, 1.273, .811, 2, 7, aluminium);
  tower(k);
}

function eastOffice(k: BureauKit) {
  const { box, at, ivory, charcoal, paint, aluminium, pane, lamp } = k;
  const { u, v, w, d, a } = east;
  const axis = at(u, v, a);
  const face = (x: number, z: number, angle = 0) => at(u + x * Math.cos(a) - z * Math.sin(a),
    v + x * Math.sin(a) + z * Math.cos(a), a + angle);
  const h = 15.448, p = 3.477;
  plinth(k, axis, w, d, h, true);
  for (const s of both) {
    const f = face(0, s * d / 2, s < 0 ? Math.PI : 0);
    for (let i = 0; i < 3; i++) {
      const q = -3.795 + i * 3.795;
      for (let j = 0; j < 4; j++) {
        if (!j && !q && s > 0) continue;
        windowBay(k, f, q, 1.342 + j * p, i === 1 ? 1.146 : 1.739,
          1.881, 2, j * 7 + i + (s > 0 ? 5 : 18), aluminium, true);
      }
    }
    if (s > 0) {
      box(charcoal, f, 0, .017, .045, 1.721, 2.971, .126);
      sheet(pane, f, .422, 2.664, -.779, .779, .143, 0, 0, 2, 1);
      box(aluminium, f, 0, .347, .181, .069, 2.456, .073);
      box(ivory, f, 0, 3.015, .339, 2.624, .212, .966);
      box(lamp, f, 0, 2.916, .483, .538, .143, .136);
    }
    for (const y of [4.055, 7.521, 10.999, 14.485]) box(paint, f, 0, y, .044, w + .118, .377, .169);
    const side = face(s * w / 2, 0, right * s);
    for (let i = 0; i < 5; i++) {
      const q = (i - 2) * 3.629;
      for (let j = 0; j < 4; j++) {
        if (s < 0 && !i && !j) continue;
        windowBay(k, side, q, 1.278 + p * j, 2.466, 1.918, 3, j * 7 + i, aluminium, true);
        if (j > 0 && i % 2 !== 0) cooler(k, side, q, .055 + j * p, i * j);
      }
    }
    if (s < 0) portal(k, face(s * w / 2, -7.258, right * s), 2.916);
    for (let i = 0; i < 3; i++) {
      const x = s * 1.327, z = -.462 + i * 1.628;
      box(ivory, axis, x, h, z, 1.161, .917, .973);
      box(charcoal, axis, x, h + .912, z, .958, .039, .728);
      for (let j = -3; j <= 3; j++) box(aluminium, axis, x + j * .119, h + .951, z, .043, .047, .713);
    }
    box(aluminium, axis, s * 2.498, h + .042, 1.14, .144, .103, 8.313);
  }
  box(paint, axis, -2.426, h, -6.642, 4.119, 2.736, 3.018);
  box(charcoal, axis, -2.426, h + 2.713, -6.642, 4.327, .182, 3.269);
  windowBay(k, face(-2.426, -5.129), 0, h + .878, 2.601, 1.165, 3, 22, aluminium);
}

export const bureauSites: ShanghaiSite[] = [
  {
    key: bureau.key,
    ways: [bureau.way],
    build(lots, material, font) {
      const site = block('Tangqiao Financial City 87', bureau.anchor, lots, material);
      const k = bureauKit(site, font), outline = site.outline(bureau.way);
      if (outline.length !== 4 || length(outline[0], planPoint(k.frame, -21, t)) > .07 ||
        length(outline[2], planPoint(k.frame, r, b)) > .07)
        throw Error('Recheck the west return of 87 Tangqiao Xinlu');
      plinth(k, k.at(mid, 0), width, depth, height);
      mainFront(k);
      westWing(k);
      signFrame(k, height + .198);
      bureauCourt(k);
      return k.done();
    },
  },
  {
    key: east.key,
    ways: [east.way],
    build(lots, material, font) {
      const site = block('Tangqiao Financial City East', bureau.anchor, lots, material);
      const k = bureauKit(site, font);
      const f = k.at(east.u, east.v, east.a), outline = site.outline(east.way);
      if (outline.length !== 4 || length(outline[0], planPoint(f, -east.w / 2, -east.d / 2)) > .072 ||
        length(outline[2], planPoint(f, east.w / 2, east.d / 2)) > .072)
        throw Error('Recheck the east office of 87 Tangqiao Xinlu');
      eastOffice(k);
      return k.done();
    },
  },
];
