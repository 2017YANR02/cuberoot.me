import { between, length, localFace, ribbon, roundedPlan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bookAxis } from './space-shanghai-qiantan-taikoo-books';
import { point, roof, taikooSite } from './space-shanghai-qiantan-taikoo-kit';

// White relief around the escalator skylight, photographed by the designer
// and the operator. The depth follows the gap in readingCourt(), not a survey.
// https://www.space-tokyo.co.jp/en/works/gallery/7847/
// https://www.ccc.co.jp/en/news/press/20211112_002777.html
export const expoRoomsGallery: ShanghaiSite = {
  key: 'qiantanBookClerestory',
  ways: [],
  requires: [1206370537, 1206370536, 1206364719],
  build(lots, material, font) {
    const site = taikooSite(lots, material, font);
    const { g, m } = site;
    g.group.name = 'Qiantan bookshop skylight fretwork';
    m.white.name = 'Qiantan bookshop white relief returns';

    // The front of each T is already present as two flat inlays. Trace
    // their union once, leaving both the face and the gaps untouched.
    const eye = roundedPlan(bookAxis, 5.48, 4.49, 2, 40);
    const center = point(670, 581);
    for (let j = 0; j < eye.length; j++) {
      const p = eye[j], q = eye[(j + 1) % eye.length];
      const mid = between(p, q, .5), origin = between(mid, center, .019);
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const face = localFace(...origin, angle);
      // Project onto each chord separately. The oval changes the setback
      // from bay to bay. Seat the return 4 mm behind the existing lining.
      const back = (mid[1] - origin[1]) * Math.cos(angle) - (mid[0] - origin[0]) * Math.sin(angle) - .004;
      const w = length(p, q), half = w * .563 / 2;
      for (let i = 0; i < 4; i++) {
        const u = (i % 2 ? 1 : -1) * w * .191;
        const top = roof + 3.686 + i * .402 + .093 / 2;
        const shoulder = top - .093, bottom = roof + 3.521 + i * .402 - .241 / 2;
        const outline: Point[] = [
          [u - .051, bottom], [u + .051, bottom], [u + .051, shoulder],
          [u + half, shoulder], [u + half, top], [u - half, top],
          [u - half, shoulder], [u - .051, shoulder], [u - .051, bottom],
        ];
        const ring = (d: number) => outline.map(([x, y]) => face(x, y, d));
        ribbon(g, ring(.037), ring(back), m.white);
      }
    }
    return site.group();
  },
};
