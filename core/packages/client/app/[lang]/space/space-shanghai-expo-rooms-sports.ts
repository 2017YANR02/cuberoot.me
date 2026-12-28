import { exhibitionKit, flanks, ground, portalHead, sides } from './space-shanghai-expo-exhibition-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// North desk photograph, https://www.meipian.cn/1h4e9kt7
// Scale the folded black panels and the smaller lettering to the two
// existing 10.22 m windows. Only the north installation is documented.
export const expoRoomsSports: ShanghaiSite = {
  key: 'expoExhibitionNorthCounter',
  ways: [],
  requires: [301743511],
  build(lots, material, font) {
    const { m, vertical, label, group } = exhibitionKit(lots, material, font, 'Expo Exhibition Hall north counter');
    const face = flanks(-1, 36, -76.3);
    const front = .058, lettering = .062;

    // Return each panel to the solid portions of the desk wall. The
    // existing counter slab still projects beyond the lower panels.
    function panel(l: number, r: number, b: number, t: number) {
      const u = (l + r) / 2, y = (b + t) / 2;
      m.graphite.strut(face(u,y,0), face(u,y,front), r-l, 4, t-b);
      vertical(m.dark, face, l, r, b, t, front);
    }

    const sill = ground + 1.064, lintel = ground + 2.994;
    // The existing 210 mm head trim runs continuously past the counter.
    const top = portalHead - .21;
    const pitch = 10.22 / 9;
    for (const side of sides) {
      const centre = side * 5.59;
      const edge = (i: number) => centre - 5.11 + i * pitch;
      for (let i = 0; i < 9; i++) panel(edge(i) + .006, edge(i+1) - .006, ground + .076, sill);
      // Keep the sign backing continuous under both lines of lettering.
      for (const [a, b] of [[0,1],[1,2],[2,7],[7,8],[8,9]]) {
        panel(edge(a) + .006, edge(b) - .006, lintel, top);
      }
      // The original Chinese headers sit on this same lettering plane.
      label(m.jade, face, 'North Information Counter', centre, ground + 3.49, lettering, 4.06, .245);
    }
    panel(-.474, .474, ground + .076, top);
    for (const [i, glyph] of [...'北服务台'].entries()) {
      label(m.jade, face, glyph, 0, ground + 2.73 - i * .45, lettering, .386, .386);
    }
    return group();
  },
};
