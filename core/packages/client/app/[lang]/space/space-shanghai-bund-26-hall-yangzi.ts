import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { arc, arch, rect } from './space-bund-yangtze-kit';
import { half, pi, sides, storey, type Hall, type Frame } from './space-shanghai-bund-26-hall-kit';
import { field } from './space-shanghai-bund-26-hall-structure';
import { displayCase, inkLandscape, leaves, porcelain, upholstered } from './space-shanghai-bund-26-hall-furnishings';
import { lantern } from './space-shanghai-bund-26-hall-lamps';

// The original mantel, fixed iron safe and patterned glass are attested
// features of Yangzi Hall. The furniture and parquet were replaced during
// restoration. Furniture arrangement, carving profiles and colours are inferred.
function hearth(h: Hall, f: Frame) {
  const { m } = h;
  f.box(m.dark, 0, 2.162, .027, 2.989, 4.34, .084);
  f.box(m.onyx, 0, .039, .427, 2.645, .076, .815);
  f.box(m.cast, 0, .092, .409, 2.516, .039, .799);
  f.box(m.iron, 0, .619, .081, 1.692, 1.118, .04);
  // Real arched recess with an unlit iron basket. The mantel has a crown,
  // moulded edging and fluted consoles, all standing short of the fireback.
  const opening: Plan = [...arch(0, .095, .584, .621), [.956, .095], [.956, 1.403], [-.956, 1.403], [-.956, .095]];
  f.mould(m.onyx, opening, .095, .304);
  for (const [r, a, b, mat] of [[.617, .376, .056, m.cast], [.656, .384, .034, m.brass],
    [.711, .384, .073, m.stone]] as const) {
    f.mould(mat, [...arc(0, .584, r), ...arc(0, .584, r + .047).reverse()], a, b);
    for (const s of sides) f.box(mat, (r + .023) * s, .34, a + b / 2, .047, .489, b);
  }
  for (const s of sides) {
    const u = s * .972;
    f.box(m.stone, u, .784, .282, .417, 1.368, .422);
    for (const [y, width, ht, d] of [[.206, .501, .198, .507], [.345, .46, .082, .468],
      [1.204, .437, .077, .465], [1.297, .466, .118, .503], [1.394, .524, .081, .528]])
      f.box(m.ivory, u, y, .071 + d / 2, width, ht, d);
    for (const dx of [-.107, -.036, .035, .106])
      f.box(m.ivory, u + dx, .778, .501, .031, .716, .026);
    f.box(m.cast, s * .411, .219, .315, .041, .231, .336);
    f.ball(m.brass, s * .411, .436, .517, .057, .073, .057);
    f.disc(m.cast, s * .411, .284, .513, .023, .264, 8);
    f.disc(m.brass, u, 1.289, .584, .064, .029, 12, .064, true);
  }
  for (let i = -4; i <= 4; i++)
    f.rod(m.cast, [i * .084, .185, .117], [i * .084, .33, .486], .026);
  for (const y of [.232, .329]) f.box(m.cast, 0, y, .479, .872, .032, .038);
  f.box(m.ivory, 0, 1.463, .321, 2.473, .107, .519);
  f.box(m.brass, 0, 1.516, .316, 2.525, .024, .545);
  f.box(m.onyx, 0, 1.587, .341, 2.639, .138, .603);
  inkLandscape(h, f.at(0, 2.798, .095), 2.466, 1.749);
  porcelain(h, f.at(-.991, 1.656, .383), .387, true);
  porcelain(h, f.at(1.016, 1.656, .397), .417, true);
}

