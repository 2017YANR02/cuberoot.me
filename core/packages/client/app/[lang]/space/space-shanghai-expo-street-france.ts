import { ExtrudeGeometry } from 'three';
import { franceKit } from './space-shanghai-expo-france-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Wang Huiyu's November 2025 views across the basin show the dark returns
// of the freestanding letters. The existing luminous fronts are in threshold().
// https://wechineseus.com/index.php/home-2/3656-2025-11-16-13-01-49
// https://news.ifeng.com/c/8l7p990jB4N
export const expoStreetFrance: ShanghaiSite = {
  key: 'expoFrancePoolLettering',
  ways: [],
  requires: ['relation/19063615'],
  build(lots, material, font) {
    const site = franceKit(lots, material, font);
    const { g, m } = site;
    g.group.name = 'Rodin south pool sign';
    m.recess.material.name = 'Rodin south pool sign graphite returns';

    // Match the registration and three curve subdivisions in franceKit.print.
    // 丹 already has solid strokes. Their section suggests a 16 cm case.
    const depth = .16, front = 35.732;
    for (const [text, x, width] of [['罗', 6.38, 1.31], ['艺术中心', 11.82, 6.59], ['上海', 18.77, 2.94]] as const) {
      const shell = new ExtrudeGeometry(font.generateShapes(text, 1), {
        depth, curveSegments: 3, bevelEnabled: false,
      });
      // Keep only the back and the sides of each stroke, including the
      // counters. A second front cap would flicker against the opal lettering.
      const normal = shell.getAttribute('normal');
      const keep: number[] = [];
      for (let i = 0; i < normal.count; i += 3) {
        // With no bevel the only valid normals are axial or horizontal.
        if (normal.getZ(i) > 0 || !(normal.getX(i) || normal.getY(i) || normal.getZ(i))) continue;
        keep.push(i, i + 1, i + 2);
      }
      shell.setIndex(keep);
      shell.computeBoundingBox();
      const { min, max } = shell.boundingBox!;
      const sx = width / (max.x - min.x), sy = 1.34 / (max.y - min.y);
      shell.center().scale(sx, sy, 1);
      g.add(shell, m.recess.material, [x, 1.255, front - depth / 2]);
    }
    // The square tubes forming 丹 in threshold() have open ends, visible
    // from the south walk. Cap their sections only, keeping the lit faces.
    type Point = [number, number];
    const cap = ([x, y]: Point, [u, v]: Point, depth: number, width: number) => {
      const scale = width / (2 * Math.hypot(x - u, y - v));
      const dx = (v - y) * scale, dy = (x - u) * scale;
      const back = 35.709 - depth / 2, front = 35.709 + depth / 2;
      m.recess.quad([x - dx, y - dy, back], [x + dx, y + dy, back],
        [x + dx, y + dy, front], [x - dx, y - dy, front]);
    };
    const seal = (path: Point[], depth: number, width = depth) => {
      for (let i = 1; i < path.length; i++) {
        cap(path[i - 1], path[i], depth, width);
        cap(path[i], path[i - 1], depth, width);
      }
    };
    seal([[7.31, .616], [7.457, .847], [7.495, 1.791], [8.416, 1.791],
      [8.415, .71], [8.323, .65], [8.156, .657]], .147, .168);
    seal([[7.275, 1.219], [8.666, 1.219]], .131);
    seal([[7.859, 1.636], [8.054, 1.428]], .162);

    // Tie 丹, 术 and 中 to the offset feet behind their lower strokes.
    m.recess.strut([7.39, .677, 35.651], [7.68, .677, 35.651], .03, 4, .053);
    for (const [stem, foot] of [[10.95, 11.31], [12.64, 13.1]]) {
      m.recess.strut([stem, .677, 35.61], [foot, .677, 35.61], .053);
    }
    return site.group();
  },
};
