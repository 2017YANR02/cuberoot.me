import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { at, both, edge, elevation, frame, shedKit, type ShedKit } from './space-shanghai-banks31-laobaidu-zhang-sheds-kit';
import { sheds } from './space-shanghai-banks31-laobaidu-zhang-sheds-plan';
import { pitch, walls } from './space-shanghai-banks31-laobaidu-zhang-sheds-roof';
import { block, length, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const { workshop, corner, red, outbuildings } = sheds;

// Irregular service buildings west of #1888. Roof colours and the two
// broken ridgelines follow the Zhangjiabang Road aerial view.
function main(k: ShedKit) {
  const [a, b, c, d, e, f, g] = workshop.ring, h = 7.593;
  walls(k, workshop.ring, h, k.red);
  pitch(k, [b, c, d, a], h, 10.343, k.blue, k.blue);
  pitch(k, [a, e, f, g], h, 8.631, k.blue);
  elevation(k, a, b, h, 6, 2, 2, true);
  elevation(k, b, c, h, 6);
  elevation(k, c, d, h, 4, 2);
  elevation(k, d, e, h, 4, 2, 2, true);
  elevation(k, e, f, h, 2, 1, 2, true);
  elevation(k, f, g, h, 13, 3, 2, true);
  elevation(k, g, a, h, 3);
  const face = edge(e, f);
  for (let j = 0; j < 25; j++) {
    const u = -4.476 + j * .373;
    k.box(k.blue, face, u, 4.034, .063, .107, 3.422, .154);
  }
  k.box(k.blue, face, 0, 3.739, .798, 9.72, .143, 1.654);
  k.box(k.enamel, face, 0, 3.686, 1.617, 9.784, .246, .126);
  for (const u of [-4.23, -1.812, .73, 4.246])
    k.aluminium.strut(face(u, 3.166, .073), face(u, 3.689, 1.492), .072);
}

function small(k: ShedKit) {
  const [a, b, c, d, e, f, g] = corner.ring, h = 7.878;
  walls(k, corner.ring, h, k.blue);
  pitch(k, [a, b, f, g], h, 9.412, k.blue);
  pitch(k, [c, d, e, f], h, 8.797, k.blue);
  k.blue.triangle(frame(b[0], h, b[1]), frame(c[0], h, c[1]), frame(f[0], h, f[1]));
  elevation(k, a, b, h, 4, 1);
  elevation(k, b, c, h, 1);
  elevation(k, c, d, h, 1, 0, 2, true);
  elevation(k, e, f, h, 2);
  elevation(k, f, g, h, 4, 1);
  elevation(k, g, a, h, 1);
  const f1 = edge(a, b);
  const f2 = edge(c, d);
  k.box(k.blue, f1, 0, 3.453, .217, 16.872, .229, .491);
  k.box(k.blue, f2, 0, 3.713, .107, 7.159, .211, .274);
  k.box(k.enamel, f1, -2.005, 3.227, .521, 3.963, .124, 1.094);
  for (let i = 0; i < 4; i++) {
    if (i === 1) continue;
    const u = (i - 1.5) * 4.087;
    for (let j = -5; j <= 5; j++)
      sheet(k.aluminium, f1, 1.212, 3.139, u + j * .315 - .015, u + j * .315 + .015, .235);
    for (const y of [1.2, 2.176, 3.1]) k.box(k.ivory, f1, u, y, .207, 3.423, .051, .104);
  }
}

function row(k: ShedKit) {
  for (let i = 0; i < outbuildings.length; i++) {
    const { plan, eaves, peak } = outbuildings[i];
    const [a, b, c, d] = plan, m = i ? k.tile : k.enamel;
    walls(k, plan, eaves, i ? k.red : k.aluminium);
    pitch(k, i ? plan : [b, c, d, a], eaves, peak, m, m, i === 0);
    elevation(k, a, b, eaves, i ? 3 : 2);
    elevation(k, b, c, eaves, i ? 1 : 3, i ? 0 : 1, 2, i === 0);
    elevation(k, c, d, eaves, i ? 3 : 2);
    elevation(k, d, a, eaves, i ? 1 : 3);
    if (!i) {
      const f = edge(b, c);
      k.box(k.enamel, f, 0, 2.873, .314, 10.402, .259, .734);
      k.box(k.blue, f, 0, 3.128, .284, 10.457, .082, .718);
      k.box(k.enamel, f, 0, eaves - .191, .141, 10.533, .272, .354);
      for (let j = 0; j < 5; j++) {
        const u = (j - 2) * 2.484;
        k.aluminium.strut(f(u, 2.826, .664), f(u, 2.417, .074), .064);
      }
      for (const s of both) {
        const u = s * 4.844;
        k.box(k.enamel, f, u, .036, .227, .168, eaves - .164, .45);
        k.box(k.ivory, f, u, .148, .237, .188, .491, .481);
      }
    }
  }
}

function house(k: ShedKit) {
  const [a, b, c, d] = red.ring, h = 7.567;
  walls(k, red.ring, h, k.red);
  pitch(k, [b, c, d, a], h, 9.781, k.tile, k.tile, false);
  elevation(k, a, b, h, 2);
  elevation(k, b, c, h, 4, 2);
  elevation(k, c, d, h, 2, 1);
  elevation(k, d, a, h, 4);
  const f = edge(b, c);
  for (const s of both) {
    k.box(k.red, f, 1.873 + 1.606 * s, -.191, .62, .231, 3.595, .234);
    k.box(k.ivory, f, 1.873 + 1.606 * s, .043, .62, .296, .627, .303);
  }
  k.box(k.tile, f, 1.873, 3.397, .667, 4.161, .186, 1.422);
  k.box(k.aluminium, frame, 7.832, -.372, -7.488, 6.471, .388, 5.438);
  for (const x of [4.948, 7.931, 10.839]) {
    k.box(k.ivory, frame, x, .016, -7.47, .063, .023, 5.281);
    k.box(k.charcoal, frame, x - 1.38, .016, -9.566, 1.466, .154, .173);
  }
  carRow(k, sheds.cars);
  const tree = courtyardTrees(k.site, 'Service yard trees', 0x405b34, .027, .667);
  for (const [i, [x, z]] of sheds.trees.entries()) {
    tree([...at(x, z)(0, -.043), 3.458, 7.929 + .862 * Math.sin(i * 2.613), 3.022, 2.714,
      1.472 * i, i % 3 ? 1 : 2, 17211 + i]);
  }
}

function site(name: string, key: string, make: (k: ShedKit) => void, foot?: { way: number; ring: Plan }): ShanghaiSite {
  return {
    key, ways: foot ? [foot.way] : [], requires: foot ? undefined : sheds.requires,
    build(lots, material) {
      const m = block('Zhangjiabang ' + name, sheds.anchor, lots, material);
      if (foot) {
        const ring = m.outline(foot.way);
        if (ring.length !== foot.ring.length ||
          ring.some((p, j) => length(p, planPoint(frame, ...foot.ring[j])) > .028))
          throw Error('Recheck the service yard west of Pudong Hotel');
      }
      const k = shedKit(m);
      make(k);
      return k.done();
    },
  };
}

export const zhangShedsSites: ShanghaiSite[] = [
  site('Workshop', workshop.key, main, workshop),
  site('Corner', corner.key, small, corner),
  site('Yard sheds', sheds.key, row),
  site('Red roof', red.key, house, red),
];
