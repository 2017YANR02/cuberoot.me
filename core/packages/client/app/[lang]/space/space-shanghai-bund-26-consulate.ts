import { LatheGeometry, Vector2 } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { archRadius, belt, lower, middle, pitch } from './space-bund-waitanyuan-kit';
import { block, front, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Waitanyuan One, the five-bay porticoes of the former British Consulate.
// https://whlyj.sh.gov.cn/gqfc/20231214/a8ddf92cfb9d4cdbbb9b6830193d9f77.html
// The joint returns and lamp sockets follow the original portico profiles
// in space-bund-waitanyuan-front.ts. Small moulding dimensions estimated.
export const consulate26: ShanghaiSite = {
  key: 'consulate26', ways: [], requires: [160152535],
  build(lots, material) {
    const [south, north] = lots.get('way/160152535')!.points.slice(5, 7);
    const { g, outline, finish, group } = block('Waitanyuan One arcade returns',
      [(north[0] + south[0]) / 2, (north[1] + south[1]) / 2], lots, material);
    const plan = outline(160152535), garden = front(plan[6], plan[5]);
    const joint = heritageFinish(finish('bedding', 0x968169, .033, .87, .094), 'granite');
    const stone = heritageFinish(finish('limestone', 0xdac6a6, .035, .79, .154), 'trim');
    const brass = heritageFinish(finish('pendant fittings', 0xb4844e, .53, .39, .173), 'bronze');

    const spring = lower + 8 * .368, rise = 1.184, ceiling = belt - .363;
    const cuts: Plan = [[1.125, .368], [1.246, .736], [1.455, 1.104],
      [1.347, belt - .364 - spring], [.702, belt - .364 - spring]];
    const angles = cuts.map(([x, h]) => Math.atan2(h / rise, x / archRadius));
    const keyAngle = Math.acos(.151 / archRadius);
    angles.push(keyAngle);

    // The 24 chords of the actual arch pass up to 2.5 mm inside its ideal
    // ellipse. Start each return on its own chord, wrapping both edges
    // into the stone so that there is no coplanar strip at grazing angles.
    function bed(f: Face, hand: number, a: number) {
      const step = Math.PI / 24;
      const mid = (Math.floor(a / step) + .5) * step;
      const k = Math.cos(step / 2) / Math.cos(a - mid);
      const x = k * archRadius * Math.cos(a), y = k * rise * Math.sin(a);
      const t = Math.atan2(archRadius * Math.sin(mid), rise * Math.cos(mid));
      const dx = Math.cos(t), dy = Math.sin(t);
      const profile: Plan = [[-.011, -.003], [-.007, .004], [.007, .004], [.011, -.003]];
      const edge = (d: number) => profile.map(([u, inset]) =>
        f(hand * (x - dx * inset - dy * u), spring + y - dy * inset + dx * u, d));
      const start = a === keyAngle ? -.066 : -.004;
      ribbon(g, edge(hand > 0 ? -.815 : start), edge(hand > 0 ? start : -.815), joint);
      if (a === keyAngle) {
        // The key projects 18 mm below the crown and 11 mm past its face.
        const top = spring + rise;
        const turn = (u: number) => [f(u, top + .006, .012), f(u, top - .021, .011),
          f(u, top - .021, -.067), f(u, top - .008, -.079)];
        ribbon(g, turn(hand * .151 + .008), turn(hand * .151 - .008), joint);
      }
    }

    // A central collar bridges the 38 mm opening between the existing rod
    // and the opal glass. Fold the lip back under the original bronze shade.
    const collars = [
      [[.072, -.533], [.157, -.528], [.166, -.518], [.151, -.512]],
      [[.016, -.414], [.066, -.4], [.018, -.383]],
    ].map(profile => profile.map(([r, y]) => new Vector2(r, y)));

    for (const side of [1, -1]) {
      const depth = side > 0 ? -6.42 : -50.164;
      for (let bay = -2; bay <= 2; bay++) {
        const face: Face = (u, y, d = 0) => garden(middle + side * (bay * pitch + u), y, depth + side * d);
        for (const a of angles) for (const hand of [-1, 1]) bed(face, hand, a);
        for (const profile of collars) {
          g.add(new LatheGeometry(profile, 10), brass, face(0, ceiling, -1.409));
        }
        if (bay === 2) continue;
        // The 62 mm opening between ceiling slabs exposes the floor above.
        // Return the underside into the stone on both sides of the joint.
        const fillet: Plan = [[-.091, .012], [-.082, -.016], [-.053, -.037],
          [.053, -.037], [.082, -.016], [.091, .012]];
        const end = (d: number) => fillet.map(([u, h]) => face(pitch / 2 + u, ceiling + h, d));
        ribbon(g, end(-.807), end(-2.449), stone);
      }
    }
    return group();
  },
};
