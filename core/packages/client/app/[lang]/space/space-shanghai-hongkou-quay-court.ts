import { block, localFace, panel, planPoint, roundedPlan, wall, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { riverWing } from './space-shanghai-hongkou-quay-riverwing';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// East Marina, the pair between the south carriageway and the west quay.
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439102
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439103
// The acquired lot table omits both roofs. Align the rounded street block
// to the visible foot of the south facade and the approach beside the inlet.
// The roof is displaced toward the west in the oblique imagery. Estimate
// the storey count from the visible white bands, not from roof displacement.
export const courtQuay: ShanghaiSite = {
  key: 'huishanInletCourt',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Huishan East Marina west court', [0, 0], lots, material);
    const glass = curtain(finish('Blue grey curtain', 0x536977, .29, .24, .001), 'ifc');
    const alloy = finish('Silver rolled edges', 0xcad2ce, .38, .35, .071);
    const stone = finish('Pearl grey stone', 0xaba99f, .061, .75, .063);
    const bronze = finish('Bronze reveals', 0x50433b, .42, .4, .037);
    const axis = localFace(841, 85.8, .265);
    const shape = (out: number) => roundedPlan(axis, 27.3 + out, 16.48 + out, 4.48, 36);
    const lobby = shape(-1.24);
    const body = shape(0);
    const lip = shape(.593);
    const upper = 6.72, height = 4.32;
    const roof = upper + 12 * height;
    // A continuous footing under the set-back lobby, with a lower plinth
    // extending beneath the city ground plane. Keep the street outside it.
    g.extrude({ points: shape(1.49) }, -.41, .602, stone);
    g.extrude({ points: shape(1.18) }, .181, .159, bronze);
    g.extrude({ points: shape(.89) }, .326, .166, stone);
    wall(g, lobby, .476, upper, glass);
    for (let i = 0; i < body.length; i++) {
      const [u, v] = lobby[i];
      g.beam([u, .465, v], [u, upper, v], .168, bronze);
      const [x, z] = body[i];
      if (i % 3 === 0 && i !== 9 && i !== 27) {
        g.beam([x, .481, z], [x, upper, z], .59, stone, .59, true);
        g.beam([x, .48, z], [x, 1.02, z], .68, bronze, .68, true);
      }
    }
    // Recessed pairs of glazing rails and a projecting head over the two
    // public approaches. The south head sits over the gap in the colonnade.
    for (const side of [-1, 1]) {
      const [px, pz] = planPoint(axis, 0, 15.23 * side);
      const door = localFace(px, pz, .265 + (side < 0 ? Math.PI : 0));
      panel(g, door, [10.78, .375, 4.79], [0, 4.42, 2.31], bronze);
      panel(g, door, [10.94, .148, 4.88], [0, 4.609, 2.32], alloy);
      panel(g, door, [8.26, .258, .366], [0, 3.81, .137], alloy);
      for (let j = -3; j <= 3; j++) {
        panel(g, door, [.103, 3.291, .252], [j * 1.31, 2.128, .106], alloy);
        panel(g, door, [.078, .124, 4.54], [j * 1.47, 4.2, 2.32], alloy);
      }
      for (const s of [-1, 1]) {
        g.beam(door(4.61 * s, 6.45, 1.34), door(4.61 * s, 4.64, 4.45), .105, bronze, .105, true);
      }
    }
    wall(g, body, upper, roof, glass);
    // Horizontal bands sweep round the ends without a seam at each bay.
    const rim = shape(.67);
    for (let i = 0; i <= 12; i++) {
      const y = upper + i * height;
      g.extrude({ points: lip }, y - .344, .51, alloy);
      wall(g, lip, y - .323, y - .128, bronze, rim);
      wall(g, rim, y - .128, y - .057, alloy);
      wall(g, rim, y - .057, y + .022, alloy, lip);
    }
    for (let i = 0; i < body.length; i++) {
      const a = body[i], b = body[(i + 1) % body.length];
      for (const t of [0, .5]) {
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        g.beam([x, upper, z], [x, roof, z], .097, bronze, .164);
      }
    }
    // Set the service penthouse behind the rounded roof edge.
    g.extrude({ points: body, holes: [shape(-.41)] }, roof + .124, .964, stone);
    const plant: Point[] = roundedPlan(axis, 17.9, 7.65, 5.34, 24);
    g.extrude({ points: plant }, roof + .142, 3.18, bronze);
    panel(g, axis, [35, .239, 13.5], [0, roof + 3.36, 0], alloy);
    for (let i = -6; i <= 6; i++) {
      panel(g, axis, [1.99, .69, 6.92], [i * 2.38, roof + 3.729, 0], stone);
      for (let j = -2; j <= 2; j++) {
        panel(g, axis, [1.74, .074, .153], [i * 2.38, roof + 4.094, j * 1.24], bronze);
      }
    }
    riverWing(g, finish);
    const built = group();
    // Both parts were laid out in absolute city coordinates. Store one
    // local mesh origin near the court for the editable Blender collection.
    for (const child of built.children) if ('geometry' in child) {
      const mesh = child as import('three').Mesh;
      mesh.geometry.translate(-820, 0, -115);
    }
    built.position.set(820, -.65, 115);
    return built;
  },
};
