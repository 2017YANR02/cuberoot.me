import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, panel, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The Binjiang Avenue reference separates a dark lower storey from the
// bright upper offices. Keep the modelled opening rhythm and east canopy
// from hongkou_facade.base_storeys, amberQuay and amberEdge. The location
// of the two glazed door sets under that hood and their hardware are estimates.
// https://www.openstreetmap.org/way/656626158
const way = 656626158;

export const amber26: ShanghaiSite = {
  key: 'amberGroundFronts26', ways: [], requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Amber quay shopfronts', [722.259607, 154.025462], lots, material);
    const stone = finish('Podium charcoal stone', 0x343b3e, .25, .54, .035);
    const glass = new Members(g, heritageFinish(finish('Smoked glass', 0x334754, .285, .28, .192), 'window'));
    const foyer = new Members(g, heritageFinish(finish('Lobby glass', 0x433f35, .215, .31, .352), 'display'));
    const bronze = finish('Podium bronze frame', 0x806447, .48, .34, .12);
    const lamp = finish('Warm entry lights', 0xffd79b, .08, .31, .96);
    // Directional display and blind shaders expect U along the sill and V up.
    function pane(batch: Members, f: Face, left: number, right: number, low: number, high: number, d: number) {
      batch.quad(f(left,high,d), f(left,low,d), f(right,low,d), f(right,high,d), 0,1,1,0);
    }
    function doorway(f: Face, left: number, right: number) {
      const u = (left+right)/2, width = right-left;
      // Both sets land on the upper tread (local +.211). The original
      // continuous stone sill is hidden behind the recessed door frame.
      panel(g, f, [width+.18, .05, .833], [u, .22, .401], stone);
      panel(g, f, [width+.14, 3.251, .394], [u, 1.864, .193], stone);
      panel(g, f, [width+.23, .218, .553], [u, 3.576, .271], bronze);
      panel(g, f, [width+.25, .048, .617], [u, 3.688, .299], stone);
      const leaf = .964;
      const bars = [left, u-leaf, u, u+leaf, right];
      for (const x of bars) {
        panel(g, f, [x === u ? .051 : .078, 3.266, .104], [x, 1.855, .434], bronze);
      }
      for (const y of [.322, 2.743, 3.433]) {
        panel(g, f, [width+.079, y < 1 ? .164 : .081, .092], [u, y, .429], bronze);
      }
      for (let i = 1; i < bars.length; i++) {
        const a = bars[i-1], b = bars[i];
        pane(foyer, f, a, b, .318, 3.43, .406);
      }
      for (const x of [u-.112, u+.112]) {
        panel(g, f, [.036, .88, .041], [x, 1.387, .563], bronze);
        for (const y of [1.017, 1.757]) panel(g, f, [.042, .047, .163], [x, y, .48], bronze);
      }
      panel(g, f, [1.84,.05,.024], [u,3.548,.549], lamp);
    }

    const plan = outline(way);
    sides(plan, (a, b, side, width) => {
      // sides normalises the winding. front makes positive depth face
      // outwards and matches the survey's left-to-right mullion order.
      const f = front(a, b);
      const bays = Math.max(1, Math.round(width/4.85)), span = width/bays;
      const quay = side >= 6 && side <= 9;
      for (let i = 0; i < bays; i++) {
        const base = i*span-width/2;
        const left = base+.42, right = base+span-.22, bar = base+.54*span;
        if ((side === 8 && i === 0) || (side === 9 && i === bays-1)) {
          doorway(f, left, right);
          continue;
        }
        const inset = quay ? .029 : .015;
        for (const [l,r] of [[left, bar-.047], [bar+.047, right]]) {
          const w = r-l, x = (r+l)/2;
          // Keep the upper transom lit and the lower sill exposed. Seat
          // the bronze returns on the existing glass plane, at depth .047.
          pane((3*side+i)%7 === 1 ? foyer : glass, f, l, r, 1.096, 4.213, .096);
          for (const z of [l,r]) panel(g, f, [.043,3.168,.121+inset], [z,2.649,.086+inset/2], bronze);
          panel(g, f, [w+.04,.119,.155], [x,1.101,.103], stone);
          panel(g, f, [w+.04,.136,.238], [x,4.216,.142], bronze);
        }
        if ((side+i)%2 === 0) {
          const x = (left+bar-.047)/2, half = Math.min(.81, (bar-left)/2-.096);
          panel(g, f, [2*half,.047,.021], [x,4.1835,.261], lamp);
        }
      }
    });
    glass.flush();
    foyer.flush();
    return group();
  },
};
