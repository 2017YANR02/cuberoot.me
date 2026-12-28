import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import type { Exhibition } from './space-shanghai-bund09-kit';
import { inlays } from './space-shanghai-bund09-tiles';

export const xs = [-10.186, -5.829, -1.941, 1.941, 5.829, 10.223];
export const zs = [-12.254, -10.144, -4.779, -2.538];
export const service = -8.887;

// Both the stone borders and the plaster coffers follow the surviving
// concrete frame. The two northern bays stop at the plant-room wall.
export function bays(each: (x: number, z: number, w: number, d: number, row: number) => void) {
  for (let ix = 1; ix < xs.length; ix++) for (let iz = 1; iz < zs.length; iz++) {
    if (ix > 3 && iz === 1) continue;
    const start = ix > 3 ? Math.max(zs[iz - 1], service) : zs[iz - 1];
    each((xs[ix - 1] + xs[ix]) / 2, (start + zs[iz]) / 2,
      xs[ix] - xs[ix - 1], zs[iz] - start, iz);
  }
}

// The 2022 fit-out section shows a suspended double-skin plasterboard
// ceiling with rounded light troughs. Only the visible profile is drawn.
function coffer(k: Exhibition, x: number, z: number, w: number, d: number) {
  const { m, strip, tone } = k;
  const edge = (t: number, depth: number, inset: number, radius: number, outside = false): Vec3 => {
    const i = Math.round(t * 12) % 12, q = Math.floor(i / 3), j = i % 3;
    const a = (2 * q + j) * pi / 4;
    const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
    const dx = Math.cos(a), dz = Math.sin(a);
    // Stretch only the hidden outer edge of a corner onto the seam of
    // adjacent plates. Its visible inner lip stays a circular arc.
    const scale = outside ? 1 / Math.max(Math.abs(dx), Math.abs(dz)) : 1;
    return [x + sx * (w / 2 - inset - radius) + radius * dx * scale,
      depth, z + sz * (d / 2 - inset - radius) + radius * dz * scale];
  };
  strip(m.plaster, 12, (t, top) => top ? edge(t, 4.127, .079, .096) : edge(t, 4.127, 0, .117, true));
  strip(m.satin, 12, (t, top) => top ? edge(t, 4.169, .088, .096) : edge(t, 4.127, .079, .096));
  tone(1.22, () => strip(m.satin, 12, (t, top) => top
    ? edge(t, 4.344, .207, .072) : edge(t, 4.169, .088, .096)));
}

// A dark plenum behind a repeating diamond grille along the ceiling beams.
function vents(k: Exhibition, x: number, z: number, d: number, angle: number) {
  const { m } = k;
  k.place(x, 0, z, angle, () => {
    const mesh = inlays(k);
    const n = Math.floor(d / .132), step = d / n;
    mesh.face(m.shale, -d / 2, d / 2, 3.99, 4.104, 0);
    for (let i = 0; i < n; i++) {
      const u = i * step - d / 2;
      for (const side of both) {
        const a = 4.047 - .057 * side, b = 4.047 + .057 * side;
        mesh.quad(m.washed, [u, a - .007, .003], [u + step, b - .007, .003],
          [u + step, b + .007, .003], [u, a + .007, .003]);
      }
    }
    mesh.flush();
  });
}

function chandelier(k: Exhibition, x: number, z: number, top: number) {
  const { m, place, rail, disc, turn, ball } = k;
  place(x, 0, z, 0, () => {
    disc(m.bronze, 0, top - .009, 0, .119, .034);
    disc(m.gold, 0, top - .034, 0, .066, .031);
    disc(m.bronze, 0, (top + 3.551) / 2, 0, .016, top - 3.617);
    turn(m.gold, 0, 3.354, 0, [[.038, 0], [.043, .069], [.078, .102], [.054, .143],
      [.029, .165], [.034, .228], [.014, .262]], 1, 10);
    // A shallow opal bowl, with a spun lip and a central brass finial.
    turn(m.glow, 0, 3.129, 0, [[.017, 0], [.127, .018], [.211, .072], [.251, .139]], 1, 16);
    disc(m.bronze, 0, 3.277, 0, .262, .029);
    disc(m.gold, 0, 3.294, 0, .235, .011);
    disc(m.gold, 0, 3.125, 0, .057, .019);
    ball(m.bronze, 0, 3.103, 0, .024, .023, .024, 7);
    for (let i = 0; i < 5; i++) {
      place(0, 0, 0, i * pi * 2 / 5, () => {
        rail(m.bronze, [.027, 3.401, 0], [.173, 3.311, 0], .019);
        rail(m.gold, [.173, 3.311, 0], [.299, 3.304, 0], .021);
        rail(m.bronze, [.299, 3.304, 0], [.363, 3.392, 0], .02);
        turn(m.gold, .363, 3.378, 0, [[.025, 0], [.036, .036], [.055, .046]], 1, 7);
        ball(m.glow, .363, 3.485, 0, .084, .085, .084, 7);
      });
    }
  });
}

