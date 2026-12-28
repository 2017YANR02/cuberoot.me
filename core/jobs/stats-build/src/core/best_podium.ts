export interface PodiumFinisher {
  pid: string;
  pos: number;
  value: number;
}

/** The ranking compares three seats, even when more than three people medalled.
 * Official positions can skip a number. Equal values still count once per person.
 * The ID stabilizes the last seat when the input order varies. */
export function bestPodium(finishers: readonly PodiumFinisher[]) {
  if (finishers.length < 3) return null;
  const [first, second, third] = [...finishers].sort((a, b) =>
    a.pos - b.pos || a.value - b.value || a.pid.localeCompare(b.pid));
  return {
    first, second, third,
    sumValue: first.value + second.value + third.value,
    tie: finishers.length > 3 || first.pos === second.pos || second.pos === third.pos,
  };
}
