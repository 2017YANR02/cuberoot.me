import { BufferGeometry, Float32BufferAttribute, OctahedronGeometry } from 'three';
import { finishHall, hall, oct, polar, series, tau, type Kit } from './space-shanghai-bund12-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The eight Sienna columns of the octagonal vestibule have patterned
// bronze sheathing at both ends. The host already has the turned bases
// and the leafy capitals. Articulate only the plain lower bronze skin.
// https://www.thepaper.cn/newsDetail_forward_16367281
// https://www.pipcn.net/research/201012/14594.htm
// The chased repeat and depth are estimates fitted to the 24 facets of
// ochreColumn, not a transcription of individual historic engravings.
function bronzeFoot(k: Kit, angle: number) {
  const { m } = k;
  const base = k.radial(angle, 5.851);
  const [x, z] = polar(5.851, angle);
  // Two thin turned edges, one at the foot of the existing broad torus
  // and another just above the narrow waist of the bell.
  base.lathe(m.edge, 0, 0, [[.492,.604],[.514,.621],[.509,.644],[.482,.651]], 24);
  base.lathe(m.edge, 0, 0, [[.483,.899],[.504,.914],[.498,.926],[.479,.937]], 24);
  for (const j of series(24)) {
    const face = k.at(x, z, angle + (j + .5) * tau / 24);
    // The ends and side margins sink into the flat between lathe seams.
    // The folded front catches the diffuse light from the rotunda drum.
    const xyz: number[] = [], uv: number[] = [], index: number[] = [];
    const sections = [
      [.732,.012,.448], [.755,.038,.463], [.79,.052,.477],
      [.83,.044,.481], [.858,.024,.471], [.884,.009,.462],
    ];
    for (const [row, [y, w, tip]] of sections.entries()) {
      for (const s of [-1, 0, 1]) {
        xyz.push(s*w, y, s ? .447 : tip);
        uv.push(.5 + s/2, row/(sections.length - 1));
      }
      if (!row) continue;
      const n = (row - 1) * 3;
      for (const v of [n, n + 1]) index.push(v, v+1, v+3, v+1, v+4, v+3);
    }
    const leaf = new BufferGeometry();
    leaf.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    leaf.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    leaf.setIndex(index);
    leaf.computeVertexNormals();
    face.add(j % 2 ? m.bronze : m.edge, leaf);
    const bead = new OctahedronGeometry(1).scale(.029, .021, .019);
    face.add(m.edge, bead, 0, .963, .481);
  }
}

export const hsbcRooms: ShanghaiSite = {
  key: 'hsbcRooms',
  ways: [],
  requires: ['relation/2380996'],
  build(lots, material, font) {
    const k = hall('Bund 12 rotunda chased bronze bases', lots, material, font);
    for (const i of series(8)) bronzeFoot(k, (i+.5)*oct);
    return finishHall(k, true);
  },
};
