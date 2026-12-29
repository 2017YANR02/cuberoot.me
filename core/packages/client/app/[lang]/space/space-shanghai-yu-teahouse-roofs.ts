import { offset, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';

const signs = [-1, 1];
type Hip = { outer: P; inner: P; kick: number };

// The three joined pavilions have different numbers of hip rafters. Their
// lower eaves return into one another rather than crossing a second roof.
// A pair of hips bounds a sloping field of half-round tiles. Courses end at
// each hip, so the barrels parallel the pitch instead of fanning to a point.
function field(k: YuKit, f: YFrame, left: Hip, right: Hip, y: number, rise: number, main: boolean) {
  const skirt = rise < 1;
  const edge = (p: Hip, t: number): P => [p.outer[0] + (p.inner[0] - p.outer[0]) * t,
    p.outer[1] + (p.inner[1] - p.outer[1]) * t];
  const span = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const w = span(left.outer, right.outer);
  const count = 2 * Math.max(2, Math.round(w / (main ? .431 : .49)));
  const dx = (right.outer[0] - left.outer[0]) / w, dz = (right.outer[1] - left.outer[1]) / w;
  const pitch = w / count;
  const point = (u: number, t: number, dy: number, out = 0) => {
    const a = edge(left, t), b = edge(right, t);
    const kick = (left.kick * (1 - u) ** 6 + right.kick * u ** 6) * (1 - t) ** 3;
    const h = y + rise * (skirt ? .52 * t + .48 * t * t : t * t * (.75 + .25 * t)) + kick;
    return f(a[0] + (b[0] - a[0]) * u - dz * out, h + dy, a[1] + (b[1] - a[1]) * u + dx * out);
  };
  function course(t: number) {
    const width = span(edge(left, t), edge(right, t));
    if (width < .001) return [point(.5, t, 0)];
    // Inside corners of the low skirt widen towards the wall.
    const n = skirt ? count : 2 * Math.max(1, Math.round(width / pitch / 2));
    const row: V[] = [point(0, t, 0)];
    for (let j = 1; j < n * 2; j++) {
      const u = skirt ? j / (2 * n) : .5 + (j - n) * Math.min(pitch / width, 1 / n) / 2;
      row.push(point(u, t, j % 2 ? (skirt ? .059 * (1 - .73 * t) : .076) : 0));
    }
    row.push(point(1, t, 0));
    return row;
  }
  let from = course(0);
  for (const t of skirt ? [.29, .63, 1] : [.105, .234, .388, .544, .683, .793, .882, .955, 1]) {
    const to = course(t), n = to.length - 1, trim = (from.length - to.length) / 2;
    for (let i = 0; i < trim; i++) {
      const j = from.length - 1 - i;
      k.tri('tile', from[i], from[i + 1], to[0]);
      k.tri('tile', from[j - 1], from[j], to[n]);
    }
    for (let j = 0; j < n; j++) {
      k.quad('tile', from[j + trim], from[j + 1 + trim], to[j + 1], to[j]);
    }
    from = to;
  }
  for (let j = 0; j < count; j++) {
    const a = j / count, b = (j + 1) / count, m = (a + b) / 2;
    const tip = point(m, 0, -.027, .051);
    k.tri('tileEdge', point(a, 0, 0), point(m, 0, skirt ? .059 : .076), tip);
    k.tri('tile', point(m, 0, skirt ? .059 : .076), point(b, 0, 0), tip);
    k.tri('tileLight', point(a, 0, 0), tip, point(a, 0, -.094));
    k.tri('tileEdge', tip, point(b, 0, 0), point(b, 0, -.094));
    k.tri('tile', point(a, 0, -.094), tip, point(b, 0, -.094));
    // Round end tiles and alternating pointed water drips on the north face.
    if (main && dx < -.9) {
      const disk = (i: number, z: number) => point(m + .059 * Math.cos(i * Math.PI / 4) / w,
        0, .008 + .059 * Math.sin(i * Math.PI / 4), z);
      for (let i = 0; i < 8; i++) {
        k.tri('tileEdge', disk(i, .058), disk(i + 1, .058), point(m, 0, .008, .068));
        k.quad('tile', disk(i, .058), disk(i, -.026), disk(i + 1, -.026), disk(i + 1, .058));
      }
      if (j) for (const s of signs) k.tri(s > 0 ? 'tileLight' : 'tileEdge',
        point(a + s * .4 / count, 0, -.043, .023), point(a, 0, -.147, .025), point(a, 0, -.047, 0));
    }
    const soffit = skirt ? 1 : main ? .277 : .318;
    k.quad('light', point(a, 0, -.094), point(b, 0, -.094), point(b, 0, -.157), point(a, 0, -.157));
    k.quad('wood', point(a, 0, -.157), point(b, 0, -.157), point(b, 0, -.205), point(a, 0, -.205));
    k.quad('amber', point(a, 0, -.205), point(b, 0, -.205), point(b, .075 * soffit, -.203), point(a, .075 * soffit, -.203));
    k.quad('wood', point(a, .075 * soffit, -.203), point(b, .075 * soffit, -.203), point(b, soffit, -.179), point(a, soffit, -.179));
    k.beam('cedar', point(m, 0, -.218), point(m, soffit, -.187), .069, 4, .061);
    if (skirt) k.quad('amber', point(a, 1, .016, .053), point(b, 1, .016, .053), point(b, 1, .062), point(a, 1, .062));
    if (skirt) k.quad('tile', point(a, 1, -.179), point(b, 1, -.179), point(b, 1, .008), point(a, 1, .008));
  }
}

// Model the hollow grey ridge with an inset band on either face, raised
// coping, a sharply rising finial and the small crouching clay animals.
function ridge(k: YuKit, f: YFrame, hip: Hip, y: number, rise: number, main: boolean) {
  if (!hip.kick) return;
  const skirt = rise < 1;
  const [x, z] = hip.outer, [a, b] = hip.inner;
  const len = Math.hypot(x - a, z - b);
  const u = (x - a) / len, v = (z - b) / len;
  const wide = main && !skirt ? .118 : .087, h = skirt ? .174 : main ? .34 : .245;
  const knots = skirt ? [0, .19, .39, .67, 1] : [0, .062, .145, .25, .32, .428, .56, .681, .764, .867, .942, 1];
  const section = (t: number, extra = 0, curl = 0, narrow = 1) => {
    const height = y + rise * (skirt ? .52 * t + .48 * t * t : t * t * (.75 + .25 * t)) + hip.kick * (1 - t) ** 3;
    return (s: number, dh: number) => f(x + (a - x) * t + extra * u - s * wide * narrow * v,
      height + curl + dh * h * narrow, z + (b - z) * t + extra * v + s * wide * narrow * u);
  };
  const tip = main && !skirt ? .568 : skirt ? .264 : .331;
  const path = [section(0, .222, tip, .24), section(0, .16, tip * .558, .61),
    section(0, .081, tip * .191, .854), ...knots.map(t => section(t))];
  const last = path[path.length - 1];
  for (const p of [path[0], last]) k.quad('tileEdge', p(-1, -.3), p(1, -.3), p(1, .9), p(-1, .9));
  for (let j = 1; j < path.length; j++) {
    const p = path[j - 1], q = path[j];
    const panel = main && !skirt && (j === 7 || j === 11);
    k.quad('tile', p(-1, -.3), p(1, -.3), q(1, -.3), q(-1, -.3));
    k.quad('tileLight', p(-1, .9), p(1, .9), q(1, .9), q(-1, .9));
    k.beam('light', p(0, .943), q(0, .943), main ? .073 : .052);
    for (const s of signs) {
      k.quad('tileEdge', p(s, -.3), p(s, .117), q(s, .117), q(s, -.3));
      k.quad(panel ? 'shadow' : 'tileEdge', p(s, .117), p(s, .77), q(s, .77), q(s, .117));
      k.quad('amber', p(s, .77), p(s, .9), q(s, .9), q(s, .77));
      if (panel) {
        for (let i = 0; i < 3; i++) {
          const t = knots[j - 4] + (knots[j - 3] - knots[j - 4]) * (i + .5) / 3;
          k.ball('lime', section(t)(s, .439), [.058, .088, .052], 6, 3);
        }
      }
    }
  }
  k.beam('tileEdge', path[0](0, .65), path[1](0, .64), .066, 6);
  k.ball('tileLight', path[0](0, .658), [.046, .06, .046], 6, 3);
  if (!skirt) {
    const at = section(main ? .079 : .116);
    const p = at(0, 1.01);
    k.ball('tileLight', p, [.091, .111, .091], 6, 4);
    const head: V = [p[0] + u * .077, p[1] + .124, p[2] + v * .077];
    k.ball('tileEdge', head, [.06, .079, .06], 6, 3);
    k.beam('tileLight', head, [head[0] + u * .081, head[1] + .041, head[2] + v * .081], .051, 5);
  }
}

function finial(k: YuKit, f: YFrame, y: number, main: boolean) {
  const scale = main ? 1 : .659;
  const p = offset(f, 0, y, 0);
  k.post('tileEdge', p(0, -.072, 0), main ? .285 : .332, .303, 8, .208);
  k.post('tileLight', p(0, .225, 0), .242, .077, 8, .213);
  k.post('amber', p(0, .286, 0), .201, .041, 10);
  const at = (h: number) => p(0, .32 + scale * h, 0);
  for (const [h, r, b] of [[.165, .2, .186], [.539, .215, .231], [.846, .139, .136]]) {
    k.ball('gold', at(h), [r * scale, b * scale, r * scale], 12, 6);
    k.post('light', at(h - b * .83), r * scale * .735, scale * .049, 12, r * scale * .82);
  }
  k.post('gold', at(.326), .124 * scale, .503 * scale, 10, .101 * scale);
  k.post('gold', at(.934), .091 * scale, .422 * scale, 10, .019 * scale);
  if (main) for (let i = 0; i < 10; i++) {
    const turn = offset(p, 0, .32, 0, Math.PI * i / 5);
    k.line('gold', [turn(0, .386, .117), turn(-.046, .476, .225), turn(0, .621, .249),
      turn(.046, .476, .225), turn(0, .386, .117)], .043, 5);
    k.ball('amber', turn(0, .49, .214), [.039, .057, .039], 6, 3);
  }
}

function upperRoof(k: YuKit, f: YFrame, main: boolean) {
  const n = main ? 4 : 8, r = main ? 4.664 : 3.173;
  const y = main ? 6.213 : 6.092, rise = main ? 3.476 : 2.088;
  const hips: Hip[] = Array.from({ length: n }, (_, i) => {
    const t = Math.PI * (1 - 2 * i) / n;
    return { outer: [Math.cos(t) * r / Math.cos(Math.PI / n), Math.sin(t) * r / Math.cos(Math.PI / n)],
      inner: [0, 0], kick: main ? .555 : .404 };
  });
  for (let i = 0; i < n; i++) {
    const a = hips[i], b = hips[(i + 1) % n];
    field(k, f, a, b, y, rise, main);
    ridge(k, f, a, y, rise, main);
    const p = (h: Hip, t: number, height: number) => f(h.outer[0] * t, height, h.outer[1] * t);
    const inset = main ? .723 : .682;
    // The timber soffit follows the concave pitches. A straight rafter from
    // the perimeter to the tip would break through the curved barrel tiles.
    const level = (t: number) => y + rise * (1 - t) ** 2 * (1 - .25 * t) - .179;
    let previous = inset;
    for (const t of [.579, .407, .229, .101, 0]) {
      const h = level(t);
      if (t) k.quad('wood', p(a, previous, level(previous)), p(b, previous, level(previous)), p(b, t, h), p(a, t, h));
      else k.tri('wood', p(a, previous, level(previous)), p(b, previous, level(previous)), f(0, h, 0));
      k.beam('ebony', p(a, previous, level(previous) - .034), p(a, t, h - .034), .124);
      if (t === .579 || t === .229) k.beam(t > .4 ? 'ebony' : 'cedar', p(a, t, h - .064), p(b, t, h - .064), .111, 4, .145);
      previous = t;
    }
  }
  finial(k, f, y + rise, main);
}

function apron(k: YuKit, f: YFrame) {
  const path: Hip[] = [
    { outer: [4.43, -4.76], inner: [3.44, -3.77], kick: .395 },
    { outer: [4.43, -3.22], inner: [3.44, -2.25], kick: 0 },
    { outer: [5.724, -3.22], inner: [5.32, -2.25], kick: .336 },
    { outer: [7.61, -1.334], inner: [6.64, -.93], kick: .336 },
    { outer: [7.61, 1.334], inner: [6.64, .93], kick: .336 },
    { outer: [5.724, 3.22], inner: [5.32, 2.25], kick: .336 },
    { outer: [4.409, 3.22], inner: [3.44, 2.25], kick: 0 },
    { outer: [4.409, 3.515], inner: [3.44, 3.4], kick: 0 },
  ];
  const other = path.map(({ outer: [x, z], inner: [u, v], kick }): Hip =>
    ({ outer: [-x, z], inner: [-u, v], kick }));
  const chain = [...path.reverse(), ...other];
  for (let i = 1; i < chain.length; i++) field(k, f, chain[i - 1], chain[i], 2.938, .534, i === path.length);
  for (const hip of chain) ridge(k, f, hip, 2.938, .534, false);
  for (const s of signs) {
    const cheek = (t: number, dy: number) => f(s * (4.409 - .969 * t),
      2.938 + .534 * (.52 * t + .48 * t * t) + dy, 3.515 - .115 * t);
    const starts = [0, .29, .63, 1];
    for (let i = 1; i < starts.length; i++) {
      const a = starts[i - 1], b = starts[i];
      k.quad('tileEdge', cheek(a, 0), cheek(b, 0), cheek(b, -.13), cheek(a, -.13));
    }
    k.tri('wood', cheek(0, -.13), cheek(1, -.13), cheek(0, -.205));
    k.tri('wood', cheek(0, -.205), cheek(1, -.13), cheek(1, -.179));
  }
}

function southGable(k: YuKit, f: YFrame) {
  const w = 9.83, d = 8.28, eave = 6.687, rise = 1.964;
  roof(k, f, w, d, eave, rise, { style: 'roundXie', kick: .706, lit: true, detail: 2, wood: 'ebony' });
  // Stucco scrolls, scalloped bargeboards and recessed trim on the east
  // and west gables of the 1920s addition.
  for (const s of signs) {
    const g = offset(f, s * (w / 2 - .2 * d), eave + rise * .32, 0, -s * Math.PI / 2);
    const curls: P[] = [[0, .134], [.394, .089], [.571, .148], [.616, .261], [.511, .291],
      [.456, .218], [.493, .186], [.741, .161], [1.031, .079], [1.29, .053]];
    for (const m of signs) {
      k.line('marble', curls.map(([x, y]) => g(m * x, y, .052)), .071, 5);
      k.line('marble', [g(0, .27, .065), g(.17 * m, .431, .066), g(.341 * m, .477, .062),
        g(.295 * m, .596, .057), g(.073 * m, .57, .052), g(0, .711, .055)], .065, 5);
      const edge = [.407, .58, .75, .88, 1].map(t => {
        const h = t <= .75 ? .5 * t + .75 * t * t : 1 - 3.25 * (1 - t) ** 2;
        return g(m * d * .5 * (1 - t), rise * (h - .32) + .017, .121);
      });
      k.line('tileLight', edge, .088, 6);
      k.line('amber', edge.map(([x, y, z]) => [x, y + .045, z]), .03);
    }
    k.ball('marble', g(0, .326, .063), [.142, .148, .096], 8, 4);
  }
}

export function teaRoofs(k: YuKit, f: YFrame) {
  apron(k, f);
  upperRoof(k, offset(f, 0, 0, -.165), true);
  for (const s of signs) {
    upperRoof(k, offset(f, s * 4.39, 0, 0), false);
    // A short descending pair under each outer hip, clear of the sashes.
    for (const z of [-1.313, 1.313]) {
      const x = s * 7.562;
      k.beam('ebony', f(x, 6.383, z), f(x, 5.139, z), .017);
      for (const h of [5.964, 5.356]) k.lantern(f(x, h, z), .179, .343);
    }
  }
  southGable(k, offset(f, 0, 0, 6.8));
}
