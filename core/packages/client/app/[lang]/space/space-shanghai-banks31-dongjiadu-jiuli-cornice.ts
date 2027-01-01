import { arched, sill, stack } from './space-shanghai-banks31-dongjiadu-jiuli-windows';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// On the paired slabs the stair and lift towers rise separately. Round
// arches line up over the open bays and the broad projecting corner bays
// come back to heavier end piers at the main cornice.
function attic(k: StreetBlock, f: Face, w: number, y: number, lift: number) {
  const { m } = k;
  const n = w > 9.5 ? 3 : 2;
  box(m.stone, 0, y - 1.942 + lift / 2, -.439, w, lift + 4.269, 2.866, f);
  const span = w / n;
  for (let i = 0; i < n; i++) {
    const u = (i + .5 - n / 2) * span;
    arched(k, f, u, y - 3.412, 1.074, Math.min(span * .621, 2.253), 2.963 + lift);
  }
  box(m.trim, 0, y - 3.736, .431, w + .491, .297, 1.722, f);
  box(m.bronze, 0, y + lift - .281, .384, w + .514, .276, 1.893, f);
  box(m.trim, 0, y + lift + .083, -.364, w + .942, .466, 3.773, f);
  for (const side of both) {
    const x = (w / 2 - .226) * side;
    box(m.trim, x, y + lift / 2 - 1.947, 1.132, .526, 3.641 + lift, .345, f);
    box(m.lamp, x, y - 3.541, 1.31, .116, .143, .087, f);
  }
}

export function finishHouse(k: StreetBlock, f: Face, w: number, roof: number, rows: number, no: number) {
  const { m } = k;
  const step = (roof - sill) / rows;
  if (no === 10) {
    stack(k, f, 6.325, 4.234, rows - 1, step);
    stack(k, f, -6.081, 4.105, rows - 2, step, false);
    attic(k, turn(f, .151, 0, 0), 7.042, roof, 2.026);
    return;
  }
  if (no === 9) {
    stack(k, f, 3.787, 4.253, rows - 2, step);
    const bay = turn(f, -3.704, .612, 0);
    const h = roof - step * 2;
    sheet(m.glass, bay, sill, h, -2.283, 2.283, .161, 0, 0, 4, rows - 2);
    for (const s of both) jamb(m.stone, bay, s * 2.555, sill, roof, .974, .347, -.663);
    for (let j = 0; j < rows - 2; j++) {
      const y = sill + j * step;
      panel(m.stone, 0, y + .163, .214, 4.933, .569, bay);
      panel(m.bronze, 0, y + .462, .24, 4.622, .149, bay);
    }
    attic(k, turn(f, -3.704, 0, 0), 8.357, roof, 2.51);
    return;
  }
  if (no === 3) {
    attic(k, f, 8.861, roof, 1.837);
    for (const s of both) {
      const x = s * 4.119;
      jamb(m.stone, f, x, sill, roof, .82, .779);
      panel(m.trim, x + s * .213, roof / 2, .812, .148, roof - 1.017, f);
    }
    return;
  }
  if (no === 5) {
    // Towers 5 and 6 share a narrow service spine. Recess the screened
    // floors between two continuous piers and cap each wing separately.
    for (const s of both) {
      const x = s * 3.221;
      jamb(m.stone, f, x, 0, roof + .312, 1.196, .998);
      attic(k, turn(f, s * (.5 * w - 6.917), 0, 0), 12.462, roof, 1.371);
    }
    sheet(m.plant, f, sill, roof - .237, -2.628, 2.628, .629, 0, 0, 4, rows);
    for (let i = 0; i < rows; i++)
      panel(m.stone, 0, sill + i * step + .109, .77, 5.483, .363, f);
    return;
  }
  const first = no === 1;
  for (const side of both) {
    const g = turn(f, side * w * (first ? .236 : .257), 0, 0);
    attic(k, g, first ? 10.786 : 8.493, roof, first ? 1.723 : 2.213);
    for (const d of both) {
      const x = d * (first ? 4.871 : 3.23);
      jamb(m.trim, g, x, sill - .261, roof - 3.54, .738, .694);
    }
    if (first) {
      const h = roof - 3.81;
      for (let j = -1; j <= 1; j++) {
        const x = j * 2.977;
        arched(k, g, x, h - 4.966, .54, 2.214, 4.522);
        panel(m.bronze, x, h - 4.135, .582, 2.239, .233, g);
      }
    } else {
      for (const y of [sill + step * 4, roof - step * 5])
        box(m.trim, 0, y - .061, .402, w * .467, .234, 1.001, g);
    }
  }
}

