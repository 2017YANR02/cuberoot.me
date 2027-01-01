import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { tunnelGate } from './space-shanghai-banks31-shiliupu-tunnel-gate';
import { axis, pin, tunnel, way } from './space-shanghai-banks31-shiliupu-tunnel-kit';

function screen(k: Street, f: Face, w: number) {
  const { frame, dark, roof } = k;
  k.pavingBlock(f, roof, 0, .446, 0, w, .286);
  const n = Math.ceil(w / 2.871);
  for (let i = 0; i <= n; i++) {
    const x = w * (i / n - .5);
    box(f, frame, x, 1.233, 0, .126, 1.652, .143);
    box(f, dark, x, 2.039, 0, .174, .092, .174);
    if (!i) continue;
    for (let j = 1; j <= 9; j++) {
      const u = x - j * w / n / 10;
      dark.strut(f(u, .43), f(u, 1.957), .041, 4);
    }
  }
  for (const y of [.574, 1.867, 1.968]) box(f, frame, 0, y, 0, w, .063, .086);
}

function court(k: Street) {
  const { f, pier, hedge, roof } = k;
  k.pavingBlock(f, roof, 24.612, .518, -39.194, 4.397, 5.533);
  box(f, hedge, 24.612, .688, -39.194, 4.266, .517, 5.364);
  k.groveTree(24.612, -39.194, 8.061);
  k.tree(45.963, -56.634, 4.488, 4.159, 7.223, -.421);
  k.tree(-5.356, -54.621, 3.442, 3.584, 6.348, -.683);
  for (let i = 0; i < 6; i++) {
    const x = 28.131 + i * 2.705;
    box(f, pier, x, foot + .013, -51.716, .078, .022, 5.278);
    if (i !== 5) box(f, k.dark, x + 1.329, .259, -53.918, 1.746, .214, .155);
  }
  for (let i = 0; i < 4; i++) {
    const d = -30.17 - i * 2.627;
    box(f, pier, 46.433, foot + .011, d, 5.075, .021, .094);
    if (i !== 3) box(f, k.dark, 48.431, .278, d - 1.368, .192, .245, 1.881);
  }
  // The north landing shares the setback between the two halls with
  // a single row of planting and the painted bays farther east.
  for (const x of [14.496, 20.247]) {
    k.pavingBlock(f, roof, x, .619, -53.997, 4.968, 1.328);
    box(f, hedge, x, .935, -53.997, 4.81, .825, 1.217);
  }
}

function kerb(k: Street) {
  const { f, roof, dark, frame, pier } = k;
  // The paver jointing and curb return follow the west edge of the
  // parcel. Interrupt the curb at the gate and the west lobby steps.
  const g = shift(f, -20.313, -39.214, Math.PI / 2 + .0479);
  for (const [a, b] of [[-26.431, -14.554], [-4.39, 12.469], [16.728, 18.101]]) {
    const x = (a + b) / 2;
    k.pavingBlock(g, roof, x, foot + .034, .041, b - a, .204);
    box(g, dark, x, foot + .027, -.168, b - a, .017, .052);
    const n = Math.ceil((b - a) / 1.386);
    for (let i = 0; i < n; i++) {
      const u = a + i * (b - a) / n;
      box(g, roof, u, foot + .009, -.968, .028, .022, 1.523);
      if (i % 6 === 2) {
        box(g, dark, u, foot + .019, -.475, .699, .036, .348);
        for (let n = -4; n <= 4; n++)
          box(g, frame, u + n * .075, foot + .046, -.475, .03, .033, .352);
      }
    }
  }
  // Narrow catches and covers beside the two lobbies.
  for (const [x, d] of [[-12.731, -32.467], [44.215, -41.632], [3.912, -51.77]]) {
    k.pavingBlock(f, dark, x, foot + .026, d, .767, .559);
    box(f, roof, x, foot + .028, d, .679, .039, .479);
    for (const s of [-1, 1])
      box(f, pier, x + s * .205, foot + .043, d, .043, .029, .289);
  }
}

function frontGarden(k: Street) {
  const { f, hedge, roof } = k;
  k.island([[-17.434, -83.564], [48.641, -88.824], [53.828, -1.154], [53.753, 1.114],
    [39.84, .701], [0, -.193], [-7.161, -1.604], [-14.226, -4.101], [-19.618, -7.15],
    [-21.406, -20.942], [-19.645, -57.632]]);
  for (const [u, d, w, depth, h] of [[-6.227, -80.251, 4.465, 3.328, 7.252], [-10.622, -67.101, 5.385, 4.391, 7.132],
    [-10.832, -58.676, 4.278, 5.211, 6.514], [2.131, -81.296, 3.973, 4.731, 6.229],
    [25.825, -83.538, 3.621, 4.028, 5.821], [44.758, -80.279, 3.341, 4.611, 6.437],
    [48.717, -15.09, 3.101, 3.111, 6.432], [48.433, -5.395, 4.121, 4.438, 7.672],
    [-17.111, -15.112, 4.497, 4.736, 7.925], [-15.102, -8.829, 3.412, 3.212, 6.163]]) {
    k.tree(u, d, w, depth, h, .083 * Math.sin(u));
  }
  const north = shift(f, 15.536, -85.749, Math.atan2(5.257, -66.044));
  for (let i = -16; i <= 16; i++) {
    box(north, roof, 1.953 * i, foot + .008, -2.709, .028, .021, 4.541);
    if (i % 5 === 0) box(north, k.dark, 1.953 * i, foot + .016, -.94, .674, .035, .419);
  }
  const west = shift(f, -17.114, -68.551, Math.PI / 2);
  screen(k, west, 30.439);
  screen(k, shift(f, -18.342, -32.657, 1.65), 9.88);
  k.pavingBlock(west, roof, .194, .448, -1.624, 23.644, 2.301);
  box(west, hedge, .194, .797, -1.624, 23.435, .885, 2.21);
  k.lamp(-16.698, -55.041, Math.PI / 2);
  k.lamp(-18.864, -23.111, Math.PI / 2);
  k.lamp(49.54, -25.073, .746, 4.186);
  k.lamp(18.613, -44.239, -.647, 4.142);
}

export const tunnelYard = street(tunnel, 'shiliupuTunnelYard', [way], pin, k => {
  frontGarden(k);
  kerb(k);
  court(k);
  tunnelGate(k);
}, axis);
