import { BoxGeometry, CylinderGeometry } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// SOM's south arrival photograph in design/space/references/jin-mao.md
// shows the two suspended shades. The archived podium has four hangers
// ending at +7.5 m. Fit their missing heads and feet to the actual ribs
// and sloping bronze sheets. The fitting profiles are estimates.
const southCanopy = 167061957;

export const jinmaoFinish: ShanghaiSite = {
  key: 'jinmaoFinish', ways: [], requires: [376075961, southCanopy],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jin Mao south shade suspension', [218, 1796], lots, material);
    const silver = finish('Suspension steel', 0xb9c0bd, .68, .29, .075);
    const graphite = finish('Clevis sleeves', 0x3d494c, .49, .39, .029);
    const bronze = finish('Bronze shoes', 0x917358, .58, .38, .074);
    const canopy = outline(southCanopy);
    const xs = canopy.map(([x]) => x), zs = canopy.map(([, z]) => z);
    const east = Math.max(...xs), width = east - Math.min(...xs);
    const south = Math.max(...zs), pitch = (south - Math.min(...zs)) / 13;
    // Match the 32 chords in refine_jin_mao_podium.py, including the
    // 380 mm separation between the glazed roof and the lower arch.
    const rib = (i: number) => 8.6 - .38 + 2.2 * Math.sin(Math.PI * i / 32);
    for (const [offset, h, inset] of [[4, 4.9, 3.2], [9, 4.25, 4.3]]) {
      const x = east - offset, t = offset * 32 / width, i = Math.floor(t);
      const soffit = rib(i) + (t - i) * (rib(i + 1) - rib(i));
      for (const z of [south - inset - .2, south - 13 * pitch + inset + .2]) {
        const bay = Math.floor((south - z) / pitch);
        const edge = south - bay * pitch;
        // A short bearer spans the adjacent arches above each existing rod.
        for (const at of [edge, edge - pitch]) {
          g.box([.245, .103, .158], [x, soffit - .071, at], graphite);
          g.box([.204, .038, .192], [x, soffit - .125, at], silver);
        }
        g.box([.107, .093, pitch + .086], [x, soffit - .166, edge - pitch / 2], silver);
        g.beam([x, 7.484, z], [x, soffit - .14, z], .045, silver, .045, true);
        for (const y of [7.5, soffit - .241]) {
          g.add(new CylinderGeometry(.052, .052, .125, 8), graphite, [x, y, z]);
        }
        // Tie both longitudinal tubes to the shoe on the tilted sheet.
        g.box([1.39, .083, .104], [x, h + .2, z], silver);
        for (const dx of [-.65, .65]) {
          g.add(new CylinderGeometry(.104, .104, .142, 12).rotateX(Math.PI / 2), graphite, [x + dx, h + .2, z]);
        }
        g.add(new CylinderGeometry(.051, .059, .308, 8), silver, [x, h + .043, z]);
        g.add(new BoxGeometry(.278, .04, .202).rotateZ(Math.atan(.45 / 2.6)), bronze, [x, h - .111, z]);
      }
    }
    return group();
  },
};
