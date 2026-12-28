import { between, localFace, type Face } from './space-shanghai-block';
import { hallPlan } from './space-shanghai-bund-shiliupu-port-halls';
import { portKit, sides, type Port } from './space-shanghai-bund-shiliupu-port-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Pier 1 refit, photos 1–3 and 5–6. Metal mesh arches, six stainless ticket
// readers and the suspended screens are visible from the Zhongshan Rd doors.
// https://whlyj.sh.gov.cn/gqfc/20220801/9972cb33406a46e3bf7554b169dbb8ef.html
// Fit the hardware to the model's existing hall and Shikumen spring lines.
// Sections, fastener spacing and lamp output below are visual estimates.
const pier = 515758765;
const floor = .27;

function vaults({ outline, m, line, box, g }: Port) {
  // The gate sits on the road edge of the lot. Its origin differs slightly
  // from the ticket hall's centre line on this asymmetric footprint.
  const corners = outline(pier);
  const a = corners[5], b = corners[4];
  const f = localFace(...between(a, b, .5), Math.atan2(b[1] - a[1], b[0] - a[0]));
  // Tapered hex heads share a single batch. The rear face is bedded in the
  // metal strip, leaving only the bevel and flat head visible from the street.
  const heads = new Members(g, m.silver);
  function bolt(x: number, y: number, z: number, r: number, h: number) {
    const ring = (radius: number, depth: number) => Array.from({ length: 6 }, (_, j) => {
      const t = j * Math.PI / 3;
      return f(x + radius * Math.cos(t), y + radius * Math.sin(t), depth);
    });
    const base = ring(r, z), cap = ring(.82 * r, z + h);
    for (let j = 0; j < 6; ++j) {
      const k = (j + 1) % 6;
      heads.quad(base[j], base[k], cap[k], cap[j]);
    }
    heads.quad(cap[0], cap[1], cap[2], cap[3]);
    heads.quad(cap[0], cap[3], cap[4], cap[5]);
  }
  for (const centre of [-5.44, 0, 5.44]) {
    // Follow the same 18 chords as the existing elliptical soffit. Recess
    // the diffusers between pairs of narrow brushed folds in the front rim.
    for (let i = 0; i < 18; ++i) {
      const t = Math.PI * i / 18, u = Math.PI * (i + 1) / 18;
      const station = (s: number, inset: number, z: number) => f(
        centre + (2.178 - inset) * ((1 - s) * Math.cos(t) + s * Math.cos(u)),
        3.725 + (1.521 - inset) * ((1 - s) * Math.sin(t) + s * Math.sin(u)), z);
      for (const z of [3.48, 3.89]) {
        line(station(.026, .018, z), station(.974, .018, z), m.steel, .052, .046);
      }
      line(station(.08, .011, 3.685), station(.92, .011, 3.685), m.slate, .244, .032);
      line(station(.14, .034, 3.685), station(.86, .034, 3.685), m.honey, .114, .021);
      // Seat each head on the chord, outside the existing blue reveal.
      bolt(centre + 2.325 * (Math.cos(t) + Math.cos(u)) / 2,
        3.725 + 1.668 * (Math.sin(t) + Math.sin(u)) / 2, 4.063, .022, .02);
    }
  }
  // Clips fixed to the front edges of the six expanded-metal piers. The
  // two centre piers have a shallower section than the four outer ones.
  for (const u of [-14.37, -8.16, -2.72, 2.72, 8.16, 14.37]) {
    const inner = Math.abs(u) < 6;
    const depth = inner ? 4.076 : 4.272;
    for (const side of sides) {
      const x = u + side * (inner ? .4765 : .605);
      for (const y of inner ? [1.76, 3.02] : [1.76, 3.02, 4.36, 5.64]) {
        box(f, m.steel, x, y, depth + .033, .095, .142, .021);
        for (const dy of [-.037, .037]) bolt(x, y + dy, depth + .041, .014, .013);
      }
    }
  }
  heads.flush();
}

