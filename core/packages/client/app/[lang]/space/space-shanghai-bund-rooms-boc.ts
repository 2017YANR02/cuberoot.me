import { at, pair, row, side, workshop, type Hall, type Surface } from './space-shanghai-bund-china-hall-kit';
import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The restoration account identifies the classical bronze sconces on the
// entrance stair. Reuse the four existing wallLight mounts, arms, rods and
// glass shades. The mouldings are estimated from their 266 mm top rims.
// https://m.thepaper.cn/newsDetail_forward_16815471
// https://www.sohu.com/a/257490100_188910
function bronzeTrim(k: Hall, s: number, d: number, y: number) {
  const { m, quad } = k;
  const f = side(s * 3.183), u = -s * d;
  // Chase a stepped bevel into the exposed face of the dark backplate.
  // Each mitre shares a vertex with the next, including the cut corners.
  const outline = (inset: number, offset: number) => {
    const w = .094 - inset, h = .246 - inset, c = .026 - inset * .56;
    return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c],
      [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]]
      .map(([a, b]) => f(u + a, y + b, offset));
  };
  const sections = [outline(0, .036), outline(.004, .048), outline(.012, .048),
    outline(.017, .042), outline(.021, .037)];
  for (let j = 1; j < sections.length; ++j) {
    const a = sections[j - 1], b = sections[j];
    for (const i of row(8)) {
      const n = (i + 1) % 8;
      quad(j === 2 ? m.gold : m.copper, a[i], a[n], b[n], b[i]);
    }
  }
  // Follow the host's octagonal cylinder indexing. Return both ends of
  // each folded lip inside the casting, leaving the luminous face open.
  function lip(profile: Point[], mat: Surface, cap = false) {
    const vertex = (i: number, [radius, h]: Point) => at(
      2.96 * s + radius * Math.sin(i * Math.PI / 4), y + h, d - radius * Math.cos(i * Math.PI / 4),
    );
    for (let j = 1; j < profile.length; ++j) {
      const a = profile[j - 1], b = profile[j];
      for (const i of row(8)) quad(mat, vertex(i, a), vertex(i + 1, a), vertex(i + 1, b), vertex(i, b));
    }
    if (cap) {
      const p = (i: number) => vertex(i, profile[0]);
      for (const i of [7, 5, 3]) quad(mat, p(0), p(i), p(i - 1), p(i - 2));
    }
  }
  lip([[.113, .268], [.138, .268], [.141, .273], [.141, .282], [.136, .286], [.12, .286]], m.gold);
  lip([[.108, .265], [.123, .254], [.126, .243], [.117, .238]], m.copper);
  lip([[.104, -.181], [.12, -.179], [.123, -.173], [.12, -.166], [.106, -.166]], m.gold);
  lip([[.026, -.279], [.043, -.275], [.052, -.266],
    [.052, -.253], [.065, -.244], [.075, -.232], [.055, -.23]], m.copper, true);
  lip([[.044, -.264], [.055, -.263], [.057, -.259], [.055, -.255], [.044, -.254]], m.gold);
}

export const bocRooms: ShanghaiSite = {
  key: 'bocRooms', ways: [], requires: [177995050, 177995048, 177998983],
  build(lots, material, font) {
    const k = workshop(lots, material, font);
    for (const s of pair) {
      bronzeTrim(k, s, 12.63, 1.036);
      bronzeTrim(k, s, 16.046, 2.59);
    }
    const group = k.complete();
    const host = group.name;
    group.name = host + ' stair sconce bronze trim';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
