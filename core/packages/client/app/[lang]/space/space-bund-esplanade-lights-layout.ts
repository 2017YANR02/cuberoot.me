import { bundDeckY, bundWestX } from './space-bund-promenade-grade';

// The three light canopies opposite the former HSBC building. Stations
// follow the aerial view. Tie the benches to the modelled hedge and keep
// their west side clear. The roof and seat dimensions are photo estimates.
export const bundCanopySeatRadius = 1.24;
export const bundSoundCanopies = [
  [1684.5,2.68,4.27],
  [1692.7,2.49,4.07],
  [1701.1,2.83,4.42],
].map(([z,radius,top]) => ({
  x: bundWestX(z)+3.2, y: bundDeckY(z), z, radius, top,
}));
