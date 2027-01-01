import type { BureauKit } from './space-shanghai-banks31-laobaidu-bureau-kit';
import { bureau } from './space-shanghai-banks31-laobaidu-bureau-plan';
import { Members } from './space-shanghai-tower-members';

// Based on the parked cycle in huabin-yuannan-civic. Its private Crew
// frame uses the local courtyard grade. Here each wheel rests directly
// on the sloping kerb strip and the racks stay clear of the tree pits.
export function bureauBikes(k: Pick<BureauKit, 'site' | 'box' | 'at' | 'charcoal' | 'aluminium' | 'ivory'>,
  positions = bureau.bicycles) {
  const { site, box, at, charcoal, aluminium, ivory } = k;
  const turquoise = new Members(site.g, site.finish('Jade cycle frame', 0x158e92, .241, .529, .064));
  positions.forEach(({ x, z, a }, j) => {
    const f = at(x, z, a), lower = .063, y = lower + .336, colour = j % 3 ? turquoise : ivory;
    for (const u of [-.498, .498]) {
      const rim = (i: number, r: number) => f(u + r * Math.cos(i * Math.PI / 8), y + r * Math.sin(i * Math.PI / 8));
      for (const [m, r, w] of [[charcoal, .313, .046], [turquoise, .283, .02]] as const)
        m.chain(Array.from({ length: 16 }, (_, i) => rim(i, r)), w, 4, true);
      for (let i = 0; i < 8; i++) aluminium.strut(rim(i, .293), rim(i, -.293), .008);
      aluminium.strut(f(u, y, -.059), f(u, y, .059), .066, 6);
    }
    const rear = f(-.498, y), bottom = f(-.018, y - .061), saddle = f(-.173, y + .294);
    const head = f(.329, y + .432);
    colour.chain([bottom, rear, saddle, bottom], .049, 5);
    colour.chain([bottom, head, f(.498, y)], .063, 5);
    charcoal.strut(saddle, f(-.214, y + .557), .037);
    box(charcoal, f, -.209, y + .547, 0, .265, .068, .139);
    aluminium.strut(bottom, f(-.113, lower, .131), .021);
    const rings = Array.from({ length: 10 }, (_, i) =>
      f(-.018 + .087 * Math.cos(i * Math.PI / 5), y - .061 + .087 * Math.sin(i * Math.PI / 5), .039));
    aluminium.chain(rings, .021, 4, true);
    for (const s of [-1, 1]) {
      charcoal.strut(rings[s < 0 ? 2 : 8], f(-.491, y - .028 * s, .039), .011);
      const pedal = f(-.018 + s * .121, y - .061 + s * .071, .083 * s);
      aluminium.strut(bottom, pedal, .033);
      charcoal.strut(pedal, f(-.018 + s * .121, y - .061 + s * .071, .174 * s), .048);
    }
    aluminium.strut(head, f(.296, y + .704), .046, 5);
    charcoal.strut(f(.296, y + .704, -.221), f(.296, y + .704, .221), .039, 6);
    box(charcoal, f, .526, y + .376, 0, .287, .039, .261);
    for (const d of [-.133, .133]) {
      charcoal.chain([f(.398, y + .387, d), f(.362, y + .582, d), f(.696, y + .582, d),
        f(.667, y + .387, d)], .023);
      for (let i = 0; i < 3; i++) {
        const u = .456 + .076 * i;
        charcoal.strut(f(u, y + .397, d), f(u, y + .583, d), .015);
      }
    }
    for (const u of [.367, .689]) charcoal.strut(f(u, y + .582, -.14), f(u, y + .582, .14), .024);
  });
  turquoise.flush();
}
