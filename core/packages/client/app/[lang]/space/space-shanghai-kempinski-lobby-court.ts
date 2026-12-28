import { pair, pi, type Frame, type Lobby } from './space-shanghai-kempinski-lobby-kit';
import { lift } from './space-shanghai-kempinski-lobby-gallery';
import { planter } from './space-shanghai-kempinski-lobby-reception';
import { loungeChair, table } from './space-shanghai-kempinski-lobby-bar';

const { cos, sin } = Math;

function cart(k: Lobby, f: Frame) {
  const { m } = k;
  f.contact(.5);
  f.box(m.gold, 0, .203, 0, 1.301, .119, .774);
  f.box(m.bloom, 0, .29, 0, 1.248, .062, .714);
  for (const s of pair) {
    for (const t of pair) {
      f.ball(m.lacquer, s * .491, .095, t * .282, .098, .096, .036, 8);
      f.rod(m.bronze, [s * .503, .083, t * .321], [s * .503, .194, t * .321], .063);
      f.rod(m.gold, [s * .589, .22, t * .32], [s * .589, 1.411, t * .32], .038, .038, 6);
    }
    const path = Array.from({ length: 13 }, (_, i) => f.p(.589 * cos(pi * i / 12),
      1.41 + .467 * sin(pi * i / 12), s * (.32 - .245 * sin(pi * i / 12))));
    k.batch(m.gold).chain(path, .038, 6);
    f.rod(m.gold, [s * .582, 1.167, -.329], [s * .582, 1.167, .329], .038);
  }
  f.disc(m.bronze, 0, 1.889, 0, .112, .059, .096, 12);
  f.ball(m.gold, 0, 1.96, 0, .07, .072, .07, 6);
  for (const s of pair) {
    const lg = f.at(s * .249, 0, s * .104);
    const h = s < 0 ? .565 : .766;
    lg.box(s < 0 ? m.wood : m.indigo, 0, .321 + h / 2, 0, .469, h, .575, .06);
    for (const a of pair) {
      lg.box(m.trim, a * .125, .322 + h / 2, 0, .027, h - .035, .59);
      lg.box(m.bronze, a * .083, h + .341, 0, .033, .07, .038);
    }
    lg.box(m.lacquer, 0, .385 + h, 0, .193, .029, .051);
  }
}

function pendants(k: Lobby) {
  const { m, frame } = k;
  for (const [x, z, count] of [[-20.37, -1.051, 5], [9.229, -1.391, 3]]) {
    for (let j = 0; j < count; j++) {
      const v = frame(x + (j - (count - 1) / 2) * 1.269, z);
      const low = 2.029 + .487 * (.5 + .5 * cos(j * 2.73));
      v.rod(m.gold, [0, low + 1.619, 0], [0, 6.56, 0], .021);
      v.lathe(m.light, 0, 0, [[.016, low], [.136, low + .335], [.177, low + .823],
        [.139, low + 1.341], [.014, low + 1.664]], 12);
      for (let i = 0; i < 6; i++) {
        const n = v.at(0, 0, i * pi / 3);
        n.stroke(m.gold, [[0, low, .026], [0, low + .328, .152], [0, low + .829, .194],
          [0, low + 1.361, .152], [0, low + 1.67, .014]], .017);
      }
    }
  }
}

