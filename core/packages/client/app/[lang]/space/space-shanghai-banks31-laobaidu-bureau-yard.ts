import { both, bureauKit, portal, right, type BureauKit } from './space-shanghai-banks31-laobaidu-bureau-kit';
import { bureauYard } from './space-shanghai-banks31-laobaidu-bureau-yard-plan';
import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, front, length, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const { anchor, heading, halls, annex, trees, planter, west, spacing, cars, orchard } = bureauYard;
const level = 7.136;

// In the street photo a long ivory wall with narrow apertures, a planted
// terrace and a recessed glazed storey sit in front of Guoxin's west tower.
// https://www.21boya.cn/dianping/images/upload/coverimg/202401/203785689565a79c3e1e2ec.jpg
function terraceWall(k: BureauKit, edge: Plan) {
  const { site, box, ivory, paint, aluminium, charcoal, pane, lamp } = k;
  site.g.extrude({ points: edge }, -.38, level + .38, ivory.material);
  sides(edge, (a, b, i, span) => {
    const f = front(a, b);
    box(paint, f, 0, -.352, .017, span + .046, .779, .126);
    box(aluminium, f, 0, level - .028, -.061, span + .067, .082, .213);
    if (i === 5) {
      for (const z of [5.663, 11.437, 17.218, 22.996, 28.778]) {
        const x = span / 2 - z;
        sheet(charcoal, f, .671, 5.725, x - .323, x + .323, .023);
        sheet(pane, f, .746, 5.621, x - .247, x + .247, .051);
        for (const s of both) box(paint, f, x + s * .295, .681, .055, .098, 5.086, .071);
        for (const y of [1.877, 3.196, 4.555]) box(aluminium, f, x, y, .062, .355, .052, .061);
      }
      for (let j = 1; j < 24; j++) {
        const x = span * (j / 24 - .5);
        sheet(paint, f, .455, level - .072, x - .009, x + .009, .015);
      }
    } else if (i === 4) {
      const x = 5.915 - span / 2, width = 3.681;
      portal(k, k.at(5.915, 0), width);
      box(charcoal, f, x, 3.728, .029, width, .943, .144);
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 1.198;
        sheet(pane, f, 3.746, 4.652, u - .553, u + .553, .135, j, 0, j + 1, 1);
      }
      box(aluminium, f, x, 4.678, .297, width + .223, .967, .837);
      box(charcoal, f, x, 5.632, .328, width + .278, .074, .874);
      for (const s of both) {
        box(lamp, f, x + s * 1.274, 4.629, .452, .631, .085, .124);
        box(aluminium, f, x + s * (width / 2 - .069), 3.426, .087, .163, 1.345, .223);
      }
      for (const u of [10.283, 13.217, 16.151, 19.822]) {
        windowBay(k, f, u - span / 2, .974, 1.644, 1.837, 2, u, aluminium, true);
        windowBay(k, f, u - span / 2, 4.546, 1.644, 1.854, 2, u + 3, aluminium, true);
      }
    } else if (i === 0 || i === 1 || i === 3 || i === 7) {
      const count = Math.round(span / 3.522);
      const door = i === 1 ? 4 : -1;
      for (let j = 0; j < count; j++) {
        const x = span * ((j + .5) / count - .5);
        if (j === door) {
          const entry: Face = (p, y, d) => f(x + p, y, d);
          portal(k, entry, 2.373);
        } else windowBay(k, f, x, 1.107, 1.676, 1.818, 2, 7 * j + i, aluminium, true);
        windowBay(k, f, x, 4.485, 1.687, 1.795, 2, 4 * j + i + 1, aluminium, true);
      }
      box(paint, f, 0, 3.549, .047, span, .137, .248);
    }
  });
}

