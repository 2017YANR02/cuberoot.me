import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import type { GuestFixtures } from './space-bund-regent-interiors-guest';
import { guestService } from './space-bund-regent-interiors-service';
import type { Vec3 } from './space-state';

// The sofa and the smaller swivel chair have a continuous rolled back.
// Carry each welt around the arms to the caps where the curve turns in.
function back(k: Studio, chair: boolean) {
  const { m, strip, tube } = k;
  const fabric = chair ? m.blossom : m.boucle;
  const rx = [.825, .843, .868, .909, .934, .943, .921];
  const rz = [.29, .327, .358, .403, .43, .465, .442];
  const radius = [.317, .333, .374, .408, .443, .47, .428];
  const profile = (t: number, layer: number): Vec3 => {
    const a = (chair ? 4.191 : 3.88) * (t - .5), s = Math.sin(a), c = Math.cos(a);
    const y = .605 + (chair ? .199 : .244) * Math.cos((t - .5) * pi);
    const x = (chair ? radius : rx)[layer];
    const z = (chair ? radius : rz)[layer];
    return [x * s, [.279, y - .072, y - .012, y, y - .019, y - .095, .188][layer], -z * c];
  };
  for (let layer = 0; layer < 6; ++layer) {
    strip(fabric, 32, (u, high) => profile(u, layer + Number(high)));
  }
  strip(fabric, 32, (u, outer) => profile(1 - u, outer ? 6 : 0));
  for (const level of [2, 5]) tube(m.linen, samples(32, t => profile(t, level)), .006, 42);
  for (const edge of [0, 1]) {
    const rim = Array.from({ length: 7 }, (_, j) => profile(edge, edge ? 6 - j : j));
    const [x,,z] = profile(edge, 3);
    const cap = new BufferGeometry();
    cap.setAttribute('position', new Float32BufferAttribute([...rim.flat(), x, .409, z + .016], 3));
    cap.setAttribute('uv', new Float32BufferAttribute(new Float32Array(16), 2));
    cap.setIndex(rim.flatMap((_, j) => [7, j, (j + 1) % 7]));
    cap.computeVertexNormals();
    k.add(fabric, cap);
  }
}

function curvedSettee(k: Studio, f: Furniture) {
  const { m, disc, place } = k;
  disc(m.wenge, 0, .054, 0, .767, .108, .361, .962, 36);
  disc(m.gold, 0, .114, 0, .782, .014, .368, 1, 36);
  disc(m.boucle, 0, .209, 0, .837, .178, .428, 1.068, 34);
  back(k, false);
  for (const s of both) {
    place(s * .382, 0, .044, s * .116, () => {
      f.cushion(m.boucle, 0, .359, .032, .786, .746, .227, pi / 2, 0, 16, m.linen);
      f.cushion(m.boucle, 0, .617, -.23, .785, .422, .179, -.159, 0, 16);
      f.cushion(s > 0 ? m.olive : m.blossom, s * .166, .654, -.025, .405, .391, .155,
        -.207, -s * .228, 16, m.linen);
    });
  }
}

function swivelChair(k: Studio, f: Furniture) {
  const { m, disc } = k;
  disc(m.wenge, 0, .06, 0, .331, .12, .332, 1.05, 24);
  disc(m.gold, 0, .122, 0, .37, .017, .374, 1, 24);
  disc(m.blossom, 0, .206, 0, .391, .152, .387, 1.081, 24);
  f.cushion(m.blossom, 0, .352, .069, .705, .699, .213, pi / 2, 0, 16, m.linen);
  back(k, true);
  f.cushion(m.linen, -.036, .609, -.147, .483, .406, .182, -.206, .105, 16);
}

