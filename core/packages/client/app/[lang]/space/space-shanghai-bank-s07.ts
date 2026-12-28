import type { Mesh } from 'three';
import { block, length, localFace, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 耀华璟耀社区，济明路东侧中排西端。市房管局总平面图标为 11-3 地块
// 规划 1#、26F，规划编号与交付门牌不同。总平和东南向鸟瞰见
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// https://imagepphcloud.thepaper.cn/pph/image/225/203/116.jpg
// 门廊及南面局部见璟耀项目实景图 2-5。南面横带、端墙竖槽和夜间灯色
// 参照同一地块东南角实拍。开间、北侧凹槽、机房和层高按照片估计。
// https://notice.10jqka.com.cn/api/pdf/cea23689be182348.pdf#page=73
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// https://www.openstreetmap.org/way/1269024705
const way = 1269024705;
const lobby = .287, first = 5.2, pitch = 3, levels = 26;
const roof = first + (levels - 1) * pitch, coping = roof + 1.4;

export const bankS07: ShanghaiSite = {
  key: 'bankS07', ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Yaohua Jingyao Jiming Road slab', [-2540.4, 9230.9], lots, material);
    const [sw, se, ne, nw] = outline(way);
    const x = (length(sw, se) + length(nw, ne)) / 4;
    const z = (length(sw, nw) + length(se, ne)) / 4;
    const yaw = Math.atan2(sw[1] - se[1], se[0] - sw[0]);
    const south = localFace(0, z, 0), north = localFace(0, -z, Math.PI);
    const west = localFace(-x, 0, Math.PI / 2), east = localFace(x, 0, -Math.PI / 2);
    const wall = new Members(g, exteriorFinish(finish('Warm grey panels', 0xccc6b9, .043, .698, .041), 'cladding'));
    const edge = new Members(g, finish('Pale horizontal bands', 0xddd7ca, .084, .59, .047));
    const frame = new Members(g, finish('Graphite frames', 0x272a30, .393, .365, .014));
    const louvre = new Members(g, exteriorFinish(finish('Charcoal screens', 0x42474d, .275, .473, .023), 'louvre'));
    const glazing = new Members(g, curtain(finish('Apartment windows', 0x40566a, .345, .201), 'apartment'));
    const rail = new Members(g, architecturalGlass(finish('Glass guards', 0x7194a2, .162, .181)));
    const warm = new Members(g, finish('Shaded reading lamps', 0xffd59c, .062, .542, .649));
    const cool = new Members(g, finish('Cool room light', 0xcfdee9, .054, .462, .467));
    const bronze = new Members(g, finish('Bronze portal trims', 0xb29170, .384, .35, .104));
    const drape = new Members(g, finish('Drawn blinds', 0x867f74, .009, .793, .057));

    const box = (m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [u, y, d], m.material);
    const pane = (m: Members, f: Face, l: number, r: number, low: number, top: number, d: number,
      cell = 0, floor = 0, panes = 1) => {
      m.quad(f(r, low, d), f(r, top, d), f(l, top, d), f(l, low, d), cell + panes, floor, cell, floor + 1);
    };
    const reveal = (f: Face, u: number, y: number, top: number, front: number, back: number, side: number) => {
      const a = side > 0 ? front : back, b = side > 0 ? back : front;
      wall.quad(f(u, y, a), f(u, top, a), f(u, top, b), f(u, y, b));
    };
    const noise = (k: number) => {
      const v = Math.sin(k * 17.136 + .448) * 443.97;
      return v - Math.floor(v);
    };

    // Normalised UVs keep a household together across several panes.
    // The unevenly drawn blinds sit behind the guard, with a short light
    // visible along a few reveals, including when the distant view is used.
    function room(f: Face, a: number, b: number, y: number, head: number, d: number, n: number, unit: number, divisions: number) {
      const seed = unit * 151 + n;
      const w = b - a, step = w / divisions;
      pane(glazing, f, a, b, y, head, d, unit * 5, n, divisions);
      for (let k = 1; k < divisions; k++) {
        const u = a + step * k;
        pane(frame, f, u - .032, u + .032, y, head, d + .037);
      }
      const cover = noise(seed);
      if (cover > .611) {
        const drawn = (.133 + .288 * noise(seed + 61)) * w;
        const l = cover > .814 ? b - drawn : a;
        for (let fold = 0; fold < 4; fold++) {
          const left = l + drawn * fold / 4, right = left + drawn / 4;
          const front = d + (fold % 2 ? .009 : .029), back = d + (fold % 2 ? .029 : .009);
          drape.quad(f(right, y + .061, front), f(right, head - .047, front),
            f(left, head - .047, back), f(left, y + .061, back));
        }
      }
      if (noise(seed + 73) > .799) {
        const u = a + step * Math.floor(noise(seed + 97) * divisions);
        const glow = noise(seed + 109) > .746 ? cool : warm;
        const low = y + .088 + noise(seed + 139) * .31;
        pane(glow, f, u + .053, u + step - .053, low, head - .133, d + .031);
      }
      if (divisions >= 4) pane(frame, f, a, b, y + .561, y + .622, d + .044);
    }

    // Recessed loggias have a dark soffit, two returns, a sliding door
    // and a separate glass rail. The sill line is continuous past them.
    function loggia(f: Face, l: number, r: number, y: number, top: number, n: number, unit: number) {
      const back = -1.614, guard = -.215;
      reveal(f, l, y, top, -.374, back, -1);
      reveal(f, r, y, top, -.374, back, 1);
      room(f, l, r, y, top, back, n, unit, 3);
      pane(rail, f, l, r, y + .013, y + .833, guard);
      pane(frame, f, l, r, y + .817, y + .881, guard + .03);
      pane(frame, f, l, r, y + .893, y + .917, guard + .006);
      for (const u of [l + .063, r - .063]) {
        pane(frame, f, u - .029, u + .029, y, y + .817, guard + .014);
      }
      frame.strut(f((l + r) / 2, y, guard + .014), f((l + r) / 2, y + .866, guard + .014), .061);
      if (noise(n * 71 + unit) > .67) {
        pane(louvre, f, l + .186, l + 1.16, y, y + .67, -.93);
        pane(edge, f, l + .16, l + 1.182, y + .636, y + .701, -.91);
      }
    }

    // The long axis is rotated onto the surveyed south edge after batching.
    // The opaque core stops behind the loggias and the north recesses.
    g.box([2 * x, lobby + .532, 2 * z], [0, (lobby - .532) / 2, 0], wall.material);
    g.box([2 * x - 3.74, roof - lobby, 2 * z - 4.244], [0, (roof + lobby) / 2, 0], frame.material);
    const flank = x - .54, start = -x + 4.013, end = x - .715;
    const mainBay = (end - start) / 4;
    const casing = (m: Members, f: Face, u: number, w: number, d: number, depth: number, base = first - .651) =>
      box(m, f, u, (base + coping) / 2, d, w, coping - base, depth);

    // South: a narrow dark stack beside the broad, pale picture frame.
    // Three full-height reveals make the end walls legible from the river.
    casing(wall, south, -x + .297, .594, -.425, .864);
    casing(edge, south, start - .364, .728, -.261, .643);
    casing(edge, south, x - .358, .716, -.287, .713);
    for (const f of [west, east]) {
      const dir = f === west ? 1 : -1;
      casing(wall, f, dir * 3.241, 5.215, -.497, .998, lobby);
      casing(wall, f, dir * .039, .663, -.468, .834, lobby);
      casing(louvre, f, -dir * .864, 1.14, -.629, .538, lobby);
      casing(wall, f, -dir * 1.669, .471, -.417, .967, lobby);
      casing(wall, f, -dir * (z - .294), .588, -.496, 1.03, lobby);
      casing(frame, f, dir * .501, .306, -.297, .33, lobby);
      casing(frame, f, dir * 2.727, .074, .023, .057, lobby);
      casing(frame, f, dir * 4.989, .049, .014, .04, lobby);
    }

    // North: two vertical service recesses, corresponding to the paired
    // notches in the housing bureau plan and the rooftop circulation cores.
    const northEnds = [-flank, -14.84, -5.09, -1.89, 1.89, 5.47, 13.68, flank];
    for (const u of northEnds) casing(wall, north, u, .367, -.938, 1.927);
    for (const u of [-4.67, 5.057, 14.11]) casing(louvre, north, u, .522, -.31, .429);
    for (let n = 1; n < levels; n++) {
      const y = first + (n - 1) * pitch, foot = y + .349, head = y + pitch - .553;
      // Floor plates project beyond the dark glass and into each return.
      g.box([2 * x - .318, .33, 2 * z - .386], [0, y - .067, 0], frame.material);
      box(edge, south, (start + end) / 2, y - .102, -.792, end - start, .902, 1.692);
      box(louvre, south, -x + 1.92, y - .102, -.783, 2.681, .902, 1.231);
      room(south, -x + .598, start - .726, foot, head, -.483, n, 2, 3);
      for (let k = 0; k < 4; k++) {
        const a = start + k * mainBay, b = a + mainBay, split = k % 2 ? a + 3.387 : b - 3.387;
        const lo = k % 2 ? a : split, hi = k % 2 ? split : b;
        const l = k % 2 ? split : a, r = k % 2 ? b : split;
        room(south, l, r, foot, head, -.374, n, 3 + k * 2, 5);
        loggia(south, lo, hi, foot, head, n, 4 + k * 2);
        pane(frame, south, a, a + .104, foot, head, -.171);
        pane(frame, south, split - .057, split + .057, foot, head, -.314);
      }
      for (const f of [west, east]) {
        const dir = f === west ? 1 : -1;
        const min = dir === 1 ? -z + .588 : 1.902;
        const max = dir === 1 ? -1.902 : z - .588;
        box(louvre, f, (min + max) / 2, y - .102, -.656, max - min, .902, 1.239);
        room(f, min, max, foot, head, -.686, n, dir === 1 ? 37 : 48, 4);
        pane(rail, f, min, max, foot, foot + .903, -.121);
        pane(frame, f, min, max, foot + .879, foot + .945, -.084);
        pane(frame, f, min, max, foot + 1.592, foot + 1.656, -.62);
        pane(frame, f, dir * -.865 - .321, dir * -.865 + .321, foot + .413, head - .11, -.317);
        pane(glazing, f, dir * -.865 - .226, dir * -.865 + .226, foot + .492, head - .2, -.296, 262, n);
        pane(drape, f, dir * 3.24 - 2.594, dir * 3.24 + 2.594, y - .076, y - .045, .016);
      }
      for (let k = 0; k + 1 < northEnds.length; k++) {
        const l = northEnds[k] + .183, r = northEnds[k + 1] - .183;
        const recessed = k === 1 || k === 5;
        const offset = recessed ? -1.563 : -.221;
        box(recessed ? louvre : wall, north, (l + r) / 2, y - .04, offset - .186, r - l, 1.026, .594);
        room(north, l, r, y + .473, y + pitch - .553, offset - .168, n, 61 + k, recessed ? 6 : 3);
        if (recessed) {
          pane(frame, north, l, r, y + .931, y + 1.011, offset - .068);
          pane(wall, north, (l + r) / 2 - .245, (l + r) / 2 + .245, y + .473, head, offset - .064);
        }
      }
    }

    // The ground floor recedes beneath the tower. Doorways, dark soffits,
    // bronze fins and the low luminous lobby are visible from Jiming Road.
    for (const f of [south, north, west, east]) {
      const half = f === west || f === east ? z : x;
      const span = half - .61, top = first - .553;
      const count = Math.round(2 * span / 1.62);
      const entry = f === south ? -9.12 : f === north ? 1.83 : undefined;
      pane(rail, f, -span, span, lobby, top, -.868);
      pane(louvre, f, -span, span, lobby, top, -1.816);
      for (let i = 0; i <= count; i++) {
        const u = span * (i * 2 / count - 1);
        if (entry != null && Math.abs(u - entry) < 2.12) continue;
        const stone = i % 6 === 0;
        box(stone ? wall : frame, f, u, (top + lobby) / 2, stone ? -.51 : -.798,
          stone ? .523 : .097, top - lobby, stone ? .928 : .16);
        if (i && i % 4) {
          const h = i % 3 ? 2.71 : 3.52;
          pane(i % 5 ? warm : cool, f, u - 1.39, u - .21, .93, h, -1.734);
        }
      }
      box(frame, f, 0, 3.354, -.755, span * 2, .143, .223);
      box(louvre, f, 0, top - .283, -.455, half * 2 - .38, .566, .86);
      if (entry == null) continue;
      pane(frame, f, entry - 1.642, entry + 1.642, lobby, 3.397, -1.093);
      pane(drape, f, entry - 1.49, entry + 1.49, .364, 3.039, -.992);
      pane(warm, f, entry - 1.42, entry + 1.42, 2.38, 2.531, -.975);
      pane(frame, f, entry - 1.46, entry + 1.46, .368, .792, -.956);
      pane(bronze, f, entry - 1.46, entry + 1.46, .792, .872, -.954);
      for (const x of [-1.479, 0, 1.479]) {
        box(frame, f, entry + x, 1.72, -.806, .095, 2.862, .164);
      }
      box(frame, f, entry, 2.92, -.806, 3.027, .131, .19);
      box(frame, f, entry, 3.829, .433, 6.93, .386, 2.777);
      box(bronze, f, entry, 3.594, .437, 6.738, .084, 2.592);
      for (const sign of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          box(bronze, f, entry + sign * (2.011 + k * .203), 1.926, -.425, .087, 3.278, .484);
        }
        box(frame, f, entry + sign * 1.778, 1.915, -.092, .275, 3.256, 1.364);
        box(warm, f, entry + sign * 1.778, 1.872, .608, .086, 2.73, .036);
        box(bronze, f, entry + sign * .143, 1.624, -.669, .061, .887, .23);
      }
      for (let k = 0; k < 2; k++) {
        const y = lobby * (k + 1) / 3;
        box(edge, f, entry, y - .26, .573 - k * .382, 4.88, .52, .383);
      }
    }

    // Parapet wraps the uppermost reveal. Two separate ventilated housings
    // stand on the rear half of the slab, leaving the south lip uninterrupted.
    g.box([2 * x, .78, 2 * z], [0, roof - .163, 0], wall.material);
    for (const f of [south, north, east, west]) {
      const half = f === west || f === east ? z : x;
      box(edge, f, 0, roof + .793, -.178, 2 * half, 1.132, .36);
      box(frame, f, 0, coping - .02, -.154, 2 * half + .052, .042, .424);
    }
    for (const [cx, w, h] of [[-9.576, 8.48, 3.731], [8.89, 7.285, 3.216]]) {
      const base = roof + .227, top = base + h;
      const cz = -2.118, d = 5.53;
      g.box([w - 1.78, h - .624, d - 1.29], [cx, base + (h - .624) / 2, cz], wall.material);
      g.box([w - 1.32, .19, d - .982], [cx, top - .561, cz], louvre.material);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2, radius = (k % 2 ? w : d) / 2;
        const f = localFace(cx - Math.sin(a) * radius, cz + Math.cos(a) * radius, a);
        const span = (k % 2 ? d : w) / 2;
        for (let j = -2; j < 2; j++) frame.strut(f(j * span / 2, base), f(j * span / 2, top), .145);
        for (const y of [base + .133, top - .119]) frame.strut(f(-span, y), f(span, y), .192);
        for (let j = 1; j < 10; j++) {
          const y = base + j * h / 11;
          louvre.quad(f(span, y, .046), f(span, y + .164, -.045), f(-span, y + .164, -.045), f(-span, y, .046));
        }
      }
      for (const dx of [-1.263, .993]) {
        g.box([1.94, .903, 1.581], [cx + dx, base + .4515, 2.276], louvre.material);
        g.box([2.039, .108, 1.697], [cx + dx, base + .957, 2.276], edge.material);
        frame.strut([cx + dx, base + .384, 1.503], [cx + dx, base + .384, .025], .284);
      }
    }
    for (const m of [wall, edge, frame, louvre, glazing, rail, warm, cool, bronze, drape]) m.flush();
    const result = group();
    for (const child of result.children as Mesh[]) child.geometry.rotateY(yaw);
    return result;
  },
};
