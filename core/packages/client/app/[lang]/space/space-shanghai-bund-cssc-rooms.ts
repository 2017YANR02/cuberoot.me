import {
  axis, box, drum, eastLevel, pair, pane, pi, westLevel, type Cssc, type Face,
} from './space-shanghai-bund-cssc-kit';
import { display, pot } from './space-shanghai-bund-cssc-joinery';
import { eastClear, eastFront, westClear, westFront } from './space-shanghai-bund-cssc-skin';
import { boardTable } from './space-shanghai-bund-cssc-table';

const half = 3.8, end = 5.8, corridor = 6.14, face = 8.8;
const entry = -4.62, head = 2.339, span = 1.465;
const ceiling = 3.16;

function gallery(k: Cssc, room: Face, side: number, width: number) {
  const { m } = k;
  const d = (face + end) / 2;
  box(m.carpet, room, 0, -.083, 1.437, width * 2, .166, 14.726);
  box(m.ivory, room, 0, ceiling + .047, d, width * 2, .094, face - end);
  // Continue the panel joints around the back of the meeting room,
  // stopping short of the side passage. The gallery itself is inferred.
  box(m.graphite, room, 0, .058, end + .081, 2 * half - .01, .116, .031);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.074;
    box(side > 0 ? m.ivory : m.marble, room, x, 1.607, end + .091, 1.055, 2.977, .036);
    box(m.bronze, room, x + .537, 1.609, end + .097, .012, 2.981, .021);
    if (i % 2) continue;
    drum(m.metal, room, x, end + .738, ceiling - .026, ceiling + .018, .086, .08, 10, true, false);
    drum(m.lamp, room, x, end + .738, ceiling - .031, ceiling - .016, .064, .064, 10, true, false);
  }
  for (const s of pair) {
    box(m.sand, room, s * (width - .047), 1.586, d, .094, 3.195, face - end + .012);
    box(m.bronze, room, s * (width - .111), 1.531, face - .147, .055, 3.077, .168);
    const outer = s === side ? corridor : half;
    const edge = width - outer;
    box(m.sand, room, s * (width - edge / 2), 1.593, end, edge, 3.186, .151);
    box(m.graphite, room, s * (width - edge / 2), .056, end + .08, edge - .08, .112, .037);
    const count = Math.ceil(edge / 1.116);
    for (let i = 1; i < count; i++) {
      box(m.bronze, room, s * (width - edge * i / count), 1.62, end + .076, .012, 3.009, .024);
    }
    pot(k, room, s * (width - .785), 0, face - 1.74, .889);
  }
  // Public-facing strip of windows cut out of the opaque office skin.
  // The exterior mullions are shared with the rest of the tower.
  box(m.metal, room, 0, .149, face - .103, width * 2 - .16, .286, .192);
  box(m.stone, room, 0, .314, face - .116, width * 2 - .13, .057, .227);
  box(m.lamp, room, 0, ceiling - .018, face - 1.221, width * 2 - .78, .041, .064);
  box(m.graphite, room, 0, ceiling - .009, end + .382, width * 2 - .63, .021, .047);
  box(m.sand, room, side * corridor, 1.584, 0, .153, 3.221, 2 * end);
  box(m.ivory, room, side * (corridor + half) / 2, ceiling + .04, 0, corridor - half, .082, end * 2);
  box(m.lamp, room, side * 5.32, ceiling - .028, .014, .067, .059, 11.31);
  box(m.graphite, room, side * (corridor - .089), .068, 0, .063, .136, 2 * end);
  box(m.sand, room, side * (corridor + half) / 2, 1.546, -end, corridor - half + .14, 3.23, .183);
  for (let i = 0; i < 8; i++) box(m.bronze, room, side * (corridor - .081), 1.667, i * 1.378 - 5.13, .021, 2.84, .017);
}

