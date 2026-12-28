import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Exhibition } from './space-shanghai-bund09-kit';
import { historicalGallery } from './space-shanghai-bund09-history';
import { anchor, broadside, ironwork, section } from './space-shanghai-bund09-prints';
import { inlays } from './space-shanghai-bund09-tiles';

function cinema(k: Exhibition) {
  const { m, panel, trim, lettering, place } = k;
  place(-.222, 0, -9.658, 0, () => {
    panel(m.piano, 0, 1.894, .03, 4.325, 3.781, .343);
    trim(m.blue, 0, 1.958, .213, 4.284, 1.952, .03);
    // An interrupted brass ring and twin peaks on the screen. A matching
    // projection under the central pendant follows the exhibition photos.
    const badge = (r: number, level: number, floor: boolean) => {
      const mat = floor ? m.wick : m.satin;
      const add = (geo: THREE.BufferGeometry) => {
        if (floor) k.add(mat, geo.rotateX(-pi / 2), .222, .0036, 2.613);
        else k.add(mat, geo, 0, level, .236);
      };
      add(new THREE.RingGeometry(r * .835, r, 38, 1, .118, 2 * pi - .236));
      const pts = [[-.799, -.23], [-.291, .643], [0, .142], [.291, .643], [.799, -.23],
        [.543, -.376], [.336, -.022], [0, -.54], [-.336, -.022], [-.543, -.376]];
      const path = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u * r, v * r)));
      add(new THREE.ShapeGeometry(path));
    };
    badge(.322, 2.477, false);
    badge(.643, 0, true);
    lettering(m.satin, '招 商 局', 0, 1.899, .236, 1.484, .396);
    lettering(m.washed, 'CHINA MERCHANTS GROUP', 0, 1.571, .236, 1.597, .083);
    for (const s of both) {
      for (let j = 0; j < 9; j++) {
        k.rail(j % 4 ? m.sea : m.washed, [2.128 * s, 1.326 + j * .156, .234],
          [(1.038 + .115 * j) * s, 2.912, .234], j % 4 ? .006 : .012);
      }
    }
    for (let i = 0; i < 7; i++) {
      k.strip(i % 3 ? m.sea : m.satin, 30, (t, upper) => [
        4.222 * (t - .5), 1.16 + i * .027 + .083 * Math.sin(t * 9.5 - .468 * i)
          + .03 * Math.sin(t * 17.28 - .225 * i) + (upper ? .009 : 0), .235 + .0006 * i,
      ]);
    }
  });
  for (const s of both) {
    trim(m.shale, 1.447 * s, 3.936, -9.657, .038, .337, .04);
  }
}