function concierge(k: Lobby) {
  const { m, frame } = k;
  const f = frame(9.145, -8.238);
  f.box(m.stone, 2.369, 3.28, -.178, 18.011, 6.56, .356);
  f.box(m.wood, 0, 2.309, .132, 7.637, 4.618, .264);
  for (let j = 0; j < 27; j++) {
    const x = (j - 13) * .25, h = 1.046 + .687 * (.5 + .5 * cos(j * .61));
    const y = 2.413 + .335 * sin(j * .319 + .5);
    f.box(j % 3 === 2 ? m.gold : m.bronze, x, y, .384, .151, h, .208, 0, 0, -.13);
  }
  f.box(m.light, 0, 4.623, .157, 7.844, .063, .302);
  f.box(m.wood, 0, .533, 2.363, 4.893, 1.066, .981);
  f.box(m.gold, 0, .11, 2.875, 4.937, .114, .067);
  f.box(m.cream, 0, 1.077, 2.356, 5.058, .122, 1.139);
  for (const side of pair) {
    f.box(m.bronze, side * 1.982, 1.173, 2.382, .27, .075, .27);
    f.rod(m.gold, [side * 1.982, 1.166, 2.382], [side * 1.982, 1.582, 2.382], .048);
    f.disc(m.light, side * 1.982, 1.61, 2.382, .209, .329, .17, 11);
    f.lamp(side * 1.981, 1.454, 2.538);
    f.box(m.lacquer, side * .745, 1.172, 2.301, .29, .062, .206);
    f.box(m.bronze, side * .745, 1.217, 2.289, .071, .169, .043);
    f.box(m.lacquer, side * .745, 1.388, 2.287, .446, .27, .042, 0, -.121);
  }
  for (const x of [5.946, 9.174]) lift(k, f.at(x, 0));
  cart(k, frame(4.369, -6.09, -.278));
  planter(k, frame(3.606, -2.874), 1.379);
  planter(k, frame(12.783, -6.307), 1.29);
  for (const [x, z] of [[17.902, -3.581], [-21.53, -5.636]]) {
    const nook = frame(x, z, -.256);
    table(k, nook, false);
    for (const s of pair) loungeChair(k, nook.at(.987 * s, 0, s * pi / 2), true);
  }
}

export function court(k: Lobby) {
  const { m, frame } = k, f = frame();
  concierge(k);
  pendants(k);
  // The bar returns stop short of the public cross passage. The two
  // office doors close the service spine behind the long check-in desk.
  f.box(m.wood, -18.584, 3.28, -33.34, 11.537, 6.56, .406);
  f.box(m.stone, -12.941, 3.28, -35.24, .435, 6.56, 3.614);
  f.box(m.stone, 1.115, 3.28, -33.48, 3.16, 6.56, .385);
  f.box(m.stone, -.404, 3.28, -36.58, .301, 6.56, 6.326);
  for (let j = 0; j < 46; j++) {
    const x = -23.961 + j * .238;
    f.box(m.veil, x + .067, 3.114, -33.057, .166, 6.176, .096);
    f.box(m.milk, x + .181, 3.114, -33.032, .099, 6.131, .113);
  }
  for (const x of [-23.675, -18.433, -13.556]) {
    f.box(m.wood, x, 3.24, -32.953, .162, 6.48, .267);
    f.box(m.light, x, 3.07, -32.803, .064, 5.716, .034);
  }
  for (const x of [-12.291, -5.061]) {
    const col = frame(x, -40.374);
    col.box(m.wood, 0, 3.28, 0, 1.191, 6.56, 1.171, .088);
    col.box(m.bronze, 0, .108, 0, 1.248, .216, 1.225);
    for (const side of pair) {
      col.box(m.light, 0, 3.252, .604 * side, .042, 5.136, .041);
      col.box(m.gold, .572 * side, 3.271, .576, .047, 6.536, .064);
    }
  }
  // Recessed transition between the wavy ceiling and the transverse hall.
  for (const z of [-34.183, -37.075, -40.158, -42.697, -47.469, -50.517]) {
    const l = z < -37.5 ? -23.825 : -12.703;
    f.box(m.wood, l / 2, 6.299, z, -l, .522, .321);
    f.box(m.light, l / 2, 6.028, z, -l - .317, .029, .103);
  }
  for (const z of [-12.928, -26.937]) {
    const door = frame(2.505, z + (z > -15 ? 3.421 : -4.76), pi / 2);
    door.box(m.wood, 0, 1.473, 0, 1.564, 2.946, .169);
    for (const s of pair) door.box(m.gold, .556 * s, 1.233, .099, .04, .803, .042);
  }
  planter(k, frame(-2.13, -37.544), 1.32);
  planter(k, frame(-14.054, -31.672), 1.232);
}
