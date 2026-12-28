import type { Vec3 } from './space-state';
import type { MeetingKit } from './space-shanghai-grand-halls-green-kit';

// A new mineral-colour landscape. A series of interlocking washes, thin
// spurs and paired brush marks replaces the need for a photograph or UV map.
export function mountainScreen(k: MeetingKit) {
  const {m, solid} = k;
  const {quad, tri, apply} = k.sheets();
  const half = 4.114, width = 2 * half;
  solid(m.parchment, 0, 2.159, -11.641, 8.26, 3.508, .091);
  const point = (x: number, y: number, layer: number): Vec3 => [x, .421 + y, -11.59 + layer * .0044];
  let seed = 94856;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const peak = (x: number, position: number, width: number) =>
    Math.exp(-(((x - position) / width) ** 2));
  const ridges = [
    (x: number) => 1.85 + .43 * peak(x, -3.6, 1.1) + .59 * peak(x, 2.8, 1.91) + .83 * peak(x, -.4, .73),
    (x: number) => 1.23 + 1.37 * peak(x, -1.81, 1.32) + .79 * peak(x, -.87, .39) + .92 * peak(x, 2.2, 1.36),
    (x: number) => .53 + 1.23 * peak(x, -3.65, 1.83) + 1.39 * peak(x, 1.66, .719) + .81 * peak(x, 3.32, 1.19),
    (x: number) => .21 + .864 * peak(x, -2.21, 1.29) + .514 * peak(x, -3.78, .63) + .749 * peak(x, 3.6, 1.128),
  ];
  const pigments = [
    [m.bud, m.dew, m.seam, m.parchment],
    [m.dew, m.reed, m.bark, m.bud],
    [m.reed, m.blue, m.jade, m.dew],
    [m.jade, m.ink, m.bark, m.reed],
  ];
  const ridgeLine = (i: number, x: number) => {
    const a = x + i * 1.183;
    return Math.max(.121, Math.min(3.185, ridges[i](x) + .103 * Math.sin(6.133 * a) +
      .076 * Math.sin(12.56 * a) + .053 * Math.sin(28.89 * a) + .037 * Math.cos(57.21 * a)));
  };
  const count = 162;
  for (let i = 0; i < ridges.length; ++i) {
    const [wash, shade, light, faint] = pigments[i], layer = i * 5;
    const rim = Array.from({length: count + 1}, (_, j) => {
      const x = width * j / count - half;
      const y = ridgeLine(i, x) + .075 * random();
      const base = .164 + .249 * random(), edge = .674 + .235 * random();
      return [
        point(x, 0, layer), point(x, y * base, layer), point(x, y * edge, layer), point(x, y, layer),
      ];
    });
    for (let j = 0; j < count; ++j) {
      const a = rim[j], b = rim[j + 1];
      const up = b[3][1] > a[3][1];
      const side = Math.sin(.206 * j + i) > .27 + .32 * Math.sin(.364 * j);
      quad(i === 3 ? m.blue : faint, a[0], b[0], b[1], a[1]);
      tri(side ? shade : wash, a[1], b[1], a[2]);
      tri(side && up ? shade : wash, b[1], b[2], a[2]);
      tri(up && random() < .21 ? light : wash, a[2], b[2], a[3]);
      tri(up ? wash : shade, b[2], b[3], a[3]);
      // Dry ochre cuts along the upper edges. Each one stays in its own
      // narrow span, away from the next stroke on this layer.
      if (random() > .44) continue;
      const h = a[3][1] - .441, x = a[3][0];
      tri(up ? shade : light, point(x + .032, h - .016, layer + 1), point(x + .006, h, layer + 1),
        point(x + .008, h * (.41 + .36 * random()), layer + 1));
    }
    // Shreds of mist settle in the cleft, their ends lost behind the
    // silhouettes of nearer crags.
    if (i < 3) for (let j = 0; j < 8; ++j) {
      const x = (.5 - random()) * 3.908;
      const r = .45 + 1.437 * random(), y = 1.542 - i * .419 + j * .089;
      const level = layer + 2;
      const a = point(x - r, y, level), b = point(x - .12 * r, y - .034, level);
      const c = point(x + r, y + .032, level), d = point(x + .16 * r, y + .049, level);
      quad(j % 3 ? faint : m.parchment, a, b, c, d);
    }
  }

  // Pine sprays stand out on the near banks and fade into the blue ridge.
  for (let pass = 0; pass < 2; ++pass) {
    const n = pass ? 39 : 64, pitch = width / n, i = pass + 2;
    for (let j = 0; j < n; ++j) {
      const x = -half + (j + .5) * pitch;
      if (random() < .21 || Math.abs(x - .147) < .623) continue;
      const y = ridgeLine(i, x) * (.55 + .363 * random());
      const h = (.22 + .45 * random()) * (pass ? 1 : .62);
      const lean = (random() - .5) * pitch * .28;
      const pigment = pass ? m.ink : m.jade, layer = 5 * i + 3;
      const stroke = (u: number, v: number, extra = 0) => point(x + u * pitch + lean * v, y + v * h, layer + extra);
      quad(pigment, stroke(-.069, 0), stroke(.057, 0), stroke(.017, .944), stroke(-.018, .937));
      for (let k = 0; k < 6; ++k) {
        const v = .247 + k * .131, r = .491 - .041 * k, bend = (random() - .5) * .046;
        const tone = random() > .17 ? pigment : pass ? m.jade : m.blue;
        const a = stroke(-r, v - bend, 1), b = stroke(.071, v + .015, 1);
        const c = stroke(r * .904, v + bend, 1), d = stroke(0, v + .104, 1);
        tri(tone, a, b, d); tri(tone, b, c, d);
      }
    }
  }
  // The central rapid turns into a silvery eddy beneath the foreground.
  for (let j = 0; j < 25; ++j) {
    const u = j / 24, y = .026 + u * .554;
    const x = .375 * Math.sin(u * 5.4) - .109 + (random() - .5) * .129;
    const r = (.388 - .346 * u) * (.81 + .427 * random());
    quad(j % 4 ? m.dew : m.parchment, point(x - r, y, 20), point(x, y - .008, 20),
      point(x + r, y, 20), point(x, y + .011, 20));
  }
  apply();
}
