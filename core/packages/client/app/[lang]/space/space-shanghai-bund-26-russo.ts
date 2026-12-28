import { MeshStandardMaterial, PlaneGeometry, type Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { carveSpandrel } from './space-bund-russo-acanthus';
import { both, offset, russoGold } from './space-bund-russo-kit';
import { between, block, front, onFace, panel, type Face } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const gilding = 'bund-heritage-20261226/russoBank/Russo-Chinese Bank gilded letters';

// Only the four raised inscriptions use this material. Retain the
// existing patina and night lighting when the facade shader is rebound.
export function applyRussoFinish(mesh: Mesh) {
  if (mesh.userData.spaceId !== gilding) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceRuntimeShader ||
    m.userData.spaceShaderKey !== 'bund-heritage-bronze-v1') return;
  if (m.color.getHex() === russoGold.color && m.metalness === russoGold.metalness &&
    m.roughness === russoGold.roughness) return;
  const leaf = m.clone();
  leaf.setValues(russoGold);
  mesh.material = leaf;
}

// The 2017 and May 2025 river elevations show pale pleated fanlights
// over pairs of darker opening sashes. Keep the three clear upper bays
// open to Room 300. The reveals and backing are part of russoBank.
// https://commons.wikimedia.org/wiki/File:Former_Russo-Chinese_Bank_Building,_Shanghai_20250501.jpg
const bank = 178405875;

export const russo26: ShanghaiSite = {
  key: 'russo26', ways: [], requires: [bank],
  build(lots, material) {
    const [,, south, north] = lots.get('way/' + bank)!.points;
    const { g, outline, finish, group } = block('Bund 15 river sashes',
      between(south, north, .5), lots, material);
    g.group.position.y = -.44;
    const [,, se, ne] = outline(bank);
    const street = front(ne, se);
    const sheer = finish('pale linen', 0xb9c9cc, .031, .82, .046);
    const curtain = finish('drawn linen', 0x899799, .046, .79, .034);
    const bead = heritageFinish(finish('stepped beads', 0x55504a, .34, .42, .029), 'bronze');
    const pane = architecturalGlass(finish('clear panes', 0xa6b9bf, .106, .17, .017));
    const stone = heritageFinish(finish('acanthus and keystone', 0xe0d1b9, .04, .67, .073), 'trim');

    // The original glass backing sits at -322 mm in each reveal.
    // Fit the cloth in the 46 mm behind the existing centre stile.
    function windowBay(f: Face, r: number, sill: number, rail: number, reveal: number,
      lining = curtain, flatTop = 0) {
      const width = r - .043, folds = r > 1 ? 15 : 12;
      const phase = reveal * 13;
      const head = (x: number) => flatTop || rail + Math.sqrt((r - .026) ** 2 - x * x);
      const top = new PlaneGeometry(1, 1, folds * 4, 1);
      const p = top.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getX(i) + .5, v = p.getY(i) + .5;
        const x = (2 * t - 1) * width;
        const wave = 2 * Math.PI * folds * t + .55 * Math.sin(16 * t + phase);
        p.setXYZ(i, x, v ? head(x) : rail + .036, -.299 + .011 * Math.sin(wave));
      }
      onFace(g, f, top, sheer);
      const glass = new PlaneGeometry(1, 1, flatTop ? 1 : 28, 1);
      const q = glass.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i) * 2 * width;
        q.setXYZ(i, x, q.getY(i) > 0 ? head(x) : sill + .061, -.263);
      }
      onFace(g, f, glass, pane);

      const h = rail - sill;
      const inner = .124, outer = width - .066;
      const low = sill + .136, high = rail - .152;
      for (const s of both) {
        const fabric = new PlaneGeometry(1, 1, folds * 2, 2);
        const a = fabric.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const t = .5 + s * a.getX(i), v = .5 + a.getY(i);
          const edge = reveal + .018 * Math.sin(Math.PI * v) + .034 * (1 - v);
          const x = s * (edge + (width - edge) * t);
          const wave = Math.PI * folds * t + .68 * Math.sin(10 * t + s + phase) + .35 * v;
          a.setXYZ(i, x, sill + .059 + v * (h - .105), -.298 + .009 * Math.sin(wave));
        }
        onFace(g, f, fabric, lining);
        for (const edge of [inner, outer]) {
          panel(g, f, [.026, high - low + .038, .046], [s * edge, (low + high) / 2, -.208], bead);
        }
        for (const y of [low, high]) {
          panel(g, f, [outer - inner - .017, .027, .036], [s * (outer + inner) / 2, y, -.209], bead);
        }
      }
    }
    // The left arch and the upper north window have lighter lower
    // curtains in the 2025 view. Estimate the gap at each meeting rail.
    for (const [x, reveal, lining] of [[-5.63, .087, sheer], [0, .215, curtain], [5.63, .151, curtain]] as const) {
      const bay = offset(street, x, 0, -.374);
      windowBay(bay, 1.201, 4.866, 7.299, reveal, lining);
      carveSpandrel(g, bay, stone);
    }
    for (const s of both) {
      const flank = offset(street, s * 12.74);
      windowBay(flank, .926, 4.86, 7.013, .157 + s * .031);
      windowBay(flank, .915, 10.595, 12.13, .117 - s * .024, s > 0 ? sheer : curtain, 13.255);
    }
    return group();
  },
};
