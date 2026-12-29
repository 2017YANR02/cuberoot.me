import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { L, orbitKit, pi } from './space-shanghai-west-orbit-kit';
import type { Vec3 } from './space-state';

// Wutopia Lab, CreatAR Images, 2F public washroom vestibule, photo 040.
// https://www.gooood.cn/west-bund-orbit-by-wutopia-lab.htm
// Four dark points on the water below the circular light are interpreted
// as jets. Scaled from the existing 1.252 m clear bowl in orbit-rooms,
// the 48 mm collars, 710 mm pitch circle and wave shapes are estimates.
export const westRoomsOrbit: ShanghaiSite = {
  key: 'westRoomsOrbit',
  ways: [],
  requires: [1376876640],
  build(lots, material) {
    const k = orbitKit(lots, material, true);
    const { m, drum, strip } = k;
    const u = -8.648, v = 8.721, water = L + .026 + .889;
    for (let i = 0; i < 4; i++) {
      const a = i * pi / 2;
      const x = u + .355 * Math.cos(a), z = v + .355 * Math.sin(a);
      drum(x, z, water - .006, water + .005, .024, m.silver, 16, .019);
      drum(x, z, water + .002, water + .006, .013, m.slate, 16);
      // Two unequal curled shoulders per jet. Sink both feet through the
      // existing glass and keep the original fine rings visible between wakes.
      for (const side of [-1, 1]) {
        const point = (t: number, lane: number): Vec3 => {
          const swell = Math.sin(pi * t);
          const angle = a + t * (side > 0 ? 1.32 : .93);
          const r = .355 + side * (.009 + .147 * t) + lane * (.006 + .022 * swell);
          const h = (1 - Math.abs(lane)) * (.007 * (1 - t) + .017 * swell) - .0015;
          return [u + r * Math.cos(angle), water + h, v + r * Math.sin(angle)];
        };
        const lanes = [1, .15, -.15, -1];
        for (let j = 0; j + 1 < lanes.length; j++) {
          strip(j === 1 ? m.pearl : m.glass, 22, t => [point(t, lanes[j]), point(t, lanes[j + 1])]);
        }
      }
    }
    const group = k.complete();
    group.name = 'West Bund Orbit miniature vortex jets';
    return group;
  },
};
