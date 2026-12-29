import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import { plot, type Plot } from './space-xuhui-plot';
import { plaza } from './space-xuhui-survey';

// ECADI's dock photographs and lighting description identify wall washers
// and floodlights inside the open shipyard. https://m.thepaper.cn/baijiahao_30976382
// Placement, tilt and six optics per 690 mm bar are estimates. Fit one to
// each intermediate pier's basin-side ledge, between the existing anchor
// bolts on the 1.192 x 1.418 m zinc plate in space-xuhui-theatre-dock.
function washer(p: Plot, station: number, side: number) {
  const axis = .302, deck = plaza + .024;
  const base = offset(245.383, 437.669, axis, station, side * (15.523 - .6));
  const f = facade(p, ...base, axis + (side > 0 ? Math.PI : 0));
  const pivot = deck + .982;
  for (const s of [-1, 1]) {
    // Seat each shoe 10 mm into the existing plate, whose top is deck + .863.
    f.box('steel', s * .367, deck + .871, 0, .1, .036, .158);
    f.box('steel', s * .367, deck + .95, 0, .024, .14, .078);
    f.beam('graphite', [s * .336, pivot, 0], [s * .389, pivot, 0], .039, 8);
    f.box('graphite', s * .392, pivot, 0, .018, .044, .044);
  }

  // Roll the lamp and its reflectors back towards the steel column.
  const c = Math.cos(.14), t = Math.sin(.14);
  const at = (x: number, h: number, z: number) => f.at(x, pivot + c * h + t * z, c * z - t * h);
  const section = (x: number) => [
    at(x, -.054, -.073), at(x, .054, -.073), at(x, .054, .073), at(x, -.054, .073),
  ] as const;
  const a = section(-.345), b = section(.345);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    p.quad('graphite', a[i], a[j], b[j], b[i]);
  }
  p.quad('graphite', a[3], a[2], a[1], a[0]);
  p.quad('graphite', ...b);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * .108;
    const ring = (j: number, r: number, h: number) =>
      at(x + r * Math.cos(j * Math.PI / 4), h, -r * Math.sin(j * Math.PI / 4));
    const centre = at(x, .066, 0);
    for (let j = 0; j < 8; j++) {
      const l = ring(j, .026, .062), r = ring(j + 1, .026, .062);
      p.quad('silver', ring(j, .044, .051), ring(j + 1, .044, .051), r, l);
      p.tri('light', centre, l, r);
    }
  }
}

export const westRoomsDock: ShanghaiSite = {
  key: 'westRoomsDock', ways: [], requires: [863990756],
  build: plot('Gate M shipyard pier uplights', [270, 446], p => {
    for (let i = 1; i < 9; i++) {
      for (const side of [-1, 1]) washer(p, 52 * i / 9, side);
    }
  }),
};
