import { front, length, localFace, type Face, type Plan, type Point, sides } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { footing, lattice, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Continue the white industrial terraces of the south block, using the
// same survey axis. The 2022 public panorama and the view looking back
// from the river show both the high bands and the lower planted roofs.
// https://imagepphcloud.thepaper.cn/pph/image/225/427/980.jpg
// https://imagepphcloud.thepaper.cn/pph/image/225/427/982.jpg
export const northWorks: ShanghaiSite = {
  key: 'bansongWorksNorth',
  ways: [1287057554, 1287057555, 1287057556, 1287057557, 1287057558, 1287057559,
    1287057560, 1287057561, 1287057564],
  build(lots, material, _font, roads) {
    const k = landscape('Nanshi Waterworks North Roofs', [-508.8, 5333.8],
      Math.atan2(5375.8 - 5333.8, -451.4 + 508.8), lots, material, roads);
    const { g, paint, box, granite, lawn, light, steel, fill, pad, post, strip, alley, shrubs } = k;
    const wall = paint('White granite walls', 0xd5dad8, .063, .654, .132, 'cladding');
    const glass = paint('Clerestory', 0x42626f, .334, .185, .043, 'glass');
    const solar = paint('Solar panels', 0x22323c, .376, .262, .053);
    const roof = paint('Folded aluminium', 0xb9c2c9, .287, .442, .079, 'aluminium');
    const teal = paint('Teal spandrels', 0x296466, .238, .221, .077);

    // Trim the one corner reaching service lane 775160471 on the map.
    // The north triple hall is constructed separately as one shared roof.
    function rectangle(id: number, inset = 0) {
      const p = k.plan(id);
      if (p.length !== 4) throw new Error('Check Nanshi waterworks lot ' + id);
      const w = Math.min(length(p[0], p[1]), length(p[2], p[3])) - .173;
      const d = Math.min(length(p[0], p[3]), length(p[1], p[2])) - .176 - inset;
      const f = front(p[2], p[3]);
      const at: Face = (x, y, z = 0) => f(x - w / 2, y, z - d - inset - .088);
      const plan = [[0, 0], [w, 0], [w, d], [0, d]].map(([u, v]): Point => {
        const [x, , z] = at(u, 0, v);
        return [x, z];
      });
      return { at, w, d, plan };
    }
    function facade(f: Face, w: number, h: number, high = false, doors = false) {
      const half = w / 2;
      box(granite, 0, .368, .054, w, 1.027, .162, f);
      box(wall, 0, h - .127, .048, w + .093, .419, .263, f);
      box(roof, 0, h + .122, .039, w + .193, .136, .504, f);
      const sections = Math.max(1, Math.round(w / (high ? 7.694 : 11.331)));
      const step = (w - 1.842) / sections;
      const count = Math.max(2, Math.round((step - 1.464) / 1.862));
      for (let i = 0; i < sections; i++) {
        const x = (i + .5 - sections / 2) * step;
        const pitch = (step - 1.141) / count, span = count * pitch;
        const upper = high ? 3 : h > 8.416 ? 2 : 1;
        for (let row = 0; row < upper; row++) {
          const y = h - 2.723 - row * (high ? 1.321 : 1.087);
          const height = high ? .966 : .776;
          sheet(glass, f, y, y + height, x - span / 2, x + span / 2, .096, 0, 0, count, 1);
          for (let j = 1; j < count; j++) {
            const u = x + (j - count / 2) * pitch;
            sheet(roof, f, y - .022, y + height + .022, u - .071, u + .071, .147);
          }
          box(granite, x, y - .073, .163, span + .196, .127, .325, f);
        }
        if (doors && i === Math.floor(sections / 2)) {
          const width = Math.min(step * .86, 4.481);
          const low = h <= 7.154 ? .676 : 0;
          box(steel, x, 1.977 - low / 2, .135, width, 3.971 - low, .116, f);
          for (const s of signs) {
            const u = x + s * width * .243;
            box(teal, u, 1.918 - low / 2, .209, width * .464, 3.793 - low, .091, f);
            box(roof, x + s * .119, 1.276, .281, .057, .607, .144, f);
          }
          box(wall, x, 4.214 - low, .511, width + .799, .177, 1.137, f);
          box(light, x, 4.089 - low, .811, width * .525, .089, .112, f);
        } else if (high) {
          for (const s of signs) {
            const u = x + step * s * .152;
            sheet(glass, f, 1.254, 8.641, u - .917, u + .917, .102, 0, 0, 1, 3);
            for (let j = 1; j < 4; j++) box(roof, u, 1.273 + j * 1.825, .131, 1.858, .104, .153, f);
            box(granite, u, 1.212, .151, 2.012, .136, .317, f);
          }
        } else if (h > 9.9 && i % 2) {
          sheet(steel, f, 1.316, 3.876, x - 1.314, x + 1.314, .093);
          for (let j = 0; j < 4; j++)
            sheet(roof, f, 1.568 + .614 * j, 1.639 + .614 * j, x - 1.314, x + 1.314, .139);
        }
      }
      for (const s of signs) box(wall, s * (half - .316), h / 2, .043, .596, h, .216, f);
    }
    function hall(p: Plan, h: number, high = false) {
      g.extrude({ points: p }, footing, h - footing, wall.material);
      sides(p, (a, b, i, w) => {
        if (w < 7.51) return;
        facade(front(a, b), w, h, high, i % 2 === 0 && h >= 6.36);
      });
    }

    // Glare shields and panel rows are the visible character of the
    // two dark roofs. Gross areas are estimated from aerial imagery.
    // https://www.shanghaiwater.com/xingyejujiao/1920.html
    function panels(f: Face, x: number, z: number, y: number, w: number, d: number, n: number) {
      const depth = d / n;
      for (let i = 0; i < n; i++) {
        const begin = z + depth * i, end = begin + depth * .835;
        const a = f(x, y + .457, begin), b = f(x, y + .102, end);
        const c = f(x + w, y + .102, end), e = f(x + w, y + .457, begin);
        solar.quad(a, b, c, e, 0, 0, w, end - begin);
        steel.strut(a, e, .086);
        for (let j = 0; j <= 6; j++) {
          const u = x + j * w / 6;
          lattice(roof, f(u, y + .491, begin), f(u, y + .137, end), .045, [0, 1, 0]);
        }
      }
    }

    function gable(id: number, height: number) {
      const { at, w, d, plan } = rectangle(id);
      hall(plan, height);
      const peak = height + .919;
      for (const s of signs) {
        const edge = (1 + s) * w / 2, mid = w / 2, y = height + .194;
        const z0 = s < 0 ? 0 : d, z1 = d - z0;
        roof.quad(at(edge, y, z0), at(edge, y, z1), at(mid, peak, z1), at(mid, peak, z0));
        wall.triangle(at(edge, y, z0), at(mid, peak, z0), at(w - edge, y, z0));
        for (let i = 0; i <= 17; i++) {
          const z = d * i / 17;
          wall.strut(at(edge, y + .03, z), at(mid, peak + .031, z), .055, 3);
        }
      }
      box(roof, w / 2, peak + .056, d / 2, .343, .151, d + .419, at);
      for (const s of signs) {
        const u = w * (.5 + .277 * s);
        box(granite, u, height + .587, d * .349, 1.248, .467, 2.346, at);
        box(steel, u, height + .847, d * .349, 1.113, .069, 2.188, at);
      }
    }
    gable(1287057554, 10.625);
    gable(1287057555, 10.486);

    const tall = rectangle(1287057556, 2.213);
    const h = 17.946;
    hall(tall.plan, h, true);
    box(granite, tall.w / 2, h + .041, tall.d / 2, tall.w - .621, .201, tall.d - .535, tall.at);
    for (const s of signs) {
      const row = s < 0 ? 1.23 : tall.w / 2 + .619;
      panels(tall.at, row, 1.377, h + .164, tall.w / 2 - 1.946, tall.d - 2.772, 18);
    }

    const long = rectangle(1287057561);
    hall(long.plan, 10.971);
    box(granite, long.w/2, 11.042, long.d / 2, long.w - .392, .179, long.d - .419, long.at);
    box(teal, 11.74, 11.383, long.d / 2, 17.71, .589, long.d - 5.477, long.at);
    for (let i = 0; i < 13; i++)
      box(roof, 3.19 + i * 1.419, 11.689, long.d / 2, .078, .067, long.d - 5.382, long.at);
    for (let i = 0; i < 3; i++)
      panels(long.at, 22.153 + i * 14.462, 1.794, 11.168, 13.747, long.d - 3.416, 9);
    for (const x of [167.91, 185.24]) {
      const z = -31.317, r = 5.319;
      post(wall, x, z, footing, 7.686, r, r, 22);
      post(roof, x, z, 7.677, 7.912, r + .129, r + .129, 22);
      post(teal, x, z, 7.88, 7.978, r - .596, r - .596, 22);
      const rim = (i: number, h: number): Vec3 => {
        const a = i * Math.PI / 11;
        return [x + Math.sin(a) * r, h, z + Math.cos(a) * r];
      };
      for (let i = 0; i < 22; i++) {
        steel.strut(rim(i, 8.867), rim(i + 1, 8.867), .089);
        if (!(i % 2)) steel.strut(rim(i, 7.812), rim(i, 8.916), .079);
      }
    }

    // The three contiguous source outlines are a single ensemble. Keep
    // its stepped perimeter but eliminate duplicate partition faces.
    const west = k.plan(1287057557), centre = k.plan(1287057558), east = k.plan(1287057559);
    if (west.length !== 5 || centre.length !== 4 || east.length !== 4 ||
        length(west[2], centre[0]) > .05 || length(centre[1], east[0]) > .05)
      throw new Error('Recheck the joined roofs of the north block');
    const outline = [west[0], west[1], west[2], centre[1], east[1], east[2], east[3], centre[3], west[4]];
    hall(outline, 6.918);
    const ridge = localFace(...west[0], Math.atan2(west[1][1] - west[0][1], west[1][0] - west[0][0]));
    for (const s of signs) {
      const z = 29.483 + s * 16.73;
      box(lawn, 18.951, 7.039, z, 35.132, .281, 22.637, ridge);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const u = 5.621 + i * 8.727, v = z + (j - 1.5) * 5.213;
        box(wall, u, 7.314, v, 1.118, .298, 1.553, ridge);
        box(granite, u, 7.505, v, 1.013, .11, 1.379, ridge);
      }
    }
    box(wall, 44.998, 9.039, 30.171, 14.021, 4.351, 54.661, ridge);
    box(roof, 45.003, 11.28, 30.17, 14.517, .234, 54.963, ridge);
    for (const s of signs) {
      const x = s < 0 ? 37.927 : 52.065;
      const f: Face = (u, y, v = 0) => ridge(x + s*v, y, 30.16 - s*u);
      for (let i = 0; i < 11; i++) {
        const u = 4.646 * (i - 5);
        sheet(glass, f, 9.226, 10.39, u - 1.898, u + 1.898, .048, 0, 0, 2, 1);
      }
    }
    box(wall, 19.111, 7.712, 29.339, 37.739, 1.83, 8.594, ridge);
    box(roof, 19.071, 8.686, 29.339, 38.056, .17, 9.039, ridge);
    box(wall, 75.404, 8.45, 29.338, 46.794, 3.177, 7.421, ridge);
    box(roof, 75.459, 10.087, 29.338, 46.861, .178, 7.748, ridge);

    // Four shallow arches each side of the centre strip. The exposed
    // fascias are closed back to the stonework along the street.
    for (const [z0,z1] of [[3.351, 25.732], [32.947, 57.593]]) {
      for (let i = 0; i < 4; i++) {
        const x = 52.133 + i * 11.529;
        const at = (j: number, z: number, base = false) => {
          const t = j/8 - 1;
          return ridge(x + 5.589 * (1 + t), base ? 6.909 : 7.338 + 2.291*(1-t*t), z);
        };
        for (let j = 0; j < 16; j++) {
          roof.quad(at(j,z0), at(j,z1), at(j+1,z1), at(j+1,z0));
          solar.quad(at(j,z0,true), at(j,z0), at(j+1,z0), at(j+1,z0,true));
          solar.quad(at(j,z1,true), at(j+1,z1,true), at(j+1,z1), at(j,z1));
          if (!(j%4)) steel.strut(at(j,z0), at(j,z1), .067);
        }
      }
    }

    const eastWing = rectangle(1287057560);
    hall(eastWing.plan, 6.412);
    const { w, d, at } = eastWing;
    for (const s of signs) {
      box(teal, w * (.5 + s * .229), 6.641, d / 2, w * .402, .637, d - 3.94, at);
      for (let j = 0; j <= 7; j++) {
        const z = 1.98 + j * (d - 3.94) / 7;
        box(wall, w * (.5 + s * .229), 7.058, z, w * .41, .912, .736, at);
      }
    }
    box(wall, w * .507, 7.433, d / 2, 5.137, 2.147, d - 1.697, at);
    box(granite, w * .507, 8.567, d / 2, 5.381, .178, d - 1.519, at);
    const edgeWing = rectangle(1287057564);
    hall(edgeWing.plan, 5.277);
    box(roof, edgeWing.w / 2, 5.423, edgeWing.d / 2, edgeWing.w - .265, .14, edgeWing.d - .357, edgeWing.at);

    pad(granite, [[-1.933, -199.43], [155.82, -198.86], [199.12, -176.47], [214.61, -141.2],
      [230.69, -16.41], [165.27, -17.28], [-2.228, -15.65]], -.078);
    const north = [[1.871, -196.01], [108.31, -195.46], [111.719, -177.795], [2.514, -179.37]] as Plan;
    fill(lawn, north, .022);
    alley([4.283, -188.131], [110.612, -187.689], 17, 8.861, 2.137);
    shrubs([11.457, -183.284], [105.246, -182.819], 2.147);
    fill(lawn, [[123.513, -196.251], [146.016, -194.91], [165.867, -191.18],
      [197.184, -172.707], [194.424, -154.135], [177.795, -154.368], [165.446, -177.313], [124.742, -176.867]], .025);
    alley([125.643, -185.715], [164.884, -185.151], 7, 7.986);
    alley([169.223, -184.871], [191.218, -159.821], 5, 7.82);
    fill(lawn, [[186.081,-149.163], [211.818,-140.334], [224.694,-29.126],
      [203.63,-28.749], [204.78,-79.027], [185.084,-84.594]], .023);
    alley([201.847, -141.58], [209.77, -87.964], 9, 7.492, 2.393);
    alley([210.336, -143.133], [222.623,-29.887], 16, 8.354, 1.698);
    shrubs([196.357,-140.543], [202.531,-88.567], 2.197);
    const verge: Plan = [[7.31, -99.06], [104.63, -94.63], [104.76, -89.51], [7.331, -90.639]];
    fill(lawn, verge, .021);
    alley([11.32, -93.738], [103.74, -91.396], 11, 6.323);
    // The low, open fence continues beside Miaojiang Road, with its
    // breaks at the two surveyed drives. No fence spans a carriageway.
    const fence = (path: Plan) => {
      for (let j = 1; j < path.length; j++) {
        const a = path[j-1], b = path[j], w = length(a,b);
        const f = front(a, b), count = Math.ceil(w / 2.714);
        const normal: Vec3 = [(b[1] - a[1]) / w, 0, (a[0] - b[0]) / w];
        k.foundation(granite, 0, .327, 0, w + .035, .279, f);
        for (const y of [.389, .927, 1.883])
          steel.strut(f(-w/2, y), f(w/2, y), .074);
        for (let i = 0; i < count; i++) {
          const u = w * (i/count - .5);
          steel.strut(f(u, .202), f(u, 1.935), .129);
          for (let n = 1; n < 6; n++) {
            const x = u + n * w / count / 6;
            lattice(steel, f(x, .286), f(x, 1.883), .039, normal);
          }
        }
      }
    };
    fence([[1.637,-198.471], [109.352,-197.848]]);
    fence([[121.88,-197.664], [153.126,-195.468], [178.611,-187.315], [199.817,-168.947],
      [212.944,-133.031], [226.051,-26.912]]);
    strip(granite, [[33.651, -76.987], [33.15, -27.452]], 1.566, .043);
    for (const z of [-159.87,-136.9,-107.476,-82.94,-54.26,-36.48])
      k.lamp([219.374 + (z + 100) * .114, z], 4.611);
    return k.build();
  },
};
