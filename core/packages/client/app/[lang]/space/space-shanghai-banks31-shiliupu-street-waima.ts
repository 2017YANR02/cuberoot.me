import { counterclockwise, front, planPoint, sides } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// The blue and rose panels are visible behind the long residential wing.
// Keep their surveyed outline, without inferring a sports use or adding lines.
function court(k: Street) {
  const { f, bronze, pier, roof, hedge } = k;
  const blue = k.add(k.finish('Blue yard surface', 0x4b6691, .045, .83, .062));
  const rose = k.add(k.finish('Rose yard surface', 0xc5868e, .047, .84, .067));
  const pad = shift(f, 58.383, -36.975, .121);
  const profile = [[-18.562, 5.817], [-12.875, 8.104], [11.73, 8.104], [17.886, 13.49],
    [21.072, 12.381], [21.056, 2.946], [14.817, -6.773], [11.332, -7.811], [-18.562, -7.811]];
  k.slab(profile.map(([x, z]) => planPoint(pad, x, z)), foot - .016, .047, blue);
  box(pad, rose, -6.714, foot + .031, -2.308, 13.93, .039, 10.156);
  for (const t of [-1, 1]) {
    const barrier = shift(pad, t === -1 ? -19.263 : 16.726, -1.22, t === -1 ? .155 : -.26);
    box(barrier, roof, 0, .299, 0, 1.472, .355, 9.911);
    box(barrier, hedge, 0, .647, 0, 1.137, .515, 9.523);
    for (let j = -2; j <= 2; j++) box(barrier, bronze, -.671, .321, j * 2.01, .167, .394, .203);
  }
  // A round landscaped recess and a partial seat wall fill the eastern court.
  const ring = shift(f, 24.955, -42.163);
  const point = (i: number, r: number, y: number) =>
    ring(r * Math.cos(i * Math.PI / 16), y, r * Math.sin(i * Math.PI / 16));
  for (let j = 0; j < 32; j++) {
    const v = (r: number, y: number) => [point(j, r, y), point(j + 1, r, y)] as const;
    const [x, z] = v(6.447, .182);
    roof.triangle(ring(0, .182), z, x);
    const [a, b] = v(4.911, .418), [c, d] = v(4.911, foot);
    pier.quad(a, b, d, c);
    const [g, h] = v(4.714, .418);
    pier.quad(g, h, b, a);
    pier.quad(g, point(j, 4.714, .307), point(j + 1, 4.714, .307), h);
    hedge.triangle(ring(0, .353), point(j + 1, 4.758, .353), point(j, 4.758, .353));
    if (j < 21) {
      roof.strut(point(j, 6.076, .381), point(j + 1, 6.076, .381), .575, 4, .448);
      bronze.strut(point(j, 6.076, .643), point(j + 1, 6.076, .643), .612, 4, .101);
    }
  }
  k.tree(24.955, -42.163, 2.158, 2.107, 6.349);
}

function wall(k: Street, u: number, d: number, span: number, slope: number) {
  const { roof, pier, bronze, frame, f } = k;
  const face = shift(f, u, d, slope);
  const n = Math.ceil(span / 3.42);
  k.pavingBlock(face, roof, 0, .476, 0, span, .346);
  for (let i = 0; i <= n; i++) {
    const x = (i / n - .5) * span;
    box(face, pier, x, 1.026, 0, .347, 1.726, .42);
    box(face, frame, x, 1.933, 0, .396, .099, .475);
  }
  for (const y of [.618, 1.463, 1.577]) box(face, bronze, 0, y, 0, span, .071, .091);
  for (let j = 0; j < n; j++) for (let i = 1; i < 13; i++) {
    const x = ((j + i / 13) / n - .5) * span;
    box(face, bronze, x, 1.059, 0, .041, 1.172, .048);
  }
}

export const waimaGarden = street('shiliupuWaimaCourt', 'shiliupuWaimaGarden', [505655123, 505655124],
  [133.5, 3381.85], k => {
    const { f, roof, pier, frame, hedge, bronze } = k;
    // Share the entire upper edge with the Baidu Road footway to the north.
    k.island([[4.035, -25.319], [96.651, -25.319], [100.491, -76.284],
      [95.247, -82.559], [2.552, -88.899], [-3.116, -83.741], [-1.488, -47.813]]);
    box(f, roof, 50.343, foot + .006, -25.319, 92.479, .028, .168);
    court(k);
    const border = shift(f, 50.589, -79.91, .069);
    box(border, roof, 0, .261, 0, 86.373, .256, 3.736);
    box(border, hedge, 0, .589, 0, 86.117, .471, 3.476);
    box(border, pier, 0, foot + .011, -4.893, 90.361, .037, .297);
    for (let i = 0; i < 34; i++)
      box(border, roof, (i - 16.5) * 2.519, foot + .009, -3.442, .036, .027, 2.607);
    wall(k, 50.589, -77.741, 86.24, .069);
    // Keep the short building's front step accessible from Waima Road.
    const slope = Math.PI * .49;
    for (const s of [-1, 1]) {
      wall(k, 2.16 + s * 6.449 * Math.cos(slope), -64.374 + s * 6.449 * Math.sin(slope), 8.237, slope);
      const gate = shift(f, 2.16 + s * 2.331 * Math.cos(slope), -64.374 + s * 2.331 * Math.sin(slope), slope);
      box(gate, bronze, 0, 2.028, 0, .333, .112, .343);
      box(gate, k.warm, 0, 2.173, 0, .213, .181, .207);
      box(gate, roof, 0, 2.283, 0, .338, .082, .354);
    }
    wall(k, 91.389, -53.861, 42.274, Math.PI * .518);
    for (const [u, d, h] of [[12.41, -82.512, 8.491], [22.738, -81.825, 9.86], [36.173, -80.931, 8.48],
      [49.266, -79.862, 8.973], [64.961, -78.787, 8.351], [74.312, -78.288, 9.81],
      [86.81, -77.171, 7.973], [91.828, -32.579, 9.143], [89.216, -56.434, 8.963],
      [8.711, -51.514, 7.654], [17.734, -50.542, 8.472], [26.349, -27.657, 7.782]]) {
      k.tree(u, d, 3.643, 3.351, h, .07);
    }
    for (const u of [32.237, 86.719]) k.lamp(u, -50.737, -1.364, 4.279);
    for (const id of [505655123, 505655124]) {
      // Match the exterior side order and centred doors of south-court.
      const plan = counterclockwise(k.outline(id));
      const index = id === 505655123 ? 3 : 0;
      const face = front(plan[index], plan[(index + 1) % plan.length]);
      box(face, pier, 0, .201, 2.279, 3.881, .16, .764);
      for (const s of [-1, 1]) {
        box(face, frame, s * .142, 1.423, .143, .045, .486, .053);
        box(face, frame, s * 1.545, .531, 2.013, .338, .581, .351);
      }
      sides(plan, (a, b, i, w) => {
        const side = front(a, b);
        if (i === index) {
          const span = w / 2 - 1.237;
          for (const s of [-1, 1]) box(side, roof, s * (w - span) / 2, .404, .074, span, .519, .253);
        } else {
          box(side, roof, 0, .404, .074, w, .519, .253);
          box(side, frame, 0, .701, .103, w, .104, .311);
        }
      });
    }
  });
