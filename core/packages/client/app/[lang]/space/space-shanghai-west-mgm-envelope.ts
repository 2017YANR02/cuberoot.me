import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { MgmFrame } from './space-shanghai-west-mgm-frame';
import { board, cloth, downlight, flat, lift, socket, tau, wall } from './space-shanghai-west-mgm-detail';

function curtain(k: Studio, x: number, z: number, width: number, h: number, sheer: boolean) {
  const { m } = k;
  const fabric = sheer ? m.silk : m.grey;
  const count = Math.round(width / (sheer ? .052 : .088));
  const fold = (u: number, v: number) => {
    const t = tau * count * u + .37 * Math.cos(v * pi + u * 2.1);
    const spread = .046 * v * (u - .5) + .007 * Math.sin(4 * v - 2 * u);
    const y = h - v * (h - .037) + v * .015 * Math.sin(t * 1.05);
    const wave = (sheer ? .029 : .047) * (1 + .184 * v);
    return [x + u * width + spread, y, z + wave * (Math.sin(t) + .157 * Math.cos(2 * t))] as [number, number, number];
  };
  cloth(k, fabric, count * 7, 6, fold);
  cloth(k, fabric, count * 7, 4, (u, v) => {
    const [a, b, c] = fold(1 - u, v);
    return [a, b, c - .005];
  });
  k.strip(m.silk, count * 7, (u, high) => {
    const [a, b, c] = fold(u, high ? .973 : .977);
    return [a, b, c + .002];
  });
}

export function windows(k: Studio, f: MgmFrame, ceiling: number, guest: boolean) {
  const { m } = k;
  const { width: w, bays, apron: offset, rise } = f;
  const pitch = w / bays;
  const sill = .789 - offset;
  const soffit = ceiling - .237;
  // One glass pane on the exact original plane, between each pair of fins.
  // The external waist and the secondary mullion at half pitch stay on W.
  for (let i = 0; i < bays; i++) {
    const x = (i + .5) * pitch;
    k.pane(x, rise / 2 - offset, 0, pitch, rise);
    board(k, m.bronze, x, (soffit + sill) / 2, .036, .047, soffit - sill, .064);
  }
  const drop = guest ? .218 : .032;
  board(k, m.walnut, w / 2, (sill - drop) / 2, .106, w, sill + drop, .201);
  board(k, m.shell, w / 2, sill, .129, w + .004, .029, .248);
  board(k, m.bronze, w / 2, sill + .024, .04, w, .019, .063);
  board(k, m.walnut, w / 2, (soffit + rise - offset) / 2, .086, w, rise - offset - soffit, .154);
  board(k, m.gold, w / 2, soffit + .012, .169, w, .024, .017);
  for (let i = 0; i <= bays; i++) {
    const x = Math.max(.058, Math.min(w - .058, i * pitch));
    board(k, m.bronze, x, (ceiling + sill) * .5, .076, .115, ceiling - sill, .136);
    board(k, m.gold, x, (soffit + sill) * .5, .149, .049, soffit - sill, .013);
  }
  for (const z of [.242, .357]) board(k, m.bronze, w / 2, soffit + .033, z, w, .03, .041);
  for (const side of both) {
    const size = guest ? .433 : .593;
    curtain(k, side === 1 ? w - size - .088 : .088, .361, size, soffit + .04, false);
    curtain(k, side === 1 ? w - size - .276 : size + .02, .244, .255, soffit + .04, true);
  }
  board(k, m.maple, w / 2, ceiling - .119, .477, w, .249, .097);
  board(k, m.glow, w / 2, ceiling - .212, .426, w, .014, .024);
  for (let i = 0; i < bays; i++) downlight(k, pitch * (i + .5), ceiling, .738);
}