function partitions(k: Cssc, f: Face, side: number) {
  const { m } = k;
  const b = side > 0 ? m.sand : m.marble;
  box(m.sand, f, 0, 1.57, end, 2 * half + .046, 3.181, .144);
  box(b, f, 0, 1.56, -end, 2 * half + .022, 3.171, .138);
  box(m.sand, f, -side * half, 1.583, 0, .148, 3.184, end * 2);
  const left = entry - span / 2, right = entry + span / 2;
  for (const [a, z] of [[-end, left], [right, end]]) {
    box(m.sand, f, side * half, 1.583, (a + z) / 2, .148, 3.186, z - a);
    box(m.graphite, f, side * (half - .075), .064, (a + z) / 2, .053, .128, z - a - .022);
  }
  box(m.sand, f, side * half, (ceiling + head) / 2, entry, .148, ceiling - head, span);
  box(m.graphite, f, -side * (half - .074), .064, 0, .053, .128, end * 2 - .09);
  for (const s of pair) {
    box(m.graphite, f, 0, .064, s * (end - .077), 2 * half - .191, .128, .054);
    for (let i = -3; i <= 3; i++) box(m.bronze, f, i * 1.059, 1.608, s * (end - .076), .009, 3.013, .014);
    for (let i = -3; i <= 4; i++) box(m.bronze, f, s * (half - .078), 1.61, i * 1.19 + .118, .017, 3.024, .011);
  }
  const door = axis(f, side * half, entry, -side * pi / 2);
  for (const s of pair) box(m.bronze, door, s * span * .5, head * .5, 0, .075, head, .216);
  box(m.bronze, door, 0, head, 0, span + .076, .093, .207);
  // A real opening, with the leaf parked against the corridor wall.
  box(m.walnut, door, 1.472 * -side, 1.138, .125, 1.395, 2.268, .068);
  box(m.metal, door, 1.05 * -side, 1.119, .201, .033, .454, .039);
  for (const h of [.954, 1.295]) box(m.metal, door, 1.05 * -side, h, .179, .035, .039, .078);
}

function westernRoom(k: Cssc, f: Face) {
  const { m } = k;
  // Twin photographs looking across and down the 899 boardroom show
  // a warm recessed perimeter, folding projection screen and a projector.
  box(m.ivory, f, 0, 3.148, 0, 7.608, .104, 11.625);
  box(m.lamp, f, 0, 3.086, .031, 3.187, .023, 7.111);
  for (const s of pair) {
    box(m.ivory, f, s * 3.331, 2.976, 0, .943, .318, 11.576);
    box(m.lamp, f, s * 2.769, 3.018, 0, .201, .044, 9.636);
    box(m.ivory, f, 0, 2.977, s * 5.308, 5.733, .317, .979);
    box(m.lamp, f, 0, 3.017, s * 4.719, 5.413, .045, .21);
    box(m.leather, f, s * 2.203, 2.377, -5.617, .267, .198, .244);
    box(m.graphite, f, s * 2.203, 2.394, -5.487, .237, .154, .021);
    box(m.metal, f, s * 1.523, 2.634, -5.693, .074, .087, .128);
    for (let i = -2; i <= 2; i++) box(m.vents, f, s * 3.38, 2.809, i * 2.099, .179, .021, .322);
  }
  box(m.graphite, f, 0, 1.624, -5.638, 3.412, 1.931, .079);
  box(m.ivory, f, 0, 1.617, -5.573, 3.321, 1.859, .058);
  box(m.metal, f, 0, 2.642, -5.61, 3.532, .124, .168);
  box(m.graphite, f, 0, .639, -5.564, 3.428, .049, .088);
  box(m.metal, f, 0, 2.933, -.945, .067, .356, .067);
  box(m.ivory, f, 0, 2.723, -.945, .547, .172, .413);
  box(m.vents, f, .102, 2.715, -1.152, .271, .108, .021);
  m.graphite.strut(f(-.153, 2.734, -1.102), f(-.153, 2.734, -1.208), .14, 12);
  m.green.strut(f(-.153, 2.734, -1.174), f(-.153, 2.734, -1.214), .093, 10);
  box(m.glassBand, f, -.152, 2.734, -1.203, .081, .081, .008);
  // Stepped wall pier and the low service cupboards on the far side.
  box(m.marble, f, 3.525, 1.505, .73, .403, 3.029, 1.061);
  for (const z of [-1.39, 2.869]) {
    box(m.walnut, f, 3.449, .411, z, .553, .822, 2.765);
    box(m.marble, f, 3.407, .837, z, .62, .052, 2.792);
    for (let j = -1; j <= 1; j++) box(m.chrome, f, 3.153, .668, z + .803 * j, .093, .023, .264);
  }
  pot(k, f, 3.392, .863, 2.108, .416);
  drum(m.chrome, f, 3.333, -2.021, .862, 1.135, .081, .083, 10);
  drum(m.leather, f, 3.333, -2.021, 1.127, 1.163, .083, .048, 10);
}

