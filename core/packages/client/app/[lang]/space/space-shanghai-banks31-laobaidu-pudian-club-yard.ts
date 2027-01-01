import { bureauBikes } from './space-shanghai-banks31-laobaidu-bureau-bikes';
import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { activity } from './space-shanghai-banks31-laobaidu-pudian-club-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import type { Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';

const { cars, tent, bikes, trees } = activity;

function awning(k: LaneKit) {
  const [l, a, r, b] = tent, x = (l + r) / 2, z = (a + b) / 2;
  const { charcoal, box, frame } = k;
  const cloth = new Members(k.site.g, k.site.finish('Blue canvas', 0x28516e, .048, .801, .027));
  const corners: Plan = [[l, a], [l, b], [r, b], [r, a]];
  for (const [i, [u, v]] of corners.entries()) {
    const [p, q] = corners[(i + 1) % corners.length];
    box(cloth, frame, u, -.361, v, .063, 2.512, .063);
    cloth.quad(frame(u, 1.944, v), frame(p, 1.944, q), frame(p, 2.146, q), frame(u, 2.146, v));
    cloth.triangle(frame(u, 2.146, v), frame(p, 2.146, q), frame(x, 2.706, z));
    cloth.triangle(frame(p, 2.119, q), frame(u, 2.119, v), frame(x, 2.679, z));
    cloth.triangle(frame(x + (u - x) * .31, 2.623, z + (v - z) * .31),
      frame(x + (p - x) * .31, 2.623, z + (q - z) * .31), frame(x, 2.898, z));
    charcoal.strut(frame(u, 2.112, v), frame(x, 2.693, z), .057);
  }
  cloth.flush();
}

export function courtyard(k: LaneKit) {
  const { box, frame, site, ivory } = k;
  const base = new Members(site.g, exteriorFinish(site.finish('Lane pavement', 0x56575a, .066, .802, .021), 'tarmac'));
  k.slab(base, [[-3.896, -4.198], [-3.896, 22.73], [2.114, 23.47], [22.351, 25.183],
    [31.411, 26.747], [31.454, -3.794]], -.384, .016);
  for (let j = 0; j <= 6; j++) box(ivory, frame, 5.591 + 2.856 * j, .018, 14.481, .081, .016, 5.378);
  box(ivory, frame, 14.155, .016, 11.827, 17.198, .022, .089);
  for (const x of [2.526, 15.814, 23.261]) {
    box(k.charcoal, frame, x, .021, 20.687, .875, .015, .963);
    for (let i = 0; i < 8; i++) box(k.stone, frame, x, .039, 20.284 + i * .116, .841, .019, .063);
  }
  box(k.turf, frame, 18.218, .014, -.819, 22.686, .139, 3.281);
  box(k.turf, frame, 29.553, .019, 21.929, 3.118, .222, 3.993);
  const tree = courtyardTrees(k.site, 'Courtyard shade', 0x475635, .014, .725);
  for (const [i, [x, z]] of trees.entries()) {
    tree([...frame(x, .023, z), i === 4 ? 4.183 : 3.457, 6.381 + .837 * Math.sin(.84 * i),
      2.752, 2.379, i * 1.794, i % 3 ? 2 : 1, 28718 + i]);
  }
  awning(k);
  carRow(k, cars);
  bureauBikes(k, bikes);
  base.flush();
}
