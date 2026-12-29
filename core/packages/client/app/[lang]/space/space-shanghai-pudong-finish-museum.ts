import { block, ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { east } from './space-shanghai-map-gallery-kit';

// The architect describes saw cuts of unequal widths in the stone. MAP
// identifies the carved rain pattern on the Shandong white granite.
// https://www.jeannouvel.com/en/projects/shanghai-pudong-art-museum/
// https://www.thepaper.cn/newsDetail_forward_33247487
export const museumFinish: ShanghaiSite = {
  key: 'museumFinish',
  ways: [],
  requires: [803292747],
  build(lots, material) {
    const { g, finish, group } = block('MAP east entrance sawn granite', [-680, 1464], lots, material);
    const lip = finish('flamed stone arris', 0xddd9d1, .043, .76, .18);
    const cut = finish('dressed groove', 0xbab7b0, .038, .81, .137);

    // Fit the estimated relief to the existing stone. Each V has two
    // sloping lips sunk 2 mm into the wall, running out at both ends.
    function groove(u: number, y: number, height: number, width: number) {
      const track = (x: number, depth: number) => [
        east(u + x * .64, y, -.002),
        east(u + x, y + .018, depth),
        east(u + x * .85, y + height - .041, depth),
        east(u + x * .33, y + height, -.002),
      ];
      const a = track(-width * .32, .007), b = track(0, .0016), c = track(width * .32, .007);
      ribbon(g, track(-width / 2, -.002), a, lip);
      ribbon(g, a, b, cut);
      ribbon(g, b, c, cut);
      ribbon(g, c, track(width / 2, -.002), lip);
    }

    // Follow the 1.48 x 1.461 m joints of the MAP finish. Project the
    // original local origin onto the east edge to recover the first seam.
    const [x, , z] = east(0, 0), [a, , b] = east(1, 0);
    const first = -(x * (a - x) + z * (b - z)) % 1.48;
    // The jamb clips bay 7. Start beyond the last fold of its stone return.
    for (const [bay, start] of [[1, 0], [7, 18], [8, 0]]) {
      for (let row = 0; row < 2; row++) {
        const y = row * 1.461 + .116;
        for (let i = start; i < 30; i++) {
          const phase = i + 11 * row + 3 * bay;
          const u = first + bay * 1.48 + .052 + i * .047 + .004 * Math.sin(phase * 7);
          const width = .014 + (phase % 5) * .003;
          const drop = .36 + ((phase * 7) % 13) * .065;
          const offset = (1.24 - drop) * (.5 + .49 * Math.cos(phase * 5));
          groove(u, y + offset, drop, width);
          if (offset > .52) groove(u, y + .037, offset - .148, width * .81);
        }
      }
    }
    return group();
  },
};
