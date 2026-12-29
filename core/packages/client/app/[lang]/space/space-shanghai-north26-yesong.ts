import { yesongBlock } from './space-shanghai-bund-yesong-kit';
import { lanternFaces } from './space-shanghai-bund-yesong-roof';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The conservation architect records the round ends, drips and separate
// pan and cover tiles on both the tower and entrances. The street doors
// have their own complete set. Only dress the four lantern eaves here.
// https://m.thepaper.cn/baijiahao_30245919
export const yesong26: ShanghaiSite = {
  key: 'yesongLanternCeramics26', ways: [], requires: [446939505],
  build(lots, material) {
    const { g, group, finish, angle } = yesongBlock('Yesong lantern ceramics', lots, material);
    const clay = new Members(g, finish('Celadon tile returns', 0x4b745d, .15, .38, .089));
    const glaze = new Members(g, finish('Raised glaze rims', 0x80a48b, .2, .274, .134));
    for (const { f, point, count } of lanternFaces()) {
      const [x0,,z0] = f(0, 0);
      const offset = ([x,y,z]: Vec3, u: number, h: number, d: number): Vec3 => {
        const [dx,,dz] = f(u, 0, d);
        return [x + dx - x0, y + h, z + dz - z0];
      };
      for (let i = 0; i < count; i++) {
        const a = 2 * i / count - 1, b = 2 * (i+1) / count - 1;
        // Return the exposed cut edges into the existing pointed fronts.
        const face = [point(a, 1, -.126), point((a+b)/2, 1, -.201), point(b, 1, -.126)];
        const back = face.map(p => offset(p, 0, 0, -.043));
        clay.triangle(back[2], back[1], back[0]);
        for (let j = 0; j < 3; j++) {
          const k = (j+1) % 3;
          clay.quad(face[j], back[j], back[k], face[k]);
        }

        // Match the entrance tiles' diameter. The tapered seat remains
        // embedded even at the steep hip, where a full cylinder would
        // leave a sliver of daylight behind the upper lip.
        const origin = point(a + 2 / (3 * count), 1, -.038);
        const sides = 10;
        const rim = (j: number, radius: number, depth: number) => {
          const theta = j * 2 * Math.PI / sides;
          return offset(origin, radius * Math.cos(theta), radius * Math.sin(theta), depth);
        };
        const faceStart = rim(0, .05, .036);
        for (let j = 0; j < sides; j++) {
          const a = rim(j, .043, -.016), b = rim(j+1, .043, -.016);
          const c = rim(j, .071, .021), d = rim(j+1, .071, .021);
          const e = rim(j, .05, .036), h = rim(j+1, .05, .036);
          clay.quad(a, b, d, c);
          glaze.quad(c, d, h, e);
          if (j > 0 && j < sides - 1) clay.triangle(faceStart, e, h);
        }
      }
    }
    for (const batch of [clay, glaze]) batch.flush(geo => geo.rotateY(-angle));
    return group();
  },
};
