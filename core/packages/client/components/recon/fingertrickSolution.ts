// Input uses cleanForPlayer's token coordinates, including inspection. Only
// leading rotations are setup. Rotations during the solve remain playable.
export function fingertrickSolution(alg: string) {
  const moves = alg.trim().split(/\s+/).filter(Boolean);
  const first = moves.findIndex(move => !/^[xyz]2?'?$/i.test(move));
  const start = first < 0 ? moves.length : first;
  return { start, inspection: moves.slice(0, start).join(' '), solution: moves.slice(start).join(' ') };
}
