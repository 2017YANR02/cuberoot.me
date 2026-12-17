import type { HardwareMold } from './hardwareMold';
import { ball, mfgCore } from './mfgCore';
import { center, mfgCenter, poseMfgCenter } from './mfgCenter';
import { diagonal, edgeAxis, foot, mfgCorner, mfgEdge, mfgPad } from './mfgFeet';

// G3 product sheet, plates 9–12 and 22. Colour identifies the installed
// modules. Frosted and UV editions of the same core use the same parts.
function mold(compact: boolean): HardwareMold {
  const rods = compact ? [0x139348, 0xf5df36, 0x174fcf] : [0x96db3b, 0xe6e6e3, 0x12afe4];
  return {
    palette: {
      [ball.clear]: [0xe6edf2, 'clear'],
      [ball.lip]: [0xc4ced6, 'clear'],
      [ball.key]: [0xd2dce1, 'clear'],
      [ball.pole]: [0xdfded7, 'metal'],
      [ball.rim]: [0xa1a4a2, 'metal'],
      [center.gear]: [compact ? 0x50c9ad : 0x43c8d9, 'plastic'],
      [center.numerals]: [compact ? 0x137362 : 0x136084, 'ink'],
      [center.cup]: [0xfffdf4, 'plastic'],
      [center.lower]: [0xd9d8d6, 'metal'],
      [center.upper]: [0xd9d8d6, 'metal'],
      [center.lock]: [0xf5f1e7, 'plastic'],
      [center.bore]: [0x342e29, 'metal'],
      [center.pointer]: [0x8a7964, 'plastic'],
      [center.window]: [0x77858a, 'plastic'],
      [foot.corner]: [rods[1], 'clear'],
      [foot.edge]: [rods[1], 'clear'],
      [foot.cornerPole]: [0xe6e6df, 'metal'],
      [foot.edgePole]: [0xe6e6df, 'metal'],
      [foot.side]: [0xe0ded4, 'plastic'],
      [foot.socket]: [0xc0bfb5, 'plastic'],
      [foot.padLine]: [0xdde0e1, 'plastic'],
    },
    paints: ({ magnet, edgeMagnet }) => ({
      [foot.corner]: rods[magnet - 1], [foot.edge]: rods[(edgeMagnet ?? 2) - 1],
    }),
    core: m => mfgCore(m, compact),
    center: m => mfgCenter(m, compact),
    cornerFoot: m => mfgCorner(m, compact),
    edgeFoot: mfgEdge,
    edgeRelief: 22.08,
    pad: mfgPad,
    pose(kind, { travel, tension }, spread, gap, move) {
      if (kind === 'center') return poseMfgCenter(travel, tension, spread, gap, move);
      if (kind !== 'corner' && kind !== 'edge') return;
      // Manual steps 7 and 8: unlock against the inward-facing tip before
      // drawing the shaft out of the bell. Do not pull off the bearing.
      const corner = kind === 'corner';
      const angle = Math.min(1, spread / .2) * Math.PI / (corner ? 3 : 2);
      const lift = Math.max(0, (spread - .2) / .8) * (corner ? -12.3 : -7.35);
      const axis = corner ? diagonal : edgeAxis;
      move(corner ? foot.corner : foot.edge, lift, angle, axis);
      move(corner ? foot.cornerPole : foot.edgePole, lift, angle, axis);
    },
  };
}

export const mfgLarge = mold(false);
export const mfgCompact = mold(true);
