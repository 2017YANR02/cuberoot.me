import { scramble333 } from '@cuberoot/shared/timer/seeded/nxnxn';

/** Lightweight random moves for practice, not competition scrambles. */
export function practiceScramble(): string {
  return scramble333(Math.random);
}
