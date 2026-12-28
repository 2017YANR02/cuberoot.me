import { Shape, ShapeGeometry, Vector2, type Material } from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import type { GuestLevel, Hall } from './space-shanghai-regent-hall-kit';

// Reinterpreted fragments of the old Seagull Hotel's leaded windows.
// Stay photographs show different arrangements on the same gilt backing.
// A pair of octagons shares one lead strip, never a stack of two strips.
const panels = {
  13: ['....XX', '....X.', '...X.X', '..X.XX', '..XXOX', '.XBX.X', '.XX.X.', '..X..X'],
  5: ['XX....', '.XX...', 'X.X...', 'XOX.X.', 'X.XXB.', '.X.XX.', '..X.X.', '...XX.'],
};

export function screen(k: Hall, level: GuestLevel) {
  const { m, place, bar, plane, add, rod, dot } = k;
  place(-.406, 0, -10.994, level === 13 ? -.119 : -.058, () => {
    bar(m.umber, 0, .94, 0, 1.349, 1.731, .051);
    plane(m.gold, 0, .941, .026, 1.313, 1.696, 'front', .132);
    for (const s of both) {
      bar(m.bronze, s * .665, .941, .028, .018, 1.727, .011);
      bar(m.bronze, 0, .942 + s * .856, .029, 1.313, .019, .011);
      bar(m.umber, s * .544, .045, 0, .074, .089, .115);
      bar(m.gold, s * .544, .017, 0, .077, .012, .119);
    }

    function tile(points: Point[], mat: Material, z = .033) {
      const glass = new ShapeGeometry(new Shape(points.map(p => new Vector2(...p))));
      add(mat, glass, 0, 0, z);
    }
    const seen = new Set<string>();
    function lead(a: Point, b: Point) {
      const id = [a, b].map(p => p.map(v => Math.round(v * 10000)).join('/')).sort().join('-');
      if (seen.has(id)) return;
      seen.add(id);
      rod(m.umber, [...a, .04], [...b, .04], .0052, .0053, false);
    }
    function frame(points: Point[]) {
      points.forEach((p, i) => lead(p, points[(i + 1) % points.length]));
    }

    // One coloured pieced roundel and one horizontal cobalt fragment.
    function roundel(x: number, y: number) {
      dot(m.umber, x, y, .034, .093, .006, 24);
      for (let n = 0; n < 6; n++) {
        const points: Point[] = [];
        for (const s of both) for (let q = 0; q <= 8; q++) {
          const t = s < 0 ? q / 8 : 1 - q / 8;
          const a = n * pi / 3 + s * (.443 + .063 * t) + 1.21 * t;
          const r = .009 + .081 * t;
          points.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
        }
        tile(points, [m.olive, m.silk, m.blue, m.silk, m.ochre, m.silk][n], .038);
      }
      dot(m.gold, x, y, .04, .011, .004, 12);
    }
    const pitch = .208, r = pitch / 2, c = r * Math.tan(pi / 8);
    panels[level].forEach((line, j) => {
      for (let i = 0; i < line.length; i++) {
        const mark = line[i];
        if (mark === '.') continue;
        const x = (i - 2.5) * pitch, y = .21 + j * pitch;
        const oct: Point[] = [[r, c], [c, r], [-c, r], [-r, c], [-r, -c], [-c, -r], [c, -r], [r, -c]];
        const outer: Point[] = oct.map(([u, v]) => [x + u, y + v]);
        frame(outer);
        if (mark === 'O') {
          roundel(x, y);
          continue;
        }
        if (mark === 'B') {
          const pane: Point[] = [[x - r, y - c], [x + r, y - c], [x + r, y + c], [x - r, y + c]];
          tile(pane, m.blue);
          frame(pane);
          for (const s of both) bar(m.shell, x - s * .012, y + s * .021, .037, .155, .009, .004);
          continue;
        }
        const middle: Point[] = [[x + c, y + c], [x - c, y + c], [x - c, y - c], [x + c, y - c]];
        frame(middle);
        for (let n = 0; n < 4; n++) {
          const a = outer[n * 2], b = outer[n * 2 + 1], v = middle[n];
          // Alternate the diagonals so the bevels read as folded glass.
          const q = middle[(n + 1) % 4], t = outer[(n * 2 + 2) % 8];
          lead(v, (i + j) % 2 ? a : b);
          if ((i * 11 + j * 5 + n * 3) % 7 < 2) {
            tile([v, b, t, q], (i + j + n) % 3 ? m.crystal : m.silk);
            lead(v, b);
            lead(q, t);
          }
        }
      }
    });
  });
}
