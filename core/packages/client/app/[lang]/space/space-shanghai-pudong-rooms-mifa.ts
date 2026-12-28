import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { pierLine, shipyardKit } from './space-shanghai-mifa-hall-kit';

// The owner's concourse photo shows a temporary three-frame display on
// a blue plinth, facing the shops beside the retained crane columns.
// Its dimensions and bay are estimates from the 1F pier spacing in the
// KKAA plan. Only the colour balance of the prints is suggested here.
export const mifaRoomDetail: ShanghaiSite = {
  key: 'mifaRoomDetail',
  ways: [],
  requires: [166110060],
  build(lots, material, font) {
    const { m, box, pipe, beam, group } = shipyardKit(lots, material, font);
    const wall = material(0xeeeae1, .025, .8, .32);
    const blue = material(0x30448a, .09, .52, .145);
    const ink = material(0x5f715d, .015, .88, .17);
    const violet = material(0xb4a4c1, .01, .78, .37);
    wall.name = 'MIFA exhibition plaster';
    blue.name = 'MIFA exhibition blue plinth';
    ink.name = 'MIFA ink green';
    violet.name = 'MIFA lavender wash';

    // Keep the whole base within the width of the pier shoes. The
    // panel sits in the open bay west of the last steel cross brace.
    const centre = 92.3, y = pierLine - .76, face = y - .14;
    box(blue, centre, y, .122, 3.28, .64, .248);
    box(wall, centre, y, 1.396, 3.22, .28, 2.32);
    for (const h of [1.57, 1.755]) {
      pipe(blue, [centre+1.603,y,h], [centre+1.617,y,h], .049);
    }

    for (const side of [-1, 0, 1]) {
      const x = centre + side * 1.015;
      // The top edges line up while the central portrait hangs lower.
      const width = side ? .68 : .63, height = side ? .605 : .88;
      const z = 1.962 - height/2;
      box(m.bronze, x, face-.025, z, width, .06, height);
      box(m.white, x, face-.055, z, width-.062, .019, height-.062);
      for (const s of [-1, 1]) {
        box(m.bronze, x+s*(width/2-.033), face-.063, z, .012, .017, height-.053);
        box(m.bronze, x, face-.062, z+s*(height/2-.033), width-.056, .012, .012);
      }
      if (side) {
        // Stagger the two ink studies and vary the reach of their branches.
        for (let i=0; i<5; i++) {
          const u = x+side*(i*.086-.201), h = z+.126*Math.sin(i+side);
          beam(ink, [u,face-.062,z-.207], [u+.052*side,face-.062,h+.068], .012, .013);
          beam(ink, [u+.042*side,face-.065,h], [u+.112*side,face-.065,h+.084], .016, .044);
        }
      } else {
        box(violet, x, face-.063, z, .492, .012, .742);
        pipe(m.bronze, [x+.083,face-.066,z-.166], [x+.083,face-.074,z-.166], .27);
        beam(ink, [x-.23,face-.068,z-.28], [x+.225,face-.068,z-.13], .018, .059);
        beam(ink, [x-.14,face-.072,z-.294], [x+.004,face-.072,z+.282], .02, .012);
      }

      // Clip, jointed arm, tilted reflector and opal lens.
      box(wall, x, face+.037, 2.558, .084, .104, .064);
      pipe(wall, [x,face+.041,2.58], [x,face+.041,2.646], .022);
      pipe(wall, [x,face+.046,2.64], [x,face-.398,2.58], .019);
      pipe(wall, [x,face-.391,2.602], [x,face-.339,2.463], .085);
      pipe(wall, [x,face-.35,2.491], [x,face-.334,2.448], .108);
      pipe(m.white, [x,face-.336,2.454], [x,face-.331,2.44], .091);
    }
    const result = group();
    result.name = 'MIFA 1862 concourse exhibition';
    return result;
  },
};
