import { type Plan, type Point } from './space-shanghai-block';
import { arc, arch, bays, oval, piers, range, rect, wings, type House } from './space-bund-yangtze-kit';

function curl({ carve, m }: House, x: number, y: number, z: number, size: number, s: number) {
  carve(range(16).map(i => {
    const t = i * .546 - .678, r = size * (1 - i * .058);
    return [x + r * s * Math.sin(t), y + r * Math.cos(t)];
  }), z, size * .416, size * .482, m.high);
}

// A garland follows the support line, with each small pair of leaves placed
// along its tangent. The keystone swags and the four capitals hang differently.
function garland({ carve, m }: House, path: Plan, z: number, size: number) {
  carve(path, z - .021, size * 1.23, size * .86, m.trim);
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i], dx = path[i - 1][0] - x, dy = path[i - 1][1] - y;
    const angle = Math.atan2(dy, dx);
    for (const s of wings) {
      const a = 1.45 * size * Math.cos(angle + s * .586), b = 1.45 * size * Math.sin(angle + s * .586);
      carve([[x, y], [x + .75 * a - s * .233 * b, y + .75 * b + s * .233 * a],
        [x + a, y + b]], z + .008, size * 1.049, size * .949, i % 3 ? m.trim : m.high, true);
    }
  }
}

function cartouche(h: House) {
  const { f, m, box, carve, slab } = h;
  const shoulder: Plan = [[0, 11.034], [.386, 10.964], [.467, 10.579], [.364, 10.031], [0, 9.872],
    [-.364, 10.031], [-.467, 10.579], [-.386, 10.964]];
  const field: Plan = [[-1.466, 10.352], ...arc(0, 9.451, 1.994, .826, 20), [1.466, 10.352],
    [1.104, 10.364], [.983, 9.972], [.679, 9.873], [0, 10.271], [-.679, 9.873], [-.983, 9.972], [-1.104, 10.364]];
  slab(f, field, -.043, .147, m.stone);
  slab(f, shoulder, .191, .408, m.trim);
  slab(f, oval(0, 10.462, .331, .399, 24), .391, .426, m.stone);
  carve(arc(0, 10.394, .366, 2.624, 22), .403, .062, .04, m.high);
  for (const s of wings) {
    const relief: Plan = [[.331, 10.741], [.584, 10.763], [.729, 10.718], [.928, 10.811],
      [1.148, 10.614], [1.101, 10.281], [.947, 10.176], [1.133, 9.972],
      [.908, 9.859], [.68, 9.824], [.491, 10.084], [.341, 10.243]];
    slab(f, relief.map(([a, b]) => [a * s, b]), .053, .252, m.trim);
    curl(h, .733 * s, 10.302, .318, .244, -s);
    curl(h, .53 * s, 10.875, .147, .15, s);
    for (const k of range(4)) {
      const y = 10.221 + k * .171;
      carve([[s * .413, y], [s * .727, y + .039], [s * (1.093 - k * .027), y - .156]],
        .213 + k * .009, .202, .126, m.trim, true);
    }
    garland(h, range(10).map(i => [s * (.489 + i * .083), 10.047 - .287 * Math.sin(i * Math.PI / 9)]), .239, .128);
    garland(h, range(8).map(i => [s * (1.233 + .036 * Math.sin(.8 * i)), 10.383 - i * .205]), .062, .161);
    curl(h, .395 * s, 11.383, .417, .164, s);
  }
  // The moulded band rises over this one arch to meet the raised sill
  // of the middle window on the third floor.
  const hood = (dy: number) => arc(0, 9.451 + dy, 1.987, .823, 20);
  for (const [a, b, d, mat] of [
    [0, .089, .446, m.trim], [.089, .343, .379, m.stone], [.343, .426, .459, m.high],
  ] as const) slab(f, [...hood(a), ...hood(b).reverse()], .036, d, mat);
  box(f, 0, 11.501, .387, .492, 1.076, .3, m.trim);
  box(f, 0, 11.525, .538, .329, .71, .067, m.stone);
  for (const y of [10.981, 11.078, 11.906, 12.003]) box(f, 0, y, .419, .551, .063, .325, m.high);
}

