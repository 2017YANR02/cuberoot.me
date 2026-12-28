import * as THREE from 'three';
import { SPACE_ASSET_SOURCE } from './space-blender';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, onFace, panel, ribbon } from './space-shanghai-block';
import { customsCornice } from './space-shanghai-bund13-cornice';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Shanghai Daily's 2025-09-28 front view shows pale mezzanine curtains,
// paired bars below the fanlights and short guards on the top storey.
// Acred's 2008 view resolves the two raised studs flanking each rosette.
// Opening dimensions follow refine_bund_frontages.py. Sections, finishes
// and the individual blind positions are photographic estimates.
export const customs26: ShanghaiSite = {
  key: 'customs26', ways: [], requires: [178407318],
  build(lots, material, _font, _roads, _map, source = SPACE_ASSET_SOURCE) {
    const site = block('Bund 13 river windows', [-1288.8, 1643.9], lots, material);
    const { g, finish, group } = site;
    g.group.position.y = 0;
    const face = localFace(0, 0, Math.atan2(36.2, 4.2) - Math.PI);
    const iron = heritageFinish(finish('sash bars', 0x413b35, .43, .51, .022), 'bronze');
    const dark = heritageFinish(finish('open blinds', 0x495862, .063, .34, .013), 'window');
    const grey = heritageFinish(finish('grey voile', 0x8b9498, .054, .38, .036), 'window');
    const ivory = heritageFinish(finish('drawn curtains', 0xc9c6bc, .049, .41, .076), 'window');
    const shades = [
      [grey, grey, ivory, ivory, ivory, grey, ivory],
      [dark, grey, ivory, ivory, grey, grey, dark],
      [dark, grey, grey, ivory, ivory, ivory, grey],
      [grey, ivory, ivory, ivory, ivory, grey, ivory],
      [ivory, grey, dark, grey, dark, grey, dark],
    ];
    // The original procedural shell has five narrower bays and deeper
    // glazing. Its local X and depth both run opposite to the street frame.
    // A streamed Blender pack can load even in a bootstrap deployment.
    const authored = source === 'blender';
    const axes = authored ? [-16, -9.6, -4.8, 0, 4.8, 9.6, 16] : [-15.1, -8, 0, 8, 14.8];
    const levels = authored ? [8.835, 13.6, 17.9, 22.2, 26.5] : [9.3, 13.6, 18, 22.4, 26.8];
    const glass = authored ? -.342 : -.543;
    const bar = (x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, face, [w, h, t], [x, y, d], iron);

    levels.forEach((y, row) => {
      const w = authored ? (row ? 2.96 : 2.68) : 2.35;
      const h = authored ? (row ? 3.2 : 2.57) : 2.9;
      axes.forEach((x, i) => {
        const bay = authored ? i : [0, 1, 3, 5, 6][i];
        // One continuous lining per window behind all the original bars.
        // The heritage shader handles the folds and angle-dependent reveal.
        const pane = new THREE.PlaneGeometry(w - .04, h - .04);
        onFace(g, face, pane.translate(x, y, glass), shades[row][bay]);
        const d = glass + (authored ? .072 : .145);
        const transom = y + h * (authored ? .27 : .25);
        const frame = authored ? w - (row ? .134 : .058) : w + .016;
        bar(x, transom, d, frame, .046, .085);
        for (const sign of [-1, 1]) {
          const u = x + sign * w / 6;
          // Mezzanine mullions already divide the opening into thirds.
          const offset = authored && !row ? sign * .107 : 0;
          bar(u + offset, y, d + .009, offset ? .03 : .046, authored ? h - .079 : h + .024, .126);
        }
        if (row === 4) {
          const sill = y - h / 2;
          // Close the 85 mm gap between the metal head and the lintel
          // return at y=28.45, visible from the pavement on the GLB.
          if (authored) {
            bar(x, 28.45, -.18, w + .026, .052, .146);
            for (const side of [-1, 1]) bar(x + side * 1.475, 28.313, -.18, .046, .29, .153);
          }
          for (const offset of [.248, .414, .752]) bar(x, sill + offset, d + .153, w - .061, .039, .046);
          for (const sign of [-1, 1]) {
            // Return into the side stiles or masonry reveal on both shells.
            bar(x + sign * (w / 2 - .038), sill + .39, d + .081, .092, .785, .182);
          }
        }
      });
    });

    // Only the seven-axis Blender elevation has the 21 copper panels.
    // Work inside their 2.44 by .54 m inner frames, clear of the flowers.
    if (authored) {
      const bronze = heritageFinish(finish('cast bronze', 0x988668, .46, .48, .037), 'bronze');
      for (const x of axes) for (const y of [15.7, 20, 24.3]) for (const sign of [-1, 1]) {
        const outline = (u: number, w: number, h: number, out: number) =>
          [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) =>
            face(x + sign * u + a * w / 2, y + b * h / 2, out));
        const rim = outline(.683, .876, .279, .273);
        ribbon(g, outline(.683, .938, .341, .196), rim, bronze);
        ribbon(g, rim, outline(.683, .811, .214, .197), bronze);
        ribbon(g, outline(.93, .173, .173, .195), outline(.93, .086, .086, .306), bronze);
        panel(g, face, [.086, .086, .034], [x + sign * .93, y, .291], bronze);
      }
    }
    customsCornice(site, face, authored);
    return group();
  },
};
