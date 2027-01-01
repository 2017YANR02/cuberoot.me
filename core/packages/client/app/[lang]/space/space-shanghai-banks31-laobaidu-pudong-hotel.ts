import { podium } from './space-shanghai-banks31-laobaidu-pudong-hotel-front';
import {
  anchor, at, bays, both, east, floor, frame, hotelKit, lobby, main, outline, pavement, wing, type HotelKit,
} from './space-shanghai-banks31-laobaidu-pudong-hotel-kit';
import { plant } from './space-shanghai-banks31-laobaidu-pudong-hotel-roof';
import { block, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// The north building at 1888 South Pudong Road ends at floor five.
// https://www.meet-in-shanghai.net/cn/hotels/pudong-hotel-shanghai-656711/
const way = 1429938675;
const tower: Plan = [
  [16.174, 29.26], [16.174, 50], ...outline.slice(2, 9), [49.353, 29.26],
];

function blade(k: HotelKit, f: Face, w: number, top: number) {
  const { box, glass, steel, silver, shade } = k;
  const projection = .146;
  sheet(glass, f, .179, top, -w / 2, w / 2, .03, 0, 0, 4, 20);
  for (const s of both) {
    box(shade, f, s * (w / 2 - .169), 0, .036, .318, top, .126);
    box(steel, f, s * (w / 2 - .338), 0, .08, .134, top, projection);
  }
  for (let j = -1; j <= 1; j++) sheet(steel, f, .246, top, j * w / 4 - .043, j * w / 4 + .043, .094);
  for (let i = 0; i < 20; i++) {
    const y = i < 5 ? lobby + i * (wing - lobby) / 4 : wing + (i - 4) * floor;
    box(silver, f, 0, y - .218, .075, w, .221, projection);
    sheet(steel, f, y - 1.394, y - 1.285, -w / 2, w / 2, .072);
  }
}

// Each convex return is glazed around a different axis. Keep these as a
// single UV run instead of restarting the window pattern at each segment.
function bow(k: HotelKit, f: Face, w: number) {
  const { glass, steel, silver } = k;
  const point = (u: number, h: number, out: number) => f(u, h, .267 + .579 * (1 - 4 * u * u / (w * w)) + out);
  for (let j = 0; j < 8; j++) {
    const a = (j - 4) * w / 8, b = a + w / 8;
    const segment: Face = (x, y, z = 0) => point(x, y, z);
    sheet(glass, segment, wing - .242, main, a, b, 0, .5 * j, 0, .5 * j + .5, 15);
    for (let i = 0; i < 16; i++) {
      const y = wing + i * floor;
      sheet(steel, segment, y - .11, y + .124, a, b, .033);
    }
    if (j % 2 === 0) silver.strut(point(a, wing, .057), point(a, main, .057), .095);
  }
}

function body(k: HotelKit) {
  const { box, slate, steel, shade } = k;
  k.slab(k.granite, outline, -.37, pavement);
  k.slab(slate, outline, pavement, wing);
  k.slab(slate, tower, wing, main);
  // North and west guest-room elevations, interrupted by the lift core.
  bays(k, at(32.763, 29.26, Math.PI), 32.724, 10, wing, main, 15, .552, .326, 18);
  bays(k, at(16.174, 38.61, -east), 11.872, 4, wing, main, 15, .517, .383, 3);
  bays(k, at(29.097, 29.26, Math.PI), 21.83, 7, pavement, wing, 5, .561, .355, 12, true);
  for (let i = 0; i < 15; i++) {
    const y = wing + i * floor + 1.228;
    sheet(shade, at(16.174, 47.213, -east), y, y + .798, -.496, .496, .063);
    sheet(shade, at(21.605, 50), y, y + .751, -1.091, -.351, .039);
  }
  bays(k, at(32.877, 53.263), 11.483, 5, pavement, main, 20, .376, .694, 24);
  bays(k, at(49.353, 36.804, east), 14.713, 6, wing, main, 15, .398, .465, 22);
  bays(k, at(26.94, 51.628, -east), 2.739, 1, pavement, main, 20, .612, .456, 19);
  for (const x of [26.96, 38.851]) {
    box(steel, frame, x, 0, 53.337, .568, main + .654, 1.019);
    box(k.silver, frame, x, .154, 53.852, .31, main + .431, .075);
  }
  blade(k, at(42.441, 56.882), 7.146, main);
  blade(k, at(38.868, 55.072, -east), 3.611, main);
  blade(k, at(46.018, 54.118, east), 5.526, main);
  blade(k, at(47.695, 51.354), 3.299, main);
  blade(k, at(49.353, 46.331, east), 9.948, main);
  bow(k, at(47.684, 51.354), 3.178);
  bow(k, at(49.353, 47.782, east), 6.8);
}

export const pudongHotel: ShanghaiSite = {
  key: 'laobaiduPudongHotel', ways: [way],
  build(lots, material) {
    const site = block('Pudong Hotel', anchor, lots, material);
    const plan = site.outline(way);
    if (plan.length !== outline.length || plan.some((p, i) => length(p, planPoint(frame, ...outline[i])) > .073))
      throw Error('Recheck the two wings and service lane at Pudong Hotel');
    const k = hotelKit(site);
    body(k);
    podium(k);
    plant(k);
    return k.done();
  },
};
