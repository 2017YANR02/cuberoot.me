import { length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, firstDeck, garden, pair, shangriLaSite, tools, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

// The hotel's 7F plan (SLQT-FloorPlan-CN) and Kohler's Qiantan project
// photograph, pp. 42–43, show the screened bays and a narrow planted divider
// between the two decks. Dimensions are estimated against the existing doors.
function terraceFront(k: ShangriLa) {
  const { f, m } = k;
  // Follow the glass strip in tower() from its UV origin. The first two
  // edges only set the phase of the posts on the three south-facing spans.
  const edges: Plan = [[5.1,1.12], [89.12,1.12], [92.1,18.03], [62.1,20.82], [34.3,20.43], [3.92,18.01]];
  const doors = [15, 28, 35, 49, 59, 68, 82];
  const pitch = 1.53, transom = 3.08, top = firstDeck - garden - .21;
  let distance = length(edges[0], edges[1]) + length(edges[1], edges[2]);
  for (let i = 3; i < edges.length; i++) {
    const east = edges[i-1], west = edges[i], span = length(west, east);
    const yaw = Math.atan2(east[1] - west[1], east[0] - west[0]);
    const face = at(f, west[0], garden, west[1], yaw);
    const { box } = tools(k, face);
    box(m.metal, [span/2,transom,.046], [span-.006,.074,.111]);
    for (let j = Math.ceil(distance / pitch); j*pitch < distance + span; j++) {
      const u = span - (j*pitch - distance), x = west[0] + u*Math.cos(yaw);
      const sill = doors.some(d => Math.abs(x - d) < 1.08) ? transom : 0;
      box(m.metal, [u,(sill+top)/2,.039], [.071,top-sill,.102]);
      // Shallow vertical screens divided by horizontal ties. Leave the
      // dark glass visible between the slats and stop short of the door bays.
      const middle = x - pitch/2 * Math.cos(yaw);
      if ((middle > 20.5 && middle < 26.7) || (middle > 29.7 && middle < 33)
        || (middle > 38.9 && middle < 46.6)) {
        for (let n = 1; n <= 8; n++) {
          box(m.shadow, [u-n*pitch/9,1.55,.038], [.035,2.99,.049], 0, .37);
        }
        for (let n = 0; n < 6; n++) {
          box(m.champagne, [u-pitch/2,.116+n*.57,.069], [pitch-.06,.024,.027]);
        }
      }
    }
    distance += span;

    // Keep the original bronze jambs, glazed leaves and thresholds. The
    // header and paired pull handles mount on the outside of each leaf.
    for (const x of doors) {
      if (x < west[0] || x >= east[0]) continue;
      // The jambs in tower() stand 103 mm forward along the survey Z axis.
      const u = (x - west[0])/Math.cos(yaw) + .103*Math.sin(yaw);
      box(m.metal, [u,2.803,.067], [1.934,.474,.148]);
      box(m.line, [u,2.702,.147], [.63,.053,.028]);
      for (const side of pair) {
        const handle = u + side*.132;
        box(m.champagne, [handle,1.213,.222], [.036,.91,.041]);
        for (const h of [.844,1.582]) box(m.metal, [handle,h,.107], [.048,.054,.23]);
      }
    }
  }
}

function deckDivider(k: ShangriLa) {
  const { m } = k;
  // Run along the east edge of the timber deck, ending at the existing
  // zigzag bed. Leave the stone path to the double doors on its east clear.
  // Mitre all three courses to the same edge of the bed at (52.7, 38.9)
  // in skyGarden(). A square end left a wedge of exposed coping at the join.
  const slope = 1.76/5.53;
  const dx = 55.06-56.64, dz = 35.68+(55.06-50.29)*slope-21.68;
  const yaw = Math.atan2(dz, dx);
  const frame = at(k.f, 56.64, garden, 21.68, yaw);
  const { plate, rod, orb } = tools(k, frame);
  const span = Math.hypot(dz, dx);
  const end = (v: number) => span + .003 + v/Math.tan(Math.atan(slope)-yaw);
  const course = (start: number, w: number): Plan => [
    [start,-w], [end(-w),-w], [end(w),w], [start,w],
  ];
  plate(m.metal, course(0,.465), .452,.452);
  plate(m.shadow, course(-.017,.49), .486,.054);
  plate(m.plant, course(.062,.418), .6375,.169);
  for (let i = 0; i < 11; i++) {
    const u = (i+.5)*span/11 + .093*Math.sin(i*1.39);
    const h = 1.93 + .29*Math.sin(i*2.37);
    for (let j = 0; j < 3; j++) {
      const angle = i*2.42 + j*2.09;
      const x = u + .46*Math.cos(angle), v = .27*Math.sin(angle);
      const top = h - j*.219;
      rod(m.decking, [u,.61,0], [x,top,v], .033);
      orb(j === 0 ? m.meadow : m.plant, [x,top,v], [.36,.61-j*.068,.31], 5);
    }
  }
}

export const southShangrilaDetail: ShanghaiSite = {
  key: 'southShangrilaDetail',
  ways: [],
  requires: [1546451606, 1546451607],
  build(lots, material, font) {
    const site = shangriLaSite(lots, material, font, {
      suffix: 'Qyard terrace', anchor: [-2164,11159], glazing: 20.43,
    });
    terraceFront(site);
    deckDivider(site);
    return site.batch();
  },
};
