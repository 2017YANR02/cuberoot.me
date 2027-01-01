import { at, both, type Tower, type YanlordKit } from './space-shanghai-banks31-laobaidu-yanlord-kit';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

function plant(k: YanlordKit, f: Face, y: number, x: number, z: number) {
  const { box, charcoal, ivory, aluminium } = k;
  box(aluminium, f, x, y, z, 6.613, .416, 3.89);
  for (let i = -1; i <= 1; i++) {
    const u = x + i * 2.064;
    box(ivory, f, u, y + .388, z, 1.807, .936, 3.253);
    for (const s of both) {
      const v = z + .795 * s;
      box(charcoal, f, u, y + 1.317, v, 1.418, .067, 1.427);
      for (let j = 0; j < 8; j++) {
        const p = (a: number, r: number) => f(u + r * Math.cos(a * Math.PI / 4), y + 1.407, v + r * Math.sin(a * Math.PI / 4));
        aluminium.quad(p(j, .641), p(j, .56), p(j + 1, .56), p(j + 1, .641));
        if (j % 2 === 0) ivory.quad(p(j, .5), p(j, .043), p(j + 1, .062), p(j + 1, .492));
      }
    }
  }
}

export function crown(k: YanlordKit, t: Tower, top: number) {
  const [x, z] = t.axis, f = at(x, z, t.yaw), y = top + .151;
  const { box, pink, red, aluminium, charcoal, ivory } = k;
  if (t.name === 'NE') {
    // Deep slot windows mark the top of the eastern block from across
    // the square. The ledges wrap around to both short elevations.
    box(pink, f, 0, y, 0, 17.747, 4.708, 13.529);
    box(red, f, 0, y + 4.703, 0, 17.964, .315, 13.782);
    box(ivory, f, 0, y + 5.012, 0, 18.122, .173, 13.896);
    for (const s of both) {
      const g = at(x, z + s * 6.764, s > 0 ? 0 : Math.PI);
      const h = at(x + s * 8.874, z, -s * Math.PI / 2);
      for (let j = 0; j < 2; j++) {
        const lo = y + .611 + 2.048 * j;
        for (const [face, w] of [[g, 14.076], [h, 9.826]] as const) {
          sheet(charcoal, face, lo, lo + 1.194, -w / 2, w / 2, .031);
          sheet(k.pane, face, lo + .079, lo + 1.09, .121 - w / 2, w / 2 - .121, .058, 0, j, 8, j + 1);
          box(pink, face, 0, lo - .186, .123, w + .676, .266, .302);
          for (let i = -3; i <= 3; i++) box(aluminium, face, i * w / 8, lo, .099, .108, 1.21, .153);
        }
      }
    }
    box(ivory, f, 0, y + 5.18, .266, 8.483, .336, 4.882);
    plant(k, f, y, 0, 13.493);
    return;
  }
  const h = t.name === 'SW' ? 3.11 : t.name === 'SE' ? 3.704 : 3.267;
  box(red, f, 0, y, 0, 8.62, h - .676, 5.328);
  box(pink, f, 0, y + h - .729, 0, 8.906, .239, 5.672);
  for (const s of both) {
    for (const v of both) {
      box(pink, f, s * 4.956, y, v * 3.146, .623, h, .602);
    }
    box(pink, f, s * 4.956, y + h - .465, 0, .62, .465, 6.183);
    box(pink, f, 0, y + h - .463, s * 3.146, 9.776, .463, .602);
    box(ivory, f, 0, y + h, s * 3.146, 10.467, .093, .645);
    box(charcoal, f, 0, y + .366, 2.697 * s, 6.887, 1.253, .077);
    for (let i = 0; i < 6; i++)
      box(aluminium, f, 0, y + .442 + i * .191, 2.746 * s, 6.983, .075, .139);
  }
  for (const s of both) {
    plant(k, f, y, 9.353 * s, .459);
    for (let i = 0; i < 3; i++) box(aluminium, f, 5.973 * s, y + .124, 1.034 + i * .358, 3.579, .164, .152);
  }
}
