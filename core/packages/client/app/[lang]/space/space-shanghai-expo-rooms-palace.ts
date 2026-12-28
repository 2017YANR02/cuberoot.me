import { TorusGeometry } from 'three';
import { entryX, entryZ, floor, newBundHotel, pi } from './space-shanghai-qiantan-artyzen-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Ground-floor lantern, Branston Partnership Inc., view up through the lobby.
// https://www.gooood.cn/urban-sanctuary-artyzen-new-bund-31-shanghai-by-nerihu-design-and-research-office.htm
// The dark mesh sits inside the existing heavy cage in rotunda(). Wire gauge
// and subdivisions are estimates from the hoop pitch, rounded for close views.
export const expoRoomsPalace: ShanghaiSite = {
  key: 'qiantanArtyzenLanternMesh',
  ways: [],
  requires: [1203106016],
  build(lots, material, font) {
    const { frame, m, group } = newBundHotel(lots, material, font, 'Artyzen New Bund 31 | Lobby lantern mesh');
    const light = frame(entryX + 21.6, floor + 6.283, entryZ + 16.27);
    const radius = (y: number) => .755 * Math.sqrt(1 - (y / 1.431) ** 2);
    // Tighter spacing at the lower pole. The last course tucks under the hood.
    const hoops = [-1.412, -1.352, -1.274, -1.178, -1.082, -.864, -.742, -.62,
      -.373, -.249, -.124, .124, .249, .373, .585, .674, .759];
    const divisions = 36;
    hoops.forEach((y, i) => {
      const rim = i === 0 || i === hoops.length - 1;
      const wire = new TorusGeometry(radius(y) + .004, rim ? .01 : .0048, rim ? 6 : 4, divisions);
      light.add(m.shadow, wire.rotateX(pi / 2), 0, y, 0);
    });
    // Two fine uprights per bay, with a vertex at each new or existing ring.
    // The three faces of each strand catch light from either side of the lamp.
    const levels = [...hoops, -.986, -.497, 0, .497].sort((a, b) => a - b);
    for (let i = 0; i < divisions; i++) {
      if (i % 3 === 0) continue;
      const angle = i * 2 * pi / divisions, c = Math.cos(angle), s = Math.sin(angle);
      const edge = (dr: number, t: number): Vec3[] => levels.map(y =>
        [(radius(y) + dr) * c - t * s, y, (radius(y) + dr) * s + t * c]);
      const a = edge(-.003, .004), b = edge(.004, 0), d = edge(-.003, -.004);
      light.strip(m.shadow, a, b);
      light.strip(m.shadow, b, d);
      light.strip(m.shadow, d, a);
    }
    return group();
  },
};
