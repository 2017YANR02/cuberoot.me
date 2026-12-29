import type { Mesh } from 'three';
import { doorX, pitch } from './space-bund-astor-kit';
import { angle } from './space-shanghai-astor-exhibit-plan';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huangpu Road entrance photos in design/space/references/bund-astor.md.
// The two fanlights below the museum canopy show a fine rectangular grille
// against warm interior light. Keep the existing seven vertical rods and
// opaque backing. Estimate rail spacing and light falloff from the jambs.
export const astorFinish: ShanghaiSite = {
  key: 'astorFinish', ways: [], requires: [293504494],
  build(lots, material) {
    const { g, finish, group } = block('Astor House entrance transoms', [-1240, 812], lots, material);
    const rail = finish('patinated bronze', 0x4c3423, .57, .41, .045);
    const lip = finish('polished edges', 0x996638, .58, .32, .125);
    const amber = finish('lobby glow', 0x936139, .14, .31, .96);
    const shade = finish('shaded lights', 0x584536, .17, .38, .34);
    const step = 2.216 / 8;
    const rows = [3.183, 3.441, 3.708, 3.976];
    for (const x of [doorX - pitch, doorX]) {
      // Stay behind the fascia return at Z = -.142 and above both leaves.
      for (const y of rows.slice(1, -1)) {
        g.box([2.071, .041, .194], [x, y, -.264], rail);
        g.box([2.026, .015, .024], [x, y - .009, -.161], lip);
      }
      // The closed left pair has a wider centre stile than the open pair.
      // Seat each backlit field in the existing glass at Z = -.3765.
      for (let i = -4; i < 4; i++) {
        const stile = (j: number) => Math.abs(j) === 4 ? .102 : j === 0 && x !== doorX ? .061 : .024;
        const left = i * step + stile(i), right = (i + 1) * step - stile(i + 1);
        for (let j = 0; j < 3; j++) {
          const low = rows[j] + .019, high = rows[j + 1] - .019;
          const glow = i >= -2 && i < 2 && j !== 2 ? amber : shade;
          g.box([right - left, high - low, .025], [x + (left + right) / 2, (low + high) / 2, -.377], glow);
        }
      }
    }
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-angle);
    return result;
  },
};