// A short section of the common corridor is reached through the open
// guest-room door. The side return protects the recessed luggage shelves.
function guestEntry(k: Studio, f: MgmFrame) {
  const { m } = k;
  const { width: w, depth: d } = f;
  const door = 2.067, span = 1.115, a = door - span / 2, b = door + span / 2;
  const h = 2.367, hall = 1.906, end = d + hall;
  board(k, m.walnut, a / 2, 1.44, d, a, 2.89, .119);
  board(k, m.walnut, (b + w) / 2, 1.44, d, w - b, 2.89, .119);
  board(k, m.maple, door, (h + 2.93) / 2, d, span, 2.93 - h, .123);
  for (const x of [a, b]) board(k, m.bronze, x, h / 2, d, .066, h, .164);
  board(k, m.bronze, door, h, d, span + .073, .058, .167);
  board(k, m.gold, door, .007, d, span, .014, .16);
  // A leaf swung into the room on the left jamb, with a mortise, eye and
  // two return levers. Its pull stays clear of the wardrobe entrance.
  k.place(a + .027, 0, d - .08, -pi / 2 - .048, () => {
    board(k, m.walnut, .516, 1.165, 0, 1.031, 2.312, .064);
    for (const s of both) {
      board(k, m.maple, .517, 1.172, .036 * s, .937, 2.177, .01);
      board(k, m.piano, .933, 1.081, .05 * s, .078, .294, .022);
      board(k, m.gold, .931, 1.033, .089 * s, .025, .024, .074);
      board(k, m.gold, .869, 1.033, .129 * s, .153, .024, .025);
      k.ball(m.gold, .508, 1.541, .045 * s, .016, .016, .004, 8);
    }
    for (const y of [.256, 1.109, 2.028]) k.disc(m.gold, .014, y, -.031, .016, .108);
  });
  socket(k, b + .23, 1.25, d + .07, 2);
  board(k, m.walnut, w / 2, -.072, d + hall * .5, w, .114, hall);
  flat(k, m.river, w / 2, 0, d + hall * .5, w, hall);
  for (const s of both) board(k, m.gold, w * .5, .0015, d + hall * .5 + s * .631, w, .003, .026);
  wall(k, m.maple, w * .5, 1.35, end, w, 2.7, pi);
  flat(k, m.plaster, w * .5, 2.683, d + hall * .5, w, hall, false);
  wall(k, m.walnut, 0, 1.351, d + hall * .5, hall, 2.702, -pi / 2);
  wall(k, m.walnut, w, 1.351, d + hall * .5, hall, 2.702, pi / 2);
  for (let i = 0; i < 12; ++i) {
    board(k, m.gold, .256 + i * .476, 1.321, end - .008, .014, 2.637, .011);
  }
  board(k, m.bronze, w / 2, .066, end - .014, w, .132, .027);
  board(k, m.glow, w / 2, 2.626, end - .04, w, .032, .051);
  lift(k, w - .015, d + .978, pi / 2, 2.297);
  for (const x of [.914, 2.086, 3.744, 5.109]) downlight(k, x, 2.683, d + .96);
}

export function guestShell(k: Studio, f: MgmFrame) {
  const { m } = k;
  const { width: w, depth: d } = f, h = 2.92;
  board(k, m.walnut, w / 2, -.093, (d + .084) / 2, w, .149, d - .084);
  flat(k, m.oak, w / 2, 0, (d + .103) / 2, w, d - .103, true, .233);
  flat(k, m.plaster, w / 2, h, d / 2, w + .018, d + .009, false, .292);
  for (const s of both) {
    const x = s === 1 ? w - .032 : .032;
    board(k, m.plaster, x, h / 2, d / 2, .064, h, d);
    wall(k, m.maple, x - .035 * s, h / 2, d / 2, d, h, s * pi / 2);
    board(k, m.walnut, x - .046 * s, .052, d / 2, .033, .104, d);
    board(k, m.maple, x - .102 * s, h - .059, 3.43, .137, .122, 5.79);
    board(k, m.glow, x - .151 * s, h - .096, 3.421, .038, .014, 5.773);
  }
  windows(k, f, h, true);
  // Changes of ceiling height over the bath and the vestibule.
  board(k, m.maple, w * .5, 2.772, 6.373, w - .136, .294, .173);
  flat(k, m.plaster, w / 2, 2.64, (d + 6.362) / 2, w - .131, d - 6.362, false);
  board(k, m.piano, 2.851, 2.77, 6.278, 4.837, .106, .025);
  for (let j = 0; j < 4; ++j) board(k, m.bronze, 2.851, 2.736 + j * .022, 6.259, 4.811, .007, .041, .17);
  for (const z of [1.943, 4.12, 5.778]) downlight(k, 2.159, h, z);
  for (const z of [6.95, 8.249, 9.967, 11.429]) downlight(k, 2.072, 2.64, z);
  for (const z of [7.03, 8.678, 9.664, 11.142]) downlight(k, 4.282, 2.64, z);
  for (const z of [8.561, 10.574]) downlight(k, .907, 2.64, z);
  guestEntry(k, f);
}
