import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth, trim } from './space-shanghai-mandarin-suite-detail';
import { bathrobe } from './space-shanghai-mandarin-river-room-entrance';

function shower(k: Studio) {
  const { m, disc, rod, ball } = k;
  trim(k, m.walnut, 4.511, .014, 8.908, 1.19, .026, 1.16);
  for (let j = 0; j < 10; j++)
    trim(k, m.shell, 4.517, .027, 8.387 + .1159 * j, 1.183, .019, .114);
  trim(k, m.silver, 4.513, .038, 9.419, .621, .008, .041);
  trim(k, m.shale, 4.513, .043, 9.419, .59, .004, .012);
  // A ceiling rain head and a second adjustable handset. The hose hangs
  // below the controls in a catenary-like loop against the back wall.
  rod(m.silver, [4.486, 2.505, 8.92], [4.486, 2.333, 8.92], .039);
  disc(m.silver, 4.486, 2.323, 8.92, .151, .021, .151, 1, 22);
  disc(m.shale, 4.486, 2.311, 8.92, .137, .008, .137, 1, 22);
  for (let i = 0; i < 17; i++) {
    const r = .028 * Math.sqrt(i + 1), a = i * 2.399;
    disc(m.silver, 4.486 + r * Math.cos(a), 2.305, 8.92 + r * Math.sin(a), .004, .004, .004, 1, 6);
  }
  for (const y of [.964, 1.673]) {
    rod(m.silver, [4.477, y, 9.51], [4.477, y, 9.419], .037);
    ball(m.silver, 4.477, y, 9.484, .046, .046, .021, 8);
  }
  rod(m.silver, [4.477, .962, 9.417], [4.477, 1.749, 9.417], .022);
  rod(m.silver, [4.463, 1.654, 9.419], [4.413, 1.67, 9.415], .029);
  rod(m.silver, [4.407, 1.59, 9.407], [4.411, 1.864, 9.342], .03);
  ball(m.silver, 4.411, 1.879, 9.341, .067, .072, .023, 11, -.461);
  ball(m.shale, 4.411, 1.865, 9.327, .06, .063, .016, 10, -.461);
  k.tube(m.silver, [[4.407, 1.6, 9.407], [4.387, 1.238, 9.428],
    [4.327, .644, 9.389], [4.36, .444, 9.38], [4.514, .431, 9.383],
    [4.617, .691, 9.381], [4.631, 1.181, 9.471]], .008, 19);
  for (const x of [4.63, 4.812]) {
    ball(m.silver, x, 1.186, 9.489, .048, .048, .023, 8);
    rod(m.silver, [x, 1.182, 9.489], [x, 1.182, 9.418], .046);
    rod(m.silver, [x, 1.189, 9.416], [x, 1.111, 9.416], .009);
  }
  for (const h of [1.088, 1.442]) {
    k.pane(4.949, h, 9.162, .296, .411, true);
    trim(k, m.silver, 5.081, h, 9.161, .042, .025, .412);
  }
  for (let j = 0; j < 3; j++) {
    const z = 9.038 + j * .117;
    disc(j === 2 ? m.satin : m.aqua, 4.994, 1.152, z, .031, .121);
    disc(m.silver, 4.994, 1.22, z, .024, .019);
  }
  rod(m.silver, [3.915, 1.917, 8.873], [4.034, 1.917, 8.873], .021);
  bathrobe(k, 4.023, 1.902, 8.873, -pi / 2);
}

function wc(k: Studio) {
  const { m, box, rod, disc } = k;
  box(m.satin, 3.224, .518, 9.297, .434, .636, .321, .067);
  box(m.satin, 3.224, .251, 9.049, .392, .479, .691, .102);
  box(m.satin, 3.224, .495, 8.951, .409, .049, .524, .023);
  disc(m.silver, 3.227, .842, 9.306, .033, .014);
  trim(k, m.satin, 3.225, 1.613, 9.478, .203, .416, .033);
  k.ball(m.aqua, 3.225, 1.571, 9.444, .111, .111, .031, 16);
  for (let i = 0; i < 3; i++) k.ring(m.olive, 3.225, 1.571, 9.412, .037 + i * .024, .003, .037 + i * .024, true, 19);
  trim(k, m.walnut, 2.768, .929, 8.936, .278, .05, 1.099);
  trim(k, m.glow, 2.796, .897, 8.956, .028, .013, .971);
  for (const s of both) rod(m.silver, [2.636, .764, 8.675 + s * .078], [2.741, .764, 8.675 + s * .078], .014);
  rod(m.silver, [2.74, .764, 8.593], [2.74, .764, 8.757], .014);
  rod(m.silk, [2.74, .764, 8.614], [2.74, .764, 8.737], .113);
  trim(k, m.silk, 2.795, .707, 8.675, .006, .123, .122);
  box(m.piano, 2.767, .987, 8.85, .161, .059, .206, .02);
  box(m.piano, 2.734, 1.034, 8.85, .049, .052, .228, .019);
  trim(k, m.grey, 2.785, .973, 9.195, .154, .015, .205);
  trim(k, m.silk, 2.785, .984, 9.195, .127, .008, .182);
}

export function wetRooms(k: Studio) {
  const { m, rod } = k;
  k.box(m.shell, 3.875, 1.247, 8.908, .084, 2.494, 1.207);
  trim(k, m.shell, 3.887, 2.382, 8.298, 2.481, .25, .098);
  trim(k, m.shell, 3.886, .012, 8.294, 2.483, .025, .096);
  // Each fluted door has been swung back into its own cubicle, leaving
  // clear paths from the dry area to both the shower and WC.
  for (const s of both) {
    const x = s < 0 ? 2.912 : 4.854;
    trim(k, m.frost, x + s * .132, 1.141, 8.298, .279, 2.228, .019);
    trim(k, m.silver, x, 1.141, 8.298, .019, 2.228, .026);
    trim(k, m.frost, x, 1.141, 8.653, .016, 2.222, .702);
    for (const y of [.361, 1.079, 1.982])
      trim(k, m.silver, x, y, 8.321, .043, .079, .065);
    for (const z of [8.45, 8.867])
      rod(m.silver, [x, 1.087, z], [x - s * .066, 1.087, z], .021);
    rod(m.silver, [x - s * .066, 1.087, 8.45], [x - s * .066, 1.087, 8.867], .019);
    if (s > 0) {
      cloth(k, m.silk, 10, 6, (u, v) => [x - .076 - .009 * Math.sin(18 * u),
        1.097 - .377 * v, 8.801 - .294 * u]);
    }
  }
  shower(k);
  wc(k);
}