// The contemporary panels are deliberately static. Their cut-metal skyline,
// wave lines and navigation symbols stand in for video and printed photos.
function northScreens(k: Exhibition) {
  const { m, trim, place, lettering } = k;
  for (const [x, z, a, width] of [[6.061, -8.877, 0, 3.726], [10.216, -5.61, pi / 2, 3.208]]) {
    place(x, 0, z, a, () => {
      const offset = a ? .659 : 2.039, edge = a ? -2.68 : -3.471;
      const p = inlays(k);
      section(k, a ? '5' : '4', edge + .135, 2.931, .032);
      anchor(k, m.satin, edge + .143, 2.204, .059, .077);
      for (const y of [1.342, 2.119]) trim(m.blue, edge + .647, y, .019, 1.285, .726, .039);
      lettering(m.satin, a ? '2022' : '2012', edge + .719, 2.181, .043, .411, .111);
      broadside(p, m.satin, edge + .657, 1.195, .881, .047);
      const start = offset - width * .5;
      if (!a) {
        trim(m.sea, -1.062, 1.721, .021, 1.993, 1.512, .041);
        // Harbour towers, dark quayside and reflected ochre strips.
        for (let j = 0; j < 13; j++) {
          const u = -1.924 + .141 * j, h = .271 + ((j * 23 + j * j) % 53) * .011;
          const roof = 1.252 + h;
          p.face(j % 2 ? m.shale : m.silver, u - .066, u + .065, 1.252, roof, .047);
          p.face(j % 3 ? m.blue : m.wenge, u - .058, u - .014, 1.258, roof - .03, .052);
          if (j % 4) p.face(m.vermilion, u - .062, u + .051, roof - .067, roof - .021, .053);
          p.face(m.blue, u - .059, u + .047, 1.026 + .094 * (j % 2), 1.199, .05);
        }
        p.face(m.washed, -2.039, -.087, 1.223, 1.249, .057);
      } else {
        trim(m.sea, -1.157, 1.748, .022, .382, 1.411, .045);
        anchor(k, m.gold, -1.157, 1.739, .051, .142);
      }
      trim(m.piano, offset, 1.744, .051, width, 1.79, .102);
      trim(m.blue, offset, 1.744, .109, width - .076, 1.716, .026);
      for (let i = 0; i < 7; i++) {
        k.strip(i % 2 ? m.sea : m.silver, 28, (t, upper) => [
          start + .046 + t * (width - .092), 1.646 + .027 * i + .097 * Math.sin(7.6 * t - .44 * i)
            + .053 * Math.cos(4.18 * t) + (upper ? .009 : 0), .129 + .0009 * i,
        ]);
      }
      for (let j = 0; j < 4; j++) {
        const left = start + .164 + (width - .204) * (j / 4), u = left + .251;
        const y = j % 2 ? 1.343 : 2.134;
        p.face(m.sea, left, u + .248, y - .213, y + .198, .139);
        if (j % 2) broadside(p, m.satin, u, y - .069, .408, .143);
        else anchor(k, m.washed, u, y, .146, .107);
        p.line(m.gold, [[u, y + (j % 2 ? .199 : -.218)], [u, 1.715]], .151, .01);
        k.add(m.gold, new THREE.CircleGeometry(.047, 12), u, 1.713, .153);
      }
      p.flush();
    });
  }
  // Two arched recesses opposite the historical cases, in the same wall.
  for (const u of [7.464, 9.207]) place(u, 0, -2.288, pi, () => {
    const p = inlays(k);
    anchor(k, m.bronze, -.357, 2.758, .029, .083);
    const n = u > 8 ? 10 : 4;
    for (let j = 0; j < n; j++) {
      const y = 2.392 - j * (n > 4 ? .136 : .246);
      const r = .289 + .037 * ((j * 37) % 4);
      p.face(m.blue, -r, r, y - .037, y + .037, .031);
      for (const t of both)
        k.add(m.blue, new THREE.CircleGeometry(.037, 6, -t * pi / 2, pi), t * r, y, .031);
    }
    if (n === 4) {
      trim(m.blue, 0, 1.283, .022, .964, .398, .036);
      lettering(m.satin, 'TRUST SHIPPING', 0, 1.309, .043, .693, .049);
    }
    p.flush();
  });
}

function entranceBoards(k: Exhibition) {
  const { m, trim, lettering, place } = k;
  for (const s of both) {
    place(5.829 * s, 0, -2.914, pi, () => {
      trim(m.gold, 0, 1.626, 0, .671, 1.102, .097);
      trim(s < 0 ? m.terracotta : m.washed, 0, 1.625, .049, .636, 1.069, .027);
      trim(m.blue, 0, 2.116, .066, .142, .187, .022);
      anchor(k, m.washed, 0, 2.124, .082, .052);
      lettering(m.wenge, '招商局', 0, 1.892, .068, .326, .091);
      lettering(m.wenge, s < 0 ? '1872' : '2022', 0, 1.663, .069, .296, .071);
      const p = inlays(k);
      broadside(p, m.bronze, 0, 1.28, .522, .071);
      p.flush();
    });
  }
}

export function collection(k: Exhibition) {
  cinema(k);
  historicalGallery(k);
  northScreens(k);
  entranceBoards(k);
  ironwork(k);
}
