import { both, arcade, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import { xinmiao } from './space-shanghai-banks31-laobaidu-xinmiao-plan';
import { length } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

const { step, wing, south, east, turn, footprint } = xinmiao;
export const deck = 10.916;

// Green terrace, the stair in the western corner and a curved screen
// over the last landing, viewed from the Navale balconies.
// https://oss.gooood.cn/uploads/2023/10/051-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x1440.jpg
export function roof(k: LaneKit) {
  const { stone, paint, trim, box, frame, at, charcoal, turf, terracotta } = k;
  k.slab(turf, [[.27, .27], [.27, step - .27], [turn + .27, step - .27], [turn + .27, south - .27],
    [east - .27, south - .27], [east - .27, 7.007], [wing - .27, 7.007], [wing - .27, .27]],
  deck - .014, deck + .108);
  for (const [j, [u, v]] of footprint.entries()) {
    const b = footprint[(j + 1) % footprint.length], w = length(footprint[j], b);
    const f = at(u, v, Math.atan2(b[1] - v, b[0] - u));
    box(paint, f, w / 2, deck - .087, -.119, w + .057, 1.043, .301);
    box(trim, f, w / 2, deck + .906, -.114, w + .071, .094, .347);
    box(stone, f, w / 2, deck + .993, -.119, w + .126, .069, .415);
    const n = Math.floor(w / 1.074);
    for (let i = 0; i < n; i++) {
      const x = w * (i + .5) / n;
      if (i % 7 === 3 || j < 2 && x < 6) continue;
      box(i % 4 ? charcoal : terracotta, f, x, deck + 1.045, -.123, .423, .224, .314);
      box(turf, f, x, deck + 1.241, -.122, .511, .234 + .154 * Math.cos(4.043 * i + j), .417);
    }
  }
  box(paint, frame, 2.49, deck, 5.714, 4.797, 4.147, 6.958);
  box(trim, frame, 2.492, deck + 2.376, 5.714, 4.824, .214, 6.991);
  box(trim, frame, 2.492, deck + 3.991, 5.714, 4.973, .244, 7.157);
  box(stone, frame, 2.491, deck + 4.196, 5.714, 5.023, .229, 7.211);
  const f = at(7.043, 8.427);
  arcade(k, f, deck + 2.696, 4.589, .512, -5.719, .602, 12, k.paint);
  for (const s of both) {
    box(charcoal, f, s * 2.216, deck + .086, -2.584, .171, 2.668, 5.627);
    for (const x of [.78, 1.771]) box(terracotta, f, x * s, deck + .059, .101, .149, 2.634, .175);
    sheet(k.pane, f, deck + .231, deck + 2.627, s < 0 ? -2.173 : .044, s < 0 ? -.043 : 2.171, .036, 0, 0, 3, 1);
  }
  box(k.aluminium, f, 0, deck + .123, .04, .118, 2.567, .124);
  box(k.aluminium, f, 0, deck + 2.607, .081, 4.353, .112, .184);
  const side = at(9.346, 5.844, -Math.PI / 2);
  for (let i = 0; i < 9; i++) sheet(k.stone, side, deck + .382 + i * .236, deck + .467 + i * .236, -2.376, 2.323, .043);
}
