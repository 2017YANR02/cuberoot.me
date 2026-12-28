import type { Material } from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, axis, both, ceiling, counter, deck, end, gallery, grid, pitch, soffit, south, tau, type Hall } from './space-shanghai-bund-taiwan-hall-kit';

// One mitred moulding around each recessed panel. The deep white face,
// dentil line and darker inner return are separate surfaces, not painted lines.
function coffer(k: Hall, x: number, z: number, w: number, d: number, ornament: boolean) {
  const { parts, m } = k;
  const ring = (inset: number, y: number): Vec3[] => {
    const a = w / 2 - inset, b = d / 2 - inset;
    return [[x-a,y,z-b], [x+a,y,z-b], [x+a,y,z+b], [x-a,y,z+b]];
  };
  const profile: [number, number, Material][] = [
    [0, soffit, m.plaster], [.086, soffit, m.plaster], [.107, soffit + .016, m.white],
    [.113, 7.004, m.relief], [.148, 7.047, m.white], [.153, 7.115, m.inset],
    [.184, 7.148, m.white], [.186, 7.356, m.plaster], [.247, 7.407, m.white],
    [.296, 7.426, m.relief], [.317, ceiling, m.plaster],
  ];
  let last = ring(0, soffit);
  for (let j = 1; j < profile.length; j++) {
    const [inset, y, mat] = profile[j];
    const next = ring(inset, y), batch = parts(mat);
    for (let i = 0; i < 4; i++) {
      const n = (i+1)%4;
      batch.quad(last[i], last[n], next[n], next[i]);
    }
    last = next;
  }
  if (!ornament) return;
  for (const s of both) {
    const f = at(x, z - s * d / 2, s < 0 ? Math.PI : 0);
    const g = at(x - s * w / 2, z, -s * Math.PI / 2);
    for (let i = 0; i < 14; i++) k.sheet(f, (i-6.5) * (w-.332)/14, 7.081, .156, .059, .064, m.white);
    for (let i = 0; i < 10; i++) k.sheet(g, (i-4.5) * (d-.332)/10, 7.081, .156, .058, .064, m.white);
    for (const i of [-1, 0, 1]) k.disc(f, i * .424, 7.246, .188, .049, m.relief, 7);
  }
}

function coffers(k: Hall) {
  const { box, m } = k;
  // Three small panels per bay with a central alabaster bowl. Panels over
  // the north office row stretch to meet the two different light well depths.
  for (let j = 0; j < 6; j++) {
    const rows = [south, counter, gallery, j < 3 ? 13.018 : 14.002];
    for (let i = 0; i < 3; i++) {
      const x = axis[j] + (i - 1) * pitch / 3;
      for (let a = 0; a < 3; a++) {
        const n = a === 2 ? 2 : 3, step = (rows[a+1] - rows[a])/n;
        for (let b = 0; b < n; b++) coffer(k, x, rows[a] + step * (b+.5), pitch / 3, step,
          a === 2 ? i === 1 : b === 1 || (a === 1 && i === 1));
      }
    }
  }
  for (const x of grid) {
    box(x, 6.912, (south + gallery) / 2, .459, .134, gallery - south + .31, m.plaster);
    for (const s of both) box(x + s * .192, 6.84, (south + gallery) / 2, .033, .026, gallery - south, m.white);
  }
  for (const z of [south, counter, gallery]) {
    box((end + 3.116) / 2, 6.911, z, end - 3.116, .169, .511, m.plaster);
    for (const s of both) box((end + 3.116) / 2, 6.825, z + s * .206, end - 3.12, .034, .051, m.white);
  }
  // The original entrance line is oblique to the square grid.
  for (const z of [3.469, 7.668, 11.472]) {
    const start = k.jamb(z - 1.798);
    for (let i = 0; i < 2; i++) coffer(k, (grid[0] + start) / 2, z + (i - .5) * 1.751,
      grid[0] - start, 1.751, false);
  }
}

