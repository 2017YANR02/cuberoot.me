import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Finishes = Record<'sand' | 'shade' | 'zinc', Members>;

// The apartment shader shares the lamp and curtain across five UV
// cells. A narrower window must stay inside its own room's interval.
export const panesPerStack = 5;
export function huabinPaneStart(base: number, count: number) {
  return base+Math.floor((panesPerStack-count)/2);
}

// Return the ends of a projecting sill or apron all the way into the
// wall. These are visible at eye height when passing along the facade.
export function huabinReturns(m: Members, f: Face, l: number, r: number, lo: number, hi: number, d: number) {
  m.quad(f(l,lo), f(l,lo,d), f(l,hi,d), f(l,hi));
  m.quad(f(r,lo,d), f(r,lo), f(r,hi), f(r,hi,d));
}

// Both ends are buried in other solids, such as the stair and canopy
// or the deck and the bottom of the water tank.
export function huabinPier(m: Members, f: Face, l: number, r: number, lo: number, hi: number, d: number) {
  sheet(m,f,lo,hi,l,r,d);
  huabinReturns(m,f,l,r,lo,hi,d);
  m.quad(f(r,lo),f(l,lo),f(l,hi),f(r,hi));
}

// Five exposed faces. The rear coincides with the building wall.
export function huabinProjection(f: Face, edge: Members, cap: Members, soffit: Members,
  l: number, r: number, lo: number, hi: number, d: number) {
  cap.quad(f(l,hi,d), f(r,hi,d), f(r,hi), f(l,hi));
  soffit.quad(f(l,lo), f(r,lo), f(r,lo,d), f(l,lo,d));
  sheet(edge,f,lo,hi,l,r,d);
  huabinReturns(edge,f,l,r,lo,hi,d);
}

// A walking camera sees the two jambs from opposite sides. Turn the
// projecting surround back to the glass on the inside and down to the
// brick on the outside. Reuse the sill already under the larger windows.
export function huabinWindowFrame(m: Finishes, f: Face, left: number, right: number,
  sill: number, head: number, depth: number, slit: boolean) {
  const outer = -.004, nose = depth + .092, inner = depth - .006;
  const l = left + .019, r = right - .019, h = head - .019;
  const a = left - .075, b = right + .075;
  const low = slit ? sill - .086 : sill, high = head + .087;
  const lintel = slit ? m.sand : m.zinc;
  lintel.quad(f(a,low,outer), f(l,sill,nose), f(l,h,nose), f(a,high,outer));
  lintel.quad(f(r,sill,nose), f(b,low,outer), f(b,high,outer), f(r,h,nose));
  lintel.quad(f(l,h,nose), f(r,h,nose), f(b,high,outer), f(a,high,outer));
  m.shade.quad(f(l,sill,nose), f(l,sill,inner), f(l,h,inner), f(l,h,nose));
  m.shade.quad(f(r,sill,inner), f(r,sill,nose), f(r,h,nose), f(r,h,inner));
  m.shade.quad(f(l,h,inner), f(r,h,inner), f(r,h,nose), f(l,h,nose));
  if (slit) {
    lintel.quad(f(a,low,outer), f(b,low,outer), f(r,sill,nose), f(l,sill,nose));
    m.zinc.quad(f(l,sill,nose), f(r,sill,nose), f(r,sill,inner), f(l,sill,inner));
    sheet(m.zinc,f,h-.354,h-.307,l,r,depth+.017);
  }
}