function condenser(k: BureauKit, x: number, y: number, z: number) {
  const { frame, at, box, paint, aluminium, ivory, charcoal } = k;
  for (const s of both) box(aluminium, frame, x + s * .473, y, z, .226, .178, 1.426);
  box(paint, frame, x, y + .163, z, 1.427, 1.14, 1.208);
  box(ivory, frame, x, y + 1.287, z, 1.478, .103, 1.273);
  box(charcoal, frame, x, y + 1.385, z, 1.247, .033, 1.117);
  const f = at(x, z + .605);
  sheet(charcoal, f, y + .294, y + 1.171, -.654, .343, .011);
  for (let j = 0; j < 6; j++) {
    const v = y + .392 + j * .141;
    sheet(aluminium, f, v, v + .072, -.648, .347, .031);
  }
  for (let j = -4; j <= 4; j++)
    box(aluminium, frame, x + j * .138, y + 1.414, z, .059, .053, 1.129);
}

function canopy(k: BureauKit, trim: Members) {
  const { frame, at, box, charcoal, paint, aluminium, ivory } = k;
  const x = 9.847, w = 16.732, z = -17.94, d = 32.308;
  const l = x - w / 2, t = z + d / 2;
  box(charcoal, frame, x, level - .051, z, w, 2.651, d);
  for (const [f, n, width] of [[at(l, z, -right), 9, d], [at(4.649, t), 2, 6.336]] as const) {
    for (let j = 0; j < n; j++) {
      const u = width * ((j + .5) / n - .5);
      windowBay(k, f, u, level + .071, width / n - .193, 2.389, 3, j + 6, charcoal);
      box(aluminium, f, u + width / n / 2 - .066, level + .047, .068, .153, 2.516, .287);
    }
    const posts = Math.ceil(width / 1.486);
    for (let i = 0; i <= posts; i++) {
      const u = width * (i / posts - .5);
      box(aluminium, f, u, level, 1.36, .055, .894, .061);
      if (!i) continue;
      const mid = u - width / posts / 2;
      box(paint, f, mid, level, .832, width / posts - .093, .393, .672);
      box(trim, f, mid, level + .359, .838, width / posts - .131,
        .492 + .149 * Math.sin(i * .849), .581);
    }
    for (const v of [.31, .596, .857]) {
      box(aluminium, f, 0, level + v, 1.362, width, .053, .059);
      const u = n === 2 ? -1 : 1;
      box(aluminium, f, u * (width / 2 + .678), level + v, 1.362, 1.398, .053, .059);
    }
  }
  box(aluminium, frame, l - 1.361, level, t + 1.362, .071, .917, .071);
  box(paint, frame, l - .805, level, t + .777, .719, .384, .731);
  box(trim, frame, l - .805, level + .353, t + .777, .646, .611, .659);
  // The room above the fan bank ends before the eastern service strip.
  box(paint, frame, 13.059, level + .217, -7.272, 10.512, 2.941, 13.834);
  for (let i = 0; i < 4; i++) windowBay(k, at(13.059, -.355), (i - 1.5) * 2.56,
    level + .864, 1.238, 1.732, 2, i + 3, aluminium, true);
  box(charcoal, frame, x, level + 2.559, z, w + .712, .21, d + .916);
  box(aluminium, frame, x, level + 2.751, z, w + .793, .147, d + .978);
  for (let i = 0; i < 19; i++)
    box(charcoal, frame, x + (i - 9) * .911, level + 2.897, z, .047, .062, d + .781);
  const side = at(x + w / 2, -24.141, right);
  for (let i = 0; i < 6; i++)
    windowBay(k, side, (i - 2.5) * 3.154, level + .169, 2.989, 2.213, 3, i, aluminium, true);
  const east = at(18.314, -7.272, right);
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 2.426;
    sheet(charcoal, east, level + .651, level + 2.767, u - 1.084, u + 1.084, .026);
    for (let j = 0; j < 13; j++) {
      const y = level + .786 + j * .153;
      box(aluminium, east, u, y, .079, 2.134, .092, .139);
    }
  }
  box(paint, frame, 11.175, level - .056, -37.99, 14.741, 2.594, 7.835);
  box(charcoal, frame, 11.175, level + 2.526, -37.99, 14.88, .188, 8.014);
  for (let i = 0; i < 4; i++) windowBay(k, at(11.175, -41.903, Math.PI), (i - 1.5) * 3.404,
    level + .812, 1.689, 1.286, 2, i + 19, aluminium, true);
  box(charcoal, frame, 13.059, level + 3.146, -7.272, 10.656, .168, 13.991);
  box(ivory, frame, 20.348, level - .024, -6.322, 3.734, .229, 11.817);
  for (let i = 0; i < 3; i++) {
    const u = 9.295 + 3.071 * i;
    for (const v of [-3.429, -5.612, -10.936]) condenser(k, u, level + 3.304, v);
    box(aluminium, frame, u + 1.037, level + 3.317, -7.026, .209, .146, 10.937);
  }
  for (const z of [-12.876, -7.946]) box(aluminium, frame, 13.173, level + 3.426, z, 8.376, .144, .198);
}

