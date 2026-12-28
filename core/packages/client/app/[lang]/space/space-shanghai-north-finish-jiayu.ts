import { block, length, localFace, type Face } from './space-shanghai-block';
import { glassLine, level, library, nave, signs } from './space-shanghai-bund-marina-centre-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// JIC Books, Shanghai Pujiang. The reading hall overlooks the west basin.
// https://www.jicbookstore.cn/page531
// https://www.sohu.com/picture/392514765
// The existing winterGardens() tension arms end at the glass plane. Seat a
// pressure button on each tip, without adding another pane or cable. Button
// diameter and reveal are estimates relative to the original 21 mm arms.
function button(wall: Face, x: number, y: number, gasket: Members, steel: Members, rim: Members) {
  const ring = (radius: number, depth: number) => Array.from({ length: 8 }, (_, i) => {
    const a = (i + .5) * Math.PI / 4;
    return wall(x + Math.cos(a) * radius, y + Math.sin(a) * radius, glassLine + depth);
  });
  const back = ring(.043, -.021), seal = ring(.046, .007);
  const edge = ring(.044, .016), face = ring(.034, .023);
  for (let i = 0; i < back.length; i++) {
    const j = (i + 1) % back.length;
    gasket.quad(back[i], back[j], seal[j], seal[i]);
    steel.quad(seal[i], seal[j], edge[j], edge[i]);
    rim.quad(edge[i], edge[j], face[j], face[i]);
  }
  for (let i = 1; i < back.length - 1; i++) {
    steel.triangle(back[0], back[i + 1], back[i]);
    steel.triangle(face[0], face[i], face[i + 1]);
  }
}

const way = 1318770895;
export const jiayuFinish: ShanghaiSite = {
  key: 'bundMarinaCentreRiverButtons',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiayu west basin glass fixings', [552.46, 108.53], lots, material);
    const survey = outline(way);
    const [a, b] = survey;
    if (survey.length !== 16 || Math.abs(length(a, b) - 23.91) > .2 || Math.abs(b[0] - 5.04) > .01)
      throw Error('Review the Jiayu library spider anchors');
    const wall = localFace(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const gasket = new Members(g, finish('Glazing gaskets', 0x31383c, .08, .58, .032));
    const steel = new Members(g, finish('Satin discs', 0x96a4ab, .54, .32, .095));
    const rim = new Members(g, finish('Turned bevels', 0xcbd1d0, .61, .25, .12));
    // Only the first seven-by-seven reveal has paired arms. The outer
    // jambs and the sky gardens higher up have no such attachment points.
    for (let i = 1; i < 7; i++) {
      const x = -nave + i * 2 * nave / 7;
      for (let row = 1; row < 7; row++) {
        const y = library + (level(3) - library) * row / 7;
        for (const side of signs) button(wall, x + side * .237, y + .192, gasket, steel, rim);
      }
    }
    gasket.flush();
    steel.flush();
    rim.flush();
    return group();
  },
};
