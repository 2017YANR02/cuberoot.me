import { CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import { block, offsetPoint, panel, planPoint, ribbon } from './space-shanghai-block';
import { axis, orient, seq } from './space-shanghai-bund-hyatt-kit';
import { recess } from './space-shanghai-bund-hyatt-podium';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 199 Huangpu Road. The owner photo and street view show the broad,
// gold-edged glass canopy. Profiles and pendant fittings are estimates
// based on the existing 530 mm fascia and eight-sided opal shades.
// https://www.hkexnews.hk/listedco/listconews/sehk/2011/0406/ltn201104061012.pdf#page=16
// https://hyatt-on-the-bund-shanghai.ohotel.com.sg/data/Photos/OriginalPhoto/15965/1596540/1596540199/Hyatt-On-The-Bund-Shanghai-A-Grand-Hyatt-Hotel-Exterior.JPEG
export const hyattFinish: ShanghaiSite = {
  key: 'hyattCanopyTrim',
  ways: [],
  requires: [189037696],
  build(lots, material) {
    const [dx, dz] = planPoint(axis, 104.65, -96.1);
    const { g, finish, group } = block('Hyatt porte cochere trim', [-1026.15 + dx, 823.5 + dz], lots, material);
    const brass = finish('champagne folds', 0xc79b69, .51, .36, .21);
    const bronze = finish('recessed track', 0x674b36, .47, .447, .093);
    const nickel = finish('pendant hardware', 0xc5c7bc, .39, .37, .112);
    const h = 7.329;
    const ribs = seq(15).map(i => {
      const x = (i - 7) * 2.174;
      return { x, wall: recess(x) + .052, edge: 25.746 - .0112 * x * x };
    });
    const path = ribs.map(({ x, edge }) => planPoint(axis, x, edge));
    // Mitre the cover strips along the host's 14 chords. The existing
    // light is 204 mm out from the centreline. Leave its face exposed.
    function fold(profile: [number, number][], mat: typeof brass) {
      const strips = profile.map(([out, rise]) => path.map((_, i): [number, number, number] => {
        const [x, z] = offsetPoint(path, i, out);
        return [x, h + rise, z];
      }));
      for (let i = 1; i < strips.length; i++) ribbon(g, strips[i - 1], strips[i], mat);
    }
    fold([[.155, .16], [.155, .176], [.209, .176], [.209, .116], [.174, .116]], brass);
    fold([[.171, -.125], [.201, -.125], [.201, -.273], [.171, -.273]], bronze);
    fold([[.172, -.293], [.209, -.293], [.209, -.371], [-.172, -.371], [-.172, -.349]], brass);

    for (const [i, { x, wall, edge }] of ribs.entries()) {
      // Expansion joint covers also close the two ends of the folded rim.
      const joint = orient(axis, x, edge, Math.atan(-.0224 * x));
      panel(g, joint, [.038, .559, .427], [0, h - .097, .013], nickel);
      if (i % 2 === 0) continue;
      for (const t of [.2, .5, .8]) {
        const z = wall + (edge - wall) * t;
        // Each lamp belongs to the podium. Bridge from its shade to the
        // longitudinal rib even where a transverse beam misses the lamp.
        panel(g, axis, [.161, .057, .211], [x, h - .238, z], bronze);
        g.add(new CylinderGeometry(.023, .023, .137, 8, 1, true), nickel, axis(x, h - .322, z));
        g.add(new CylinderGeometry(.065, .129, .054, 8), brass, axis(x, h - .397, z));
        const rim = [[.15, -.596], [.15, -.62], [.182, -.62], [.176, -.586], [.15, -.586]];
        g.add(new LatheGeometry(rim.map(([r, y]) => new Vector2(r, y)), 8), brass, axis(x, h, z));
      }
    }
    return group();
  },
};
