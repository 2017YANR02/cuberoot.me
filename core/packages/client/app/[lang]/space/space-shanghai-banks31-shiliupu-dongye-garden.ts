import { box, shift } from './space-shanghai-bund-bfc-kit';
import { garden } from './space-shanghai-banks31-shiliupu-dongye-court';
import { nameWall } from './space-shanghai-banks31-shiliupu-dongye-gate';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function rails(k: Street, u: number, d: number) {
  const { frame, f } = k;
  for (const s of [-1, 1]) {
    const x = u + s * 2.025;
    for (let j = 0; j < 4; j++) {
      const z = d + j * 1.184;
      frame.strut(f(x, .217, z), f(x, 1.291, z), .043, 6);
    }
    for (const h of [.703, 1.292]) frame.strut(f(x, h, d), f(x, h, d + 3.552), .057, 6);
    frame.strut(f(x, 1.292, d + 3.546), f(x, 1.142, d + 4.647), .057, 6);
    frame.strut(f(x, 1.142, d + 4.647), f(x, foot, d + 4.647), .052, 6);
  }
  k.pavingBlock(f, k.pier, u, .221, d + 4.527, 4.345, .664);
}

function parking(k: Street) {
  // Nine angled nose-in bays along the green strip. The two service
  // drives on the north and south side of the bays stay open.
  const { f, pier, roof, hedge } = k;
  k.pavingBlock(f, roof, 21.609, .182, 9.546, 22.455, 5.034);
  for (let i = 0; i <= 9; i++) {
    const u = 10.539 + i * 2.461;
    box(shift(f, u, 9.43, -.074), pier, 0, .193, 0, .083, .026, 4.609);
    if (!i) continue;
    for (const s of [-1, 1])
      box(f, k.dark, u - 1.071 + s * .63, .292, 11.393, .504, .226, .157);
  }
  k.pavingBlock(f, pier, 21.58, .452, 11.723, 22.471, .631);
  box(f, hedge, 21.58, .651, 11.723, 22.243, .529, .456);
}

function pavement(k: Street) {
  const { f, roof, dark } = k;
  k.island([[-66.854, -10.261], [-69.46, -46.608], [-25.07, -46.493], [4.465, -48.55],
    [38.713, -53.014], [49.404, 10.449], [33.663, 11.768], [33.251, 12.068], [12.153, 13.119],
    [-39.133, 3.885], [-40.674, -5.718]]);
  const axis = shift(f, 44.044, -21.359, Math.atan2(-63.463, -10.691));
  k.pavingBlock(axis, roof, 0, foot + .044, -.168, 64.179, .311);
  for (let i = 0; i < 39; i++) {
    const u = i * 1.634 - 31.12;
    box(axis, roof, u, foot + .004, -2.492, .034, .019, 4.362);
    if (i % 8 === 2) box(axis, dark, u, foot + .023, -.634, .594, .049, .334);
  }
  for (let j = 0; j < 10; j++) {
    const x = 23.746 + j * 1.87;
    box(f, roof, x, foot + .01, -15.445, .038, .022, 30.136);
  }
  for (const [u, d] of [[39.313, -34.671], [41.78, -18.253], [43.702, -4.991], [29.416, -43.498]])
    k.tree(u, d, 2.346, 2.344, 6.285 + .717 * Math.sin(d), u * .764);
  k.lamp(37.538, -44.773, -1.769);
  k.lamp(44.319, -11.709, -1.686);
  k.lamp(-1.041, 5.095, -.563, 3.282);
}

export const dongyeGarden = street('shiliupuDongyeEast', 'shiliupuDongyeGarden', [447024818],
  [-497.7, 3231.65], k => {
    pavement(k);
    parking(k);
    nameWall(k);
    rails(k, -13.96, -1.215);
    rails(k, -43.29, -13.117);
    garden(k);
  }, [-506.1, 3248.4, Math.atan2(-4.1, 22.2)]);
