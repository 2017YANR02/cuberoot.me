import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { activity } from './space-shanghai-banks31-laobaidu-pudian-club-plan';
import { arcade, both, right, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';

const { station: [l, a, r, b], posts } = activity;

function kiosk(k: LaneKit, font: Font) {
  const { at, frame, box, charcoal, stone, aluminium, ivory } = k;
  const x = (l + r) / 2, z = (a + b) / 2, w = r - l, d = b - a;
  box(stone, frame, x, -.367, z, w, 2.954, d);
  box(ivory, frame, x, 2.551, z, w + .159, .152, d + .227);
  arcade(k, at(x, b), 2.712, w + .241, .307, -d - .108, .185, 9);
  for (const [face, span] of [[at(x, b), w], [at(l, z, -right), d]] as const) {
    for (let j = 0; j < 7; j++) {
      const y = .184 + j * .356;
      sheet(aluminium, face, y, y + .018, -span / 2, span / 2, .018);
      for (let i = 0; i < 7; i++) {
        const u = -span / 2 + (i + (j % 2) * .5) * .974;
        if (u + .031 > span / 2) break;
        sheet(aluminium, face, y, y + .358, u, u + .018, .021);
      }
    }
  }
  const f = at(l, z, -right);
  for (const s of both) {
    const u = s * 1.593;
    box(charcoal, f, u, .089, .071, 2.709, 1.998, .105);
    for (const q of both) {
      box(aluminium, f, u + .634 * q, .134, .141, 1.226, 1.887, .064);
      for (let i = 0; i < 4; i++) {
        const h = .227 + i * .094;
        sheet(charcoal, f, h, h + .047, u + .634 * q - .484, u + .634 * q + .47, .184);
      }
    }
    box(s > 0 ? charcoal : k.enamel, f, u, 1.993, .097, 2.673, .473, .216);
    if (s > 0) printSign(k.site.g, f, font, '干垃圾', [u, 2.229, .235], .858, .254, ivory.material);
    else {
      for (let i = 0; i < 3; i++) {
        const p = (v: number, h: number) => f(u + v * Math.cos(i * 2.094) - h * Math.sin(i * 2.094),
          2.188 + v * Math.sin(i * 2.094) + h * Math.cos(i * 2.094), .237);
        ivory.strut(p(-.124, -.073), p(.054, -.073), .031);
        ivory.triangle(p(.047, -.128), p(.125, -.073), p(.047, -.013));
      }
    }
  }
  const side = at(x, b);
  box(charcoal, side, .103, .692, .063, 1.537, 1.458, .099);
  sheet(ivory, side, .756, 2.101, -.581, .806, .134);
  sheet(k.enamel, side, 1.837, 2.049, -.515, .738, .15);
  for (let i = 0; i < 8; i++) {
    const y = 1.731 - i * .113;
    sheet(aluminium, side, y, y + .023, -.482, .673 - .121 * (i % 3), .148);
  }
}

function utility(k: LaneKit) {
  const { box, frame, aluminium, charcoal, ivory } = k;
  const high = 7.462;
  for (const [i, [x, z]] of posts.entries()) {
    const h = i === 2 ? 3.668 : high;
    aluminium.strut(frame(x, -.376, z), frame(x, h, z), i ? .156 : .214, 8);
    box(k.stone, frame, x, -.372, z, .314, .806, .316);
    if (i === 0) {
      const u = frame(x, h - .432, z);
      aluminium.strut(u, frame(x + .639, h, z + .724), .087);
      aluminium.strut(frame(x + .639, h, z + .724), frame(x + 1.392, h, z + 1.514), .073);
      box(charcoal, frame, x + 1.47, h - .116, z + 1.602, .827, .181, .462);
      box(k.bulb, frame, x + 1.47, h - .164, z + 1.602, .71, .063, .354);
      box(charcoal, frame, x, 3.788, z, .192, .112, 1.237);
      for (const s of both) {
        box(ivory, frame, x, 3.899, z + .514 * s, .239, .176, .119);
        box(charcoal, frame, x - .12, 3.914, z + .514 * s, .067, .107, .093);
      }
    }
    if (i < 2) {
      for (const y of [6.257, 6.712]) box(aluminium, frame, x, y, z, 1.229, .083, .142);
    }
  }
  const [p, q] = posts;
  for (let j = 0; j < 5; j++) {
    const a = .241 * (j - 2), h = j % 2 ? 6.438 : 6.934;
    const curve = (t: number): Vec3 => frame(p[0] * (1 - t) + q[0] * t + a,
      h - (1.123 + j * .12) * t * (1 - t), p[1] * (1 - t) + q[1] * t);
    const m = j === 2 ? .054 : .023;
    charcoal.chain(Array.from({ length: 8 }, (_, i) => curve(i / 7)), m);
    charcoal.chain([curve(0), frame(1.019 + a, h - .179, 14.655), frame(1.367 + a, h, 7.502)], m);
    charcoal.strut(curve(1), frame(.675, h - .163 + a, 24.218), m);
  }
  const loop = (theta: number) => frame(q[0] + .136, 6.375 + .367 * Math.sin(theta), q[1] + .367 * Math.cos(theta));
  charcoal.chain(Array.from({ length: 15 }, (_, i) => loop(i * 2 * Math.PI / 15)), .073, 4, true);
}

export function fixtures(k: LaneKit, font: Font) {
  kiosk(k, font);
  utility(k);
}