// A short spotlight hangs from a two-point track. Aim the physical barrel
// as well as the aperture, keeping both clear of the coved ceiling.
function galleryTracks(k: Exhibition) {
  const { m, trim, place, add } = k;
  const track = (x: number, z: number, angle: number, heads: number[], fall: number) =>
    place(x, 0, z, angle, () => {
      const length = heads[heads.length - 1] - heads[0] + .352;
      const mid = (heads[heads.length - 1] + heads[0]) / 2;
      trim(m.plaster, mid, 4.047, 0, length, .051, .075);
      for (const s of both) trim(m.washed, mid + s * (length * .5 - .061), 4.19, 0, .022, .326, .021);
      for (const u of heads) {
        trim(m.washed, u, 3.971, 0, .043, .123, .042);
        const pivot = new THREE.Vector3(u, 3.934, 0);
        const axis = new THREE.Vector3(0, -Math.cos(fall), Math.sin(fall));
        const aim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
        const body = new THREE.CylinderGeometry(.061, .061, .172, 9).applyQuaternion(aim);
        const cap = new THREE.CircleGeometry(.047, 9).rotateX(-pi / 2).applyQuaternion(aim);
        add(m.plaster, body, ...pivot.clone().addScaledVector(axis, .061).toArray());
        add(m.glow, cap, ...pivot.clone().addScaledVector(axis, .149).toArray());
      }
    });
  track(-8.3355, -3.377, 0, [-.8715, .8715], .286);
  track(8.3355, -3.377, 0, [-.8715, .8715], .247);
  track(-8.937, -7.273, -pi / 2, [-1.692, -.487, .919, 1.989], -.411);
  track(-7.954, -11.035, 0, [-1.218, 0, 1.218], -.428);
  track(-3.806, -10.983, 0, [-1.102, 1.102], -.386);
  track(4.238, -7.936, 0, [-1.114, .22, 1.104], -.33);
}

function opalPendant(k: Exhibition, x: number, z: number) {
  const { m, disc, turn, place, rail } = k;
  place(x, 0, z, 0, () => {
    disc(m.bronze, 0, 3.721, 0, .012, .651);
    turn(m.glow, 0, 3.119, 0, [[.014, 0], [.143, .047], [.219, .139], [.238, .187]], 1, 14);
    disc(m.bronze, 0, 3.308, 0, .245, .015);
    disc(m.bronze, 0, 3.119, 0, .029, .017);
    for (let i = 0; i < 8; i++) {
      place(0, 0, 0, i * pi / 4, () => {
        rail(m.bronze, [.016, 3.118, 0], [.151, 3.159, 0], .007);
        rail(m.bronze, [.151, 3.159, 0], [.244, 3.298, 0], .007);
        if (i % 2 === 0) rail(m.bronze, [.239, 3.316, 0], [.012, 3.479, 0], .008);
      });
    }
  });
}

export function galleryCeiling(k: Exhibition) {
  const { m, add, trim } = k;
  const cover = (a: number, b: number, low: number, high: number) =>
    add(m.plaster, new THREE.PlaneGeometry(b - a, high - low, Math.ceil((b - a) * 2), Math.ceil((high - low) * 2))
      .rotateX(pi / 2), (a + b) / 2, 4.339, (low + high) / 2);
  cover(xs[0] - .05, xs[5] + .06, service - .01, -.268);
  cover(xs[0] - .05, xs[3] + .09, zs[0] - .05, service - .01);
  for (const [i, x] of xs.entries()) {
    const start = i < 4 ? zs[0] : service;
    const d = zs[3] - start, z = (zs[3] + start) / 2;
    trim(m.plaster, x, 4.141, z, .413, .403, d);
    trim(m.washed, x, 3.944, z, .432, .034, d);
    for (const s of both) {
      if ((x < -9 && s < 0) || (x > 9 && s > 0)) continue;
      for (const [a, b] of [[start, zs[2]], [zs[2], zs[3]]]) {
        const from = Math.max(a, i === 3 && s > 0 ? service : zs[1]);
        vents(k, x + s * .214, (from + b) / 2, b - from - .552, -s * pi / 2);
      }
    }
  }
  for (const z of [...zs, service]) {
    const left = z === service ? xs[3] : xs[0];
    const right = z < service ? xs[3] : xs[5];
    trim(m.plaster, (left + right) / 2, 4.114, z, right - left, .468, .448);
    trim(m.satin, (left + right) / 2, 3.893, z, right - left, .045, .456);
  }
  bays((x, z, w, d, row) => {
    const cols = 3, rows = row === 2 ? (d < 5 ? 3 : 4) : 1;
    const a = (w - .398) / cols, b = (d - .43) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      coffer(k, x + a * (i - 1), z + b * (j - (rows - 1) / 2), a, b);
    if (row === 3 || (row === 2 && (Math.abs(x) < .01 || Math.abs(x) > 7)))
      chandelier(k, x, z, rows % 2 ? 4.339 : 4.127);
    if (row === 2) {
      for (const s of both) k.downlight(x + s * .849, 3.871, zs[2], .059);
    }
  });
  for (const s of both) {
    for (const u of [3.936, 8.037]) {
      const x = s * u;
      trim(m.wenge, x, 4.178, -1.61, 2.417, .322, .089);
      opalPendant(k, x, -1.61);
      for (const t of both) k.downlight(x + .628 * t, 4.014, -1.61, .066);
    }
  }
  galleryTracks(k);
  // A separate ribbed lantern is suspended in the barrel of the entrance.
  k.disc(m.bronze, 0, 3.263, -1.862, .017, .319);
  k.disc(m.bronze, 0, 3.113, -1.862, .128, .022);
  k.turn(m.glow, 0, 2.938, -1.862, [[.013, 0], [.083, .054], [.122, .167]], 1, 14);
  for (let i = 0; i < 10; i++) {
    k.place(0, 0, -1.862, i * pi / 5, () => {
      k.rail(m.bronze, [.012, 2.935, 0], [.086, 2.989, 0], .006);
      k.rail(m.bronze, [.086, 2.989, 0], [.125, 3.108, 0], .006);
    });
  }
}