function yard(k: BureauKit, trim: Members) {
  const { frame, site, box, ivory, paint, charcoal, aluminium, lamp } = k;
  const tree = courtyardTrees(site, 'Rear garden leaves', 0x45562b, .013, .759);
  const [l, b, r, t] = planter;
  const mx = (l + r) / 2, mz = (b + t) / 2, width = r - l;
  const paving = site.finish('Courtyard paving', 0x918e88, .069, .871, .038);
  const apron = [[-7.172, -43.989], [22.817, -43.989], [22.817, -22.534], [61.182, -22.534],
    [61.182, -14.631], [72.664, -14.631], [72.664, 2.288], [59.164, 2.016], [59.065, 7.997],
    [9.826, 6.574], [9.826, 1.236], [-7.172, 1.236]];
  site.g.extrude({ points: apron.map(([u, v]) => planPoint(frame, u, v)) }, -.361, .377, paving);
  box(ivory, frame, mx, -.365, mz, width, .893, t - b);
  box(charcoal, frame, mx, .518, mz, width - .509, .041, t - b - .516);
  box(trim, frame, mx, .542, mz, width - .659, .126, t - b - .696);
  for (const s of both) {
    const x = mx + s * (width / 2 - .798);
    box(trim, frame, x, .616, mz, .812, .361, t - b - 1.018);
    for (const v of [t, b]) {
      const z = v === t ? v - .8 : v + .8;
      box(aluminium, frame, x, .581, z, .197, .618, .197);
      box(lamp, frame, x, 1.185, z, .181, .166, .181);
      box(charcoal, frame, x, 1.342, z, .221, .07, .227);
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = mx + (i - 2.5) * 2.517, z = mz + 1.137 * Math.sin(i * 7.98);
    if (i === 1 || i === 4) {
      tree([...frame(x, .61, z), 3.522, 4.771 - .098 * i, 2.736, 2.123, .927 * i, 2, 3692 + i]);
    } else tree([...frame(x, .61, z), .415, 1.516 + .351 * Math.sin(i * 3.612),
      1.169, .901, .941 * i, 1, 3618 + i]);
  }
  // Leave the southern aisle through the two street buildings clear.
  carRow(k, cars);
  for (let i = 0; i <= 8; i++) {
    const x = mx + (i - 4) * spacing;
    box(ivory, frame, x, .018, -4.246, .108, .018, 5.203);
    box(ivory, frame, x, .021, -1.682, .442, .021, .081);
    if (!i) continue;
    for (const s of both) {
      const pos = x - spacing / 2 + s * .738;
      box(charcoal, frame, pos, .018, -6.331, .598, .096, .178);
      box(paint, frame, pos + .036, .111, -6.332, .161, .012, .182);
    }
  }
  box(paint, frame, (west + .126) / 2, -.364, -17.315, .923, .798, 34.713);
  for (let i = 0; i < 14; i++) box(trim, frame, (west + .126) / 2, .409, -1.189 - i * 2.48,
    .883, .813 + .046 * Math.cos(i * 4.76), 2.488);
  for (const [i, [u, v]] of trees.entries()) {
    box(charcoal, frame, u, -.364, v, 1.264, .418, 1.327);
    for (let j = -3; j <= 3; j++) box(aluminium, frame, u + j * .161, .043, v, .114, .035, 1.263);
    tree([...frame(u, .037, v), 4.147 + .316 * Math.cos(i), 5.177 + .611 * Math.sin(i * 3.156),
      2.935 + .374 * Math.sin(i * 6.861), 2.328, .687 * i, 2, 9424 + i]);
  }
}

function wing(k: BureauKit, edge: Plan) {
  const { site, frame, box, charcoal, paint, ivory, aluminium, lamp } = k;
  const tree = courtyardTrees(site, 'Orchard', 0x485831, .013, .811);
  for (const [i, [x, z]] of orchard.entries()) {
    box(paint, frame, x, -.357, z, 1.827, .457, 1.809);
    box(charcoal, frame, x, .096, z, 1.491, .044, 1.482);
    tree([...frame(x, .105, z), 5.762 + .612 * Math.sin(i * 1.239),
      6.141 + 1.037 * Math.cos(i * .986), 3.521, 2.652, i * .814, 2, 9128 + i]);
  }
  const h = 11.757;
  site.g.extrude({ points: edge }, -.381, h + .381, paint.material);
  site.g.extrude({ points: edge }, h - .008, .109, ivory.material);
  sides(edge, (a, b, i, span) => {
    const f = front(a, b), n = Math.max(2, Math.round(span / 3.553));
    const door = i === 3 ? 1 : i === 5 ? 2 : -1;
    for (const v of [3.932, 7.591]) box(ivory, f, 0, v, .038, span, .238, .177);
    box(charcoal, f, 0, -.37, .046, span + .072, .887, .179);
    box(ivory, f, 0, h - .201, -.069, span + .051, .547, .223);
    box(aluminium, f, 0, h + .337, -.061, span + .113, .084, .327);
    for (let j = 0; j < n; j++) {
      const x = span * ((j + .5) / n - .5);
      for (let floor = 0; floor < 3; floor++) {
        if (!floor && j === door) {
          const local: Face = (u, y, d) => f(u + x, y, d);
          portal(k, local, 2.696);
          box(aluminium, f, x, 3.505, .632, 3.324, .205, 1.457);
          box(lamp, f, x, 3.451, 1.124, 1.907, .101, .097);
          continue;
        }
        windowBay(k, f, x, 1.128 + floor * 3.682, 1.932, 1.979, 3, i + j * 5 + floor, aluminium, true);
        if (floor && [0, 2, 7].includes(i) && j % 2 === 0)
          cooler(k, f, x, .136 + floor * 3.682, i + floor);
      }
    }
  });
  for (const x of [46.733, 49.181, 51.628]) condenser(k, x, h + .082, -28.102);
  box(aluminium, frame, 49.139, h + .101, -26.719, 7.631, .172, .151);
  box(paint, frame, 60.369, h + .089, -26.737, 4.216, 2.224, 3.946);
  box(charcoal, frame, 60.369, h + 2.286, -26.737, 4.518, .179, 4.125);
  windowBay(k, k.at(60.369, -24.764), 0, h + .866, 2.394, 1.006, 3, 18, aluminium);
}

export const bureauYardSites: ShanghaiSite[] = [
  {
    key: halls.key,
    ways: [halls.way],
    build(lots, material, font) {
      const site = block('Tangqiao Financial City Terrace', anchor, lots, material);
      const k = bureauKit(site, font, heading), edge = site.outline(halls.way);
      if (edge.length !== 8 || length(edge[5], [0, 0]) > .056 ||
        length(edge[1], planPoint(k.frame, 19.28, -42.345)) > .056)
        throw Error('Recheck the terrace of 87 Tangqiao Xinlu');
      const trim = new Members(site.g, bedding(site.finish('Boxwood', 0x485230, .014, .819, .018)));
      terraceWall(k, edge);
      canopy(k, trim);
      yard(k, trim);
      trim.flush();
      return k.done();
    },
  },
  {
    key: annex.key,
    ways: [annex.way],
    build(lots, material, font) {
      const site = block('Tangqiao Financial City Annex', anchor, lots, material);
      const k = bureauKit(site, font, heading), edge = site.outline(annex.way);
      if (edge.length !== 8 || length(edge[0], planPoint(k.frame, 43.449, -31.507)) > .056 ||
        length(edge[4], planPoint(k.frame, 69.01, -12.821)) > .056)
        throw Error('Recheck the north annex of 87 Tangqiao Xinlu');
      wing(k, edge);
      return k.done();
    },
  },
];
