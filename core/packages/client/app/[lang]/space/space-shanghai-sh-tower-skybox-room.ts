import type { Vec3 } from './space-state';
import survey from './space-shanghai-tower-crown.json';
import { sectionPoint } from './space-shanghai-tower-layout';
import { fromTower, mid, origin, slab, upper as y, west, type SkyKit } from './space-shanghai-sh-tower-skybox-kit';

// The original curtain consists of triangular ruled panels. Follow their
// straight edges between measured levels rather than resampling the twist.
// Only panels [96,99) lose their glass and two intermediate pressure caps.
function returns(k: SkyKit) {
  const { m, pen, box } = k;
  const rim = (i: number, h: number) => fromTower(sectionPoint(i, h), h - slab);
  const head = y + 2.731;
  const sill = y - .172;
  const outside = (i: number, h: number) => mid(rim(i, 565.3), rim(i, 569.7), (h + slab - 565.3) / 4.4);
  const frame = (i: number, h: number): Vec3 => [-.019, h, 1.468 - (i - 96) * 2.936 / 3];
  for (let i = 96; i < 99; i++) {
    const foot = (n: number) => rim(n, 565.3);
    const top = (n: number) => rim(n, 569.7);
    const fill = pen(m.iron);
    fill.quad(foot(i), outside(i, sill), outside(i + 1, sill), foot(i + 1));
    fill.quad(outside(i, sill), frame(i, sill), frame(i + 1, sill), outside(i + 1, sill));
    fill.quad(frame(i, head), outside(i, head), outside(i + 1, head), frame(i + 1, head));
    pen(m.laminate).quad(outside(i, head), top(i), top(i + 1), outside(i + 1, head));
  }
  pen(m.frame).chain([96, 97, 98, 99].map(i => outside(i, head)), .059, 4, false, .078);
  for (const i of [96, 99]) {
    const a = outside(i, sill), b = frame(i, sill), c = frame(i, head), d = outside(i, head);
    if (i === 96) pen(m.iron).quad(a, d, c, b);
    else pen(m.iron).quad(b, c, d, a);
    pen(m.frame).strut(a, b, .035);
    pen(m.frame).strut(c, d, .035);
    // The northern end adjoins the open wind bank. The crown has no
    // vertical pressure cap of its own on that edge of the aperture.
    if (i === 99) pen(m.iron).strut(rim(i, 565.3), rim(i, 569.7), .069, 4, .117);
  }
  box([.121, .144, 2.937], [.038, sill + .058, 0], m.frame);
  box([.096, .101, 2.945], [.026, head - .047, 0], m.frame);
}

// The lower part of each wall and the floor are real sight lines to the
// steel and catwalk below. Leave the clear parts between the bearing webs.
function glassRoom(k: SkyKit) {
  const { box, m, pen } = k;
  const side = 1.445, end = 4.086;
  // Transfer the forward floor webs onto the surveyed 565.3 m ring.
  for (const member of ['inner', 'outer'] as const) {
    const level = survey.levels.indexOf(565.3);
    const a = survey.posts[16][member][level], b = survey.posts[17][member][level];
    for (const z of [-1.376, 1.376]) {
      const t = (origin[1] + z - a[2]) / (b[2] - a[2]), x = a[0] + t*(b[0]-a[0]) - origin[0];
      box([.283, .061, .298], [x, y - .203, z], m.iron);
      for (const dx of [-.095, .095]) for (const dz of [-.118, .118])
        pen(m.frame).strut([x+dx, y-.24, z+dz], [x+dx, y-.141, z+dz], .026, 6);
    }
  }
  for (const s of [-1, 1]) {
    box([4.063, .193, .161], [2.052, y - .094, s * 1.396], m.iron);
    box([4.012, .092, .04], [2.063, y + .037, s * 1.443], m.frame);
    box([3.989, .011, .098], [2.057, y + .0045, s * 1.371], m.silver);
    box([4.022, .093, .142], [2.04, y + .884, s * 1.389], m.frame);
    box([4.002, .008, .132], [2.035, y + .931, s * 1.387], m.silver);
    box([4.048, .019, .028], [2.059, y + .827, s * 1.442], m.soot);
    box([4.05, .197, .156], [2.034, y + 2.472, s * 1.397], m.frame);
    for (const x of [.044, end - .065]) {
      box([.145, 2.587, .152], [x, y + 1.27, s * 1.396], m.frame);
      box([.013, 2.309, .011], [x + .078, y + 1.193, s * 1.442], m.soot);
      for (const h of [.173, .365, .794, 1.013, 1.986, 2.262])
        pen(m.iron).strut([x, y + h, 1.471*s], [x, y + h, 1.477*s], .022, 8);
    }
    const p = (x: number, z: number): Vec3 => [x, y, s * z];
    const window = (u: number, h: number): Vec3 => [u, y + h, s * side];
    for (const [lo, hi] of [[.049, .853], [.909, 2.391]])
      pen(m.glass).quad(window(.066, lo), window(4.044, lo), window(4.044, hi), window(.066, hi));
    for (let j = 0; j < 2; j++) {
      const a = .043 + j * 1.999, b = a + 1.996;
      const corners = [p(a, .003), p(b, .003), p(b, 1.377), p(a, 1.377)];
      if (s === 1) corners.reverse();
      pen(m.laminate).quad(corners[0], corners[1], corners[2], corners[3]);
    }
    box([4.044, .014, .019], [2.035, y - .009, s * 1.312], m.soot);
    for (const x of [.271, 1.284, 2.756, 3.812]) {
      box([.095, .033, .154], [x, y - .097, 1.297 * s], m.frame);
      box([.016, .096, .011], [x, y - .09, 1.47 * s], m.silver);
    }
  }
  for (const x of [.096, 2.04, 4.017]) {
    box([.111, .158, 2.686], [x, y - .105, 0], m.iron);
    box([.127, .029, 2.655], [x, y - .031, 0], m.frame);
    box([.018, .016, 2.646], [x, y - .0085, 0], m.soot);
  }
  box([3.886, .154, .111], [2.038, y - .106, 0], m.iron);
  box([3.909, .028, .135], [2.048, y - .031, 0], m.frame);
  box([3.97, .016, .016], [2.04, y - .0085, 0], m.soot);
  for (const [lo, hi] of [[-.014, .85], [.92, 2.41]])
    pen(m.glass).quad(west(1.39, y + lo, -.021), west(-1.39, y + lo, -.021),
      west(-1.39, y + hi, -.021), west(1.39, y + hi, -.021));
  for (const h of [.876, 2.462]) {
    box([.157, .117, 2.688], [.061, y + h, 0], m.frame);
    box([.156, .006, 2.671], [.062, y + h + .059, 0], m.silver);
    box([.019, .012, 2.643], [.029, y + h - .063, 0], m.soot);
  }
  box([.078, .135, 2.662], [.021, y + .031, 0], m.frame);
}

