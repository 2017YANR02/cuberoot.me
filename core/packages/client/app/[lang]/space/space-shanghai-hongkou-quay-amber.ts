import { Shape, ShapeGeometry, Vector2 } from 'three';
import {
  between, block, length, localFace, offsetPoint, onFace, panel, ribbon, type Plan,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// East Marina view of way/656626158. See design/space/references/hongkou-river.md
// and the two river sightlines used for hongkou_towers.amber. Preserve the
// existing lobby lights, triple-bay bronze grid and all changes of direction.
// Profile depths and rebates are estimates, not a measured curtain-wall survey.
const way = 656626158;
const lobby = 7.4, pitch = 4.35, storeys = 27;

export const amberQuay: ShanghaiSite = {
  key: 'hongkouAmberQuay',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block(
      'Hongkou 158 east quay bronze returns', [722.259607, 154.025462], lots, material,
    );
    const bronze = finish('Brushed bronze', 0x94704b, .56, .36);
    const trim = finish('Pale brass edges', 0xc5a77b, .61, .32);
    const gasket = finish('Dark reveals', 0x322d2b, .35, .5);
    const stone = finish('Honed stone', 0xa6a08e, .05, .72);
    const pewter = finish('Satin pier casings', 0x747c80, .49, .38);

    // Walk the survey in the same order as Blender's four east sides 7–10.
    // The southern corner at Z 170.2 is beyond this section of riverfront.
    const run = outline(way).slice(6, 11).reverse();
    const cut = .56;
    const eave: Plan = run.slice();
    eave[0] = between(run[0], run[1], cut / length(run[0], run[1]));
    // Keep the end cap clear of the existing black fascia's return.
    const last = run.length - 1;
    eave[last] = between(run[last], run[last - 1], .048 / length(run[last], run[last - 1]));
    // One mitred, returned sill profile follows the footprint through all
    // three bends. Fold it back into the shell above the original fascia.
    const row = (h: number, d: number) => eave.map((_, i): [number, number, number] => {
      const [x, z] = offsetPoint(eave, i, d);
      return [x, h, z];
    });
    const profile: [number, number, typeof bronze][] = [
      [7.071, -.015, bronze], [7.071, .69, gasket], [7.125, .73, bronze],
      [7.125, .95, bronze], [7.192, .95, trim], [7.217, .88, gasket],
      [7.356, .88, bronze], [7.4, .99, bronze], [7.47, .99, trim],
      [7.501, .51, pewter], [7.491, -.016, pewter],
    ];
    for (let i = 1; i < profile.length; i++) {
      const [h0, d0] = profile[i - 1], [h, d, m] = profile[i];
      ribbon(g, row(h, d), row(h0, d0), m);
    }
    for (const end of [0, eave.length - 1]) {
      const side = end === 0 ? 1 : -1;
      const [x, z] = eave[end], [u, v] = eave[end + side];
      const cap = localFace(x, z, Math.atan2(v - z, u - x) + Math.PI / 2);
      const shape = new Shape(profile.map(([h, d]) => new Vector2(side * d, h)));
      onFace(g, cap, new ShapeGeometry(shape), bronze);
    }

    for (let j = 0; j + 1 < run.length; j++) {
      const a = run[j], b = run[j + 1], w = length(a, b);
      const f = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      const start = j === 0 ? cut : .022;
      // base_storeys uses a wider module than the offices. Line each
      // existing pewter pier and recess the glazing beads behind its cap.
      const bays = Math.round(w / 4.85), span = w / bays;
      for (let i = 0; i < bays; i++) {
        const x = i * span;
        if (x + .159 > start) {
          panel(g, f, [.282, 6.19, .221], [x + .159, 3.71, .331], pewter);
          for (const u of [.063, .255]) {
            panel(g, f, [.044, 6.15, .076], [x + u, 3.707, .463], trim);
          }
          panel(g, f, [.346, .33, .427], [x + .186, 6.523, .247], bronze);
        }
        const left = Math.max(start, x + .351), right = x + span - .107;
        const centre = (left + right) / 2;
        panel(g, f, [right - left, .618, .313], [centre, .46, .141], stone);
        panel(g, f, [right - left + .026, .084, .368], [centre, .793, .171], bronze);
        for (const u of [left + .045, x + .54 * span, right - .045]) {
          panel(g, f, [.089, 5.814, .146], [u, 3.702, .064], gasket);
          panel(g, f, [.054, 5.783, .064], [u, 3.699, .155], trim);
        }
        for (const h of [1.006, 5.08, 6.46]) {
          panel(g, f, [right - left, .086, .164], [centre, h, .072], bronze);
        }
      }

      // Return each existing single-face amber strip to its bronze backing.
      // The trims flank the front of each rib, leaving the bright core clear.
      const module = w / Math.round(w / 1.485);
      for (let x = 0; x < w - .01; x += 3 * module) {
        if (x + .234 > start) {
          for (const u of [.067, .401]) {
            panel(g, f, [.073, 117.16, .264], [x + u, 66.15, .406], bronze);
          }
        }
        const left = Math.max(start, x + .48), right = Math.min(w, x + 3 * module) - .027;
        for (let i = 0; i < storeys; i++) {
          const h = lobby + i * pitch;
          // A folded head projects from the dark spandrel above the rail.
          const mid = (left + right) / 2;
          panel(g, f, [right - left, .112, .292], [mid, h + .872, .302], bronze);
          panel(g, f, [right - left - .024, .046, .059], [mid, h + .898, .461], trim);
        }
      }
    }
    return group();
  },
};