function strongbox(h: Hall, f: Frame) {
  const { m } = h;
  // Recess the historic safe face below the wall panelling. Visible metal
  // only. No working parts, key, interior or imagined contents.
  f.mould(m.walnut, rect(0, 1.73, 0, 2.383), .014, .214, [rect(0, 1.178, .549, 1.934)]);
  f.mould(m.dark, rect(0, 1.326, .472, 2.017), .215, .046, [rect(0, 1.152, .555, 1.929)]);
  f.box(m.cast, 0, 1.246, .084, 1.186, 1.397, .131);
  f.box(m.iron, 0, 1.238, .149, 1.074, 1.258, .066);
  f.mould(m.cast, rect(0, .953, .68, 1.795), .18, .015, [rect(0, .926, .697, 1.781)]);
  for (const s of sides) {
    f.disc(m.cast, .51, 1.24 + s * .414, .187, .041, .214, 10);
    f.disc(m.brass, .51, 1.24 + s * .414, .187, .049, .041, 10);
    for (const t of sides) f.disc(m.brass, .416 * s, 1.239 + .487 * t, .193, .017, .022, 8, .017, true);
  }
  f.box(m.cast, .017, 1.573, .196, .388, .128, .019);
  f.box(m.brass, .017, 1.574, .203, .321, .077, .016);
  f.disc(m.cast, -.15, 1.201, .212, .102, .067, 16, .113, true);
  f.disc(m.brass, -.15, 1.201, .267, .061, .065, 16, .064, true);
  f.add(m.cast, new THREE.TorusGeometry(.152, .016, 6, 24), -.15, 1.201, .299);
  for (let i = 0; i < 3; i++) {
    const a = .27 + 2 * pi * i / 3;
    f.rod(m.brass, [-.15, 1.201, .296], [-.15 + .15 * Math.cos(a), 1.201 + .15 * Math.sin(a), .298], .02, true);
  }
  f.disc(m.brass, .221, 1.204, .207, .078, .044, 16, .073, true);
  f.disc(m.cast, .221, 1.204, .249, .049, .061, 14, .048, true);
  f.box(m.dark, 0, .063, .146, 1.764, .122, .301);
  f.box(m.dark, 0, 2.376, .149, 1.779, .097, .315);
  f.box(m.brass, 0, 2.446, .136, 1.739, .044, .258);
}

function drape(h: Hall, f: Frame) {
  const { m } = h;
  // Pinch the pleats at the tiebacks and release them at the hem.
  const cols = 20, band = [0, .123, .24, .33, .41, .571, .81, 1];
  const p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j < band.length; j++) {
    const t = band[j], spread = 1 - .529 * Math.exp(-49 * (t - .333) ** 2);
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, phase = 9 * pi * u + t * .698;
      p.push((u - .5) * .64 * spread, .061 + 3.692 * t + .012 * Math.cos(phase),
        .038 * Math.sin(phase) * spread + .128 * (1 - t) ** 2);
      uv.push(u, t);
      const k = p.length / 3 - 1;
      if (i && j) ix.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix); geo.computeVertexNormals();
  f.add(m.linen, geo);
  f.add(m.brass, new THREE.TorusGeometry(.182, .021, 4, 16).rotateX(pi / 2).scale(1, 1, .72), 0, 1.283, .051);
  f.rod(m.brass, [.063, 1.269, .174], [.111, 1.062, .176], .017, true);
  f.disc(m.brass, .111, 1.018, .178, .034, .089, 9, .019);
}

function tea(h: Hall, f: Frame) {
  const { m } = h;
  const tray = f.at(-.193, .017, .043, -.142);
  tray.box(m.walnut, 0, 0, 0, .743, .034, .438);
  for (const s of sides) {
    tray.box(m.brass, 0, .033, .214 * s, .763, .036, .019);
    tray.box(m.dark, .371 * s, .028, 0, .021, .052, .425);
  }
  for (const x of [-.244, .225]) for (const s of sides) {
    const cup = tray.at(x, .017, s * .101);
    cup.disc(m.china, 0, .009, 0, .072, .019, 14, .083);
    cup.turn(m.china, 0, .018, 0, [[.029, 0], [.053, .043], [.054, .066], [.048, .066], [.039, .039]], 12);
    cup.disc(m.dark, 0, .072, 0, .046, .008, 12);
    cup.disc(m.blue, 0, .047, 0, .046, .008, 12, .049);
  }
  const pot = tray.at(-.007, .017, 0, -.215);
  pot.turn(m.china, 0, 0, 0, [[.059, 0], [.103, .053], [.112, .112], [.087, .158], [.068, .172]], 16);
  pot.disc(m.blue, 0, .176, 0, .077, .017, 16, .081);
  pot.disc(m.china, 0, .191, 0, .076, .019, 16, .035);
  pot.ball(m.blue, 0, .214, 0, .017);
  pot.rod(m.china, [-.072, .079, 0], [-.154, .163, 0], .054, true);
  pot.rod(m.china, [-.146, .158, 0], [-.176, .174, 0], .045, true);
  pot.add(m.china, new THREE.TorusGeometry(.063, .011, 5, 14).scale(.82, 1, 1), .103, .109, 0);
  const folio = f.at(.408, .021, -.041, .144);
  folio.box(m.red, 0, 0, 0, .297, .042, .364);
  folio.box(m.china, -.008, .002, 0, .296, .027, .349);
  folio.box(m.brass, 0, .021, -.065, .168, .004, .032);
}

