import svgpath from 'svgpath';

// A cubic reaches its extrema at the endpoints or roots of its derivative.
// Include controls only through those extrema so handles track the visible curve.
function includeCubic(a: number, b: number, c: number, d: number, include: (n: number) => void) {
  const A = -a + 3 * b - 3 * c + d;
  const B = 2 * (a - 2 * b + c);
  const C = b - a;
  const at = (t: number) => {
    if (!(t > 0 && t < 1)) return;
    const u = 1 - t;
    include(u ** 3 * a + 3 * u ** 2 * t * b + 3 * u * t ** 2 * c + t ** 3 * d);
  };
  if (Math.abs(A) < 1e-10) {
    if (B) at(-C / B);
  } else {
    const delta = B * B - 4 * A * C;
    if (delta < 0) return;
    const root = Math.sqrt(delta);
    at((-B - root) / (2 * A));
    at((-B + root) / (2 * A));
  }
}

// The editor stores local M/L/C/Z. Normalize before translation, hit testing or
// resize, including SVG shorthand and the pencil's quadratic midpoint curves.
export function importPath(source: string) {
  const path = svgpath(source);
  if ('err' in path && path.err) return null;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  const includeX = (x: number) => { left = Math.min(left, x); right = Math.max(right, x); };
  const includeY = (y: number) => { top = Math.min(top, y); bottom = Math.max(bottom, y); };
  const commands: string[] = [];
  path.abs().unshort().unarc().iterate((seg, _, x, y) => {
    const cubic = (ax: number, ay: number, bx: number, by: number, ex: number, ey: number) => {
      includeCubic(x, ax, bx, ex, includeX);
      includeCubic(y, ay, by, ey, includeY);
      includeX(ex);
      includeY(ey);
      commands.push(`C ${ax} ${ay} ${bx} ${by} ${ex} ${ey}`);
    };
    switch (seg[0]) {
      case 'M': case 'L': case 'H': case 'V': {
        const ex = seg[0] === 'V' ? x : seg[1];
        const ey = seg[0] === 'H' ? y : seg[0] === 'V' ? seg[1] : seg[2];
        includeX(ex);
        includeY(ey);
        commands.push(`${seg[0] === 'M' ? 'M' : 'L'} ${ex} ${ey}`);
        break;
      }
      case 'Q':
        cubic((x + 2 * seg[1]) / 3, (y + 2 * seg[2]) / 3,
          (seg[3] + 2 * seg[1]) / 3, (seg[4] + 2 * seg[2]) / 3, seg[3], seg[4]);
        break;
      case 'C':
        cubic(seg[1], seg[2], seg[3], seg[4], seg[5], seg[6]);
        break;
      case 'Z': case 'z':
        commands.push('Z');
    }
  });
  const width = right - left, height = bottom - top;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  // Keep explicit commands, including repeated C segments, for the editor's sampler.
  return { x: left, y: top, width, height, sceneD: commands.join(' '), closed: commands.at(-1) === 'Z' };
}