// Small four-petal florets on three irregular flower heads. A single
// mesh shares the existing peony material with the other room details.
function hydrangeas(k: Studio) {
  const { m, ring, rod, turn, strip } = k;
  turn(m.wenge, 0, 0, 0, [[.038, 0], [.049, .003], [.065, .069], [.062, .087],
    [.046, .116], [.039, .114], [.054, .084], [.056, .068], [.038, .011], [.004, .009]], 1, 18);
  ring(m.gold, 0, .108, 0, .051, .003, .051, false, 18);
  for (let i = 0; i < 5; ++i) {
    const a = 2.4 * i + .26, c = Math.cos(a), s = Math.sin(a);
    const length = .108 + .016 * Math.cos(5.8 * i);
    // Two gently folded halves meet along the leaf vein.
    for (const side of both) strip(m.olive, 7, (t, high) => {
      const r = .009 + length * t;
      const u = high === (side > 0) ? side : 0;
      const width = (.002 + .03 * Math.sin(pi * t) ** .78) * u;
      const y = .096 + .054 * Math.sin(2.92 * t) + .008 * t - .008 * Math.abs(u) * Math.sin(pi * t);
      return [c * r + s * width, y, s * r - c * width];
    });
  }
  const xyz: number[] = [], index: number[] = [];
  const up = new Vector3(0, 1, 0);
  for (let j = 0; j < 3; ++j) {
    const a = j * 2 * pi / 3 + .49;
    const x = .06 * Math.cos(a), y = .194 + .024 * Math.cos(5 * j), z = .06 * Math.sin(a);
    rod(m.olive, [0, .069, 0], [x, y, z], .006);
    k.ball(m.petal, x, y, z, .052, .045, .054, 8);
    for (let i = 0; i < 24; ++i) {
      const u = 2.4 * i + a, v = .967 - .061 * i, r = Math.sqrt(1 - v * v);
      const n = new Vector3(r * Math.cos(u), v, r * Math.sin(u));
      const p = new Vector3(x, y, z).addScaledVector(n, .05);
      const across = up.clone().cross(n).normalize();
      const along = n.clone().cross(across);
      for (let b = 0; b < 4; ++b) {
        const angle = b * pi / 2 + u;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const uv = (s: number, t: number, h: number) => p.clone()
          .addScaledVector(across, s * dx - t * dy)
          .addScaledVector(along, s * dy + t * dx).addScaledVector(n, h).toArray();
        const h = .013 + .004 * Math.cos(i * b), base = xyz.length / 3;
        xyz.push(...uv(.014, 0, .003), ...p.toArray(), ...uv(.008, -.007, .003),
          ...uv(.018, -.011, .008), ...uv(.024, -.007, h), ...uv(.026, 0, h - .002),
          ...uv(.024, .007, h + .001), ...uv(.018, .011, .009), ...uv(.008, .007, .003));
        for (let edge = 0; edge < 8; ++edge) index.push(base, base + edge + 1, base + 1 + (edge + 1) % 8);
      }
    }
  }
  const petals = new BufferGeometry();
  petals.setIndex(index);
  petals.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  petals.setAttribute('uv', new Float32BufferAttribute(new Float32Array(xyz.length / 3 * 2), 2));
  petals.computeVertexNormals();
  k.add(m.petal, petals);
}

// Beside two wider beds the drinks cabinet is shorter than in the
// single-bed room. Keep its full depth and begin beyond the foot aisle.
function serviceBar(k: Studio, f: Furniture) {
  const { box, m, place, disc, ring, rod } = k;
  const { water, espresso, gull } = guestService(k);
  box(m.wenge, 0, .084, .272, 1.354, .166, .488);
  box(m.walnut, 0, .487, .293, 1.424, .759, .563, .039);
  box(m.shell, 0, .893, .306, 1.438, .054, .602, .018);
  for (const s of both) {
    box(m.washed, s * .344, .487, .569, .676, .689, .047, .019);
    box(m.bronze, s * .344, .487, .595, .577, .529, .011, .004);
    box(m.washed, s * .344, .487, .603, .566, .516, .009);
    rod(m.bronze, [s * .094, .469, .65], [s * .094, .719, .65], .016);
    for (const y of [.495, .693]) rod(m.gold, [s * .094, y, .607], [s * .094, y, .652], .016);
    for (let i = -2; i <= 2; ++i) box(m.smoke, s * .343 + i * .054, .189, .595, .035, .013, .01);
    box(m.walnut, s * .676, 1.618, .174, .067, 1.398, .337, .021);
  }
  box(m.oak, 0, 1.629, .028, 1.32, 1.436, .071);
  box(m.mirror, 0, 1.316, .071, 1.274, .761, .017);
  box(m.bronze, 0, 1.715, .192, 1.322, .022, .268);
  box(m.glow, 0, 1.697, .294, 1.236, .011, .018);
  box(m.walnut, 0, 2.285, .161, 1.395, .082, .342, .021);
  box(m.wick, 0, 2.239, .274, 1.259, .017, .021);
  rod(m.gold, [-.661, 1.804, .329], [.662, 1.804, .329], .016);
  for (let i = 0; i < 5; ++i) {
    f.bottle(-.525 + .149 * i, 1.726, .175, .279 + .037 * Math.sin(4.3 * i), i % 2 ? m.bronze : m.wenge);
  }
  for (const x of [.259, .391, .518]) f.wineGlass(x, 1.726, .164);
  for (const x of [-.537, -.43]) water(x, .92, .306, .252);
  espresso(.439, .92, .265);
  place(-.054, .92, .388, 0, () => {
    box(m.wenge, 0, .037, 0, .427, .074, .299, .013);
    box(m.gold, 0, .075, 0, .413, .006, .289);
    box(m.walnut, 0, .082, 0, .403, .009, .282);
    box(m.walnut, 0, .197, -.163, .427, .291, .024, .011, -.112);
    box(m.linen, 0, .209, -.148, .391, .244, .01, 0, -.112);
    gull(-.046, .204, -.13, .076);
    gull(.079, .236, -.13, .046);
    box(m.gold, 0, .047, .149, .082, .024, .016);
    for (let n = 0; n < 3; ++n) for (const s of both) {
      const x = -.123 + .124 * n, z = .068 * s;
      const capsule = [m.bronze, m.wenge, m.olive][n];
      disc(capsule, x, .103, z, .027, .036, .027, 1.26, 12);
      disc(m.gold, x, .124, z, .038, .006, .038, 1, 12);
      disc(capsule, x, .128, z, .031, .004, .031, 1, 12);
      ring(m.linen, x, .13, z, .012, .0011, .012, false, 10);
    }
  });
}

