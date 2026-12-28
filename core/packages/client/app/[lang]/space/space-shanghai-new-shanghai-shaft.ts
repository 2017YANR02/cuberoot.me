import { front, length, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { gallery, grid, lobby, officeRow, podium, signs, type Kit } from './space-shanghai-new-shanghai-kit';

// The survey has two polygons under the same relation id. Its smaller
// cruciform outline is the shaft. The four re-entrant bays become shallower
// above the last silver corner panels, seven courses below the shoulder.
function cruciform(x: number, z: number): Plan {
  return [
    [19.85,-10.5], [19.85,10.5], [x,10.5], [x,z], [10.5,z], [10.5,18.45],
    [-10.5,18.45], [-10.5,z], [-x,z], [-x,10.5], [-19.85,10.5],
    [-19.85,-10.5], [-x,-10.5], [-x,-z], [-10.5,-z], [-10.5,-18.45],
    [10.5,-18.45], [10.5,-z], [x,-z], [x,-10.5],
  ];
}
const low: Plan = [
  [11.2,-16.45], [15.12,-16.45], [15.12,-10.5], [19.85,-10.5],
  [19.85,10.5], [15.12,10.5], [15.12,16.45], [11.2,16.45],
];

export function steppedShaft({ m, slab, box }: Kit) {
  const middle = cruciform(14.55, 13.72), high = cruciform(11.28, 11.28);
  function skin(profile: Plan, start: number, end: number) {
    const under = profile === low;
    const base = grid(start), top = grid(end);
    const last = profile.length - (under ? 1 : 0);
    let column = 0;
    for (let i = 0; i < last; i++) {
      const a = profile[i], b = profile[(i + 1) % profile.length];
      const f = front(a,b), w = length(a,b), r = w / 2;
      const broad = w > 19, corner = !broad && (under ? [1,5].includes(i) : i%5 === 2 || i%5 === 3);
      const panes = Math.max(1, Math.round(w / 1.5));
      const view = i === 5 && profile === high;
      const mechanical = broad && profile === middle;
      function bay(lo: number, hi: number) {
        const finish = corner ? m.cool : m.jade;
        sheet(finish, f, grid(lo), grid(hi), -r, r, 0, column, lo, column + panes, hi);
      }
      if (view) {
        // A real opening in the curtain, including the deep sill and head.
        bay(start, officeRow);
        bay(officeRow + 1, end);
        const lower = grid(officeRow), upper = grid(officeRow + 1);
        sheet(m.clear, f, lower + .44, upper - .688, -r, r, 0);
        sheet(m.cool, f, lower, lower + .44, -r, r, 0, column, .02, column + panes, .14);
        sheet(m.jade, f, upper - .688, upper, -r, r, 0, column, .81, column + panes, 1);
        for (const u of [-r, r]) {
          m.dark.quad(f(u,lower), f(u,upper), f(u,upper,-.392), f(u,lower,-.392));
        }
      } else if (mechanical) {
        // The plant floor is metal on the broad faces but stays glazed in
        // the returns. It reads as a short silver dash, not a solid belt.
        bay(start, 18);
        sheet(m.nickel, f, grid(18), grid(19), -r, r, 0);
        for (const h of [grid(18) + .39, grid(19) - .385]) {
          sheet(m.vent, f, h - .131, h + .131, -r, r, .014);
        }
        bay(19, end);
      } else {
        bay(start, end);
      }
      if (under && !broad) {
        sheet(m.clear, f, lobby, gallery - .328, -r, r, 0);
        sheet(m.cool, f, gallery - .328, base, -r, r, .012, column, .025, column + panes, .973);
        for (const y of [lobby + 2.39, lobby + 4.29, lobby + 5.972]) {
          m.alloy.strut(f(-r,y,.019), f(r,y,.019), .075);
        }
      }
      const bottom = under && !broad ? lobby : base;
      // Thin vertical silicone joints and the heavier split horizontal
      // pressure caps meet at each turn, including the glass setbacks.
      for (let j = 0; j < panes; j++) {
        const u = -r + j*w/panes;
        const trim = j ? m.dark : m.alloy;
        trim.strut(f(u,bottom,.017), f(u,top,.017), j ? .034 : .092);
      }
      for (let j = start; j < end; j++) {
        const y = grid(j), lip = broad ? .178 : .105;
        const h = broad ? .419 : .318;
        m.alloy.strut(f(-r,y,lip/2), f(r,y,lip/2), lip + .047, 4, h);
        if (broad) {
          m.chrome.strut(f(-r,y+.196,lip+.021), f(r,y+.196,lip+.021), .084, 4, .088);
          m.dark.strut(f(-r,y-.248,.047), f(r,y-.248,.047), .111, 4, .079);
        }
      }
      column += panes + 2;
    }
  }
  skin(low, 0, 6);
  skin(middle, 6, 29);
  skin(high, 29, 36);

  // Only the corners have a terrace at the second setback. The first
  // setback meets the roof of the seven-storey podium at the same level.
  slab(m.dark, low, podium - .278, podium - .013);
  slab(m.dark, middle, grid(29) - .224, grid(29) - .009);
  slab(m.alloy, high, grid(36) - .115, grid(36) + .144);
  for (const s of signs) for (const t of signs) {
    box(m.chrome, s*14.466, grid(29) + .069, t*13.647, .121, .154, .103);
    box(m.cove, s*14.466, grid(29) + .171, t*13.647, .112, .066, .092);
  }
}
