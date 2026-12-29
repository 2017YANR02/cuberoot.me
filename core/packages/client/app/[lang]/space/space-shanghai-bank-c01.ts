import type { Vec3 } from './space-state';
import { between, block, front, length, localFace, offsetPoint, panel, roundedPlan, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// East Daming Road 1118, the retail podium, separate from tower 442978951.
// Surveyed perimeter https://www.openstreetmap.org/way/1267704258 (no heights)
// Retail and sunken court https://www.600638.com/index/fdc/info/id/15
// Street fins and display https://www.quanhuaoffice.com/images/hkq/pujiangguoji01.jpg
// Roof layout https://www.pudong.gov.cn/zwgk/azt_cxjsgl/2024/243/331126/ebd77ad9908c41979d15d411c80f8230.pdf#page=36
// The completed atrium has a glazed roof over three galleries and B1.
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230430/368d3e52-32ee-4e1a-8b05-fb922712af65.html
// Storey heights, shop divisions, canopy curvature and planting are estimates.
const way = 1267704258;
const roof = 16.72;

export const bankC01: ShanghaiSite = {
  key: 'bankC01',
  ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Pujiang Finance Plaza retail podium', [571, -36], lots, material);
    const ring = outline(way);
    if (ring.length !== 46 || lots.get('way/' + way)?.minHeight !== 0) throw Error('Check East Daming 1118 plan');
    const batch = (role: string, color: number, metal: number, rough: number, light: number) =>
      new Members(g, finish(role, color, metal, rough, light));
    const stone = batch('graphite stone', 0x475057, .12, .63, .07);
    const shade = batch('charcoal reveals', 0x172635, .46, .34, .056);
    const alloy = batch('silver fins', 0xabbac1, .67, .27, .15);
    const blue = batch('smoked glass', 0x305165, .59, .22, .089);
    const sky = batch('sky reflections', 0x58788b, .57, .19, .14);
    const warm = batch('lit shops', 0xae987a, .46, .28, .79);
    const violet = batch('atrium glass', 0x455879, .46, .2, .62);
    const light = batch('linear lighting', 0xd7f1ff, .25, .34, 1.06);
    const garden = batch('sedum', 0x486446, .035, .82, .06);
    const box = (f: Face, m: Members, size: Vec3, at: Vec3) => panel(g, f, size, at, m.material);
    const loop = [ring[ring.length - 1], ...ring, ring[0]];
    const at = (i: number, out: number) => offsetPoint(loop, i % ring.length + 1, -out);
    const vertex = (i: number, y: number, out: number): Vec3 => {
      const [x, z] = at(i, out);
      return [x, y, z];
    };
    // The back wall is stepped in so the glazed entrances can sit behind
    // the wall line. The plinth starts below street grade (-.352 local).
    g.extrude({ points: ring }, -.43, .325, stone.material);
    g.extrude({ points: ring.map((_, i) => at(i, -.82)) }, -.127, roof + .127, shade.material);

    function shop(f: Face, width: number) {
      const half = width / 2;
      box(f, stone, [width + .42, .302, 1.58], [0, -.245, .06]);
      for (const side of [-1, 1]) {
        box(f, alloy, [.17, 4.98, .875], [side * half, 2.36, -.249]);
        box(f, blue, [half - .08, 3.21, .123], [side * half / 2, 1.49, -.493]);
        box(f, alloy, [.058, 3.25, .089], [side * .033, 1.51, -.406]);
        box(f, light, [half - .07, .036, .023], [side * half / 2, 1.193, -.427]);
        box(f, alloy, [.047, .98, .056], [side * .23, 1.14, -.285]);
        for (const y of [.704, 1.571]) box(f, alloy, [.048, .046, .158], [side * .23, y, -.359]);
        g.beam(f(side * half, 4.56, .08), f(side * half, 3.52, 1.872), .048, alloy.material);
      }
      box(f, sky, [width, 1.73, .111], [0, 3.937, -.494]);
      box(f, shade, [width, .149, .71], [0, 3.139, -.174]);
      box(f, stone, [width, .15, .8], [0, 4.747, -.257]);
      box(f, alloy, [width + .84, .137, 2.11], [0, 3.458, .983]);
      box(f, light, [width + .77, .038, .095], [0, 3.381, 1.959]);
      for (let j = -2; j <= 2; j++) box(f, shade, [.053, .073, 1.78], [j * width / 4, 3.368, .945]);
    }

    // Roll each fin through the surveyed bends, including the narrow
    // notches between the two wings. Each bend shares one miter section.
    sides(ring, (a, b, i, width) => {
      const f = front(a, b);
      const strip = (m: Members, y: number, d: number, h: number, e: number) =>
        m.quad(vertex(i, y, d), vertex(i, h, e), vertex(i + 1, h, e), vertex(i + 1, y, d));
      const fin = (y: number, projection: number, height: number, face: Members) => {
        strip(shade, y, -.013, y, projection);
        strip(face, y, projection, y + height, projection);
        strip(alloy, y + height, projection, y + height, -.013);
      };
      const entrance = [4, 10, 13, 22, 36].includes(i);
      const bays = entrance ? 2 * Math.round(width / 3.76) : Math.max(1, Math.round(width / 1.86));
      const pitch = width / bays;
      if (entrance) shop(f, 2 * pitch);
      for (let j = 0; j < bays; j++) {
        const l = j * pitch - width / 2, r = l + pitch;
        const door = entrance && Math.abs((l + r) / 2) < pitch;
        for (const [level, low, high] of [[0, -.115, 4.78], [1, 5.35, 10.26], [2, 10.83, 15.76]]) {
          if (door && level === 0) continue;
          const zone = (Math.floor((j + 1) / 3) * 7 + i * 11 + level * 17) % 23;
          const glass = zone < (level ? 2 : 6) ? warm : zone < 8 ? violet : zone < 15 ? blue : sky;
          const head = level ? high : 3.152;
          glass.quad(f(l, low), f(r, low), f(r, head), f(l, head));
          if (!level) {
            const upper = zone < 9 ? warm : zone < 17 ? blue : sky;
            upper.quad(f(l, head), f(r, head), f(r, high), f(l, high));
          }
        }
        const bottom = entrance && Math.abs(l) < pitch * 1.1 ? 4.69 : -.117;
        const post = (u: number, y: number, d: number) => f(l + u, y, d);
        shade.quad(post(-.034, bottom, .083), post(.034, bottom, .083), post(.034, 15.83, .083), post(-.034, 15.83, .083));
        for (const dir of [-1, 1]) {
          const u = .034 * dir;
          const low = dir === 1 ? bottom : 15.83, high = dir === 1 ? 15.83 : bottom;
          alloy.quad(post(u, low, -.015), post(u, high, -.015), post(u, high, .083), post(u, low, .083));
        }
      }
      fin(3.097, .229, .125, alloy);
      for (const y of [4.78, 10.26]) {
        strip(shade, y, 0, y + .57, 0);
        fin(y + .127, .395, .176, alloy);
        strip(light, y + .086, .106, y + .127, .106);
      }
      for (const base of [5.33, 10.81]) {
        for (let row = 0; row < 5; row++) fin(base + .152 + row * 1.058, .275, .094, alloy);
      }
      strip(stone, 15.76, 0, roof + .24, 0);
      fin(15.86, .45, .206, alloy);
      fin(16.544, .392, .144, light);
      strip(alloy, roof + .24, 0, roof + .24, -.33);
      strip(stone, roof + .24, -.33, roof, -.33);
      strip(stone, roof, -.33, roof, -.82);

      if (i === 0) {
        // West wing, 10 x 4.5 m lightbox 090440201B3S spans two facets.
        // https://lhsr.sh.gov.cn/cmsres/2f/2f1d9f855a9b43518155ffdc31897e03/af369b88ab4312a551ab6924607e4cc0.pdf#page=59
        const display = front(ring[0], ring[2]);
        box(display, shade, [10, 4.5, .58], [0, 13.25, .298]);
        box(display, alloy, [9.93, 4.43, .071], [0, 13.25, .602]);
        box(display, shade, [9.74, 4.24, .046], [0, 13.25, .647]);
      }
      if (i === 5 || i === 6) {
        box(f, shade, [width - .33, 9.98, .399], [0, 9.736, .236]);
        box(f, violet, [width - .55, 9.76, .034], [0, 9.736, .446]);
      }
    });

    // Shallow barrel vault over the court. The outer two rows narrow
    // toward the ends, following the rounded outline seen from above.
    const atrium = localFace(11, 4, .21);
    const pane = (i: number, j: number): Vec3 => {
      const a = i / 9 - 1, b = j / 5 - 1;
      return atrium(17 * a, roof + .7 + 1.33 * (1 - b * b), 11.7 * b * Math.sqrt(1 - .69 * a ** 6));
    };
    const curb = (a: Vec3, b: Vec3) => {
      stone.quad([a[0], roof, a[2]], a, b, [b[0], roof, b[2]]);
      alloy.strut(a, b, .154);
    };
    for (let i = 0; i < 18; i++) {
      curb(pane(i, 0), pane(i + 1, 0));
      curb(pane(i + 1, 10), pane(i, 10));
      for (let j = 0; j < 10; j++) {
        const a = pane(i, j), b = pane(i, j + 1);
        const c = pane(i + 1, j + 1), d = pane(i + 1, j);
        (j === 4 || j === 5 ? violet : blue).quad(a, b, c, d);
        if (i === 0) curb(b, a);
        else alloy.strut(a, b, .107);
        if (i === 17) curb(d, c);
        if (j) shade.strut(a, d, .066);
      }
    }

    // Planted strips, screened service enclosures and the upper handrail.
    for (const [x, z, angle, a, b] of [
      [-24, -12, 1.083, 13, 5.7], [-11.7, 13, 1.28, 9.6, 3.56],
      [17, -14, .39, 11, 3.73], [22, 22.3, -.32, 10.6, 3.81], [39, 4.7, 1.31, 8.9, 4.37],
    ]) {
      const f = localFace(x, z, angle);
      g.extrude({ points: roundedPlan(f, a, b, 3, 18) }, roof - .04, .321, stone.material);
      g.extrude({ points: roundedPlan(f, a - .17, b - .17, 3, 18) }, roof + .255, .1, garden.material);
    }
    for (const [x, z] of [[-21.5, -26], [2, 19]]) {
      const f = localFace(x, z, .39);
      box(f, shade, [9.1, 2.167, 4.28], [0, roof + 1.044, 0]);
      box(f, stone, [9.4, .163, 4.56], [0, roof + 2.145, 0]);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 8; j++) box(f, alloy, [9.11, .088, .166], [0, roof + .27 + j * .23, 2.186 * side]);
      }
    }
    for (let i = 0; i < ring.length; i++) {
      const a = at(i, -.168), b = at(i + 1, -.168);
      const count = Math.ceil(length(a, b) / 2.32);
      for (let j = 0; j < count; j++) {
        const [x, z] = between(a, b, j / count);
        alloy.strut([x, roof + .227, z], [x, roof + 1.18, z], .086);
      }
      alloy.strut(vertex(i, roof + 1.18, -.168), vertex(i + 1, roof + 1.18, -.168), .103);
    }
    for (const m of [stone, shade, alloy, blue, sky, warm, violet, light, garden]) m.flush();
    return group();
  },
};
