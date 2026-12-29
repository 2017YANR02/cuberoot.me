import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { gardenLevel } from './space-xuhui-media-campus';
import { plot } from './space-xuhui-plot';
import { mix, plaza } from './space-xuhui-survey';

// Norbuland, Yunxiu Road. The outer curve has a segmented red skin.
// https://www.amap.com/place/B0HDGDOO37
// https://aos-comment.amap.com/B0HDGDOO37/comment/8629714D_E4CE_4F91_B5CA_9FA35D896567_L0_001_2000_1334_1730655682168_72459911.jpg
// Match the 44 stair chords in space-xuhui-media-ribbon.ts. The two rows,
// folded edges, joints and 51 mm peak projection are visual estimates.
function outerEdge(i: number): Vec3 {
  const t = mix(-.324, Math.PI, i / 44);
  return [-143.681 + (8.716 + 1.84) * Math.cos(t), mix(plaza, gardenLevel, i / 44),
    464.113 + (11.158 + 1.84) * Math.sin(t)];
}

export const westRoomsMedia: ShanghaiSite = {
  key: 'westBundMediaSpiralTiles',
  ways: [],
  requires: [1160634221, 1160634222, 1160634223],
  build: plot('Norbuland red stair relief', [-203, 476], p => {
    p.paint('patina', 0x511f1b, .18, .51, .059);
    p.paint('umber', 0x9e3624, .251, .413, .258);
    p.paint('cinnabar', 0xc5432a, .21, .453, .339);
    p.paint('coral', 0xd05539, .19, .412, .389);

    // Leave both landings, the glass shoe and the lower light line exposed.
    // Interpolate along each straight stringer face, never along a second arc.
    for (let i = 4; i < 41; i++) {
      const a = outerEdge(i), b = outerEdge(i + 1);
      const dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
      const point = (u: number, y: number, out: number): Vec3 => [
        a[0] + (u * dx + out * dz) / length,
        mix(a[1], b[1], u / length) + y,
        a[2] + (u * dz - out * dx) / length,
      ];
      for (let col = 0; col < 2; col++) for (let row = 0; row < 2; row++) {
        const u = length * (.25 + col * .5), y = -.319 + row * .329;
        const rim = (inset: number, out: number) => {
          const w = length * .25 - inset, h = .1645 - inset;
          return [point(u - w, y - h, out), point(u - w, y + h, out),
            point(u + w, y + h, out), point(u + w, y - h, out)];
        };
        const foot = rim(.006, -.007), seam = rim(.007, .016), edge = rim(.019, .033);
        const peak = point(u + (row ? .038 : -.038), y, .051);
        const tone = (i + col + 2 * row) % 5 === 0 ? 'coral' : 'cinnabar';
        for (let k = 0; k < 4; k++) {
          const j = (k + 1) % 4;
          p.quad('patina', foot[k], foot[j], seam[j], seam[k]);
          p.quad('umber', seam[k], seam[j], edge[j], edge[k]);
          p.tri(tone, edge[k], edge[j], peak);
        }
      }
    }
  }),
};
