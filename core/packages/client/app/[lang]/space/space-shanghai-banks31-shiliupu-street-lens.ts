import { front, length, type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function storefront(k: Street, face: Face, span: number, doorway: boolean) {
  const { dark, bronze, frame, plant, roof, pier } = k;
  const count = span > 24 ? 8 : 4;
  const pitch = span / count;
  const entry = doorway ? count / 2 : -1;
  k.plinth(face, span, .501, .311);
  // Wrap the corner in the same reveal as the adjacent bay. Carry the
  // stone curb below the glazing, right down to the bed of the sidewalk.
  const edge = shift(face, -span / 2, 0, Math.PI / 4);
  k.pavingBlock(edge, roof, 0, .528, .216, .789, .364);
  box(edge, bronze, 0, 6.15, .292, .51, 11.357, .211);
  box(edge, frame, 0, 6.154, .402, .079, 11.363, .043);
  for (const y of [.541, 4.153, 7.943, 11.877])
    box(edge, bronze, 0, y, .325, .695, .177, .298);
  box(face, roof, 0, 11.939, .152, span + .325, .172, .446);
  box(face, bronze, 0, 11.868, .277, span + .389, .091, .357);
  for (const y of [4.064, 7.851]) {
    box(face, dark, 0, y - .156, .287, span + .469, .118, .209);
    box(face, frame, 0, y + .206, .269, span + .448, .126, .323);
    box(face, bronze, 0, y + .093, .37, span + .504, .187, .206);
  }
  for (let i = 0; i < count; i++) {
    const u = (i + .5 - count / 2) * pitch;
    const x = u - pitch / 2;
    box(face, bronze, x, 6.127, .278, .267, 11.206, .229);
    box(face, frame, x, 6.127, .417, .073, 11.193, .092);
    for (let j = 0; j < 3; j++) {
      if (i === entry && !j) continue;
      const lo = [.896, 4.276, 8.012][j], hi = [3.923, 7.702, 11.711][j];
      const y = (hi + lo) / 2;
      for (const dx of [-1, 0, 1])
        cap(face, dark, u + dx * pitch / 4, y, .121, dx ? .064 : .128, hi - lo, .209);
      box(face, frame, u, y + .723, .129, pitch - .32, .087, .234);
      if (j) {
        const depth = i % 2 === j % 2 ? .407 : .262;
        for (let r = 0; r < 3; r++)
          box(face, bronze, u, y + .908 + r * .197, depth, pitch - .512, .068, depth * 1.351);
        for (const s of [-1, 1])
          cap(face, frame, u + s * (pitch / 2 - .314), y + 1.048, depth / 2, .068, .617, depth + .138);
      } else {
        sheet(plant, face, .67, .873, x + .296, x + pitch - .296, .254);
        box(face, pier, u, .931, .235, pitch - .437, .116, .515);
      }
    }
  }
  if (doorway) {
    const x = pitch / 2;
    for (const s of [-1, 1]) {
      box(face, frame, x + 2.076 * s, 1.981, .445, .183, 3.281, .76);
      box(face, k.warm, x + 2.076 * s, 2.385, .837, .07, 1.55, .068);
    }
    for (let i = 0; i < 3; i++)
      box(face, pier, x, .449 - i * .103, 1.101 + i * .177, 4.796 + i * .379, .207, 2.324 + i * .352);
  }
}

function northernWalk(k: Street) {
  const { f, hedge, roof, frame, pier, bronze, dark, warm } = k;
  k.island([[6.369, 5.152], [8.382, 3.244], [90.861, 3.244], [94.667, 6.729],
    [94.364, 34.212], [98.695, 75.274], [22.973, 75.274], [10.583, 29.085]]);
  k.walk(8.628, 90.463, 3.399, 3.1, 1);
  const verge = shift(f, 42.502, 6.664);
  for (const j of [-1, 0, 1]) {
    const x = j * 1.517;
    box(verge, dark, x, .222, -.585, .319, .175, .317);
    frame.strut(verge(x, .284, -.581), verge(x, 1.211, -.581), .173, 8);
    bronze.strut(verge(x, .913, -.581), verge(x, 1.037, -.581), .211, 8);
  }
  for (const u of [13.761, 45.672, 78.368, 86.846])
    k.tree(u, u < 20 ? 12.836 : 10.688, 3.917, 3.678, u > 70 ? 9.973 : 7.828);
  for (const [u, d] of [[14.142, 27.761], [32.723, 55.24], [73.287, 71.397], [93.43, 41.833]])
    k.tree(u, d, 4.786, 4.614, u < 18 ? 7.129 : 8.921, -.231);
  // A clear central passage faces the court across the street. Low
  // planters on both sides frame the edges of the drop-off bay.
  for (const s of [-1, 1]) {
    const u = 62.945 + s * 8.174;
    box(f, pier, u, .362, 6.383, 5.348, .466, 1.559);
    box(f, hedge, u, .647, 6.383, 5.084, .288, 1.328);
    box(f, roof, u, .334, 8.544, 4.989, .416, .699);
    for (let j = 0; j < 4; j++) box(f, bronze, u, .579, 8.297 + j * .157, 5.064, .097, .137);
    box(f, warm, u, .509, 8.912, 4.561, .057, .046);
  }
  k.lamp(29.18, 4.016, Math.PI * 1.515);
  k.lamp(87.494, 5.318, Math.PI);
  const ramp = shift(f, 62.613, 12.7);
  box(ramp, roof, 0, foot + .005, 0, 22.945, .043, 5.113);
  for (let j = -2; j <= 2; j++)
    box(ramp, pier, j * 4.366, foot + .027, 0, .132, .036, 4.69);
}

export const lensStreet = street('shiliupuLens', 'shiliupuLensStreet', [505655121, 858839000],
  [69.55, 3298.55], k => {
    northernWalk(k);
    const plan = k.outline(858839000);
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % plan.length];
      storefront(k, front(a, b), length(a, b), i === 3);
    });
    const f = front(plan[0], plan[1]), width = length(plan[0], plan[1]);
    for (const s of [-1, 1]) {
      const x = (width / 2 - .207) * s;
      box(f, k.bronze, x, 2.293, .497, .391, 3.594, .406);
      box(f, k.warm, x, 2.633, .724, .071, 1.834, .073);
    }
  });
