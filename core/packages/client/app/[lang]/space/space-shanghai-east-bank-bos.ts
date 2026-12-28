import { between, block, front, length, localFace, panel, ribbon, wall, wordmark, type Plan, type Point } from './space-shanghai-block';
import model from './space-shanghai-bos.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { up } from './space-shanghai-tower-layout';

// Tange's headquarters and the street-facing bilingual inscription:
// https://www.tangeweb.com/works/works_no-137/
// https://www.smartshanghai.com/venue/18788/bank_of_shanghai_tower_dongyuan_lu
// Letter size, mounting height, stair nosings and lighting are estimates.
export const bosFacade: ShanghaiSite = {
  key: 'bosFacade',
  ways: [],
  requires: [166602811, 166602829, 'relation/12980923'],
  build(lots, material, font) {
    const { g, finish, group } = block('Bank of Shanghai entrance lettering and stair', [116.78, 1289.77], lots, material);
    const blue = finish('enamel letters', 0x184b86, .26, .315, .62);
    const satin = finish('stainless nosings', 0x82888a, .62, .34, .064);
    const warm = finish('riser lights', 0xffda99, .12, .37, 1.12);

    // Attach the raised characters to the existing lower granite lintel.
    // Only the span between the two projecting jambs is clear of the stone.
    const heading = -39.59 * Math.PI / 180;
    const axis = localFace(0, 0, heading);
    const face = 19.323 + 3.909 / 2;
    const [left, right] = model.portal as Plan;
    const center = ((left[0] + right[0]) * Math.cos(heading) + (left[1] + right[1]) * Math.sin(heading)) / 2;
    const letters = { weight: 0, depth: .105, curveSegments: 2 };
    wordmark(g, axis, font, '上海银行', [center - 3.435, 23.918, face - .009], 4.3, .96, blue, letters);
    wordmark(g, axis, font, 'Bank of Shanghai', [center + 2.225, 23.885, face - .009], 6.5, .62, blue, letters);

    // The surveyed stair fans slightly between ways 965004770 and 965004771.
    // Each tread starts on the preceding row and ends at the next elevation.
    for (let i = 1; i < model.steps.length; i++) {
      const [[x, low, z], [u, , v]] = model.steps[i - 1];
      const a: Point = [x, z], b: Point = [u, v];
      const riser = front(b, a), width = length(a, b);
      const high = model.steps[i][0][1];
      panel(g, riser, [width - .38, .011, .067], [0, high - .002, -.081], satin);
      if (i % 2 === 0) continue;
      for (const side of [-1, 1]) {
        const offset = side * (width / 2 - .65), y = (low + high) / 2;
        panel(g, riser, [.565, .082, .022], [offset, y, .004], satin);
        panel(g, riser, [.49, .031, .01], [offset, y, .018], warm);
      }
    }

    // Complete the 115 mm rise before the existing raised metal sill.
    // The return rests on the end of the last tread. Only the two exposed
    // sides run to grade, leaving both adjoining slabs' contact faces alone.
    const stone = finish('grey granite', 0xc5bdb2, .129, .492, .104);
    const last = model.steps.at(-1)!, previous = model.steps.at(-2)!;
    const low = last[0][1], landing = 2.3;
    const [a, b] = last.map(([x, , z]): Point => [x, z]);
    const [p, q] = previous.map(([x, , z], i) => between(i ? b : a, [x, z], .4));
    ribbon(g, [right, b, q].map(v => up(v, landing)), [left, a, p].map(v => up(v, landing)), stone);
    wall(g, [right, b, q, p, a, left], low, landing, stone, undefined, false);
    wall(g, [right, b], 0, low, stone, undefined, false);
    wall(g, [a, left], 0, low, stone, undefined, false);
    panel(g, front(q, p), [length(p, q) - .38, .011, .067], [0, landing - .002, -.081], satin);
    return group();
  },
};
