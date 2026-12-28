import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { level, pi, sides, west, type Exchange } from './space-shanghai-sse-tower-kit';

// Visitor accounts place the history displays one floor above the desks.
// The reliefs interpret the two documented opening dates. No archival
// photograph, label scan or third-party texture is embedded in the asset.
export function exchangeGallery(k: Exchange) {
  const { m, box, pane, sign } = k;
  const y = level[5];
  box(m.marble, 0, y - .127, -14.52, 61.706, .254, 4.119);
  box(m.tile, -30.97, y - 2.021, -14.586, .501, 3.988, 4.11);
  box(m.white, 0, 25.954, -14.53, 61.725, .643, 4.158);
  box(m.wood, 0, y + 1.994, -16.438, 61.723, 3.988, .253);
  box(m.wood, 30.854, y + 1.995, -14.564, .261, 3.99, 4.074);
  box(m.brass, 0, y + .175, -16.299, 61.651, .236, .116);
  box(m.wood, 0, y + .482, -12.45, 61.704, .93, .247);
  box(m.brass, 0, y + .958, -12.421, 61.738, .088, .317);
  pane(m.clear, west, 0, y + 2.306, -12.411, 61.608, 2.757);
  for (let j = -3; j <= 3; j++) {
    box(m.trim, j * 8.695, 24.11, -12.406, .084, 4.112, .212);
    box(m.honey, j * 8.695, 25.611, -15.808, 8.292, .078, .263);
    box(m.light, j * 8.695, 25.572, -13.353, 3.897, .131, .29);
  }
  for (const [x, date] of [[-21, '1990'], [0, '1997'], [21, '1997']] as const) {
    const f = localFace(x, -16.244, 0);
    box(m.dark, x, y + 2.043, -16.19, 7.15, 2.84, .251);
    box(m.brass, x, y + .688, -16.042, 7.076, .079, .086);
    if (x < 21) {
      sign(m.light, f, date, [-2.191, y + 2.333, .212], 1.876, .636);
      sign(m.brass, f, '12 / 19', [-2.191, y + 1.747, .213], 1.312, .223);
    } else {
      sign(m.light, f, 'SSE', [-2.191, y + 2.138, .214], 1.756, .706);
    }
    if (x === -21) firstHall(k, f);
    else if (x === 0) gateRelief(k, f);
    else deskRelief(k, f);
    casework(k, x, y);
  }
  for (const x of [-10.5, 10.5]) {
    box(m.tile, x, y + 1.896, -16.215, 10.123, 3.801, .201);
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 2.71;
      box(m.wood, u, y + .373, -15.678, 2.427, .735, .793);
      box(m.brass, u, y + .749, -15.678, 2.501, .041, .889);
      box(m.crimson, u, y + .795, -15.678, 2.36, .074, .722);
    }
  }
}

function firstHall({ g, m, rect }: Exchange, f: Face) {
  const y = level[5];
  for (let i = -1; i <= 1; i++) {
    const u = 1.076 + i * 1.339;
    g.add(new THREE.TorusGeometry(.579, .041, 4, 14, pi), m.white, f(u, y + 2.233, .259));
    for (const d of sides) {
      rect(m.white, f, u + .573 * d, y + 1.827, .263, .095, .842, .11);
      rect(m.brass, f, u + .573 * d, y + 2.23, .268, .157, .112, .129);
    }
    rect(m.trim, f, u, y + 1.827, .215, .901, .709, .089);
  }
  rect(m.white, f, 1.06, y + 1.329, .267, 4.171, .157, .122);
  g.add(new THREE.CylinderGeometry(.288, .293, .084, 20).rotateX(pi / 2), m.brass, f(1.076, y + 1.83, .303));
}

function gateRelief({ m, rect, strip }: Exchange, face: Face) {
  const y = level[5], u = 1.08;
  for (const d of sides) {
    const x = u + d * .976;
    rect(m.trim, face, x, y + 2.034, .24, .716, 1.878, .119);
    for (const s of sides) rect(m.white, face, x + .27 * s, y + 2.03, .33, .043, 1.881, .073);
    for (let i = 0; i < 3; i++) for (const t of sides) {
      strip(m.white, face, x - t * .275, y + 1.131 + .596 * i,
        x + t * .275, y + 1.707 + .596 * i, .359 + .009 * t, .044, .056);
    }
  }
  rect(m.trim, face, u, y + 2.618, .236, 1.327, .59, .121);
  for (let i = -1; i <= 1; i++) for (const t of sides) {
    strip(m.white, face, u + .467 * i + t * .224, y + 2.346, u + .467 * i - t * .224,
      y + 2.87, .338 + t * .011, .042, .067);
  }
  rect(m.brass, face, u, y + 1.658, .324, 1.726, .23, .176);
  rect(m.white, face, u - .269, y + 2.422, .383, .025, 1.52, .027);
}

function deskRelief({ m, rect, strip }: Exchange, f: Face) {
  const y = level[5];
  rect(m.white, f, 1.026, y + 2.253, .263, 1.62, 1.262, .12);
  rect(m.dark, f, 1.026, y + 2.326, .337, 1.411, .886, .069);
  for (let i = 0; i < 6; i++) strip(m.mint, f, .436 + i * .19, y + 2.286 + .167 * Math.sin(i * 1.71),
    .626 + i * .19, y + 2.286 + .167 * Math.sin((i + 1) * 1.71), .389, .044, .03);
  rect(m.trim, f, 1.026, y + 1.512, .269, 1.22, .183, .097);
  rect(m.white, f, 1.026, y + 1.256, .284, 2.364, .174, .117);
}

function casework({ m, box, pane, rect }: Exchange, x: number, y: number) {
  box(m.wood, x, y + .458, -15.596, 5.391, .906, .847);
  box(m.white, x, y + .91, -15.596, 5.509, .132, .955);
  for (const d of sides) {
    const u = x + d * 1.264;
    box(m.crimson, u, y + .991, -15.604, 2.194, .036, .761);
    box(m.brass, u, y + 1.021, -15.656, .907, .025, .513);
    box(m.white, u, y + 1.043, -15.656, .833, .025, .459);
    box(m.trim, u, y + 1.058, -15.781, .623, .01, .039);
    for (let j = 0; j < 4; j++) box(m.trim, u, y + 1.061, -15.704 + .064 * j, .416, .012, .012);
    box(m.trim, x + 2.714 * d, y + 1.144, -15.148, .053, .397, .063);
    const end = localFace(x + 2.714 * d, -15.593, -pi / 2 * d);
    pane(m.clear, end, 0, y + 1.139, 0, .897, .391);
    rect(m.trim, end, 0, y + 1.34, 0, .907, .034, .053);
  }
  pane(m.clear, west, x, y + 1.139, -15.146, 5.412, .391);
  const top: Face = (u, h, v = 0) => [x + u, y + 1.346 + v, -15.593 - h];
  pane(m.clear, top, 0, 0, 0, 5.455, .907);
  box(m.trim, x, y + 1.34, -15.154, 5.485, .034, .054);
}