// SFAP shows a shallow amber bowl below a bronze cage. The small pendants
// under the gallery omit the upper cage and hang on three inclined rods.
function bowl(k: Hall, x: number, z: number, y: number, radius: number, top: number, cage: boolean) {
  const { m, spin, bar } = k;
  const r = radius, n = cage ? 20 : 14;
  spin(x, y, z, [[.019, 0], [.42*r, .028*r], [.68*r, .104*r], [.878*r, .255*r],
    [.975*r, .43*r], [.97*r, .473*r], [.143*r, .482*r]], y > 6 ? m.porcelain : m.opal, n);
  spin(x, y, z, [[.013, -.016], [.126*r, -.01], [.142*r, .022*r]], m.gold, 12);
  const stud = (i: number): Vec3 => [x + .013 * Math.sin(i*tau/12), y-.016, z + .013 * Math.cos(i*tau/12)];
  for (let i = 0; i < 12; i++) k.parts(m.gold).triangle([x,y-.016,z], stud(i+1), stud(i));
  spin(x, y, z, [[.698*r, .111*r], [.754*r, .142*r], [.77*r, .179*r]], m.rim, n);
  spin(x, y, z, [[.935*r, .353*r], [r, .39*r], [r, .49*r], [.877*r, .518*r]], m.rim, n);
  spin(x, y, z, [[1.003*r, .412*r], [1.003*r, .438*r]], m.gold, n);
  const radial = (i: number, a: number, v: number): Vec3 =>
    [x + r * a * Math.cos(i * tau), y + v * r, z + r * a * Math.sin(i * tau)];
  if (cage) for (let i = 0; i < n; i++) {
    bar(radial(i/n,.745,.159), radial(i/n,.981,.407), .023, m.rim);
  }
  const v = y + r * 1.151;
  for (let i = 0; i < 3; i++) bar(radial(i/3, .875, .486), [x, v, z], .021, m.gold, 5);
  bar([x, y + .433*r, z], [x, top, z], .024, m.rim, 6);
  spin(x, v, z, [[.025, -.034], [.061, .003], [.037, .053]], m.gold, 8);
  spin(x, top, z, [[.027, -.12], [.075, -.077], [.14, -.036], [.14, .016]], m.bronze, 12);
  if (cage) spin(x, top, z, [[.143, -.029], [.188, -.014], [.19, .028]], m.plaster, 14);
}

function sconce(k: Hall, f: Face, y: number) {
  const { m, parts, disc } = k;
  const point = (i: number, r: number, h: number) =>
    f(r * Math.cos(Math.PI * i / 8), y + h, .026 + r * Math.sin(Math.PI * i / 8));
  const rows: [number, number, Material][] = [[.024,-.164,m.bronze],[.119,-.129,m.opal],[.196,-.045,m.opal],
    [.217,.019,m.opal],[.232,.024,m.gold],[.232,.061,m.rim],[.221,.078,m.gold]];
  for (let i = 1; i < rows.length; i++) {
    const [r, h, mat] = rows[i], [a, b] = rows[i-1];
    for (let j = 0; j < 8; j++) parts(mat).quad(point(j,a,b), point(j,r,h), point(j+1,r,h), point(j+1,a,b));
  }
  disc(f, 0, y, .031, .184, m.bronze, 14);
  for (let i = 0; i < 8; i++) parts(m.wick).triangle(f(0, y+.076, .026),
    point(i+1,.219,.076), point(i,.219,.076));
}

export function lighting(k: Hall) {
  coffers(k);
  for (const x of axis) {
    bowl(k, x, 3.47, 5.62, .664, ceiling, true);
    bowl(k, x, 7.67, 5.62, .694, ceiling, true);
  }
  for (const x of grid.slice(0, -1)) {
    sconce(k, at(x, south + .296, 0), 3.052);
    sconce(k, at(x, counter + .296, 0), 3.052);
    sconce(k, at(x, gallery - .296, Math.PI), 3.052);
  }
  for (const x of [axis[1], axis[2], axis[4]]) bowl(k, x, 11.165, 2.765, .432, deck - .54, false);
  for (const x of axis.slice(1)) bowl(k, x, 10.679, 6.725, .273, ceiling, false);
  for (const x of [28.46, 31.871, 35.18]) bowl(k, x, 12.946, 6.854, .265, ceiling, false);
}