function fanlight(h: House, x: number) {
  const { f, m, box, slab, rod } = h;
  const spring = 8.332, r = .792;
  // bund26Hall supplies clear arched lights behind these radial bars.
  slab(f, [...arc(x, spring, r), ...arc(x, spring, r - .05).reverse()], -.303, -.214, m.frame);
  slab(f, [...arc(x, spring, .421, Math.PI / 2, 12), ...arc(x, spring, .396, Math.PI / 2, 12).reverse()],
    -.301, -.213, m.frame);
  for (const u of [-1, 0, 1]) {
    const a = Math.PI * u / 4;
    rod(f, [x, spring, -.218], [x + Math.sin(a) * .759, spring + Math.cos(a) * .759, -.218], .028, m.frame, .025);
  }
  for (const k of range(4)) {
    box(f, x + (k - 1.5) * .507, 6.987, -.258, .047, 2.709, .142, m.frame);
    box(f, x, spring - k * .862, -.25, 1.581, .045, .096, m.frame);
  }

  // Radial joints terminate on horizontal courses. The five longer keys
  // rise through the spandrel to the soffit above the second-storey arches.
  const outer: Plan = [[-1.245, 0], [-1.245, .445], [-1.245, .879], [-1.245, 1.307], [-1.245, 1.739],
    [-.226, 1.739], [.226, 1.739], [1.245, 1.739], [1.245, 1.307], [1.245, .879], [1.245, .445], [1.245, 0]];
  for (const j of range(11)) {
    const [a, b] = outer[j], [c, d] = outer[j + 1];
    const lo = Math.atan2(a, b) + .011, hi = Math.atan2(c, d) - .011;
    const path: Plan = range(4).map(k => {
      const t = lo + k * (hi - lo) / 3;
      return [x + r * Math.sin(t), spring + r * Math.cos(t)];
    });
    const key = j === 5;
    const end = (u: number, v: number): Point => [x + u, spring + v + (key && x ? .422 : 0)];
    path.push(end(c + .019 * (a - c), d + .027 * (b - d)), end(a + .019 * (c - a), b + .027 * (d - b)));
    slab(f, path, key ? -.179 : -.154, key ? .238 : .064 + .007 * (j % 2), key ? m.high : m.stone);
    if (!key) {
      const archEdge = (radius: number): Plan => range(4).map(k => {
        const t = lo + .007 + k * (hi - lo - .014) / 3;
        return [x + radius * Math.sin(t), spring + radius * Math.cos(t)];
      });
      slab(f, [...archEdge(.804), ...archEdge(.994).reverse()], -.027, .122, m.trim);
    }
  }
  for (const s of wings) box(f, x + s * .74, 10.269, -.041, .989, .368, .205, m.stone);
}

function balustrade(h: House) {
  const { f, m, box, rod, slab } = h;
  const posts = [-8.635, -6.28, -3.776, -1.244, 1.244, 3.776, 6.28, 8.635];
  for (const [i, a] of posts.entries()) {
    const d = Math.abs(a) > 3.77 ? .968 : .696;
    box(f, a, 6.209, d, .084, 1.033, .094, m.iron);
    box(f, a, 6.745, d, .147, .071, .154, m.frame);
    if (i === posts.length - 1) break;
    const b = posts[i + 1], z = i < 2 || i > 4 ? .968 : .696;
    const n = Math.round((b - a) / .136);
    for (const y of [5.781, 5.914, 6.518, 6.669]) box(f, (a + b) / 2, y, z, b - a,
      y === 6.669 ? .052 : .023, y === 6.669 ? .077 : .041, m.iron);
    for (const k of range(n - 1)) {
      const x = a + (k + 1) * (b - a) / n;
      box(f, x, 6.192, z, .024, .939, .027, m.iron);
      if (k % 2 === 0) box(f, x, 6.578, z + .014, .058, .054, .053, m.frame);
    }
  }
  for (const s of wings) {
    for (const y of [5.781, 6.518, 6.669]) {
      rod(f, [8.635 * s, y, .968], [8.635 * s, y, .132], .039, m.iron);
      rod(f, [3.776 * s, y, .968], [3.776 * s, y, .696], .041, m.iron);
    }
    for (const k of range(5)) box(f, 8.635 * s, 6.192, .795 - k * .146, .024, .939, .026, m.iron);
    // Two round projectors on metal yokes rise above the centre rail.
    const u = s * .954;
    box(f, u, 5.736, .452, .431, .108, .393, m.frame);
    box(f, u, 6.324, .409, .094, 1.147, .106, m.iron);
    box(f, u, 6.863, .415, .576, .077, .116, m.lead);
    for (const a of wings) box(f, u + .257 * a, 7.013, .402, .061, .366, .106, m.lead);
    slab(f, oval(u, 7.152, .239), .211, .54, m.lead);
    slab(f, oval(u, 7.152, .209), .531, .568, m.iron);
    slab(f, oval(u, 7.152, .166), .557, .576, m.panes[1]);
    slab(f, oval(u, 7.152, .059, .059, 10), .565, .587, m.light);
  }
}