function ticketGates({ m, box, line, drum }: Port, f: Face) {
  const z = -1.717;
  for (const side of sides) for (const offset of [.794, 2.264, 3.735]) {
    // Each addition stays inside the .298 m cap of the corresponding gate.
    const x = side * offset;
    const face = z + .7305;
    box(f, m.slate, x, floor + .119, face + .003, .259, .112, .018);
    box(f, m.silver, x, floor + .463, face + .004, .205, .51, .013);
    for (let i = 0; i < 4; i++) {
      box(f, m.slate, x, floor + .287 + i * .036, face + .013, .126, .012, .007);
    }
    // Flared pedestal and slim green status bar above the existing scan pad.
    drum(f, m.steel, x, floor + 1.109, z + .17, .039, .115, .076);
    box(f, m.slate, x, floor + 1.228, z + .17, .216, .155, .063);
    box(f, m.obsidian, x, floor + 1.229, z + .202, .194, .132, .012);
    for (const s of sides) {
      line(f(x + s * .054, floor + 1.213, z + .211),
        f(x, floor + 1.263, z + .211), m.green, .012, .017);
      box(f, m.silver, x + s * .109, floor + 1.069, z + .471, .016, .032, .313);
      box(f, m.green, x + s * .118, floor + 1.056, z - .217, .018, .008, .46);
    }
    box(f, m.linen, x, floor + 1.082, z + .474, .114, .007, .158);
    box(f, m.obsidian, x, floor + 1.087, z + .47, .086, .007, .111);
  }
  // Recessed channels over the indoor queue. Leave the hanging departure
  // board, existing ceiling luminaires and the landing beside the stairs clear.
  const ceiling = floor + 27 * .18 - .34;
  for (const x of [-4.68, -2.34, 0, 2.34, 4.68]) {
    box(f, m.steel, x, ceiling - .041, 2.47, .224, .087, 5.42);
    box(f, m.slate, x, ceiling - .09, 2.47, .165, .017, 5.31);
    for (const d of [.49, 1.81, 3.13, 4.45]) {
      box(f, m.linen, x, ceiling - .103, d, .091, .017, 1.196);
      box(f, m.honey, x, ceiling - .113, d, .047, .011, 1.147);
    }
  }
}

function ticketWindows({ g, box, m }: Port, f: Face) {
  // Attach to the four existing transaction ledges in the east ticket office.
  const w = 10.97, z = 2.873;
  for (let i = 0; i < 4; ++i) {
    const x = 13.83 + ((i + .5) / 4 - .5) * w;
    const speaker = (start: number, end: number, diameter: number, mat: typeof m.silver) =>
      g.beam(f(x, floor + 1.715, z + start), f(x, floor + 1.715, z + end), diameter, mat, diameter, true);
    speaker(-.031, .031, .262, m.steel);
    speaker(.028, .044, .219, m.silver);
    for (let j = -3; j <= 3; ++j) {
      box(f, m.slate, x, floor + 1.715 + j * .021, z + .045, .149 - j * j * .009, .009, .005);
    }
    // Rolled stainless edges around the document tray, leaving the centre open.
    for (const side of sides) {
      box(f, m.silver, x - .421 + side * .225, floor + 1.119, z + .131, .017, .033, .423);
      box(f, m.steel, x + side * .976, floor + .635, z + .224, .021, .69, .017);
    }
    box(f, m.obsidian, x - .421, floor + 1.106, z + .13, .403, .006, .349);
    box(f, m.linen, x - .421, floor + 1.11, z + .109, .144, .005, .077);
    box(f, m.silver, x - .421, floor + 1.114, z + .333, .439, .02, .021);
    box(f, m.steel, x, floor + 1.086, z + .38, w / 4 - .029, .04, .025);
    box(f, m.honey, x, floor + .988, z + .223, w / 4 - .092, .023, .018);
  }
}

export const shiliupuCraft: ShanghaiSite = {
  key: 'shiliupuCraft', ways: [], requires: [pier],
  build(lots, material, font) {
    const port = portKit(lots, material, font);
    for (const finish of ['steel', 'silver', 'slate', 'honey', 'green', 'linen', 'obsidian'] as const) {
      port.m[finish].name = 'Shiliupu Pier 1 fittings ' + finish;
    }
    const { f } = hallPlan(port, true);
    vaults(port);
    ticketGates(port, f);
    ticketWindows(port, f);
    const group = port.group();
    group.name = 'Shiliupu Pier 1 entrance and ticket hall fittings';
    return group;
  },
};
