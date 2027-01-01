import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import type { OfficeKit } from './space-shanghai-banks31-laobaidu-zhang-office-kit';
import { zhangOffice } from './space-shanghai-banks31-laobaidu-zhang-office-plan';
import { front, length, planPoint } from './space-shanghai-block';

const { grove, runs, gallery, beds } = zhangOffice;
export function officeCourt(k: OfficeKit) {
  const { site, frame, box, stone, paving, coping, lead, lamp } = k;
  const tree = courtyardTrees(site, 'Quayside planes', 0x4c5d39, .019, .787);
  // The quay turns away from the house toward Puming Road.
  const apron = [[-10.986, 4.512], [-10.986, -7.328], [-4.985, -7.328], [-4.985, -13.792],
    [11.556, -13.792], [11.556, 2.238], [14.678, 2.238], [14.678, 17.468]];
  site.g.extrude({ points: apron.map(([x, z]) => planPoint(frame, x, z)) }, -.368, .398, paving.material);
  box(stone, frame, 0, .028, 4.98, 2 * gallery.wing + .192, .04, .718);
  for (const [i, [[a, b], [c, d]]] of beds.entries()) {
    const x = (a + c) / 2, z = (b + d) / 2;
    box(k.wall, frame, x, .021, z, c - a - .084, .458, d - b - .088);
    box(stone, frame, x, .445, z, c - a, .117, d - b);
    box(k.wood, frame, x, .551, z, c - a - .341, .047, d - b - .348);
    for (let j = -2; j <= 2; j++) {
      const q = j + 3 + 6 * i;
      const u = i === 0 ? .966 * j : 0, v = i === 0 ? .232 * Math.sin(2.538 * j) : .843 * j;
      tree([...frame(x + u, .588, z + v), .167, .813 + .321 * Math.cos(q * 4.798),
        .756, .552, .822 * q, 1, 23218 + q]);
    }
  }
  box(paving, frame, -3.882, -.378, -9.88, 2.716, .42, 5.794);
  for (let i = 0; i < 7; i++) box(stone, frame, -3.882, .041, -7.638 - i * .796, 2.64, .019, .752);
  for (const [i, [a, b]] of runs.entries()) {
    const f = front(planPoint(frame, ...a), planPoint(frame, ...b)), w = length(a, b), n = Math.ceil(w / 2.313);
    box(paving, f, 0, .019, 0, w, .247, .373);
    for (const y of [.353, .84, 1.087]) box(lead, f, 0, y, 0, w, .059, .064);
    const bars = Math.ceil(w / .153);
    for (let j = 0; j < bars; j++) {
      const x = w * ((j + .5) / bars - .5);
      box(lead, f, x, .241, 0, .032, .858, .032);
      if (j % 3 === 1) {
        lead.strut(f(x - .077, .945), f(x, 1.03), .026);
        lead.strut(f(x + .077, .945), f(x, 1.03), .026);
      }
    }
    for (let j = i === 2 ? 1 : 0; j <= n; j++) {
      const x = w * (j / n - .5);
      box(coping, f, x, .173, 0, .173, 1.018, .162);
      box(stone, f, x, 1.167, 0, .243, .081, .221);
      if (j === 0 || j === n) {
        box(lamp, f, x, 1.233, 0, .14, .167, .143);
        box(lead, f, x, 1.393, 0, .19, .065, .18);
      }
    }
  }
  for (const [i, [x, z]] of grove.entries()) {
    box(paving, frame, x, -.363, z, 1.171, .422, 1.148);
    tree([...frame(x, .046, z), 4.337 + .522 * Math.sin(i), 5.9 + 1.261 * Math.cos(2.943 * i),
      3.388, 2.311, 1.109 * i, 2, 22661 + i]);
  }
}
