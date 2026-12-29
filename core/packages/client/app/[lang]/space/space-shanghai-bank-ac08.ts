import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, onFace, panel, planPoint, scaled, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// https://www.openstreetmap.org/way/865188861
// https://www.openstreetmap.org/node/8321211831 identifies the toilets.
// https://bbs.co188.com/thread-10325792-1-1.html describes separate facilities
// along the greenway between the two numbered stations. This is not a station.
// Esri World Imagery, 121.464224 E 31.174861 N, north up, 186 m field:
// light flat roof, two rectangular panels south of centre and four smaller
// dark points to their north. The clear apron meets the short south face.
// Single storey, screen materials, door layout and roof fittings are estimates.
const way = 865188861;

export const bankAC08: ShanghaiSite = {
  key: 'bankAC08', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yaohua riverside restrooms', [-3318.9, 8743.45], lots, material);
    const plan = outline(way);
    if (plan.length !== 4 || Math.abs(length(plan[0], plan[1]) - 13.98) > .09 ||
        Math.abs(length(plan[1], plan[2]) - 18.31) > .09) throw Error('Check Yaohua pavilion eaves');
    const axis = Math.atan2(plan[1][1] - plan[0][1], plan[1][0] - plan[0][0]);
    const front = localFace(0, 0, axis);
    function elevation(x: number, z: number, angle: number) {
      return localFace(...planPoint(front, x, z), axis + angle);
    }
    const render = exteriorFinish(finish('pale render', 0xe6e0d3, .034, .86, .052), 'dash');
    const floor = heritageFinish(finish('grey pavers', 0x90938b, .037, .77, .041), 'granite');
    const steel = finish('charcoal steel', 0x273638, .353, .39, .022);
    const flashing = finish('satin caps', 0xb3bcba, .45, .396, .047);
    const screen = heritageFinish(finish('warm privacy screens', 0x9d6241, .044, .657, .067), 'wood');
    const soffit = heritageFinish(finish('timber lining', 0x654330, .038, .699, .076), 'wood');
    const glass = finish('roof glass', 0x637f88, .335, .267, .18);
    const transom = finish('frosted transoms', 0x98b4b3, .177, .386, .534);
    const lamp = finish('porch diffusers', 0xffedcd, .054, .383, 1.34);
    const box = (face: Face, m: THREE.Material, x: number, y: number, z: number,
      w: number, h: number, depth: number) => panel(g, face, [w, h, depth], [x, y, z], m);
    const slab = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, depth: number) =>
      box(front, m, x, y, z, w, h, depth);
    // The four ground probes are at -0.999 m, with paving at -0.75 m
    // across the southern edge. The portico floor meets it with a 15 mm lip.
    g.extrude({ points: plan }, -.449, .364, floor);
    slab(render, 0, 1.705, -.93, 11.2, 3.63, 13.9);
    slab(floor, 0, .071, -.93, 11.36, .358, 14.03);
    slab(soffit, 0, 3.484, 0, 13.59, .146, 17.81);
    slab(steel, 0, 3.565, 0, 13.78, .112, 17.99);
    g.extrude({ points: plan }, 3.59, .284, render);
    // A narrow folded edge stands above the pale roof surface.
    g.extrude({ points: scaled(plan, .997), holes: [scaled(plan, .978)] }, 3.856, .091, flashing);
    // Clerestories sit behind a projecting head and sill. Opaque walls
    // and alternating ventilated screens keep sight lines above eye level.
    function side(f: Face, bays: number, span: number) {
      const step = span / bays;
      box(f, steel, 0, 2.897, .026, span, .97, .102);
      box(f, flashing, 0, 2.428, .084, span + .055, .074, .257);
      box(f, steel, 0, 3.36, .101, span + .029, .054, .25);
      for (let i = 0; i < bays; i++) {
        const u = (i - (bays - 1) / 2) * step;
        box(f, i % 4 === 2 ? glass : transom, u, 2.884, .086, step - .081, .818, .059);
        box(f, steel, u, 2.9, .143, .037, .898, .079);
        box(f, steel, u, 3.061, .132, step - .05, .043, .066);
        if (i % 3 === 1) {
          box(f, steel, u, 1.306, .043, step - .187, 1.852, .101);
          for (let j = 0; j < 13; j++) {
            const blade = new THREE.BoxGeometry(step - .273, .038, .154);
            onFace(g, f, blade.rotateX(.38).translate(u, .476 + j * .139, .139), flashing);
          }
          for (const k of [-1, 1])
            box(f, steel, u + k * (step - .286) / 2, 1.306, .129, .049, 1.793, .196);
        } else {
          for (const y of [.377, 2.32]) box(f, soffit, u, y, .067, step - .059, .112, .201);
          for (let j = 0; j < 12; j++)
            box(f, screen, u + (j - 5.5) * (step - .056) / 12, 1.356, .18, .097, 2.058, .148);
        }
      }
      for (let i = 0; i <= bays; i++)
        box(f, steel, (i - bays / 2) * step, 2.895, .096, .073, .844, .152);
    }
    for (const s of [-1, 1]) side(elevation(5.6 * s, -.93, -s * Math.PI / 2), 6, 13.59);
    side(elevation(0, -7.88, Math.PI), 5, 10.91);

    // Covered south approach. Both doors are set behind a slatted return
    // and well clear of the freestanding pictogram panel between them.
    slab(steel, 0, 2.963, 6.06, 11.02, .926, .144);
    for (let k = -4; k <= 4; k++) {
      slab(k % 3 === 0 ? glass : transom, k * 1.218, 2.945, 6.139, 1.14, .782, .059);
      slab(steel, k * 1.218, 2.95, 6.18, .034, .809, .068);
    }
    slab(flashing, 0, 2.521, 6.16, 11.106, .078, .315);
    for (const s of [-1, 1]) {
      const x = s * 2.91;
      for (const edge of [-1, 1]) {
        slab(soffit, x + edge * 1.096, 1.17, 6.142, .116, 2.567, .362);
        slab(flashing, x + edge * 1.032, 1.149, 6.222, .035, 2.493, .149);
      }
      slab(soffit, x, 2.431, 6.152, 2.354, .106, .389);
      slab(lamp, x, 2.366, 6.268, 1.733, .048, .065);
      slab(steel, x, 1.153, 6.04, 2.082, 2.508, .179);
      slab(soffit, x, 1.137, 6.138, 1.904, 2.314, .076);
      for (let j = 0; j < 10; j++)
        slab(screen, x + (j - 4.5) * .183, 1.139, 6.18, .173, 2.258, .044);
      slab(flashing, x, .1, 6.2, 1.873, .197, .054);
      for (const y of [.787, 1.363]) slab(steel, x - s * .756, y, 6.23, .043, .042, .13);
      slab(flashing, x - s * .756, 1.082, 6.299, .052, .726, .046);
      slab(steel, s * 5.49, 1.674, 8.348, .209, 3.56, .238);
      slab(flashing, s * 5.49, .061, 8.348, .264, .303, .279);
      for (const y of [.269, 3.265]) slab(soffit, s * 5.492, y, 7.172, .127, .103, 2.371);
      for (let j = 0; j < 11; j++)
        slab(screen, s * 5.565, 1.764, 6.24 + j * .184, .134, 3.073, .079);
      for (const z of [6.764, 8.464]) {
        slab(steel, x, 3.411, z, 2.592, .058, .174);
        slab(lamp, x, 3.379, z, 2.517, .037, .111);
      }
    }
    // Flush drainage strips run across the two clear openings in the porch.
    for (const s of [-1, 1]) {
      const x = s * 3.51;
      slab(steel, x, -.088, 8.84, 3.654, .018, .143);
      for (let j = 0; j < 4; j++) slab(flashing, x, -.079, 8.787 + j * .035, 3.63, .005, .014);
    }
    for (const y of [.18, 3.179]) slab(steel, 0, y, 7.786, 2.968, .121, .124);
    for (let i = -9; i <= 9; i++)
      slab(screen, i * .16, 1.676, 7.868, .094, 3.562, .156);
    slab(steel, 0, 1.896, 7.963, 1.386, 1.014, .095);
    slab(lamp, 0, 1.896, 8.011, 1.288, .918, .029);
    slab(steel, 0, 1.902, 8.027, .026, .729, .025);
    for (const s of [-1, 1]) {
      const x = s * .326;
      onFace(g, front, new THREE.CylinderGeometry(.073, .073, .027, 16)
        .rotateX(Math.PI / 2).translate(x, 2.139, 8.026), steel);
      slab(steel, x, 1.913, 8.028, .211, .236, .032);
      for (const leg of [-1, 1]) slab(steel, x + leg * .054, 1.71, 8.024, .071, .233, .034);
      for (const hand of [-1, 1])
        slab(steel, x + hand * .121, 1.894, 8.026, .036, .213, .033);
      if (s === 1) {
        const skirt = new THREE.Shape();
        skirt.moveTo(-.173, 1.748).lineTo(.173, 1.748).lineTo(.086, 1.937).lineTo(-.086, 1.937);
        const icon = new THREE.ExtrudeGeometry(skirt, { depth: .032, bevelEnabled: false });
        onFace(g, front, icon.translate(x, 0, 8.016), steel);
      }
    }
    // The paired rectangular rooflights and four exhaust cowls break
    // the otherwise low profile without adding a fictitious upper storey.
    for (const s of [-1, 1]) {
      const x = s * 1.294, z = 3.27;
      slab(floor, x, 3.971, z, 2.273, .259, 3.653);
      slab(steel, x, 4.125, z, 2.36, .125, 3.738);
      slab(glass, x, 4.203, z, 2.171, .071, 3.517);
      for (let j = -1; j <= 1; j++)
        slab(flashing, x + j * 1.086, 4.227, z, .059, .091, 3.64);
      for (let j = -2; j <= 2; j++)
        slab(flashing, x, 4.228, z + j * .879, 2.274, .078, .061);
      for (const d of [-4.931, -2.307]) {
        const u = s * 3.027;
        slab(flashing, u, 3.924, d, 1.043, .153, .934);
        slab(steel, u, 4.142, d, .735, .328, .664);
        for (let j = 0; j < 4; j++) slab(floor, u, 4.03 + j * .077, d, .876, .039, .804);
        slab(flashing, u, 4.324, d, 1.019, .085, .943);
      }
    }
    return group();
  },
};
