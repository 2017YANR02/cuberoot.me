import { type Face, type Plan } from './space-shanghai-block';
import { shift, sides, sill, type Mat, type TrueLight } from './space-bund-zhenguang-kit';

// Paired lights are separated by narrow triangular blades. Every second
// upright is a three-tooth bundle of the same bricks, with a flared cap
// cast in pale washed stone. Keep the silhouette, including on oblique views.
export function brickwork({ g, m, rect, quad, box, section }: TrueLight) {
  function pier(f: Face, x: number, width: number, from: number, to: number,
    bundle: boolean, crown = .51, depth = 1) {
    const tooth: Plan = bundle
      ? [[-.5, -.36], [-.5, .069], [-.34, .197], [-.22, .082], [0, .294], [.22, .082], [.34, .197], [.5, .069], [.5, -.36]]
      : [[-.5, -.36], [-.5, .036], [0, .194], [.5, .036], [.5, -.36]];
    const run = tooth.map(([u, z]) => f(x + u * width, from, z * depth));
    const top = tooth.map(([u, z]) => f(x + u * width, to, z * depth));
    const tip = tooth.map(([u, z]) => f(x + u * width * 1.062, to + crown * (.67 + 1.29 * Math.max(0, z)),
      z < 0 ? z * depth : z * depth + .036 + .32 * z));
    const centre = f(x, to + crown * .67, -.36 * depth);
    for (let i = 1; i < run.length; i++) {
      // The small paired uplights sit on the first cornice. Their beams
      // follow the sides of each blade instead of flattening the reveal.
      const lit = from < 4.31 && bundle && i > 1 && i < run.length - 1;
      const lamp = tooth[i - 1][0] < 0 ? -.144 : .144;
      quad(m.plum, run[i - 1], run[i], top[i], top[i - 1], lit ?
        [256 + tooth[i - 1][0] * width - lamp, 256 + tooth[i][0] * width - lamp, 256 + from - 4.43, 256 + to - 4.43] : undefined);
      quad(m.claw, top[i - 1], top[i], tip[i], tip[i - 1]);
      quad(m.claw, centre, tip[i - 1], tip[i]);
    }
    quad(m.plum, top[top.length - 1], top[0], tip[0], tip[tip.length - 1]);
  }

  // Flush vertical bricks against real mortar joints. The running-bond
  // shader is reserved for the courses above these short soldier headers.
  function header(f: Face, l: number, r: number, y: number, z: number) {
    const n = Math.round((r - l) / .083);
    rect(f, l, r, y, y + .223, z - .02, m.mortar);
    for (let i = 0; i < n; i++) {
      const x = l + (r - l) * i / n;
      rect(f, x + .004, x + (r - l) / n - .004, y + .004, y + .218, z, m.soldier);
    }
    quad(m.shade, f(l, y, -.262), f(r, y, -.262), f(r, y, z), f(l, y, z));
  }

  function sash(f: Face, l: number, r: number, y: number, h: number, seed: number,
    high = false, opal = true) {
    const mid = (l + r) / 2, t = y + h, transom = t - Math.min(.61, .31 * h);
    const glass = m.glass[seed % 13 < 3 ? 2 : seed % 7 < 2 ? 1 : 0];
    rect(f, l - .041, r + .041, y - .015, t + .02, -.227, m.steel);
    rect(f, l + .034, r - .034, transom + .029, t - .035, -.198, opal ? m.fanlight : glass);
    // A few of the original steel French casements stand ajar.
    if (!high && h > 1 && seed % 31 === 8) {
      rect(f, l + .036, mid - .014, y + .046, transom - .028, -.201, glass);
      const wing: Face = (x, b, z = 0) => f(r + .872 * (x - r) + .489 * z, b, -.18 - .489 * (x - r) + .872 * z);
      rect(wing, mid + .034, r - .035, y + .046, transom - .041, 0, glass);
      for (const a of [r - .018, mid + .016]) box(wing, a, (transom + y) / 2, 0, .037, transom - y - .021, .04, m.steel);
      for (const b of [y + .024, transom - .021]) box(wing, (mid + r) / 2, b, .006, r - mid, .042, .04, m.steel);
    } else {
      rect(f, l + .034, r - .034, y + .035, transom - .026, -.201, glass);
    }
    box(f, mid, (y + transom) / 2, -.176, .033, transom - y - .029, .064, m.steel);
    rect(f, l, r, transom - .029, transom + .029, -.146, m.steel);
    quad(m.steel, f(l, transom + .029, -.146), f(r, transom + .029, -.146),
      f(r, transom + .029, -.211), f(l, transom + .029, -.211));
    // Outward slope and exposed nose of the rowlock sill.
    quad(m.soldier, f(l, y - .015, .004), f(r, y - .015, .004), f(r, y + .014, -.24), f(l, y + .014, -.24));
    rect(f, l, r, y - .088, y - .015, .004, m.soldier);
    quad(m.umber, f(l, y - .088, -.11), f(r, y - .088, -.11), f(r, y - .088, .004), f(l, y - .088, .004));
    if (y < 8 && !high) {
      // Close to street level, the projecting short ends of the bricks
      // and the pair of small steel catches are visible from below.
      const n = Math.round((r - l) / .109);
      for (let j = 1; j < n; j++) {
        const x = l + j * (r - l) / n;
        rect(f, x - .0035, x + .0035, y - .088, y - .015, .011, m.mortar);
      }
      const handle = (transom + y) / 2 + .031;
      for (const s of sides) {
        const x = mid + s * .031;
        rect(f, x - .009, x + .009, handle - .057, handle + .046, -.136, m.steel);
        rect(f, x - .011, x + .011, handle + .026, handle + .047, -.119, m.zinc);
      }
    }
  }

  function peak(f: Face, l: number, r: number, y: number, rise: number, mat: Mat) {
    const mid = (l + r) / 2;
    quad(mat, f(l, y, -.107), f(r, y, -.107), f(mid, y + rise, -.107));
    for (const u of [l, r]) {
      const a = Math.min(u, mid), b = Math.max(u, mid);
      const ya = u === l ? y : y + rise, yb = u === l ? y + rise : y;
      quad(m.soldier, f(a, ya - .01, -.087), f(b, yb - .01, -.087), f(b, yb + .118, -.087), f(a, ya + .118, -.087));
      quad(m.mortar, f(a, ya + .118, -.087), f(b, yb + .118, -.087), f(b, yb + .118, -.51), f(a, ya + .118, -.51));
      quad(m.plum, f(b, yb - .19, -.51), f(a, ya - .19, -.51), f(a, ya + .118, -.51), f(b, yb + .118, -.51));
      for (let j = 1; j < 7; j++) {
        const x = a + (b - a) * j / 7, h = ya + (yb - ya) * j / 7;
        const d = (ya - yb) * .095 / (b - a);
        quad(m.mortar, f(x - .004, h, -.079), f(x + .004, h, -.079),
          f(x + d + .004, h + .098, -.079), f(x + d - .004, h + .098, -.079));
      }
    }
  }

  // One storey may step back independently of the next. The pier centre
  // lines delimit a bay, so the paired lights stay true to the unequal jambs.
  function run(f: Face, start: number, end: number, count: number, first: number, last: number,
    key: number, options: { crest?: boolean; thin?: boolean; rails?: boolean; omitEnd?: boolean; reverse?: boolean } = {}) {
    const p = (end - start) / count, { crest, thin, rails, omitEnd } = options;
    const base = sill(first) - .091;
    const cap = crest ? 26.08 : sill(last + 1) - .146;
    const paired = (i: number) => !thin && (options.reverse ? count - i : i) % 2 === 0;
    const width = (i: number) => p * (paired(i) ? .487 : thin ? .252 : .248);
    const x = (i: number) => start + i * p;
    rect(f, start, end, base, cap, -.365, m.plum);
    if (crest && !omitEnd) box(f, (start + end) / 2, 25.874, -.485, end - start + .247, .457, .307, m.plum);
    for (let i = 0; i <= count; i++) {
      if (i === count && omitEnd) continue;
      const bundle = paired(i);
      pier(f, x(i), width(i), base, cap, bundle, crest ? .607 : .537);
      if (first <= 5 && last >= 6) {
        // A narrow shoulder of the pier drops out one storey early.
        const capFace = shift(f, 0, .071);
        for (const side of bundle ? sides : [0])
          pier(capFace, x(i) + side * width(i) * .339, width(i) * (bundle ? .31 : .755),
            sill(5) - .019, sill(6) - .092, false, .369, .86);
      }
      if (i === count) continue;
      const l = x(i) + width(i) / 2, r = x(i + 1) - width(i + 1) / 2;
      const mid = (l + r) / 2;
      for (let k = first; k <= last; k++) {
        const y = sill(k), h = 1.977, t = y + h;
        // Adjacent offices share some blinds but the masonry patches and
        // occupied rooms must not form conspicuous diagonal stripes at night.
        const mix = Math.imul(key + 193 * k + 83 * i, 0x45d9f3b);
        const seed = (mix ^ (mix >>> 16)) >>> 0;
        const brick = (seed >>> 7) % 9 < 4 ? m.red : m.umber;
        sash(f, l, r, y, h, seed);
        header(f, l, r, t, -.086);
        const stop = k === last ? cap + .014 : sill(k + 1) - .078;
        rect(f, l - .012, r + .012, t + .215, stop, -.101, brick);
        if (k === last && crest) {
          peak(f, l - .005, r + .005, cap, .246, brick);
          if (i % 2 === 1 && count >= 10) rect(f, mid - .154, mid + .154, t + .473, t + .63, -.081, m.shade);
        }
        if (rails && (k === 2 || k === first && first > 2)) {
          for (const dy of [.128, .543]) rect(f, l - .012, r + .012, y + dy, y + dy + .018, -.028, m.steel);
          for (const dx of [-.3, 0, .3]) rect(f, mid + dx * (r - l) - .007, mid + dx * (r - l) + .007, y, y + .545, -.027, m.steel);
        }
      }
      if (!crest) {
        // The low pale scallop between the claws is concave.
        const y = cap + .081;
        for (const s of sides) {
          const a = s < 0 ? l : mid, b = s < 0 ? mid : r;
          const ya = y + (s < 0 ? .059 : 0), yb = y + (s > 0 ? .059 : 0);
          quad(m.claw, f(a, ya - .094, -.04), f(b, yb - .094, -.04), f(b, yb, -.04), f(a, ya, -.04));
          quad(m.claw, f(a, ya, -.04), f(b, yb, -.04), f(b, yb, -.60), f(a, ya, -.60));
        }
      }
    }
  }

  // Four tall lancets occupy the former Hudec office on the eighth floor.
  // Each contains an actual pointed frame and a short protective iron rail.
  function lancet(f: Face, x: number, w: number, y: number, seed: number) {
    const l = x - w / 2, r = x + w / 2, spring = y + 2.027;
    sash(f, l, r, y, spring - y, seed, true, false);
    const arc: Plan = [[l, spring], [l + .045, spring + .17], [x - .19 * w, spring + .34],
    [x, spring + .479], [x + .19 * w, spring + .34], [r - .045, spring + .17], [r, spring]];
    section(f, arc, -.252, -.199, m.glass[seed % 3]);
    rect(f, l, r, spring - .036, spring + .008, -.128, m.steel);
    for (let i = 1; i < arc.length; i++) {
      const [u, v] = arc[i - 1], [a, b] = arc[i];
      quad(m.plum, f(u, v, -.152), f(a, b, -.152), f(a, b + .15, -.152), f(u, v + .15, -.152));
      g.beam(f(u, v, -.117), f(a, b, -.117), .047, m.steel);
    }
    for (const s of sides) rect(f, x + s * .127 * w - .014, x + s * .127 * w + .014, spring, spring + .345, -.132, m.steel);
    box(f, x, spring - .803, -.152, w, .032, .068, m.steel);
    for (const d of [.077, .28, .539]) box(f, x, y + d, -.031, w, .023, .035, m.steel);
    for (let i = 0; i < 6; i++) rect(f, l + i * w / 6 + .046, l + i * w / 6 + .059, y, y + .55, -.024, m.steel);
  }
  return { pier, sash, run, peak, lancet, header };
}

export type Brickwork = ReturnType<typeof brickwork>;
