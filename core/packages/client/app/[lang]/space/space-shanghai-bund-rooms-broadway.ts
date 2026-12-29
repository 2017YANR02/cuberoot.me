import type { Mesh } from 'three';
import { broadwayCladding, broadwayHeading } from './space-bund-broadway-cladding';
import { sides } from './space-bund-broadway-wall';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Lobby piano and three rows of matching historic prints. See the
// Expedia lobby piano view in design/space/references/bund-broadway.md.
// Cleats and moulding profiles are estimated from the existing 773 mm
// frames in space-bund-broadway-gallery.ts. Preserve all 24 image UVs.
// https://www.shhk.gov.cn/English/006003/006003003/20131030/8c5d7297-2485-4a20-a449-e9503135529f.html
// https://www.expedia.com/Shanghai-Hotels-Broadway-Mansions-Hotel.h891942.Hotel-Information
export const broadwayRooms: ShanghaiSite = {
  key: 'broadwayRooms',
  ways: [],
  requires: [488961017, 744512992],
  build(lots, material) {
    const { g, finish, group } = block('Broadway Mansions piano gallery mounts', [-1295.1, 787.9], lots, material);
    const rail = finish('bronze hanging rails', 0x483b35, .56, .39, .087);
    const ebony = new Members(g, broadwayCladding(finish('ebonised mouldings', 0x221a18, .34, .23, .11), 'lacquer'));
    const brass = new Members(g, broadwayCladding(finish('satin fillets', 0xd5a158, .56, .36, .29), 'metal'));
    const paper = new Members(g, finish('warm bevel board', 0xe8d9be, .012, .83, .28));

    for (let row = 0; row < 3; row++) {
      const y = 2.408 + row * .581;
      // The wall face is at 2.423, the backs of the frames at 2.441.
      for (const side of sides) g.box([6.26, .056, .026], [7.21, y + side * .19, 2.432], rail);
      for (let i = 0; i < 8; i++) {
        const x = 7.21 + (i - 3.5) * .805;
        // Four continuous mitres share the same corners on each step.
        const corners = (a: number, b: number, z: number): Vec3[] => [
          [x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z],
        ];
        let edge = corners(.384, .273, 2.502);
        const step = (m: Members, a: number, b: number, z: number) => {
          const next = corners(a, b, z);
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4;
            m.quad(edge[j], edge[k], next[k], next[j]);
          }
          edge = next;
        };
        step(ebony, .382, .271, 2.526);
        step(ebony, .377, .266, 2.532);
        step(ebony, .369, .258, 2.532);
        step(ebony, .36, .249, 2.519);
        step(brass, .357, .246, 2.523);
        step(brass, .353, .242, 2.523);
        step(ebony, .35, .239, 2.507);

        // Leave the original ivory mat exposed. The cut edge returns
        // into the backing, with a narrow lip holding the print in place.
        edge = corners(.279, .171, 2.503);
        step(paper, .278, .17, 2.517);
        step(paper, .274, .166, 2.521);
        step(paper, .27, .162, 2.521);
        step(paper, .265, .157, 2.514);
      }
    }
    for (const batch of [ebony, brass, paper]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-broadwayHeading);
    return result;
  },
};