function easternRoom(k: Cssc, f: Face) {
  const { m } = k;
  // The east block has a flat acoustic grid, light panels, two monitors
  // and roll-down shades instead of the western recessed light ceiling.
  box(m.ivory, f, 0, 3.121, 0, 7.609, .108, 11.599);
  for (let i = -6; i <= 6; i++) box(m.metal, f, i * .581, 3.063, 0, .009, .011, 11.572);
  for (let i = -9; i <= 9; i++) box(m.metal, f, 0, 3.061, i * .61, 7.563, .012, .011);
  for (const z of [-3.35, -1.525, .305, 2.135, 3.965]) {
    for (const s of [-1, 0, 1]) {
      box(m.metal, f, s * 2.616, 3.044, z, s ? .571 : 1.152, .039, .601);
      box(m.lamp, f, s * 2.616, 3.021, z, s ? .527 : 1.108, .028, .56);
    }
    for (const s of pair) {
      box(m.vents, f, s * 1.443, 3.043, z, .416, .05, .406);
      for (let n = -2; n <= 2; n++) box(m.ivory, f, s * 1.443 + n * .072, 3.016, z, .024, .017, .346);
    }
  }
  box(m.graphite, f, 0, 1.625, -5.693, .908, .53, .111);
  box(m.graphite, f, 3.672, 1.683, -.227, .154, .437, .714);
  display(k, f, 0, 1.625, -5.62, 2.524, 1.449);
  display(k, axis(f, 3.645, -.227, pi / 2), 0, 1.683, .078, 1.946, 1.115);
  box(m.graphite, f, 0, 2.397, -5.588, .241, .097, .122);
  drum(m.leather, f, 0, -5.596, 2.425, 2.579, .078, .074, 8);
  box(m.blue, f, 0, 2.501, -5.511, .064, .053, .037);
  const left = axis(f, -3.635, 0, -pi / 2);
  box(m.metal, left, 0, 3.027, .046, 11.425, .096, .143);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.623;
    pane(m.ivory, left, x - .801, x + .801, .23, 3.027, .064);
    box(m.metal, left, x, .216, .064, 1.586, .036, .058);
  }
  box(m.leather, f, 3.703, 1.536, -3.729, .063, .206, .126);
  box(m.blue, f, 3.665, 1.539, -3.729, .015, .148, .092);
}

export function csscRooms(k: Cssc) {
  // The operator lists China Marine Equipment on 7F. The east meeting
  // room's storey and each room's exact location within the floor are
  // inferred. Keep the access corridors and window cut-outs in one frame.
  const west = axis(k.west, 0, westFront - face, 0, westLevel);
  const east = axis(k.east, 0, eastFront - face, 0, eastLevel);
  gallery(k, west, -1, westClear);
  partitions(k, west, -1);
  westernRoom(k, west);
  boardTable(k, west, false);
  gallery(k, east, 1, eastClear);
  partitions(k, east, 1);
  easternRoom(k, east);
  boardTable(k, east, true);
}
