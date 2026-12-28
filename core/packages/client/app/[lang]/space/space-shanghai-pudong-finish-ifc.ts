import { between, block, front, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The illuminated glass-and-metal porte cochere at the Ritz-Carlton, Pudong.
// https://www.skyscrapercenter.com/building/shanghai-ifc-south-tower/867
// https://www.meet-in-shanghai.net/cn/star-hotel/the-ritzcarlton-pudong-shanghai-049240/
// The return depths and diffuser sections are estimates from the roof grid.
export const ifcFinish: ShanghaiSite = {
  key: 'ifcFinish',
  ways: [],
  requires: [164968674],
  build(lots, material) {
    const { g, finish, group, outline } = block('IFC Ritz-Carlton canopy edge', [-216.8, 1649.16], lots, material);
    // Use the same chamfer as the south tower before the entrance is laid out.
    const ring = outline(164968674);
    const face = front(ring[7], between(ring[6], ring[7], .182));
    const steel = finish('folded stainless steel', 0xc3d2d9, .63, .286, .089);
    const recess = finish('anodised channel', 0x313a42, .44, .355, .047);
    const warm = finish('recessed diffusers', 0xffddac, .08, .36, .97);
    const axis = 1.73, half = 21.6 / 2, edge = 5.329 + 13.486 / 2;

    // Capture the exposed glass edge and the beam ends. Break the outer
    // flashings at the rafters, keeping the darker receiver continuous.
    function trim(f: Face, bays: number, pitch: number) {
      panel(g, f, [bays * pitch, .25, .11], [0, 7.953, -.009], recess);
      for (let i = 0; i < bays; i++) {
        const u = (i + .5 - bays / 2) * pitch;
        panel(g, f, [pitch - .012, .164, .089], [u, 8.042, .084], steel);
        panel(g, f, [pitch - .016, .057, .074], [u, 7.849, .079], steel);
        panel(g, f, [pitch - .124, .055, .052], [u, 7.914, .069], warm);
      }
    }
    trim((u, y, d = 0) => face(axis + u, y, edge + d), 8, 2.661);
    // Return to the first pair of columns. The existing lights run below
    // the longitudinal beams, so the new channel stays outside their ends.
    const first = -1.32 + 2.221, pitch = 2.221;
    for (const side of [-1, 1]) {
      trim((u, y, d = 0) => face(axis + side * (half + d), y, first + 2.5 * pitch - side * u), 5, pitch);
      panel(g, face, [.342, .32, .271], [axis + side * (half - .028), 7.97, edge - .004], steel);
    }
    return group();
  },
};
