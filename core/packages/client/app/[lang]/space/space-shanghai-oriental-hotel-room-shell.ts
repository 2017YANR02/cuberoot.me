import { both, oval, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { arc, face, perimeter, radial, surface, trim } from './space-shanghai-oriental-hotel-room-craft';
import { roomLights, westRoom } from './space-shanghai-oriental-hotel-room-window';

const { radius, alpha, floor, sill, head, depth } = westRoom;
const ceiling = 2.725;

function glazing(k: Studio) {
  const { m, place, span } = k;
  const lights = roomLights();
  const low = sill - floor, high = head - floor;
  k.strip(m.glass, lights.length - 1, (u, upper) => {
    const [x, z] = lights[Math.round(u * (lights.length - 1))];
    return [x, upper ? high : low, z];
  });
  // The old structure retains its original seven posts, sill, head and
  // fanlight rail. Add internal stops and a low rail like the room photos.
  for (let i = -3; i <= 3; i++) {
    const a = i * alpha / 3, [x, z] = arc(a, .054);
    place(x, 0, z, a, () => {
      const shift = Math.abs(i) === 3 ? -.058 * Math.sign(i) : 0;
      trim(k, m.bronze, shift, high / 2, 0, shift ? .102 : .065, high, .064);
      trim(k, m.walnut, shift, high / 2, .037, .05, high, .011);
    });
  }
  for (let i = 1; i < lights.length; i++) span(lights[i - 1], lights[i], w => {
    const trimEnd = i === 1 ? .012 : i === lights.length - 1 ? -.012 : 0;
    const length = w - 2 * Math.abs(trimEnd);
    for (const [y, h, d] of [[.072, .146, .095], [.736, .058, .078], [high - .512, .059, .067], [high - .057, .119, .081]]) {
      trim(k, m.bronze, trimEnd, y, d / 2 + .003, length + .004, h, d);
      trim(k, m.walnut, trimEnd, y + h / 2 - .006, d + .006, length + .005, .01, .011);
    }
    trim(k, m.shell, trimEnd, .081, .115, length + .009, .125, .076);
  });
  // Lowered, concentric pelmet hides the existing deep stone transom.
  const pelmet = [...perimeter(.087), ...perimeter(1.12).reverse()];
  k.slab(m.plaster, pelmet, high - .063, ceiling - high + .072);
  k.deck(m.linen, pelmet, high - .065, false, .375);
  for (const [d, w] of [[.19, .038], [.307, .032], [1.083, .017]]) {
    const path = perimeter(d, 16);
    for (let i = 1; i < path.length; i++) span(path[i - 1], path[i], length =>
      trim(k, d > 1 ? m.glow : m.bronze, 0, high - .075, 0, length + .001, .014, w));
  }
  for (const side of both) {
    for (let layer = 0; layer < 2; layer++) {
      const w = layer ? .241 : .337;
      const h = high - .086;
      surface(k, layer ? m.grey : m.silk, 42, 9, (u, v) => {
        const a = side * (alpha - (.14 + w * u * (1 + .081 * Math.sin(v * pi))) / radius);
        const p = u * 37.7 + .267 * Math.sin(v * 5.4 + u * 3);
        const d = .199 + .118 * layer + .051 * Math.sin(p) + .012 * Math.sin(2 * p);
        const [x, z] = arc(a, d);
        return [x, h * v + .012 * (1 - v) * (1 + .31 * Math.cos(p)), z];
      }, side > 0);
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = arc(side * (alpha - (.14 + .046 * i) / radius), .31);
      trim(k, m.bronze, x, high - .105, z, .015, .073, .021);
    }
  }
}

function cove(k: Studio) {
  const { m, slab, deck, disc } = k;
  const { spotlight } = furniture(k);
  const x = -.52, z = 3.34, a = 1.72, b = 1.47;
  const room = [...perimeter(.87), ...perimeter(depth).reverse()];
  const aperture = oval(a, b, 60, x, z);
  slab(m.plaster, room, ceiling, .064, [aperture]);
  deck(m.plaster, room, 2.914, false, .37);
  slab(m.plaster, oval(a + .203, b + .203, 60, x, z), 2.772, .156,
    [oval(a + .139, b + .139, 60, x, z)]);
  // The opal return follows the real recess. A fine radial ceiling grid
  // prevents the warm halo from becoming triangular facets after baking.
  surface(k, m.glow, 60, 3, (u, v) => {
    const t = u * 2 * pi;
    return [x + (a + .035 - v * .135) * Math.cos(t), ceiling + .036 + .119 * v,
      z + (b + .035 - v * .135) * Math.sin(t)];
  });
  surface(k, m.plaster, 60, 9, (u, v) => {
    const t = u * 2 * pi;
    return [x + (a - .093) * (.033 + .967 * v) * Math.cos(t),
      2.875 + .018 * Math.sin(pi * v), z + (b - .093) * (.033 + .967 * v) * Math.sin(t)];
  }, true);
  for (const [u, v] of [[-2.58, 1.63], [-2.43, 4.76], [1.78, 1.92], [2.01, 4.23]]) spotlight(u, ceiling, v, 1.06);
  // Smoke detector, sprinkler and window-side return slot.
  disc(m.plaster, x, 2.888, z, .061, .023);
  disc(m.plaster, 1.455, ceiling - .021, 4.88, .069, .046, .069, 1.17, 18);
  for (let i = -3; i <= 3; i++) trim(k, m.grey, 1.455 + i * .013, ceiling - .045, 4.88, .005, .004, .063);
  disc(m.silver, .671, ceiling - .009, 1.64, .046, .019);
  disc(m.plaster, .671, ceiling - .024, 1.64, .034, .014);
  // Lower service ceiling over the vanity and the narrow arrival passage.
  const service = [...perimeter(5.346), ...perimeter(depth).reverse()];
  slab(m.plaster, service, 2.358, .388);
  deck(m.plaster, service, 2.355, false, .33);
  for (const [u, v] of [[-2.14, 6.04], [-.569, 6.58], [1.32, 5.937], [1.33, 6.994]]) spotlight(u, 2.355, v, .94);
  k.place(1.31, 2.539, 5.393, .08, () => {
    trim(k, m.bronze, 0, 0, 0, 1.657, .142, .023);
    for (let i = -3; i <= 3; i++) trim(k, m.washed, 0, i * .019, -.016, 1.66, .006, .014);
    for (let i = -4; i <= 4; i++) trim(k, m.linen, .186 * i, 0, -.022, .009, .144, .006);
  });
}

function entry(k: Studio) {
  const { m, place, box } = k;
  const [x, z] = arc(.098, depth - .078);
  place(x, 0, z, pi + .098, () => {
    box(m.walnut, 0, 1.16, 0, 1.136, 2.32, .096);
    trim(k, m.piano, 0, 1.11, .051, 1.044, 2.207, .014);
    box(m.grey, 0, 1.111, .068, 1.023, 2.174, .048);
    for (const s of both) trim(k, m.walnut, s * .49, 1.114, .095, .011, 2.18, .01);
    face(k, m.bronze, 0, 1.544, .098, .313, .192, .014, .007);
    for (let i = -2; i <= 2; i++) trim(k, m.linen, 0, 1.539 + i * .024, .103, i === 2 ? .123 : .222, .005, .002);
    face(k, m.piano, .367, 1.044, .1, .093, .269, .034, .024);
    k.rod(m.bronze, [.367, 1.01, .106], [.367, 1.01, .177], .035);
    k.rod(m.bronze, [.37, 1.01, .179], [.222, 1.01, .179], .027);
    trim(k, m.gold, .365, 1.117, .114, .043, .006, .004);
    trim(k, m.bronze, 0, .039, .092, 1.015, .046, .009);
    trim(k, m.silver, .286, 2.072, .118, .329, .065, .051);
    k.rod(m.silver, [.384, 2.095, .156], [.123, 2.179, .118], .014);
    k.rod(m.silver, [-.338, 1.396, .103], [-.467, 1.396, .103], .023);
  });
  radial(k, 1, () => {
    place(-.072, 0, 6.397, pi / 2, () => {
      // Four aligned wardrobe leaves, shadow foot, key rails and a shallow
      // recess at the entrance for a carry-on case.
      box(m.walnut, .069, 1.15, .235, 1.64, 2.3, .474);
      trim(k, m.piano, .075, .058, .474, 1.63, .093, .052);
      for (const s of both) {
        for (const t of both)
          box(m.grey, .07 + s * .401, 1.219 + t * .56, .481, .786, 1.111, .032);
        trim(k, m.bronze, .071 + s * .067, 1.227, .512, .01, .126, .032);
      }
      trim(k, m.bronze, .07, 1.222, .497, 1.594, .009, .009);
      trim(k, m.glow, .069, .1, .482, 1.587, .01, .016);
      // A wheeled carry-on with recessed rails, corner protectors and tag.
      place(-1.044, 0, .271, -.107, () => {
        box(m.tea, 0, .335, 0, .391, .526, .248, .041);
        for (const s of both) {
          for (const t of both) k.disc(m.piano, s * .151, .041, t * .088, .027, .08);
          trim(k, m.silver, s * .076, .711, -.067, .016, .249, .015);
          trim(k, m.bronze, s * .193, .333, 0, .009, .447, .027);
        }
        trim(k, m.piano, 0, .841, -.067, .181, .033, .029);
        for (let i = -4; i <= 4; i++) trim(k, m.washed, .036 * i, .34, .125, .006, .402, .004);
        trim(k, m.walnut, .063, .578, .066, .05, .173, .009, -.247, .121);
      });
    });
  });
}

export function shell(k: Studio) {
  const { m, deck, strip, box } = k;
  const path = (a: number, b: number) => [...perimeter(a), ...perimeter(b).reverse()];
  deck(m.oak, path(.016, 5.36), 0, true, .41);
  deck(m.shell, path(5.36, depth), 0, true, .36);
  deck(m.bronze, path(5.353, 5.371), .001, true, .38);
  k.slab(m.walnut, path(.044, depth), -.09, .084);
  strip(m.plaster, 24, (u, high) => {
    const [x, z] = arc((1 - 2 * u) * alpha, depth);
    return [x, high ? 2.758 : -.008, z];
  });
  for (const side of both) radial(k, side, () => {
    box(m.plaster, -side * .039, 1.368, depth / 2, .077, 2.751, depth - .002);
    trim(k, m.walnut, -side * .079, .046, depth / 2, .022, .092, depth);
    trim(k, m.bronze, -side * .084, .096, depth / 2, .013, .009, depth);
  });
  glazing(k);
  cove(k);
  entry(k);
}
