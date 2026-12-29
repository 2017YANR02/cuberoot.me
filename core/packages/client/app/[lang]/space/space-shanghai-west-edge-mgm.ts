import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';
import { heading, plaza } from './space-xuhui-survey';
import { stations, twins } from './space-xuhui-twins-layout';

// MGM Shanghai West Bund, paved drop-off under the oval entrance canopy.
// https://dimg04.c-ctrip.com/images/1mc4912000gidmb2v9208_R_960_660_R5_D.jpg
// The bronze threshold on the arrival model is 69 mm above the court.
// Estimate the run and stone joints from the six 1.102 m door modules.
// The two shades of border stone and bevels are approximations.
const west = twins.find(t => t.key === 'westBundTwinWest')!;

export const westEdgeMgm: ShanghaiSite = {
  key: 'westMgmEntranceApron', ways: [], requires: west.ways,
  build: plot('MGM West Bund entrance apron', west.center, p => {
    const ring = stations(west);
    const f = facade(p, ...ring[16].base, heading(ring[18].base, ring[13].base));
    const ground = plaza + .038, sill = -.253 + .020;
    const start = 8.059 + .47, pitch = .551, run = 9 * pitch;
    const half = 6 * pitch;
    // The outer course runs into the paving. Cut the two shoulders back
    // to the same level before reaching the bronze column bases.
    const point = (x: number, d: number, inset = 0) => {
      const rise = (sill - ground - .001) * (1 - d / run);
      const side = Math.max(0, Math.abs(x) - half) / .297;
      return f.at(x, ground + rise * (1 - side) - .003 * (d / run + side) - inset, start + d);
    };
    const stone = (finish: string, a: number, b: number, near: number, far: number) => {
      const bevel = .004;
      const edge = [point(a, near, .003), point(a, far, .003), point(b, far, .003), point(b, near, .003)];
      const left = a + bevel, right = b - bevel, back = near + bevel, front = far - bevel;
      const top = [point(left, back), point(left, front), point(right, front), point(right, back)];
      p.quad(finish, top[0], top[1], top[2], top[3]);
      for (let i = 0; i < 4; ++i) {
        const j = (i + 1) % 4;
        p.quad('seam', edge[i], edge[j], top[j], top[i]);
      }
    };
    // Close the short ends outside the original 6.63 m bronze sill.
    for (const s of [-1, 1]) {
      const x = s * half, z = s * (half + .297);
      const a = Math.min(x, z), b = Math.max(x, z);
      p.quad('slate', point(a, 0, .003), point(b, 0, .003),
        f.at(b, ground - .016, start), f.at(a, ground - .016, start));
    }
    for (let row = 0; row < 9; ++row) {
      const a = row * pitch, b = (row + 1) * pitch;
      for (let col = -3; col < 3; ++col) {
        const finish = row === 0 || row === 8 ? 'slate' : (row + col) % 3 ? 'granite' : 'lip';
        stone(finish, 2 * col * pitch, 2 * (col + 1) * pitch, a, b);
      }
      for (const s of [-1, 1]) {
        const x = s * half, z = s * (half + .297);
        stone('slate', Math.min(x, z), Math.max(x, z), a, b);
      }
    }
  }),
};
