import { waitanyuanFinish } from './space-bund-waitanyuan-finish';
import { base, belt, frontage, middle, pair } from './space-bund-waitanyuan-kit';
import { between, block, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Waitanyuan Two, the consul's residence. See design/space/references/bund-waitanyuan.md.
// Use the original compound axes for both the masonry courses and the night wash.
export const maison26: ShanghaiSite = {
  // The shared shell builds the link only when the residence is present.
  key: 'maison26', ways: [], requires: [160152535, 160152533],
  build(lots, material) {
    const [a, b] = lots.get('way/160152535')!.points.slice(5, 7);
    const { g, finish, group } = block('Waitanyuan Maison terrace', between(a, b, .5), lots, material);
    g.group.position.y = 0;
    g.group.rotation.y = -Math.atan2(a[1] - b[1], a[0] - b[0]);
    const stone = waitanyuanFinish(finish('balustrade stone', 0xd5bf9c, .04, .8, .076), 'rail');
    const brick = waitanyuanFinish(finish('end piers', 0xad5d43, .04, .8, .049), 'red');

    // The seven bays in space-bund-waitanyuan-residence each have a start
    // pier. Their final stops fall at opposite ends of the covered walk.
    const south = 47.03, run = south - middle - frontage;
    const span = run - .83, walk = belt - .196;
    for (const hand of pair) {
      const side: Face = (u, y, d = 0) => [run / 2 - south - hand * u, y + base, 9.659 - hand * (2.278 + d)];
      panel(g, side, [.401, .908, .448], [span / 2, walk + .493, -.251], brick);
      panel(g, side, [.504, .126, .51], [span / 2, walk + .962, -.251], stone);
      // The sill ends 33.5 mm below the baluster rail. Seat the piers
      // separately so the wider feet don't project down the whole walk.
      panel(g, side, [span, .051, .324], [0, walk + .022, -.257], stone);
      for (let i = 0; i <= 7; ++i) {
        panel(g, side, [.438, .064, .474], [(i / 7 - .5) * span, walk + .024, -.251], stone);
      }
    }

    const width = 23.909, pitch = width / 6, deck = belt - .039;
    const veranda: Face = (u, y, d = 0) => [d - south, y + base, 1.1685 - u];
    for (let i = 0; i <= 6; ++i) {
      panel(g, veranda, [.72, .092, .805], [(i - 3) * pitch, deck + .034, -.39], stone);
    }
    // The first two bays are the connection to the walk. Return a splayed
    // stone base only beneath the four existing runs of turned balusters.
    const section: Plan = [[.205, -.012], [.205, .04], [.177, .072], [.177, .127], [.151, .154], [.151, .178]];
    const profile = (u: number) => [...section, ...section.slice().reverse().map(([d, y]) => [-d, y])]
      .map(([d, y]) => veranda(u, deck + y, -.313 + d));
    for (let i = 2; i < 6; ++i) {
      const left = (i - 3) * pitch;
      ribbon(g, profile(left + .3), profile(left + pitch - .3), stone);
    }
    return group();
  },
};
