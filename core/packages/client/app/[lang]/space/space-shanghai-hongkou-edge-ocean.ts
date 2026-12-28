import { depth, oceanStudio, pi, span, stair, turn, wing, type Mat } from './space-shanghai-bund-ocean-hotel-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Ocean Hotel, 1171 East Daming Road, Huoshan Road flank.
// Plan: Time + Architecture 2025/4, fig. 7, https://www.sohu.com/a/962646810_121124716
// Hotel planting reference: https://ak-d.tripcdn.com/images/0203l12000837suqz1CB5_R_1500_1000_R5.webp
// Extend the arrival court's low stone beds and clipped foliage. Bed
// lengths, spacing and paving joints are estimates on the hotel bay grid.
export const oceanEdge: ShanghaiSite = {
  key: 'oceanHotelHuoshanWalk',
  ways: [],
  requires: [310766269],
  build(lots, material, font) {
    const { m, solid, oval, parts, complete } = oceanStudio(lots, material, font);
    const f = turn(wing(-1), -span - stair, 0, pi / 2);
    const run = depth + 32.8;
    // Perpendicular offsets to the hotel-side edge of the 6 m carriageway
    // (39675393, [594.3,-150.8] to [642.9,-205.5]), less 60 mm clearance.
    const curb = (s: number) => 4.225 + .0599484 * s;
    const base = material(0x595954, .055, .82, .04);
    const stone = material(0xc4bbaa, .066, .75, .087);
    const coping = material(0xdad2bf, .06, .66, .124);
    const shade = material(0x2c4829, .025, .79, .071);
    base.name = 'Huoshan Road hotel footing and joints';
    stone.name = 'Huoshan Road hotel granite flags';
    coping.name = 'Huoshan Road hotel kerb and trim';
    shade.name = 'Huoshan Road hotel shaded leaves';
    m.dark.name = 'Huoshan Road hotel planter sides';
    m.leaf.name = 'Huoshan Road hotel hedge tips';

    // Keep the inner side parallel to the gable and the outer edge on
    // the surveyed street angle. The foundation enters the ground by 88 mm.
    function course(mat: Mat, a: number, b: number, y: number, top: number,
      inside: (s: number) => number, outside: (s: number) => number) {
      const section = (h: number) => [f(-a, h, inside(a)), f(-b, h, inside(b)),
        f(-b, h, outside(b)), f(-a, h, outside(a))];
      const l = section(y), u = section(top), bin = parts(mat);
      bin.quad(u[0], u[1], u[2], u[3]);
      bin.quad(l[3], l[2], l[1], l[0]);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        bin.quad(l[i], l[j], u[j], u[i]);
      }
    }
    course(base, .012, run - .012, -.44, .128, () => -.077, s => curb(s) - .012);
    const rows = 6;
    for (let i = 0; i < 49; i++) {
      const a = i + .019, b = i + .981;
      const line = (s: number, row: number) => -.031 + (curb(s) - .191) * row / rows;
      for (let j = 0; j < rows; j++)
        course(stone, a, b, .103, .149, s => line(s, j) + .008, s => line(s, j + 1) - .008);
      course(coping, a, b, -.115, .169, s => curb(s) - .204, curb);
    }

    // Pair adjacent windows; leave a break at the change in storey count.
    // Keep the planted area below the first sill and off the through path.
    for (let i = 0; i < 6; i++) {
      const bay = i < 2 ? depth / 2 : (run - depth) / 4;
      const s = i < 2 ? (i + .5) * bay : depth + (i - 1.5) * bay;
      const w = bay - 1.17;
      solid(f, m.dark, -s, .294, 1.023, w, .362, 1.262);
      solid(f, coping, -s, .472, 1.023, w + .079, .082, 1.336);
      solid(f, shade, -s, .601, 1.023, w - .179, .236, 1.089);
      for (let j = 0; j < 14; j++) {
        const x = -s + (j - 6.5) * (w - .222) / 14;
        const h = .764 + .047 * Math.sin(j * 2.74 + i);
        oval(f, m.leaf, x, h, .848, .409, .281, .432);
        oval(f, shade, x + .053, h - .042, 1.272, .378, .266, .376);
        oval(f, m.leaf, x - .032, h + .045, 1.165, .346, .198, .361);
      }
    }
    const group = complete();
    group.name = 'Ocean Hotel Huoshan Road frontage';
    return group;
  },
};
