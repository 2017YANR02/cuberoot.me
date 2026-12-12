import type { NxnPlayItem } from './nxnPlayItems';

export function upperFrontRelayPhases(order: number, items: readonly NxnPlayItem[]) {
  // A left U′ hook can stay unloaded through the three right-hand moves
  // until the left index is needed on U6 for F′. Written marks take priority.
  const grip = items[0];
  const relayTurns = ["R'", "U'", "R'", 'F', 'R', "F'"];
  const matches = order === 3 && grip?.kind === 'grip' && grip.side === 'R' && grip.grip === 'up'
    && relayTurns.every((value, i) => {
      const it = items[i + 1];
      return it?.kind === 'move' && it.action.value === value && !it.pin && !it.push
        && it.ftn === undefined && !it.annotation?.finger && !it.annotation?.contact;
    });
  return matches ? ['unload', 'hold', 'hold', 'prepare'] as const : undefined;
}
