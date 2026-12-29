import { arenaKit, level, type Skin } from './space-shanghai-expo-arena-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The construction schedule places the outdoor gallery at +23 m. ACE's
// exterior photograph shows its continuous metal and glass perimeter.
// https://www.dcbbs.com/p-23015.html
// https://www.aceprosound.com/public/download/ACE%E5%9C%A8%E4%B8%AD%E5%9B%BD-%E5%89%A7%E9%99%A2%E7%89%88-%E5%B0%8F.pdf#page=4
export const expoEdgeArena: ShanghaiSite = {
  key: 'expoArenaRiverRailBase',
  ways: [],
  requires: [137230485],
  build(lots, material, font) {
    const { g, m, rim, band, quad, complete } = arenaKit(lots, material, font);
    g.group.name = 'Mercedes-Benz Arena river gallery balustrade sill';
    m.trim.name = 'River gallery folded sill covers';
    m.graphite.name = 'River gallery glazing seals and recessed toe';

    // Match riverGallery's two-degree chords exactly. Only the outer face
    // of the shoe exists there. Fit the estimated folds between its 113 mm
    // lip and the 90 mm glass edge, inside the existing post footprint.
    const start = 264, end = 330;
    const at = (angle: number, d: number, h: number) => rim(angle, level.terrace + h, d);
    const fold = (skin: Skin, d: number, h: number, d2: number, h2: number) =>
      band(skin, a => at(a, d, h), a => at(a, d2, h2), 2, start, end);
    fold(m.trim, .5, .113, .605, .126);
    fold(m.trim, .605, .126, .629, .126);
    fold(m.graphite, .629, .126, .65, .09);
    fold(m.graphite, .65, .09, .671, .126);
    fold(m.trim, .671, .126, .696, .126);
    fold(m.trim, .696, .126, .708, .114);
    fold(m.trim, .708, .114, .708, .018);
    fold(m.trim, .708, .018, .698, .014);
    fold(m.graphite, .698, .014, .698, 0);

    // The run terminates on radial post plates starting at .605 m.
    // Close just the exposed ends so no cap overlaps a plate.
    quad(m.trim, at(start, .605, 0), at(start, .605, .126), at(start, .5, .113), at(start, .5, 0));
    quad(m.trim, at(end, .5, 0), at(end, .5, .113), at(end, .605, .126), at(end, .605, 0));
    return complete();
  },
};