// Rounded corners around the opening are individually cut. The centre
// stays genuinely passable even with the door trim and the counter open.
function doorway(k: SkyKit, x: number, surround: number) {
  const { m, box, pen } = k;
  const width = .535, h = 2.022, r = .135, thickness = .11;
  const side = (surround - width) / 2;
  for (const s of [-1, 1]) {
    box([thickness, 2.452, 2 * side], [x, y + 1.219, s * (width + side)], m.stone);
    box([.147, h, .049], [x, y + h / 2, s * (width + .015)], m.pearl);
    const curve = (i: number, dx: number, radius = r): Vec3 => {
      const a = Math.PI * i / 16;
      return [x + dx, y + h + radius * Math.sin(a), s * (width - r + radius * Math.cos(a))];
    };
    const crown = (dx: number): Vec3 => [x + dx, y + h + r, s * width];
    for (let j = 0; j < 8; j++) {
      const a = curve(j, -.055), b = curve(j + 1, -.055), c = curve(j + 1, .055), d = curve(j, .055);
      const p = pen(m.stone);
      if (s < 0) {
        p.triangle(crown(-.055), a, b);
        p.triangle(crown(.055), c, d);
      } else {
        p.triangle(crown(-.055), b, a);
        p.triangle(crown(.055), d, c);
      }
      const trim = pen(m.pearl);
      for (const dx of [-.073, .073]) {
        const i = s * dx > 0 ? j : j+1, q = j + j+1 - i;
        trim.quad(curve(i, dx, r-.01), curve(i, dx, r+.023),
          curve(q, dx, r+.023), curve(q, dx, r-.01));
      }
      const i = s > 0 ? j : j+1, q = j + j+1 - i;
      trim.quad(curve(i,-.073,r-.01), curve(q,-.073,r-.01), curve(q,.073,r-.01), curve(i,.073,r-.01));
    }
  }
  const gap = 2.448 - h - r;
  box([.113, gap, width * 2], [x, y + h + r + gap / 2, 0], m.stone);
  box([.146, .047, 2 * (width - r) + .008], [x, y + h + r, 0], m.pearl);
  box([.172, .016, width * 2], [x, y + .005, 0], m.silver);
  for (const s of [-1, 1]) box([.006, .066, .124], [x - .059, y + 1.161, s * .739], m.frame);
}

function ceiling(k: SkyKit) {
  const { m, box, light, lathe } = k;
  box([4.141, .224, 2.933], [2.048, y + 2.603, 0], m.stone);
  box([3.927, .035, 2.718], [2.047, y + 2.489, 0], m.taupe);
  box([3.79, .045, 2.579], [2.046, y + 2.476, 0], m.linen);
  for (const s of [-1, 1]) {
    box([3.626, .026, .03], [2.065, y + 2.447, s * 1.231], m.gold);
    box([3.606, .015, .012], [2.061, y + 2.449, s * 1.193], m.spot);
  }
  for (const x of [.703, 2.105, 3.414]) for (const z of [-.628, .628]) light([x, y + 2.455, z], .056);
  // Shallow coffer with a return grille over the rear threshold.
  box([.762, .041, .692], [3.486, y + 2.441, 0], m.pearl);
  box([.641, .012, .571], [3.486, y + 2.418, 0], m.iron);
  for (const s of [-1, 1]) {
    box([.68, .029, .014], [3.486, y + 2.41, s * .318], m.frame);
    box([.014, .028, .643], [3.486 + s * .34, y + 2.41, 0], m.frame);
  }
  for (let i = -7; i <= 7; i++) box([.017, .019, .547], [3.486 + i * .04, y + 2.41, 0], m.frame);
  lathe([3.617, y + 2.442, .953], [[0, -.047], [.071, -.047], [.079, -.035], [.08, .02]], m.frame, 16);
  lathe([3.617, y + 2.396, .953], [[0, -.052], [.022, -.047], [.045, -.03], [.055, .002]], m.soot, 16);
}

export function cabin(k: SkyKit) {
  returns(k);
  glassRoom(k);
  ceiling(k);
  doorway(k, 4.082, 1.45);
  doorway(k, 7.377, 1.454);
}