function table(h: Hall, f: Frame) {
  const { m } = h;
  f.box(m.dark, 0, .416, 0, 1.332, .123, .691);
  for (const s of sides) {
    for (const t of sides) {
      const x = s * .589, z = .294 * t;
      f.turn(m.walnut, x, 0, z, [[.039, .02], [.041, .061], [.028, .096], [.034, .226],
        [.053, .253], [.057, .288], [.047, .314], [.056, .363]], 8);
      f.disc(m.brass, x, .019, z, .041, .038, 8);
    }
    f.box(m.brass, 0, .416, s * .348, 1.287, .012, .012);
  }
  f.add(m.walnut, new RoundedBoxGeometry(1.439, .067, .812, 1, .025), 0, .504, 0);
  f.box(m.brass, 0, .537, 0, 1.348, .008, .713);
  f.box(m.onyx, 0, .54, 0, 1.319, .009, .684);
  tea(h, f.at(0, .545, 0));
}

export function yangzi(h: Hall) {
  const { m } = h;
  const f = h.room.at(0, storey, 0);
  const wall = f.at(-1.826, 0, -7.765);
  hearth(h, wall);
  strongbox(h, wall.at(-3.247, 0, 0));
  for (const [x, width] of [[-4.889, 1.403], [-1.943, .828], [3.507, 3.907]]) {
    const n = Math.round(width / 1.151);
    wall.box(m.dark, x, .609, .034, width, 1.232, .091);
    wall.box(m.walnut, x, 1.209, .061, width + .034, .101, .156);
    for (let i = 0; i < n; i++)
      field(h, wall.at(x + width * ((i + .5) / n - .5), .636, .092), width / n - .072, .953);
  }
  for (const x of [-4.175, -2.329, -1.443, 1.444, 5.486]) {
    wall.box(m.walnut, x, 2.131, .08, .145, 4.289, .179);
    wall.box(m.brass, x, 2.561, .17, .014, 2.904, .017);
    wall.box(m.dark, x, 3.994, .127, .219, .126, .262);
  }
  wall.box(m.walnut, -.043, 4.042, .098, 11.394, .182, .217);
  const carpet = f.at(-1.826, 0, -4.031);
  carpet.sheet(m.weave, 0, .01, 0, 5.264, 3.547, -pi / 2, .177);
  carpet.box(m.red, 0, .003, 0, 5.263, .011, 3.546);
  for (const s of sides) {
    carpet.sheet(m.linen, 0, .012, s * 1.693, 5.105, .039, -pi / 2);
    carpet.sheet(m.linen, s * 2.536, .012, 0, .033, 3.359, -pi / 2);
  }
  const centre = carpet.at(0, .01, 0);
  table(h, centre);
  for (const s of sides) {
    upholstered(h, centre.at(.729 * s, 0, 1.159, pi - .26 * s), m.teal);
    upholstered(h, centre.at(.729 * s, 0, -1.159, .263 * s), m.red);
    upholstered(h, centre.at(1.567 * s, 0, 0, .5 * pi * s), m.teal);
  }
  for (const x of [-7.236, -4.388, -1.245, 1.245, 3.419, 5.143, 7.324])
    drape(h, f.at(x, 0, -.888, pi));
  for (const [x, span] of [[-1.871, 11.178], [5.851, 3.18]]) {
    f.box(m.dark, x, 3.765, -.743, span, .171, .413);
    f.box(m.brass, x, 3.709, -.953, span, .023, .025);
    f.box(m.walnut, x, 3.876, -.752, span + .081, .078, .461);
  }
  displayCase(h, f.at(-6.87, 0, -3.661, -pi / 2));
  displayCase(h, f.at(6.92, 0, -3.633, pi / 2));
  // Keep the wall behind the ceramic clear. Raking light from paired
  // sconces reveals the thin moulded frames at the end of the room.
  const end = f.at(-half + .006, 0, -3.88, -pi / 2);
  end.box(m.walnut, .318, 4.043, .037, 7.043, .182, .127);
  for (const [u, w] of [[-2.105, 1.788], [.067, 2.141], [2.473, 2.219]]) {
    for (const s of sides) {
      end.box(m.ivory, u + s * w / 2, 2.587, .014, .071, 2.329, .053);
      end.box(m.ivory, u, 2.587 + s * 1.126, .014, w - .068, .078, .051);
      end.box(m.stone, u + s * (w / 2 - .087), 2.587, .009, .02, 2.05, .033);
      end.box(m.stone, u, 2.587 + s * 1.031, .009, w - .153, .02, .033);
    }
    if (u !== .067) lantern(h, end.at(u, 2.174, .007));
  }
  inkLandscape(h, f.at(7.577, 2.377, -5.721, pi / 2), 1.671, 1.693, 1.82);
  leaves(h, f.at(2.733, 0, -6.998), 1.633);
  leaves(h, f.at(-6.827, 0, -6.947), 1.751);
}
