import { block, front, length, offsetPoint, panel, ribbon, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Yangshupu Road 248, looking west from Qinhuangdao Road. The two aerial
// views (5-240Z2140459 and 5-240Z2140519) show a pale vertical bay with a
// single stack of narrow windows interrupting the continuous silver bands.
// https://www.fanghuitong.net/loupan/1467.html
// Keep the six levels and the survey order used by hongkou_towers.ruifeng.
const way = 307911305;
const lobby = 5.1, parapet = 23.8, pitch = (parapet - lobby) / 5;

export const ruifengQuay: ShanghaiSite = {
  key: 'ruifengEastPodium',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Ruifeng east podium', [1157.8, 64.4985], lots, material);
    const ring = outline(way);
    const width = length(ring[10], ring[11]);
    if (ring.length !== 36 || Math.abs(width - 8.538) > .01) {
      throw new Error('Recheck the eastern bend of Ruifeng way/307911305');
    }
    const aluminium = finish('satin aluminium', 0xc1bfc2, .47, .4);
    const edge = finish('rolled silver edge', 0xd8dcdb, .58, .29);
    const reveal = finish('graphite backing', 0x454b52, .27, .54);
    const frame = finish('window frame', 0x747c81, .54, .38);
    const glass = finish('blue grey vision glass', 0x263e48, .34, .19);

    // Folded slab covers follow the original arc, including its concave
    // waist. Return both skins through the glass plane, not just the ribs.
    function ledge(path: Plan, y: number, h: number, depth: number) {
      const row = (out: number, level: number): Vec3[] => path.map((_, i) => {
        const [x, z] = offsetPoint(path, i, -out);
        return [x, level, z];
      });
      const a = row(-.024, y), b = row(depth, y + .012);
      const c = row(depth, y + h), d = row(-.024, y + h);
      ribbon(g, a, b, frame);
      ribbon(g, b, c, edge);
      ribbon(g, c, d, aluminium);
      ribbon(g, d, a, reveal);
      const end = path.length - 1;
      ribbon(g, [a[0], b[0]], [d[0], c[0]], frame);
      ribbon(g, [b[end], a[end]], [c[end], d[end]], frame);
    }
    for (const path of [ring.slice(7, 11), ring.slice(11, 24)]) {
      for (let floor = 0; floor < 5; floor++) {
        const y = lobby + floor * pitch;
        ledge(path, y + .036, .169, .512);
        ledge(path, y + .742, .104, .346);
      }
      ledge(path, parapet - .205, .194, .489);
    }

    // Estimate the cassette seams, inset sash and returns from the 8.54 m
    // survey chord. The backing encloses the original 460 mm lobby beam.
    const face = front(ring[10], ring[11]);
    const half = width / 2 + .218;
    const sash = width / 2 - 1.385, opening = 1.429;
    const left = sash - opening / 2, right = sash + opening / 2;
    const sheet = (a: number, b: number, y: number, top: number, divisions: number) => {
      const span = (b - a) / divisions;
      for (let j = 0; j < divisions; j++) {
        panel(g, face, [span - .022, top - y - .021, .092],
          [a + (j + .5) * span, (y + top) / 2, .541], aluminium);
      }
    };
    // The east verge is at world Y -.73, 80 mm below the tower datum.
    const base = -.111, cap = parapet - .011;
    panel(g, face, [half * 2 - .01, cap - base, .536],
      [0, (cap + base) / 2, .242], reveal);
    panel(g, face, [half * 2, .136, .088], [0, -.032, .514], frame);
    for (let floor = 0; floor < 6; floor++) {
      const y = floor ? lobby + (floor - 1) * pitch : .037;
      const top = lobby + floor * pitch;
      const sill = y + (floor ? .858 : 1.138), head = top - .32;
      const rows = floor ? 3 : 4;
      for (let j = 0; j < rows; j++) {
        const low = y + j * (top - y) / rows, high = y + (j + 1) * (top - y) / rows;
        sheet(-half, left, low, high, 5);
        sheet(right, half, low, high, 1);
      }
      sheet(left, right, y, sill, 1);
      sheet(left, right, head, top, 1);
      panel(g, face, [opening - .062, head - sill - .058, .034],
        [sash, (sill + head) / 2, .518], glass);
      for (const x of [left + .034, right - .034]) {
        panel(g, face, [.065, head - sill, .089], [x, (sill + head) / 2, .544], frame);
      }
      for (const level of [sill + .037, head - .037, head - .683]) {
        panel(g, face, [opening - .12, .067, .078], [sash, level, .544], frame);
      }
      panel(g, face, [opening + .014, .039, .189], [sash, sill + .012, .592], edge);
    }
    panel(g, face, [2 * half + .037, .077, .716], [0, parapet - .015, .318], edge);
    return group();
  },
};
