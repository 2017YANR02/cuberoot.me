import { between, block, front, length, offsetPoint, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// 济阳二村西侧水池东岸，南北两幢短楼之间的双单元住宅。
// https://www.openstreetmap.org/way/862247244
// https://www.openstreetmap.org/way/1431116174
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107162/219528
// https://i.ifeng.com/c/8WMU9AtDG52  Looking north past the school.
// https://news.xinmin.cn/2022/09/24/32236750.html  Roofs, stair cores and balconies.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// Section at No. 35 in the same estate provides the storey heights. The
// two stair centres follow the visible roof breaks. Window sizes, individual
// enclosures, condensers and lit rooms are inferred from nearby blocks.
const way = 862247244;
const floor = .26, pitch = 2.8, storeys = 6;
const waist = floor + 2 * pitch, eave = floor + 16.77, ridge = floor + 19.47;

export const bankY04: ShanghaiSite = {
  key: 'bankY04', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Jiyang Second Estate pond east', [-2211, 9070], lots, material);
    const plan = outline(way);
    const [nw, ne, se, sw] = plan;
    if (plan.length !== 4 || Math.abs(length(nw, ne) - 33.23) > .2 || Math.abs(length(ne, se) - 12.35) > .2) {
      throw Error('Check Jiyang pond east block orientation');
    }
    const north = front(nw, ne), south = front(se, sw);
    const span = length(se, sw), half = span / 2, unit = span / 4;
    const m = {
      plaster: new Members(g, exteriorFinish(finish('Warm render', 0xe4dfd0, .02, .83, .023), 'cladding')),
      red: new Members(g, finish('Red ochre render', 0xa65945, .026, .78, .021)),
      tile: new Members(g, finish('Red pan tile', 0x963d2d, .04, .68, .019)),
      white: new Members(g, finish('Eaves and trims', 0xf5f0e5, .02, .66, .036)),
      alloy: new Members(g, finish('Aluminium frames', 0xc7c7bd, .32, .47, .03)),
      dark: new Members(g, finish('Shaded returns', 0x363c43, .12, .58, .016)),
      glass: new Members(g, curtain(finish('Home glazing', 0x526374, .22, .26), 'apartment')),
      warm: new Members(g, finish('Warm rooms', 0xffd59c, .02, .47, .54)),
      cool: new Members(g, finish('Cool rooms', 0xcfdee9, .02, .47, .37)),
    };

    // The mapped front edge includes the balconies. Carry the full survey
    // down to the foundation and set the living rooms back inside it.
    const inset = .97;
    const body: Plan = [nw, ne, planPoint(south, half, -inset), planPoint(south, -half, -inset)];
    g.extrude({ points: plan }, -.61, floor + .61, m.dark.material);
    g.extrude({ points: body }, floor, waist - floor, m.red.material);
    g.extrude({ points: body }, waist, eave - waist, m.plaster.material);
    const rim = plan.map((p, i) => offsetPoint([plan[(i + 3) % 4], p, plan[(i + 1) % 4]], 1, -.39));
    g.extrude({ points: rim }, eave - .16, .26, m.white.material);

    // Deep shadow at each head, a projecting sill and a separate sliding
    // sash. Some homes have closed curtains or a shaded top light.
    function sash(f: Face, x: number, b: number, d: number, w: number, h: number, n: number, seed: number) {
      const a = x - w / 2, z = x + w / 2, t = b + h;
      const k = Math.floor(65535 * Math.abs(Math.sin(seed * 13.117 + 7.7)));
      const frame = k % 7 === 0 ? m.dark : m.alloy;
      fold(m.dark, f, a - .061, z + .061, [[b - .074, d + .027], [t + .07, d + .027]]);
      for (const side of [-1, 1]) {
        const u = x + side * (w / 2 + .026);
        const inner = d - .014, outer = d + .113;
        const back = side === 1 ? inner : outer, front = side === 1 ? outer : inner;
        frame.quad(f(u, b, back), f(u, t, back), f(u, t, front), f(u, b, front));
      }
      const v = k % 67;
      m.glass.quad(f(z, b, d + .051), f(z, t, d + .051), f(a, t, d + .051), f(a, b, d + .051), v, 0, v + n, 1);
      if (k % 13 < 5) {
        const light = k % 3 ? m.warm : m.cool;
        const l = a + .031 + (k % 4 === 0 ? w / n : 0);
        const r = z - .026 - (k % 5 === 1 && l < x ? w / n : 0);
        fold(light, f, l, r, [[b + .04, d + .069], [t - .04 - (k % 6) * .066, d + .069]]);
        if (k % 2) fold(m.alloy, f, l, l + w * .11, [[b, d + .074], [t - .119, d + .074]]);
      }
      fold(frame, f, a - .08, z + .08, [[b - .085, d + .015], [b - .085, d + .183], [b + .012, d + .183], [b + .012, d + .019]]);
      fold(frame, f, a - .036, z + .036, [[t - .028, d + .13], [t + .044, d + .13], [t + .044, d + .019]]);
      for (let i = 0; i <= n; i++) {
        const u = a + i * w / n;
        if (i === 1) frame.strut(f(u, b, d + .112), f(u, t, d + .112), .057);
        else fold(frame, f, u - .029, u + .029, [[b, d + .113], [t, d + .113]]);
      }
      if (n > 2 || k % 5 === 1) fold(frame, f, a, z, [[t - .382, d + .141], [t - .33, d + .141]]);
    }

    function condenser(f: Face, x: number, y: number, d: number) {
      solid(m.alloy, f, [x, y, d + .23], [.79, .54, .32]);
      fold(m.dark, f, x - .33, x + .173, [[y - .209, d + .4], [y + .209, d + .4]]);
      for (let i = -2; i <= 2; i++) {
        const h = y + i * .071;
        fold(m.alloy, f, x - .33, x + .173, [[h - .011, d + .416], [h + .011, d + .416]]);
      }
      for (const s of [-1, 1]) {
        const end = x + s * .29;
        m.dark.strut(f(end, y - .288, d), f(end, y - .288, d + .45), .047);
      }
    }

    // Enclosed balconies flank the two front pediments. The recessed bays
    // carry smaller windows, drying poles and staggered outdoor units.
    for (const hand of [-1, 1]) {
      const centre = hand * unit;
      for (const dir of [-1, 1]) {
        const bay = centre + dir * 2.09, room = centre + dir * 6.26;
        for (const edge of [-1, 1]) {
          const x = bay + edge * 1.823;
          solid(m.red, south, [x, (waist + floor) / 2, -.431], [.21, waist - floor, 1.112]);
          solid(m.plaster, south, [x, (eave + waist) / 2, -.431], [.21, eave - waist, 1.112]);
        }
        const cheek: Face = (u, h, d = 0) => south(bay + dir * (1.928 + d), h, -.431 - dir * u);
        for (let i = 0; i < storeys; i++) {
          const y = floor + i * pitch, tint = i < 2 ? m.red : m.plaster;
          const key = 359 + hand * 107 + dir * 47 + i * 13;
          const depth = key % 5 === 2 ? -.33 : -.053;
          solid(tint, south, [bay, y + .419, -.454], [3.5, .838, 1.15]);
          solid(tint, south, [bay, y + 2.647, -.46], [3.5, .307, 1.113]);
          fold(m.white, south, bay - 1.945, bay + 1.945,
            [[y, -.96], [y, .225], [y + .115, .225], [y + .115, .115]]);
          fold(m.alloy, south, bay - 1.91, bay + 1.91,
            [[y + .761, .122], [y + .762, .183], [y + .843, .183], [y + .843, depth]]);
          sash(south, bay, y + .85, depth, 3.39, 1.635, key % 4 ? 4 : 5, key);
          if (key % 5 !== 2 && i > 0) sash(cheek, 0, y + .873, 0, .792, 1.581, 2, key);
          sash(south, room, y + .881, -inset, 2.13, 1.51, 3, key + 7);
          if (key % 7 < 4) condenser(south, room - dir * 1.589, y + 1.276, -inset);
          if (i === 0 || key % 7 === 3 || depth < -.2) {
            const d = depth < -.2 ? .098 : .282;
            for (const offset of [.91, 1.56, 2.389]) {
              m.alloy.strut(south(bay - 1.725, y + offset, d), south(bay + 1.725, y + offset, d), .038);
            }
            for (let j = -8; j <= 8; j++) {
              const x = bay + j * .206;
              fold(m.alloy, south, x - .014, x + .014, [[y + .91, d], [y + 2.389, d]]);
            }
          }
          if (i > 0 && key % 3 === 0) {
            for (const step of [-1.2, 1.2]) {
              const x = bay + step;
              m.dark.strut(south(x, y + 1.91, .03), south(x, y + 2.09, 1.01), .039);
            }
            for (const j of [1, 2, 3]) {
              const d = .225 + j * .244, h = y + 1.95 + j * .045;
              m.alloy.strut(south(bay - 1.44, h, d), south(bay + 1.44, h, d), .032);
            }
          }
          if (key % 5 === 0) {
            fold(m.alloy, south, room - 1.24, room + 1.24, [[y + 2.4, -.34], [y + 2.466, -.34], [y + 2.578, -.974]]);
          }
        }
      }
    }

    // Two independent stair entrances on the lane, with half-landing
    // windows offset vertically from the kitchens beside them.
    for (const side of [-1, 1]) {
      const x = side * unit;
      solid(m.red, north, [x, (floor + eave) / 2, .146], [3.17, eave - floor, .31]);
      for (const sign of [-1, 1]) {
        solid(m.white, north, [x + sign * 1.604, (waist + eave) / 2, .179], [.164, eave - waist, .368]);
        solid(m.plaster, north, [x + sign * 1.086, floor + 1.185, .43], [.256, 2.37, .396]);
        const slot = x + sign * 5.214;
        m.alloy.strut(north(slot, floor, .109), north(slot, eave, .109), .102, 6);
        for (let j = 0; j < storeys; j++) {
          const y = floor + pitch * j, key = 1487 + side * 53 + sign * 277 + j * 31;
          sash(north, x + sign * 2.791, y + 1.206, 0, 1.338, 1.131, 2, key);
          sash(north, x + sign * 4.475, y + 1.365, 0, .863, .978, 2, key + 7);
          sash(north, x + sign * 6.727, y + .879, 0, 1.994, 1.464, 3, key + 11);
          if (j > 0 && key % 3 === 0) condenser(north, x + sign * 6.23, y + .481, 0);
        }
      }
      for (let j = 0; j < storeys - 1; j++) {
        const y = floor + j * pitch + 2.937;
        sash(north, x, y, .303, 1.751, 1.136, 3, j * 29 + side * 13 + 93);
        fold(m.white, north, x - 1.034, x + 1.034, [[y - .14, .3], [y - .14, .56], [y - .07, .56], [y - .07, .3]]);
      }
      solid(m.dark, north, [x, floor + 1.152, .346], [1.98, 2.304, .179]);
      sash(north, x, floor + .118, .467, 1.61, 1.976, 2, 113 + side * 13);
      for (let p = -4; p <= 4; p++) {
        m.alloy.strut(north(x + p * .188, floor + .123, .634), north(x + p * .188, floor + 2.11, .634), .038);
      }
      solid(m.dark, north, [x, floor + 2.376, 1.04], [3.12, .151, 1.503]);
      solid(m.white, north, [x, floor + 2.489, 1.072], [3.177, .122, 1.609]);
      solid(m.warm, north, [x, floor + 2.266, 1.448], [1.56, .092, .136]);
      solid(m.alloy, north, [x, -.16, .873], [2.66, .84, 1.576]);
      solid(m.alloy, north, [x, -.223, 1.84], [2.8, .702, .387]);
      solid(m.alloy, north, [x, -.28, 2.205], [2.94, .564, .36]);
    }

    // West end towards the pond. A quiet wall with small windows along
    // its north edge and horizontal joints visible below the hip.
    for (const west of [true, false]) {
      const f = west ? front(body[3], nw) : front(ne, body[2]);
      const edge = (west ? length(body[3], nw) : length(ne, body[2])) / 2;
      const sign = west ? -1 : 1;
      const x = sign * (edge - 2.351);
      for (let i = 0; i < storeys; i++) {
        const y = floor + pitch * i;
        sash(f, x, y + 1.028, 0, 1.274, 1.309, 2, 691 + sign * 13 + i * 31);
        fold(i === 1 ? m.white : m.alloy, f, -edge, edge, [[y + 2.597, .016], [y + 2.667, .016]]);
        if ((i + sign) % 3 === 0) condenser(f, x, y + .547, 0);
      }
      for (const s of [-1, 1]) {
        const u = s * (edge - .375);
        m.alloy.strut(f(u, floor, .105), f(u, eave, .105), .133, 6);
        for (let j = 0; j < storeys; j++) solid(m.dark, f, [u, floor + .74 + j * pitch, .069], [.183, .045, .208]);
      }
      solid(m.white, f, [0, eave - .239, .097], [edge * 2 + .047, .11, .29]);
    }

    // Four hipped slopes. Consecutive tile courses meet exactly at the
    // sloping hip lines, including the last triangular row on each end.
    const left = between(sw, nw, .5), right = between(se, ne, .5);
    const peaks = [between(left, right, .148), between(right, left, .148)];
    const crown = [peaks[0], peaks[1], peaks[1], peaks[0]];
    const cap = ridge - .072, edgeLevel = eave + .093;
    function roofPoint(i: number, t: number, lip = 0): Vec3 {
      const [x, z] = between(rim[i], crown[i], t);
      return [x, edgeLevel + (cap - edgeLevel) * t + lip, z];
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      for (let row = 0; row < 19; row++) {
        const t = row / 19, end = (row + 1) / 19;
        const a = roofPoint(i, t, .024), b = roofPoint(j, t, .024);
        m.tile.quad(roofPoint(i, t), a, b, roofPoint(j, t));
        if (row === 18 && crown[i] === crown[j]) m.tile.triangle(a, roofPoint(i, end), b);
        else m.tile.quad(a, roofPoint(i, end), roofPoint(j, end), b);
      }
      m.tile.strut(roofPoint(i, 0, .02), roofPoint(i, 1), .134, 6);
    }
    m.tile.strut(roofPoint(0, 1), roofPoint(1, 1), .144, 8);
    sides(rim, (a, b, i, width) => {
      const r = width / 2, f = front(a, b);
      fold(m.red, f, -r, r, [[eave - .017, .013], [edgeLevel, .013]]);
      if (i % 2 === 0) fold(m.alloy, f, -r, r, [[eave - .043, -.006], [eave - .04, .098], [edgeLevel, .118]]);
    });

    // The north pair have a white cheek over the red stairwell. The
    // opposite pair are broader pediments set into the south slope.
    for (const rear of [true, false]) {
      const f = rear ? north : south;
      for (const s of [-1, 1]) {
        const x = unit * s, w = rear ? 1.71 : 2.456;
        const l = x - w, r = x + w, d = .432;
        const b = edgeLevel - .051, top = edgeLevel + (rear ? .976 : .139);
        const high = edgeLevel + (rear ? 1.733 : 1.616);
        const back = .36 - 6.643 * (high - edgeLevel) / (cap - edgeLevel);
        fold(m.white, f, l, r, [[b, d], [top, d]]);
        m.white.triangle(f(r, top, d), f(x, high, d), f(l, top, d));
        m.white.quad(f(l, b, d), f(l, top, d), f(l, top, back), f(l, b, back));
        m.white.quad(f(r, b, d), f(r, b, back), f(r, top, back), f(r, top, d));
        const peak = f(x, high, d + .094), end = f(x, high, back);
        m.tile.quad(peak, end, f(l, top, back), f(l, top, d + .094));
        m.tile.quad(f(r, top, d + .094), f(r, top, back), end, peak);
        m.white.chain([f(l - .066, top, d + .1), peak, f(r + .066, top, d + .1)], .141);
        m.tile.strut(peak, end, .105, 6);
        if (rear) {
          for (let j = -1; j <= 1; j++) {
            const h = edgeLevel + .53 + j * .098;
            fold(m.alloy, f, x - .479, x + .479, [[h, d + .012], [h + .044, d + .012]]);
          }
        }
      }
    }

    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
