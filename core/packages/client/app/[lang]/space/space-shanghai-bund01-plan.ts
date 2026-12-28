import type { Plan } from './space-shanghai-block';
import { type Gallery } from './space-shanghai-bund01-studio';

// Centres traced from the 2026 visitor circulation plan, registered to the
// existing chamfer and porticos. The inner southern row has wider bays.
export const levelTwoPiers: Plan = [
  [32.36,5.59], [36.02,5.59], [32.36,11.01], [36.02,11.01],
  [28.71,16.42], [32.36,16.42], [36.02,16.42],
  [28.71,21.91], [32.36,21.91], [36.02,21.91],
  [28.71,27.31], [32.36,27.31], [36.02,27.31],
  [3.49,11.32], [7.03,11.32], [10.53,11.32],
  [3.49,15.82], [7.03,15.82], [10.53,15.82],
  [3.49,20.37], [7.03,20.37],
  [3.49,24.97], [7.03,24.97],
  [5.32,29.55], [10.55,29.55], [15.79,29.55], [21.04,29.55], [26.26,29.55], [35.99,29.55],
  [5.32,33.21], [10.55,33.21], [15.79,33.21], [21.04,33.21], [26.26,33.21], [31.81,33.21], [35.99,33.21],
  [5.32,36.86], [10.55,36.86], [15.79,36.86], [21.04,36.86], [26.26,36.86], [31.81,36.86], [35.99,36.86],
];

export function plasterPiers(k: Gallery) {
  const { box, m, height } = k;
  for (const [x, z] of k.columns) {
    const w = z < 26 && x < 12 ? .436 : .505;
    box(m.white, x, height / 2, z, w, height + .012, w);
    box(m.trim, x, .031, z, w + .018, .071, w + .018);
    box(m.shadow, x, height - .012, z, w + .019, .031, w + .019);
  }
}
