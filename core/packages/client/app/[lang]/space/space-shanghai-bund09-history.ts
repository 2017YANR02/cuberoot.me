import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Exhibition } from './space-shanghai-bund09-kit';
import { anchor, broadside, facade, section } from './space-shanghai-bund09-prints';
import { inlays } from './space-shanghai-bund09-tiles';

// In the first vitrine the seal lies on its side. The red stone is in
// front and the gold carving is behind it, beside a flat document.
function foundingSeal(k: Exhibition) {
  const { m, trim, ball, tube } = k;
  trim(m.vermilion, -.237, .838, .274, .127, .109, .144);
  trim(m.brick, -.237, .839, .347, .119, .099, .004);
  trim(m.gold, -.237, .838, .201, .123, .108, .011);
  tube(m.gold, [[-.26, .811, .194], [-.282, .854, .164], [-.242, .871, .11],
    [-.201, .84, .13], [-.206, .836, .16], [-.239, .861, .149]], .016, 10);
  ball(m.gold, -.249, .865, .151, .033, .022, .021, 9);
  ball(m.bronze, -.266, .867, .166, .004, .004, .004, 6);
  ball(m.gold, -.276, .86, .157, .016, .012, .018, 8);
  for (const t of both) {
    k.rail(m.gold, [-.244, .881, .15 + t * .01], [-.224, .894, .151 + t * .019], .005);
    for (let i = 0; i < 3; i++) ball(m.gold, -.227 + t * .031, .807 + .015 * i,
      .178 + t * .011, .016, .011, .011, 6);
  }
  trim(m.maple, .145, .787, .215, .199, .008, .232);
  trim(m.satin, .139, .787, .375, .174, .007, .041);
  trim(m.satin, -.237, .787, .381, .194, .007, .04);
  k.disc(m.vermilion, .179, .793, .273, .011, .004);
  for (const t of both) {
    trim(m.bronze, .145 + .082 * t, .792, .215, .002, .002, .182);
    trim(m.bronze, .145, .792, .215 + .092 * t, .166, .002, .002);
    k.pane(.145, .797, .215 + .111 * t, .239, .021, true);
  }
  k.lettering(m.bronze, '1872', -.237, .792, .381, .081, .021, -pi / 2);
}

function historicalNiches(k: Exhibition) {
  const { m, trim, place, lettering } = k;
  place(-6.441, 0, -2.554, pi, () => section(k, '1', 0, 3.056, .01));
  for (const u of [7.464, 9.207]) place(-u, 0, -2.288, pi, () => {
    const p = inlays(k);
    anchor(k, m.satin, -.395, 2.792, .019, .079);
    trim(m.terracotta, 0, 2.439, .021, .921, .369, .042);
    lettering(m.satin, u < 8 ? '1872' : '1877', 0, 2.436, .049, .391, .113);
    trim(m.wenge, 0, 1.686, .024, .954, 1.064, .038);
    p.face(m.satin, -.447, .447, 1.779, 2.191, .045);
    if (u < 8) broadside(p, m.shale, 0, 1.847, .809, .049);
    else facade(p, m.bronze, 0, 1.797, .582, .049);
    p.face(m.washed, -.445, .093, 1.24, 1.689, .045);
    p.face(m.maple, .124, .447, 1.24, 1.689, .045);
    facade(p, m.shale, -.173, 1.33, .451, .049);
    broadside(p, m.wenge, .278, 1.408, .293, .049);
    p.flush();
    trim(m.wenge, 0, .385, .212, 1.007, .771, .421);
    trim(m.blue, 0, .77, .221, .967, .024, .414);
    trim(m.glow, 0, 1.019, .061, .944, .018, .039);
    trim(m.wenge, 0, 1.049, .044, .952, .042, .098);
    k.pane(0, .903, .417, .969, .254);
    k.pane(0, 1.031, .251, .968, .369, true);
    for (const t of both) {
      trim(m.bronze, t * .486, .907, .419, .014, .267, .018);
      trim(m.bronze, 0, .906 + t * .128, .425, .98, .017, .019);
    }
    if (u < 8) foundingSeal(k);
    else {
      for (const t of both) {
        trim(t < 0 ? m.maple : m.washed, t * .163, .792, .203, .256, .019, .243);
        trim(m.satin, t * .164, .788, .371, .202, .009, .037);
      }
      trim(m.walnut, 0, .801, .208, .016, .038, .247);
      k.disc(m.vermilion, .219, .802, .252, .028, .004);
    }
  });
}

function archive(k: Exhibition) {
  const { m, trim, place } = k;
  // The two documentary panels straddle the entrance to the south room.
  // All artwork is drawn as shallow monochrome relief, without embedded
  // photos, portraits or external textures.
  place(-10.177, 0, 0, -pi / 2, () => {
    for (const [u, w, n] of [[3.931, 1.89, 2], [8.197, 2.949, 3]]) {
      const p = inlays(k), slot = w / n;
      anchor(k, m.washed, u - w / 2 + .095, 2.768, .038, .086);
      for (let j = 0; j < n; j++) {
        const x = u + slot * (j - (n - 1) / 2), a = slot / 2 - .038;
        const reverse = (j + n) % 2;
        trim(m.wenge, x, 1.847, .029, slot - .039, 1.535, .058);
        const upper = reverse ? 1.89 : 1.563;
        p.face(m.washed, x - a, x + a, upper, upper + .689, .063);
        if (reverse) facade(p, m.shale, x, upper + .103, .766, .067);
        else broadside(p, m.shale, x, upper + .182, .816, .067);
        const lower = reverse ? 1.143 : 2.293;
        p.face(m.terracotta, x - a, x + a, lower, lower + .282, .063);
        const y = reverse ? 1.476 : 1.131;
        p.face(m.silver, x - a, x - .016, y, y + .326, .063);
        p.face(m.maple, x + .016, x + a, y, y + .326, .063);
        broadside(p, m.wenge, x + .219, y + .091, .369, .066);
        for (let b = 0; b < 5; b++)
          p.face(m.wenge, x - .367 + b * .057, x - .344 + b * .057, y + .045, y + .158 + b * .019, .066);
      }
      p.flush();
    }
    for (const x of [4.774, 7.018]) {
      trim(m.vermilion, x, .356, .147, .274, .703, .256);
      trim(m.brick, x, .657, .156, .288, .015, .271);
      trim(m.gold, x, .581, .277, .077, .025, .011);
    }
  });
}