export function rusticatedStorey(h: House) {
  const { f, m, half, slab, box } = h;
  slab(f, rect(0, half * 2 - .051, 5.621, 10.756), -.438, -.089, m.joint, bays.map(x => arch(x, 5.663, 8.332, .823)));
  for (const x of bays) fanlight(h, x);
  for (const i of range(bays.length + 1)) {
    const p = bays[i - 1], q = bays[i];
    for (const j of range(11)) {
      const offset = j < 6 ? .793 : 1.246;
      const a = i ? p + offset : -half, b = i < 5 ? q - offset : half;
      if (b - a < .022) continue;
      box(f, (a + b) / 2, 8.332 + (j - 5.5) * .437, -.052, b - a, .416, .247, m.stone,
        i === 2 || i === 3 ? [5.878, -.784, .97] : undefined);
    }
  }
  for (const x of piers) {
    for (const i of range(11)) box(f, x, 8.332 + (i - 5.5) * .437, .035,
      1.207, .412, .274, m.stone, [5.89, -.769, 1.07]);
    box(f, x, 9.684, .185, .926, .972, .108, m.stone);
    box(f, x, 9.724, .248, .641, 1.219, .089, m.trim);
    for (const s of wings) {
      box(f, x + .421 * s, 9.737, .25, .09, 1.039, .139, m.high);
      box(f, x, 9.746 + s * .472, .278, .879, .072, .139, m.high);
      curl(h, x + .201 * s, 10.213, .293, .12, s);
    }
    box(f, x, 10.327, .306, .242, .262, .121, m.trim);
  }
  for (const s of wings) {
    const reach = half - 1.449;
    for (const [y, height, d, mat] of [
      [10.41, .08, .255, m.joint], [10.494, .088, .334, m.trim],
      [10.656, .236, .306, m.stone], [10.82, .092, .417, m.high],
    ] as const) box(f, s * (1.449 + reach / 2), y, (d - .441) / 2, reach + .044, height, d + .441, mat);
    for (const x of [4.14, 8.52]) {
      box(f, s * x, 10.692, .255, 1.697, .335, .483, m.trim);
      box(f, s * x, 10.872, .29, 1.819, .091, .557, m.high);
      box(f, s * x, 10.982, .393, .625, .102, .188, m.iron);
      box(f, s * x, 11.038, .361, .549, .014, .098, m.light);
    }
  }
  cartouche(h);
  balustrade(h);
}

function festoon(h: House, x: number, y: number, z: number, w: number, height: number) {
  garland(h, range(15).map(i => {
    const t = i * Math.PI / 14;
    return [x - w * Math.cos(t), y - height * Math.sin(t)];
  }), z, .116);
}

export function capital(h: House, x: number) {
  const { f, m, box, slab, carve } = h;
  // Each of the four giant pilasters has a recessed tablet, tied wreath,
  // stepped lower pendant and little folded ribbons at the neck.
  const cut: Plan = [[-.136, 20.877], [-.136, 20.988], [-.278, 20.988], [-.278, 21.186],
    [-.41, 21.186], [-.41, 21.848], [-.206, 22.024], [.206, 22.024],
    [.41, 21.848], [.41, 21.186], [.278, 21.186], [.278, 20.988], [.136, 20.988], [.136, 20.877]];
  slab(f, cut.map(([u, y]) => [u + x, y]), .196, .307, m.trim);
  for (const s of wings) {
    curl(h, x + .289 * s, 21.826, .298, .177, s);
    carve([[x + .031 * s, 22.166], [x + .172 * s, 21.836], [x + .071 * s, 21.44],
      [x + .153 * s, 21.257]], .303, .19, .097, m.trim, true);
    curl(h, x + .363 * s, 23.227, .332, .112, -s);
  }
  box(f, x, 22.869, .269, .544, 1.235, .158, m.trim);
  box(f, x, 22.907, .343, .262, .573, .09, m.stone);
  box(f, x, 22.876, .392, .062, .186, .029, m.joint);
  for (const y of [22.57, 23.345, 23.423]) box(f, x, y, .367, .443, .055, .139, m.high);
  festoon(h, x, 23.218, .244, .441, .991);
}

export function atticSpandrels(h: House) {
  const { f, m, box } = h;
  for (const s of wings) {
    const x = 6.28 * s;
    for (const u of wings) {
      festoon(h, x + u * .512, 23.411, .009, .419, .204);
      garland(h, range(9).map(i => [x + u * 1.036, 23.447 - i * .135]), -.004, .145);
    }
    const a = s * 1.245;
    festoon(h, a, 23.357, .013, .283, .809);
    box(f, a, 22.906, .123, .127, .962, .194, m.trim);
    for (const y of [22.392, 22.793, 23.257]) box(f, a, y, .171, .237, .123, .242, m.high);
  }
}
