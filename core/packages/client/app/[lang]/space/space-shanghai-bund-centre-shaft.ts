import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { faces, officeFloor, officeRow, pitch, podium, shoulder, signs, type Kit } from './space-shanghai-bund-centre-kit';

// Redrawn from the 7F, 31F and 42F leasing plans. Two projecting window
// boxes flank a recessed, three-light centre. Only the upper zones have
// diagonal corner windows. Calibrate the outline to each published GFA.
function zone(bevel: number, area: number) {
  const half: Plan = [
    [2.68, 26.05], [2.68, 27.15], [4.16, 27.15], [4.16, 25.1], [7.44, 25.1],
    [7.44, 27.15], [14.02, 27.15], [14.02, 24.72], [17.42, 24.72], [17.42, 25.25],
    [25.25 - bevel, 25.25],
  ];
  const profile = [...half.slice().reverse(), ...half.map(([x, z]): [number, number] => [-x, z])];
  const raw = faces.flatMap(f => profile.slice(0, bevel ? undefined : -1).map(([x, z]) => planPoint(f, x, z)));
  const twiceArea = raw.reduce((sum, [x, z], i) => {
    const [u, v] = raw[(i + 1) % raw.length];
    return sum + x * v - u * z;
  }, 0);
  const scale = Math.sqrt(area * 2 / Math.abs(twiceArea));
  return { scale, points: raw.map(([x, z]): [number, number] => [x * scale, z * scale]), profile };
}

export function officeShaft(k: Kit) {
  const { m, slab, sheet } = k;
  const grid = (row: number) => podium + pitch * row;
  for (const [start, end, bevel, area] of [[0, 11, 0, 2449], [11, 23, 1.85, 2512], [23, 34, 2.95, 2616]]) {
    const { scale, points, profile } = zone(bevel, area);
    const lo = grid(start), hi = grid(end);
    const size = (x: number) => scale * x;
    if (start) slab(m.reveal, points, lo - .17, .169);
    if (end === 34) {
      slab(m.carpet, points, officeFloor - .201, .201);
      slab(m.white, points, officeFloor + 2.7, .17);
      slab(m.reveal, points, shoulder, .27);
    }
    for (const [index, f] of faces.entries()) {
      let column = 64 * index;
      const stone = (u: number, v: number, z: number) => sheet(m.facade, f, size(u), size(v), lo, hi, size(z));
      function bay(face: Face, a: number, b: number, z: number, n: number, kind: 'pair' | 'slot' | 'square' | 'centre') {
        const left = size(a), right = size(b), d = size(z), w = right - left;
        const inset = d - (kind === 'slot' ? .143 : .236);
        const pane = (r: number, top: number) => {
          if (r < top) sheet(m.vision, face, left, right, grid(r), grid(top), inset, column, r, n, top - r);
        };
        if (officeRow >= start && officeRow < end) {
          pane(start, officeRow);
          sheet(m.glass, face, left, right, officeFloor, officeFloor + pitch, inset);
          pane(officeRow + 1, end);
          const rail = officeFloor + .993;
          m.sash.strut(face(left, rail, inset - .015), face(right, rail, inset - .015), .074);
        } else pane(start, end);
        column += n + 1;
        // Continuous jambs and shadow returns frame separate horizontal
        // spandrels. This leaves real vision glass in the furnished storey.
        for (const u of [left, right]) {
          m.reveal.quad(face(u, lo, d), face(u, hi, d), face(u, hi, inset), face(u, lo, inset));
        }
        for (let j = 1; j < n; j++) {
          const u = left + w * j / n;
          if (kind === 'centre') {
            sheet(m.facade, face, u - .195, u + .195, lo, hi, d + .765);
            for (const s of signs) {
              const x = u + s * .195;
              m.reveal.quad(face(x, lo, d + .765), face(x, lo, inset), face(x, hi, inset), face(x, hi, d + .765));
            }
          } else {
            const rail = kind === 'square' ? .096 : .076;
            m.steel.strut(face(u, lo, inset + .032), face(u, hi, inset + .032), rail);
          }
        }
        for (let row = start; row < end; row++) {
          const thick = kind === 'square' || kind === 'centre' || kind === 'pair' && row % 2 === 1;
          const course = thick ? kind === 'square' ? 1.22 : 1.014 : .162;
          const upper = grid(row + 1), lower = upper - course, out = d - (thick ? 0 : .057);
          sheet(thick ? m.facade : m.sash, face, left, right, lower, upper, out);
          for (const y of [lower, upper]) {
            m.reveal.quad(face(left, y, inset), face(left, y, out), face(right, y, out), face(right, y, inset));
          }
        }
      }
      for (let j = 1; j < profile.length; j++) {
        const [u, z] = profile[j - 1], [v, r] = profile[j];
        if (u !== v) continue;
        m.facade.quad(f(size(u), lo, size(z)), f(size(u), hi, size(z)), f(size(v), hi, size(r)), f(size(v), lo, size(r)));
      }
      bay(f, -2.68, 2.68, 26.05, 3, 'centre');
      const extent = 25.25 - bevel;
      for (const s of signs) {
        const x = (a: number, b: number): [number, number] => s > 0 ? [a, b] : [-b, -a];
        stone(...x(2.68, 4.16), 27.15);
        bay(f, ...x(4.16, 7.44), 25.1, 2, 'slot');
        stone(...x(7.44, 8.245), 27.15);
        bay(f, ...x(8.245, 13.215), 27.15, 3, 'pair');
        stone(...x(13.215, 14.02), 27.15);
        bay(f, ...x(14.02, 17.42), 24.72, 2, 'slot');
        const count = bevel === 0 ? 3 : 2, width = (extent - 17.42) / count;
        for (let j = 0; j < count; j++) {
          const u = 17.42 + j * width, gap = width * .176;
          stone(...x(u, u + gap), 25.25);
          bay(f, ...x(u + gap, u + width - gap), 25.25, 1, 'square');
          stone(...x(u + width - gap, u + width), 25.25);
        }
        if (start) {
          for (const u of [3.38, 13.53]) {
            const base = f(size(s * u), lo + .04, size(27.15) + .068);
            m.steel.strut(base, [base[0], lo + 1.46, base[2]], .148);
            m.warm.strut(f(size(s * u), lo + .13, size(27.15) + .145),
              f(size(s * u), lo + 1.29, size(27.15) + .145), .073);
          }
        }
      }
      if (bevel) {
        const a = planPoint(f, -size(extent), size(25.25));
        const b = planPoint(faces[(index + 1) % 4], size(extent), size(25.25));
        const r = length(a, b) / (2 * scale);
        bay(front(a, b), -r, r, 0, 2, 'square');
      }
    }
  }
}
