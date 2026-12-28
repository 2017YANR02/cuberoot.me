import { both, pi } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { green, type MeetingKit } from './space-shanghai-grand-halls-green-kit';

function diffuserGrid(k: MeetingKit) {
  const {m, solid, lens} = k;
  const {tri, quad, apply} = k.sheets();
  const columns = 10, rows = 18, pitch = 1.052, half = .489;
  const width = pitch * columns, depth = pitch * rows;
  solid(m.frame, 0, 4.529, 0, width + .073, .075, depth + .107);
  for (let i = 0; i < columns; ++i) for (let j = 0; j < rows; ++j) {
    const x = pitch * (i + .5 - columns / 2), z = pitch * (j + .5 - rows / 2);
    const a: Vec3 = [x, 4.451, z];
    const corners: Vec3[] = [];
    for (let q = 0; q < 4; ++q) {
      const u = q === 0 || q === 3 ? 1 : -1, v = q < 2 ? 1 : -1;
      for (let n = 0; n < 4; ++n) {
        const angle = (q + n / 3) * pi / 2;
        corners.push([x + u * (half - .102) + .102 * Math.cos(angle), 4.451,
          z + v * (half - .102) + .102 * Math.sin(angle)]);
      }
    }
    for (let n = 0; n < corners.length; ++n) tri(m.opal, a, corners[n], corners[(n + 1) % corners.length]);
    // Fine crossed wires are flush with the underside of the diffusers.
    const line = (x: number, z: number, w: number, d: number) =>
      quad(m.antique, [x - w, 4.446, z - d], [x + w, 4.446, z - d],
        [x + w, 4.446, z + d], [x - w, 4.446, z + d]);
    line(x + (i % 2 ? .331 : -.331), z, .0041, .491);
    line(x, z + (j % 2 ? .327 : -.327), .491, .0041);
  }
  apply();
  for (let i = 0; i <= columns; ++i) {
    const x = (i - columns / 2) * pitch;
    solid(m.frame, x, 4.418, 0, .075, .144, depth + .071);
    solid(m.antique, x, 4.343, 0, .027, .019, depth + .047);
  }
  for (let j = 0; j <= rows; ++j) {
    const z = (j - rows / 2) * pitch;
    solid(m.matte, 0, 4.428, z, width + .027, .133, .082);
    for (let i = 0; i <= columns; i += 2) {
      const x = (i - columns / 2) * pitch;
      solid(m.black, x, 4.332, z, .057, .049, .158);
      solid(m.opal, x, 4.305, z, .028, .013, .095);
    }
  }
  // Below the 4.2415 m soffit lip the lens clears the last transverse rail.
  solid(m.black, 0, 4.275, -depth / 2, .232, .123, .268);
  lens(m.wick, 0, 4.21, -depth / 2, .07, 15);
}

export function canopy(k: MeetingKit) {
  const {m, place, solid, lens} = k;
  const across = green.width * .5, along = green.length * .5;
  diffuserGrid(k);
  solid(m.matte, 0, 4.581, 0, green.width + .074, .146, green.length + .084);
  for (let index = 0; index < 4; ++index) place(0, 0, 0, index * pi / 2, () => {
    const long = index % 2 === 1;
    const span = long ? along : across, extent = long ? across : along;
    const inset = long ? 5.26 : 9.468;
    const half = long ? 9.468 : 5.26;
    function soffit(start: number, finish: number, y: number, col: typeof m.matte) {
      const a = half + start - inset, b = half + finish - inset;
      k.strip(col, 1, (u, edge) => [(.5 - u) * (edge ? b : a) * 2, y, -(edge ? finish : start)]);
    }
    soffit(inset, inset + .268, 4.415, m.antique);
    soffit(inset + .245, extent - .737, 4.39, m.matte);
    soffit(extent - .753, extent - .16, 4.329, m.antique);
    solid(m.frame, 0, 4.326, -inset - .034, 2 * half + .202, .169, .099);
    solid(m.brass, 0, 4.315, -inset - .139, 2 * half + .273, .036, .046);
    solid(m.frame, 0, 4.339, -extent + .744, 2 * span - 1.341, .167, .177);
    solid(m.frame, 0, 4.347, -extent + .198, 2 * span - .242, .293, .247);
    solid(m.opal, 0, 4.201, -extent + .264, 2 * span - .602, .037, .086);
    solid(m.brass, 0, 4.177, -extent + .206, 2 * span - .359, .032, .137);
    for (let i = 0; i < (long ? 11 : 7); ++i) {
      const x = (i - (long ? 5 : 3)) * 1.952;
      lens(m.black, x, 4.377, -inset - .789, .094, 11);
      lens(m.wick, x, 4.372, -inset - .789, .047, 10);
      if (i % 2) {
        lens(m.frame, x, 4.32, -extent + .497, .132, 14);
        lens(m.seam, x, 4.317, -extent + .497, .107, 14);
      }
    }
    for (const s of both) {
      const x = s * (half - .536);
      lens(m.black, x, 4.348, -inset - .388, .089);
      k.disc(m.seam, x, 4.297, -inset - .388, .06, .146, .06, 1.12, 8);
      lens(m.black, x, 4.222, -inset - .388, .036);
    }
  });
}
