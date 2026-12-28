import { planPoint, type Face, type Plan } from './space-shanghai-block';
import type { Wing } from './space-shanghai-bund-hyatt-towers';

// Same 3.49 m pitch as the host. The elevated storey is a representative
// location within the reported range, not a surveyed room number.
export const skyStorey = 22;
export const rear = -3.60;
export const top = 3.092;
export const door = 1.91;
export const bathroom = -2.10;
export const sash = -.73;

// The 16 chords belong to the host. Only the two side returns and the
// rear of the room are inferred. Gross area to the wall axes is 79.97 m².
export function roomOutline(w: Wing, f: Face): Plan {
  return [...w.arc, ...[[-5.09,-.30],[-5.09,rear],[4.16,rear],
    [4.16,-2.28],[4.63,-2.28],[4.67,0]].map(([x,z]) => planPoint(f,x,z))];
}
