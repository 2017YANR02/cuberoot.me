import { localFace, wordmark, type Point } from './space-shanghai-block';
import { bearing, both, frame, hotelKit } from './space-shanghai-expo-intercontinental-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// EADG's street view shows the brown bilingual monument, clipped planting
// and slender flagstaffs at the turn off Xueye Road, separate from the
// stainless fountain in the drop-off court. Sign dimensions, line breaks
// and pole spacing are estimated. Flag designs are not resolved.
// https://www.ea-dg.com/archiver/2019-03/155375647127421.jpg
// https://www.ihg.com/intercontinental/hotels/cn/zh/shanghai/shghb/hoteldetail/directions
export const expoStreetIntercontinental: ShanghaiSite = {
  key: 'expoIntercontinentalXueye',
  ways: [],
  requires: [204303344],
  build(lots, material, font) {
    const { g, m, box, soft, turn, bar, complete } = hotelKit(lots, material, font);
    g.group.name = 'InterContinental Shanghai Expo Xueye Road entrance';
    const bronze = material(0x65412d, .36, .41, .135);
    bronze.name = 'Xueye Road burnished brown sign';
    m.night.name = 'Xueye Road sign plinth and reveals';
    m.glow.name = 'Xueye Road hotel lettering';
    m.leaf.name = 'Xueye Road clipped hedge';
    m.chrome.name = 'Xueye Road satin steel';

    // Last street-facing edge of green way/204303342. Work from its
    // -0.75 m turf level, not the raised paving at the lobby doors.
    // Both the sign and hedge sit inside the verge between tree seeds.
    const a: Point = [133.4, 5885.1], b: Point = [143.5, 5901];
    const anchor = g.group.position;
    const verge = localFace(a[0] - anchor.x, a[1] - anchor.z, bearing(a, b));
    const f = frame(verge, 6.16, -.96, 0, -.75 - anchor.y);
    box(f, 0, .09, 0, 4.34, .27, .52, m.night);
    box(f, 0, 1.01, 0, 4.16, 1.59, .39, bronze);
    box(f, 0, 1.81, 0, 4.19, .034, .419, m.night);
    for (const s of both) {
      box(f, s * 2.023, 1.012, .198, .017, 1.559, .015, m.chrome);
      box(f, s * 2.077, 1.012, -.072, .024, 1.566, .036, m.night);
    }
    const line = (text: string, y: number, width: number, height: number) =>
      wordmark(g, f, font, text, [0, y, .192], width, height, m.glow,
        { weight: 0, curveSegments: 2, spacing: .056, depth: .023 });
    line('INTERCONTINENTAL', 1.42, 3.64, .262);
    line('SHANGHAI EXPO', 1.112, 1.84, .147);
    line('上海世博洲际酒店', .725, 2.53, .267);

    soft(f, 0, .186, .56, 5.63, .415, .476, .156, m.leaf, 2);
    for (const s of both) soft(f, 2.544 * s, .26, -.459, .58, .58, 1.62, .15, m.leaf, 2);

    // Tapered shafts and halyards stand back from the low inscription.
    // Leave the full entry drive (way/204303346) open on the east.
    for (const x of [-3.22, 0, 3.22]) {
      const z = -5.86, top = x === 0 ? 8.31 : 7.84;
      turn(f, x, z, [[0, -.05], [.214, -.05], [.214, .16], [.133, .23],
        [.086, .23], [.041, top], [.067, top + .047], [0, top + .119]], m.chrome, 10);
      box(f, x, 1.163, z + .094, .042, .207, .09, m.night);
      bar(f(x, 1.197, z + .123), f(x, top + .044, z + .045), .015, m.chrome);
    }
    return complete();
  },
};
