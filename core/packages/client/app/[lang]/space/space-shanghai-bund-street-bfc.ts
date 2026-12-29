import { block, wordmark, type Face } from './space-shanghai-block';
import { box, s2, shift, signs, sitePlan, threshold } from './space-shanghai-bund-bfc-kit';
import labels from './space-shanghai-inscriptions.json';
import { galleryLight } from './space-shanghai-jinmao-light';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Sweep one section of a folded circular trim. Adjacent sections meet at
// their profile edges, so no dark backing lies underneath the narrow rails.
function ring(f: Face, m: Members, count: number, r0: number, y0: number, r1: number, y1: number) {
  const point = (i: number, r: number, y: number) => {
    const a = 2 * Math.PI * i / count;
    return f(r * Math.cos(a), y, r * Math.sin(a));
  };
  for (let i = 0; i < count; i++) {
    m.quad(point(i, r0, y0), point(i + 1, r0, y0), point(i + 1, r1, y1), point(i, r1, y1));
  }
}

// S2 only, on the Renmin Road side. The published BFC lobby and entrance
// views inform the bronze detailing and name. The spacing of the light
// slots is estimated from the existing door barrels and 1 m fixture modules.
// https://www.bfcsh.com/index.php?a=show&c=Office&id=1&language=zh&m=Zhweb
// https://www.waitanjinrongzhongxin.cn/images/0loupantu/r1.jpg
// https://www.shonelighting.com/the-bund-finance-center-shanghai.html
export const bfcStreet: ShanghaiSite = {
  key: 'bfcStreet',
  ways: [],
  requires: [447024817, 447024809, 520214805, 520214806],
  build(lots, material, font) {
    const anchor = lots.get('way/447024809')!.points[3];
    const { g, finish, group } = block('BFC S2 Renmin Road entrance fittings', anchor, lots, material);
    // The right-hand quadrant of S2 in space-shanghai-bund-bfc-towers.ts.
    const entry = shift(sitePlan, s2[0] + 12.66, s2[1] + 24);
    const f: Face = (u, y, d) => {
      const [x, , z] = entry(u, y, d);
      return [x - anchor[0], y, z - anchor[1]];
    };
    const bronze = new Members(g, finish('brushed rose bronze', 0xc09770, .63, .269, .167));
    const shadow = new Members(g, finish('dark reveals', 0x242b30, .265, .412, .034));
    const pearl = new Members(g, finish('opal diffusers', 0xffebd2, .098, .32, 1.67));
    galleryLight(pearl.material);

    // The rails straddle the original gold bead. A thin carrier across
    // both supports even the detached short strokes in the inscription.
    const xName = 2.334, yName = 4.356, width = 2.196, height = .293;
    for (const y of [yName - .078, yName + .112]) {
      box(f, bronze, xName, y, 1.345, width - .028, .014, .056);
    }
    box(f, bronze, xName, yName, 1.37, width + .026, height + .023, .012);
    wordmark(g, f, font, labels.bundBfc, [xName, yName, 1.372], width, height, pearl.material,
      { depth: .061, weight: 0, spacing: .091, curveSegments: 2 });

    // Three bays of ribbed soffit between the drums and the stone jambs.
    // Keep the continuous amber grazer along the outer lip exposed.
    for (const [x, count] of [[-7.736, 3], [0, 4], [7.736, 3]]) {
      const bay = shift(f, x, .355);
      for (const dir of signs) {
        const z = dir * .556;
        box(bay, shadow, 0, 4.096, z, count + .069, .038, .091);
        for (let i = 0; i < count; i++) {
          box(bay, pearl, i - (count - 1) / 2, 4.071, z, .991, .015, .04);
        }
      }
      for (let i = 0; i <= count * 6; i++) {
        box(bay, bronze, i / 6 - count / 2, 4.091, 0, .025, .047, 1.021);
      }
    }

    // The two circular tracks finish below the moving leaves. Their back
    // edges stop before the existing mat, keeping the central pair clear.
    for (const dir of signs) {
      const door = shift(f, dir * 4.079, -.657);
      const y = threshold + .006;
      ring(door, bronze, 48, 1.773, threshold - .001, 1.784, y);
      ring(door, bronze, 48, 1.784, y, 1.814, y);
      ring(door, shadow, 48, 1.814, y, 1.876, y);
      ring(door, bronze, 48, 1.876, y, 1.91, y);
      ring(door, bronze, 48, 1.91, y, 1.923, threshold - .001);
      ring(door, bronze, 32, 1.944, 4.084, 1.963, 4.0655);
      ring(door, bronze, 32, 1.963, 4.0655, 1.963, 4.0165);
      ring(door, bronze, 32, 1.963, 4.0165, 1.777, 4.0165);
      // Shoes clamp the existing curved glass at the two street-side posts.
      for (const side of signs) {
        const angle = side > 0 ? .855 : Math.PI - .855;
        const post = shift(door, 1.867 * Math.cos(angle), 1.867 * Math.sin(angle), angle);
        box(post, bronze, 0, threshold + .11, 0, .159, .218, .122);
        box(post, shadow, 0, threshold + .208, 0, .162, .013, .125);
        box(post, bronze, 0, 3.922, 0, .147, .198, .129);
      }
    }
    bronze.flush();
    shadow.flush();
    pearl.flush();
    return group();
  },
};
