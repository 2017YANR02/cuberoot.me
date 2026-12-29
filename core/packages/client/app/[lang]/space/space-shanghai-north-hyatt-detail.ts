import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three';
import { block, onFace, panel, planPoint, ribbon, wordmark } from './space-shanghai-block';
import { axis, orient, pair, seq } from './space-shanghai-bund-hyatt-kit';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huangpu Road, street side of the existing arrival island. The entrance
// views show a stepped cascade, bright rings and the bilingual name.
// https://mediaim.expedia.com/video/5CE9271FE4B2397E89B94FCEB9271216/f9965dea-01c0-42e1-8759-9d1cae6aceb1-thumbnail.jpg
// https://hyatt-on-the-bund-shanghai.ohotel.com.sg/data/Photos/OriginalPhoto/15965/1596540/1596540199/Hyatt-On-The-Bund-Shanghai-A-Grand-Hyatt-Hotel-Exterior.JPEG
// The five levels and lamp sizes are estimates fitted below the existing
// 17.13 m coping, between the two arms of service way 189037698.
export const hyattDetail: ShanghaiSite = {
  key: 'hyattArrivalCascade',
  ways: [],
  requires: [189037696],
  build(lots, material, font) {
    // Same quay datum and hotel axis as workshop(). Only the plinth's
    // lower face gets letters. Keep the original English sign and shrubs.
    const [dx, dz] = planPoint(axis, 104.65, -96.1);
    const { g, finish, group } = block('Hyatt arrival cascade', [-1026.15 + dx, 823.5 + dz], lots, material);
    const basalt = finish('honed basalt', 0x302b29, .09, .39, .095);
    const brass = finish('brushed brass', 0xc79b69, .51, .36, .21);
    const opal = finish('opal ring lights', 0xffebcc, .042, .37, 2.1);
    const amber = finish('weir lighting', 0xffbe66, .071, .34, 1.82);
    const water = reflectivePool(finish('stepped pools', 0x486869, .23, .15, .074));
    wordmark(g, axis, font, '上海外滩茂悦大酒店', [0, .855, 26.664], 3.6, .23, opal,
      { weight: 0, depth: .029, spacing: .25, curveSegments: 1 });

    // Keep both diagonal approaches from (0,35) to (±10.247,30.396)
    // clear. The coping projects another 233 mm beyond the last pool.
    const width = 15, run = .78, levels = 5;
    const start = (i: number) => 26.655 + run * i;
    const surface = (i: number) => .661 - .09 * i;

    // Extrude each stepped section in one piece, so successive courses
    // cannot overlap along the exposed side faces.
    function masonry(x: number, span: number, offset: number) {
      const section = new Shape();
      section.moveTo(start(0), .162);
      for (const i of seq(levels)) {
        section.lineTo(start(i), surface(i) + offset);
        section.lineTo(start(i + 1), surface(i) + offset);
      }
      section.lineTo(start(levels), .162);
      const stone = new ExtrudeGeometry(section, { depth: span, bevelEnabled: false });
      onFace(g, axis, stone.rotateY(-Math.PI / 2).translate(x + span / 2, 0, 0), basalt);
    }
    masonry(0, width, -.018);
    for (const side of pair) masonry(side * (width / 2 + .15), .3, .044);
    for (const i of seq(levels)) {
      const y = surface(i), z = start(i), edge = start(i + 1);
      for (const side of pair) {
        const x = side * (width / 2 + .15);
        panel(g, axis, [.332, .022, run + .03], [x, y + .049, z + run / 2], brass);
      }
      ribbon(g, [axis(width / 2, y, z), axis(width / 2, y, edge)],
        [axis(-width / 2, y, z), axis(-width / 2, y, edge)], water);
      if (i === levels - 1) {
        panel(g, axis, [width + .57, .17, .245], [0, .25, edge + .105], basalt);
        panel(g, axis, [width + .6, .018, .255], [0, .34, edge + .105], brass);
        break;
      }

      // The sheet leaves a warm brass lip in separate streams. Keep the
      // top edge tangent to the pool and tuck the toe into the next tier.
      panel(g, axis, [width, .106, .052], [0, y - .054, edge - .022], brass);
      panel(g, axis, [width - .08, .024, .018], [0, y - .056, edge + .006], amber);
      const pitch = width / 11;
      for (const j of seq(11)) {
        const x = (j - 5) * pitch;
        const fall = (d: number) => [
          axis(x + d, y, edge),
          axis(x + d, y - .009, edge + .037),
          axis(x + d * .99, y - .04, edge + .063),
          axis(x + d * .97, surface(i + 1) - .006, edge + .083),
        ];
        ribbon(g, fall(pitch * .45), fall(-pitch * .45), water);
      }
    }

    // Bronze backs and milky convex diffusers share the same two seams.
    // Stagger the feet and leave the centre low for the street sightline.
    for (const [i, x, radius] of [[0, 5.83, .55], [1, 4.63, .36], [2, 6.39, .27], [3, 2.19, .22]]) {
      for (const side of pair) {
        const face = orient(axis, side * x, start(i) + run * .53, side * .11, surface(i));
        const ring = (profile: number[][]) => new LatheGeometry(
          profile.map(([r, z]) => new Vector2(radius + r, z)), 32,
        ).rotateX(Math.PI / 2).translate(0, radius + .119, 0);
        onFace(g, face, ring([[-.033, .013], [-.033, -.046], [.033, -.046], [.033, .013]]), brass);
        onFace(g, face, ring([[.033, .013], [0, .031], [-.033, .013]]), opal);
        // Sink each foot through the 18 mm water layer into the basin.
        panel(g, face, [.198, .05, .142], [0, .002, 0], brass);
        panel(g, face, [.068, .075, .049], [0, .058, -.014], brass);
      }
    }
    return group();
  },
};
