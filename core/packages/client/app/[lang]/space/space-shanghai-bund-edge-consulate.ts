import { block, front, length, panel } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The Bund elevation has paired projecting piers on both flag towers.
// https://www.peninsula.com/zh-cn/newsroom/shanghai
// https://teresaperezcollection.com/hotel/the-peninsula-shanghai
// Estimate stone courses and warm reveals relative to the existing pier
// heads. Keep the vertical relief within the raised strip of each shaft.
export const consulateEdge: ShanghaiSite = {
  key: 'consulateEdge', ways: [], requires: [177929888],
  build(lots, material) {
    const { g, outline, finish, group } = block('The Peninsula Shanghai flag tower cornices', [-1360, 1120], lots, material);
    g.group.position.y = -.44;
    const e = outline(177929888);
    const stone = finish('limestone moulding', 0xd9c8b2, .068, .61, .08);
    const shadow = finish('recessed stone', 0x97836f, .054, .75, .035);
    const bronze = finish('bronze drip edge', 0xab7842, .52, .34, .092);
    const light = finish('sheltered amber light', 0xf7c985, .13, .44, 1.18);
    for (const i of [8, 14]) {
      const f = front(e[i + 1], e[i]), w = length(e[i + 1], e[i]);
      for (const side of [-1, 1]) {
        const x = side * .207 * w;
        // The shaft projects 433 mm. The flutes rise clear of the lower
        // floodlights and finish in steps below the wider capital.
        for (let j = -2; j <= 2; j++) {
          const u = x + j * w * .0076;
          const bottom = 8.91 + .16 * Math.abs(j);
          const top = 40.34 - .058 * Math.abs(j);
          const depth = .076 - .012 * Math.abs(j);
          panel(g, f, [w * .0052, top - bottom, depth], [u, (bottom + top) / 2, .424 + depth / 2], stone);
        }

        // Each course wraps both corners as one solid. The wider lower
        // lip returns to the main pier, the top lip sits on its cap.
        panel(g, f, [w * .157, .127, .545], [x, 40.314, .243], shadow);
        panel(g, f, [w * .162, .149, .624], [x, 40.445, .279], stone);
        panel(g, f, [w * .158, .041, .037], [x, 40.381, .589], bronze);
        panel(g, f, [w * .152, .052, .095], [x, 40.35, .545], light);
        panel(g, f, [w * .142, .118, .54], [x, 41.165, .216], shadow);
        panel(g, f, [w * .149, .134, .584], [x, 41.271, .227], stone);
        panel(g, f, [w * .154, .104, .655], [x, 41.384, .249], bronze);
        panel(g, f, [w * .159, .142, .694], [x, 41.501, .258], stone);
        for (let j = -3; j <= 3; j++) {
          const height = .568 - .052 * Math.abs(j);
          panel(g, f, [w * .01, height, .066], [x + j * w * .017, 41.124 - height / 2, .47], stone);
        }
      }
    }
    return group();
  },
};