function portraitWall(k: Exhibition) {
  const { m, trim, panel, place } = k;
  place(-3.854, 0, -11.949, 0, () => {
    panel(m.salmon, 0, 1.964, -.11, 3.898, 3.93, .225);
    anchor(k, m.washed, -1.647, 2.484, .036, .086);
    const art = inlays(k);
    for (const [n, y] of [[14, 2.082], [13, 1.548]]) {
      for (let i = 0; i < n; i++) {
        const x = (i - 6.5) * .248;
        trim(m.bronze, x, y, .032, .228, .28, .059);
        trim(m.gold, x, y - .193, .021, .226, .069, .043);
        art.face(m.gold, x - .102, x + .102, y - .132, y + .132, .064);
        art.face(m.washed, x - .094, x + .094, y - .121, y + .121, .067);
        art.face(i % 3 ? m.maple : m.granite, x - .081, x + .081, y - .109, y + .109, .069);
        const coat = n === 14 ? m.wenge : m.blue;
        art.quad(coat, [x - .077, y - .105, .071], [x + .077, y - .105, .071],
          [x + .056, y - .045, .071], [x - .046, y - .043, .071]);
        art.quad(m.washed, [x - .006, y - .086, .073], [x + .006, y - .086, .073],
          [x + .022, y - .043, .073], [x - .022, y - .043, .073]);
        const u = x + .006 * (i % 3 - 1);
        art.quad(m.bronze, [u - .024, y - .043, .072], [u + .029, y - .043, .072],
          [u + .041, y + .058, .072], [u - .041, y + .056, .072]);
        art.quad(m.shale, [u - .041, y + .055, .073], [u + .04, y + .046, .073],
          [u + .024, y + .077, .073], [u - .026, y + .081, .073]);
      }
    }
    art.flush();
  });
}

function timeline(k: Exhibition) {
  const { m, place, panel, trim, lettering, add } = k;
  place(-7.967, 0, -12.078, 0, () => {
    panel(m.plaster, 0, 1.991, -.087, 4.189, 3.99, .18);
    trim(m.sea, 0, 1.231, .014, 4.173, .538, .022);
    trim(m.glow, 0, 1.519, .017, 4.173, .019, .032);
    const p = inlays(k);
    anchor(k, m.bronze, -1.821, 3.071, .029, .088);
    lettering(m.bronze, '外滩九号', -1.319, 3.074, .024, .713, .158);
    for (const [i, year] of ['1872', '1873', '1901', '1911'].entries()) {
      const x = (i - 1.5) * 1.001;
      lettering(m.shale, year, x, 2.728, .025, .364, .102);
      if (i === 1 || i === 2) facade(p, m.bronze, x, 2.283, .556, .027);
      else broadside(p, m.bronze, x, 2.321, .684, .027);
    }
    for (const [j, h] of [.299, .241, .316, .253, .439, .447, .365, .311, .449, .347, .409, .261].entries()) {
      const x = -.001 + (j - 5.5) * .337;
      p.face(m.granite, x - .161, x + .161, 1.537, 1.537 + h, .013);
      p.face(m.silver, x - .166, x + .166, 1.518 + h, 1.541 + h, .014);
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
        const u = x + (col - 2) * .057, y = 1.561 + row * h * .284;
        p.face(m.shale, u - .014, u + .014, y, y + h * .171, .015);
      }
      if (j === 5) {
        add(m.shale, new THREE.CircleGeometry(.094, 18, 0, pi), x, 1.537 + h, .018);
        p.face(m.bronze, x - .009, x + .009, 1.627 + h, 1.728 + h, .016);
      }
      if (j === 6) {
        p.face(m.granite, x - .069, x + .069, 1.537 + h, 1.771 + h, .016);
        add(m.shale, new THREE.CircleGeometry(.042, 16), x, 1.694 + h, .018);
        p.face(m.shale, x - .032, x + .032, 1.771 + h, 1.836 + h, .017);
      }
    }
    for (const [x, w] of [[-1.078, .974], [.386, .374], [1.434, .643]]) broadside(p, m.shale, x, 1.071, w, .029);
    p.flush();
    // A small horizontal document case stands at the edge of the timeline.
    place(1.463, 0, .392, 0, () => {
      trim(m.shale, 0, .039, 0, .459, .078, .407);
      trim(m.shale, 0, .448, 0, .092, .823, .08);
      trim(m.piano, 0, .887, 0, .675, .092, .48);
      trim(m.maple, -.098, .947, .016, .198, .028, .274);
      trim(m.satin, .123, .942, -.017, .227, .019, .252);
      k.pane(0, 1.119, 0, .663, .476, true);
      for (const s of both) {
        k.pane(0, 1.018, s * .234, .663, .203);
        place(s * .328, 0, 0, pi / 2, () => k.pane(0, 1.018, 0, .466, .203));
      }
    });
  });
}

export function historicalGallery(k: Exhibition) {
  historicalNiches(k);
  archive(k);
  portraitWall(k);
  timeline(k);
}
