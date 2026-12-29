import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import { elevation } from './space-shanghai-council-explore-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Associate Mission Building, 169 Yuanmingyuan Road.
// https://davidchipperfield.com/projects/rockbund-project
// Match the existing facade's calibrated section, including its street datum.
export const council26: ShanghaiSite = {
  key: 'council26', ways: [], requires: [11636796],
  build(lots, material) {
    const [a, b] = lots.get('way/11636796')!.points;
    const { g, finish, group, outline } = block('Associate Mission returns', between(a, b, .5), lots, material);
    g.group.position.y = -.44;
    const plan = outline(11636796), plane = front(plan[0], plan[1]);
    const east: Face = (u, h, d = 0) => plane(u, h * elevation, d);
    const stone = heritageFinish(finish('Shanghai plaster', 0xbeb3a1, .021, .89, .052), 'granite');
    const trim = heritageFinish(finish('lime mouldings', 0xd1c4ad, .025, .81, .065), 'trim');

    // Splayed bedding between the slab at 14.3005 and the side panels
    // starting at 14.44. The ends run into the grey brick and square posts.
    const section: Plan = [[-.144, 14.286], [-.144, 14.347], [-.127, 14.372],
      [-.127, 14.425], [-.117, 14.453], [.117, 14.453],
      [.127, 14.425], [.127, 14.372], [.144, 14.347], [.144, 14.286]];
    for (const hand of [-1, 1]) {
      const centre = hand * 8.82;
      panel(g, east, [3.77, .036, .274], [centre, 14.305, .693], trim);
      for (const end of [-1, 1]) {
        const x = centre + end * 2.043;
        const profile = (d: number) => section.map(([u, y]) => east(x + u, y, d));
        ribbon(g, profile(-.192), profile(.549), trim);
        // Keep the return inside the 234 mm crown of the bedding.
        panel(g, east, [.231, .665, .099], [x, 14.737, -.145], stone);
        panel(g, east, [.328, .149, .057], [x, 15.113, -.166], trim);
      }
      // The paired columns mask a gap behind the capitals. Seat the
      // portico soffit on its two jambs without covering the fanlight.
      panel(g, east, [1.59, .217, .438], [hand * 2.252, 4.717, -.307], stone);
    }
    return group();
  },
};
