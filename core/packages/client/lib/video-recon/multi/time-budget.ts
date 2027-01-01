/** One solve, including decoding, tracking, retries and final verification. */
export function reviewTimeLimitMs(order: number): number {
  switch (order) {
    case 4: return 120_000;
    case 5: return 240_000;
    case 6: return 360_000;
    case 7: return 480_000;
    default: throw new RangeError('Expected a cube order from 4 to 7');
  }
}
