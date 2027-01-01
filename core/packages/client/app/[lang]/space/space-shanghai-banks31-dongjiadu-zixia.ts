import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { front, length, localFace, scaled, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, post, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// This parcel is outside the Jiuli estate. The photograph from the other
// side of Zhongshan South Road shows the stepped cone above a rounded
// corner and two separate barrel vaults on its northern roof terrace.
// https://images.adsttc.com/media/images/5db8/83e8/3312/fd14/3300/0581/large_jpg/30.jpg
const way = 858839045;
const level = 4.257, pitch = 3.338, parapet = level + pitch * 6;

function arch(k: StreetBlock, f: Face, u: number, y: number, w: number) {
  const { m } = k;
  sheet(m.glass, f, y - 1.354, y, u - w, u + w, .077);
  for (const s of both) jamb(m.trim, f, u + (w + .038) * s, y - 1.412, y, .088, .163);
  const arc = (i: number, r: number, v: number) => {
    const a = Math.PI * i / 6;
    return f(u + r * Math.cos(a), y + r * Math.sin(a), v);
  };
  for (let i = 0; i < 6; i++) {
    m.glass.triangle(f(u, y, .077), arc(i, w, .077), arc(i + 1, w, .077));
    m.trim.quad(arc(i, w, .163), arc(i, w + .105, .163), arc(i + 1, w + .105, .163), arc(i + 1, w, .163));
  }
  panel(m.iron, u, y - .1, .104, w * 2, .084, f);
}

function flank(k: StreetBlock, f: Face, w: number, n: number, east = false, north = false) {
  const { m } = k;
  const step = (w - .44) / n;
  for (let i = 0; i < n; i++) {
    const u = (i + .5 - n / 2) * step;
    const span = north ? step * .563 : step * .466;
    const shadow = north && i > 0 && i < n - 1;
    if (shadow) {
      sheet(m.door, f, .216, level + 2.818 * pitch, u - step * .398, u + step * .398, .073, 0, 0, 2, 4);
      box(m.stone, u, level, .141, step, .566, .369, f);
    } else {
      arch(k, f, u, 2.618, .638);
      box(m.iron, u, .393, .078, 1.331, .526, .164, f);
    }
    for (let j = shadow ? 3 : 0; j < 6; j++) {
      const y = level + j * pitch;
      if (j === 5 && north) {
        arch(k, f, u, y + 1.808, Math.min(span / 2, .743));
      } else {
        const width = !east || i < 3 || i === n - 1 ? span : .948;
        sheet(m.glass, f, y + .537, y + 2.643, u - width / 2, u + width / 2, .067, i, j, i + 1, j + 1);
        panel(m.trim, u, y + .472, .268, width + .284, .153, f);
        top(m.trim, u - width / 2 - .142, u + width / 2 + .142, 0, .268, y + .548, f);
        panel(m.iron, u, y + 2.173, .103, width, .076, f);
        if (width > 1.41) panel(m.iron, u, y + 1.673, .092, .068, 1.922, f);
      }
    }
    if (east || north)
      jamb(m.stone, f, u + .5 * step, level, parapet, .537, i % 3 === 1 ? .346 : .196);
  }
  for (const y of [level, level + (north ? 5 : 4) * pitch, parapet]) {
    box(m.stone, 0, y - .077, .183, w + .113, .49, .469, f);
    box(m.trim, 0, y + .234, .239, w + .138, .132, .565, f);
  }
  if (north) {
    box(m.stone, 0, parapet + .551, .072, w, .608, .386, f);
    for (let j = 0; j <= n; j++)
      box(m.trim, (j / n - .5) * (w - .478), parapet + .554, .093, .439, .967, .49, f);
  }
}

function turret(k: StreetBlock, f: Face) {
  const { m } = k;
  const x = 18.926, z = 7.842;
  loft(m.stone, f, x, z, ellipse(9.711, 9.711, 20), [[-.404, .994], [parapet, 1], [parapet + .534, 1.073]]);
  const arc = (i: number, y: number, r = 4.881) => {
    const a = i * Math.PI / 10;
    return f(x + r * Math.cos(a), y, z + r * Math.sin(a));
  };
  for (let i = 0; i < 5; i++) {
    const q = arc(i, 0), r = arc(i + 1, 0);
    const e = front([q[0], q[2]], [r[0], r[2]]);
    for (let j = 0; j < 5; j++) {
      const y = level + pitch * j;
      sheet(m.glass, e, y + .412, y + 2.673, -.607, .607, .07, i, j, i + 1, j + 1);
      panel(m.iron, 0, y + 2.21, .114, 1.235, .104, e);
    }
    arch(k, e, 0, level + pitch * 5 + 1.803, .515);
    jamb(m.stone, e, .737, level, parapet, .227, .207);
    arch(k, e, 0, 2.619, .586);
  }
  const collar = (m: StreetBlock['m']['stone'], h: number, r: number, y: number, q: number) => {
    for (let i = 0; i < 20; i++)
      m.quad(arc(i, h, r), arc(i, y, q), arc(i + 1, y, q), arc(i + 1, h, r));
  };
  collar(m.trim, parapet + .46, 5.049, parapet + .719, 5.045);
  collar(m.roof, parapet + .719, 5.045, parapet + .719, 4.421);
  collar(m.glass, parapet + .645, 4.483, parapet + 6.372, 4.483);
  for (let i = 0; i < 20; i++) {
    m.stone.strut(arc(i, parapet + .623, 4.53), arc(i, parapet + 6.269, 4.53), .251);
    for (const y of [parapet + 1.421, parapet + 4.816])
      m.iron.strut(arc(i, y, 4.526), arc(i + 1, y, 4.526), .119);
  }
  for (const y of [level, level + 4 * pitch, level + 5 * pitch, parapet + 2.373, parapet + 5.961]) {
    collar(m.trim, y - .143, 4.468, y + .047, 5.069);
    collar(m.trim, y + .047, 5.069, y + .37, 4.973);
    collar(m.roof, y + .37, 4.973, y + .37, 4.436);
  }
  for (let j = 0; j < 7; j++) {
    const y = parapet + 6.317 + j * .63, r = 4.973 - j * .676;
    collar(m.roof, y, r, y + .486, r - .192);
    collar(m.stone, y + .486, r - .192, y + .63, r - .676);
  }
  post(m.trim, x, parapet + 10.941, z, .31, .77, 8, .109, f);
}

function terrace(k: StreetBlock, f: Face) {
  const { m } = k;
  for (const u of [-13.366, -3.92]) {
    const e = turn(f, u, -3.688, 0);
    box(m.bronze, 0, parapet + 1.073, 0, 8.681, 1.929, 3.752, e);
    const point = (x: number, i: number) => {
      const a = i * Math.PI / 7;
      return e(x, parapet + 1.903 + 1.167 * Math.sin(a), 1.932 * Math.cos(a));
    };
    for (let i = 0; i < 7; i++) {
      m.glass.quad(point(-4.364, i), point(4.364, i), point(4.364, i + 1), point(-4.364, i + 1));
      for (const s of both)
        m.bronze.triangle(e(4.326 * s, parapet + 1.849), point(4.326 * s, s > 0 ? i + 1 : i),
          point(4.326 * s, s > 0 ? i : i + 1));
    }
    for (let i = -2; i <= 2; i++)
      m.iron.chain(Array.from({ length: 8 }, (_, j) => point(i * 2.161, j)), .122);
  }
  box(m.stone, 16.055, parapet + 1.595, -5.107, 14.884, 3.177, 12.656, f);
  box(m.trim, 16.052, parapet + 3.292, -5.102, 15.152, .264, 12.927, f);
  box(m.plant, 15.532, parapet + 4.149, -5.119, 12.959, 1.531, 10.146, f);
  for (const s of both) {
    box(m.stone, 16.07, parapet + 4.289, -5.127 + 6.221 * s, 14.969, 1.796, .257, f);
    box(m.stone, 16.07 + s * 7.34, parapet + 4.289, -5.127, .256, 1.796, 12.429, f);
  }
  for (let i = -3; i <= 3; i++)
    box(m.trim, 23.591, parapet + 4.306, -5.103 + 1.951 * i, .149, 1.796, .096, f);
}

export const zixiaSite: ShanghaiSite = {
  key: 'dongjiaduZixia', ways: [way],
  build(lots, material, font) {
    const k = streetBlock('Zixia Road corner', [86, 3626], lots, material, font, 0xbfb6a9);
    const { m } = k, p = k.outline(way);
    const f = localFace(0, 0, Math.atan2(-4.1, 34.1));
    k.footing(p, parapet);
    k.slab(scaled(p, 1.011), parapet, .184, m.roof);
    const [a, b] = p;
    const q = front(a, b), w = length(a, b);
    flank(k, q, w, 10);
    flank(k, front(p[3], p[4]), length(p[3], p[4]), 4);
    flank(k, front(p[4], p[5]), length(p[4], p[5]), 6, false, true);
    flank(k, front(p[6], p[7]), length(p[6], p[7]), 6, false, true);
    flank(k, front(p[7], p[9]), length(p[7], p[9]), 6, true);
    const entrance = turn(q, -3.32, 0, 0);
    sheet(m.door, entrance, .189, 3.564, -2.67, 2.67, .374, 0, 0, 4, 1);
    for (const u of [-2.632, 0, 2.632])
      box(m.iron, u, 1.878, .43, .117, 3.357, .199, entrance);
    box(m.trim, 0, 3.661, .874, 6.12, .316, 2.237, entrance);
    box(m.lamp, 0, 3.473, 1.715, 4.443, .066, .105, entrance);
    box(m.roof, 0, -.113, .977, 5.833, .617, 2.076, entrance);
    box(m.stone, 0, -.179, 2.181, 6.111, .556, .467, entrance);
    turret(k, f);
    terrace(k, f);
    return k.complete();
  },
};
