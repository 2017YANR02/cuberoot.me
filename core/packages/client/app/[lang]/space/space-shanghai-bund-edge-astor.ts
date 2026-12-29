import type { Mesh, Material } from 'three';
import { radius } from './space-bund-astor-kit';
import { angle } from './space-shanghai-astor-exhibit-plan';
import { block, localFace, panel, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The rounded returns at Daming Road are visible in the street photographs
// in design/space/references/bund-astor.md. The existing bay fronts are
// chords. Estimate moulding profiles from the straight runs on either side.
export const astorEdge: ShanghaiSite = {
  key: 'astorEdge', ways: [], requires: [293504494],
  build(lots, material) {
    const { g, finish, group } = block('Astor House curved cornices', [-1240, 812], lots, material);
    const stone = finish('dressed stone', 0xcec1a9, .039, .83, .052);
    const lip = finish('limestone nosing', 0xe6d6bc, .043, .66, .104);
    const cove = finish('recessed courses', 0x95816b, .035, .79, .09);
    const seam = finish('drip grooves', 0x584b3d, .04, .8, .049);

    // A continuous quarter ring closes the wedges between the three flat
    // fascia boards. Each end returns slightly into the adjoining wing.
    const chord = radius * Math.cos(Math.PI / 12);
    function sweep(y: number, height: number, depth: number, mat: Material) {
      const lap = .009 + depth * .012;
      const arc = (r: number) => Array.from({ length: 31 }, (_, i): Point => {
        const a = (Math.PI / 2 + 2 * lap) * i / 30 - lap;
        return [radius - r * Math.cos(a), -radius + r * Math.sin(a)];
      });
      const points = [...arc(radius + depth), ...arc(chord + depth - .201).reverse()];
      g.extrude({ points }, y - height / 2, height, mat);
    }
    for (const [level, scale] of [[9.54, .87], [17.58, 1]]) {
      // Leave the original dentils exposed below and the projector feet
      // seated in the existing coping above.
      sweep(level - .136, .132, .401, cove);
      sweep(level - .017, .166, .577 * scale, stone);
      sweep(level + .069, .032, .602 * scale, seam);
      sweep(level + .134, .111, .662 * scale, lip);
      sweep(level + .201, .036, .653 * scale, seam);
    }
    // Return the top two string courses into the drum below its round cap.
    sweep(20.706, .133, .162, cove);
    sweep(20.838, .146, .226, lip);
    sweep(21.208, .609, .072, stone);
    sweep(21.506, .092, .121, cove);

    // Paired projecting jambs already form each pier. Wrap their junction
    // with a base and capital, clear of the railings and arched window heads.
    for (let i = 0; i <= 3; i++) {
      const a = i * Math.PI / 6;
      const f = localFace(radius - radius * Math.cos(a), -radius + radius * Math.sin(a), Math.PI / 2 - a);
      for (const [y, w, h, d, mat] of [
        [9.832, .565, .173, .424, stone], [9.963, .478, .104, .383, cove],
        [10.044, .514, .066, .402, lip], [16.748, .482, .087, .366, cove],
        [16.816, .522, .068, .404, lip], [16.954, .576, .218, .429, stone],
        [17.087, .637, .084, .461, cove], [17.171, .709, .113, .506, lip],
      ] as const) {
        const inset = w * .08;
        panel(g, f, [w, h, d + inset], [0, y, (d - inset) / 2], mat);
      }
    }
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-angle);
    return result;
  },
};