function windowBath(k: Studio, guest: GuestFixtures) {
  const { m, box, place } = k;
  box(m.jade, -1.776, .012, 5.922, 1.031, .024, 1.971, .011);
  box(m.jade, -2.269, .591, 5.927, .097, 1.142, 1.943);
  box(m.washed, -2.192, 1.924, 5.936, .246, 1.524, 1.962, .054);
  box(m.bronze, -2.094, 1.15, 5.923, .073, .037, 1.868);
  box(m.glow, -2.096, 1.125, 5.923, .055, .011, 1.839);
  box(m.wenge, -2.185, .957, 5.944, .114, .026, 1.842);
  box(m.gold, -2.127, .956, 5.944, .009, .015, 1.833);
  place(-1.735, .024, 5.919, -pi / 2, () => guest.tub(m.satin, true));
}

function television(k: Studio) {
  const { m, box } = k;
  box(m.walnut, 2.278, 1.394, 3.672, .091, 2.566, 2.689, .041);
  box(m.washed, 2.234, 1.394, 3.672, .049, 2.505, 2.625, .022);
  box(m.bronze, 2.206, 1.37, 3.673, .021, .933, 1.645, .009);
  box(m.piano, 2.178, 1.374, 3.673, .062, .915, 1.627, .018);
  // The existing TV shader uses these local y/z coordinates for the
  // soft window reflection. Leave the set on standby in this room.
  box(m.panorama, 2.141, 1.374, 3.673, .017, .854, 1.574);
  box(m.glow, 2.135, .933, 3.673, .026, .005, .016);
  box(m.wenge, 2.17, .816, 3.673, .114, .029, 1.245, .011);
  box(m.smoke, 2.17, .867, 3.673, .079, .073, .91, .028);
  for (const s of both) box(m.bronze, 2.129, .867, 3.673 + s * .382, .008, .041, .066);
}

export function lounge(k: Studio, f: Furniture, guest: GuestFixtures) {
  const { box, m, place, ring, disc } = k;
  place(-2.299, 0, 4.184, -pi / 2, () => serviceBar(k, f));
  television(k);
  windowBath(k, guest);
  disc(m.river, .474, .006, 5.336, 1.615, .012, 1.57, 1, 48);
  ring(m.grey, .474, .012, 5.336, 1.585, .0045, 1.54, false, 48);
  place(.541, .012, 4.199, 0, () => curvedSettee(k, f));
  place(0, .012, 0, 0, () => {
    place(1.522, 0, 5.944, 1.978, () => swivelChair(k, f));
    const x = .364, z = 5.532;
    disc(m.wenge, x, .002, z, .272, .004);
    f.pedestal(x, z, .493, .673, m.glass, m.wenge);
    // A clear table needs the mount underneath the glass to be visible.
    disc(m.bronze, x, .647, z, .135, .029, .135, 1.117, 20);
    disc(m.gold, x, .666, z, .152, .011, .152, 1, 20);
    disc(m.wenge, x, .672, z, .139, .0017, .139, 1, 20);
    place(x, .673, z, 0, () => {
      place(.024, 0, -.128, -.026, () => guestService(k).teaTable(false));
      f.books(.165, .002, .247, 2);
      place(-.208, .002, .217, 0, () => hydrangeas(k));
      box(m.linen, .31, .001, -.18, .024, .002, .178);
    });
  });
}
