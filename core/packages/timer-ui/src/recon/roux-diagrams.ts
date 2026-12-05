import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/apply-token';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { stepSolvedInFrame } from '@cuberoot/shared/timer/reconstruct/steps';
import { Masking } from '@cuberoot/visualcube';
import { maskedReconFacelets } from './diagram-mask';

const stages = { FB: Masking.FB, SB: Masking.SB, CMLL: Masking.CLL, LSE: Masking.L6E, L6E: Masking.L6E } as const;
type Stage = keyof typeof stages;

function blockFrame(setup: string, step: 'fb' | 'sb') {
  const state = applyScramble(3, setup);
  for (const { value } of CUBE_ORIENTATIONS) {
    const block = applyOneToken(state, value);
    if (!stepSolvedInFrame(step, toFaceletString(block))) continue;
    // The DLF corner belongs to the first block. An M or wide turn can
    // displace the adjacent centres without changing the block's identity.
    const frame = CUBE_ORIENTATIONS.find(({ value }) => {
      const colors = orientedFaceColors(value);
      return colors.L === block.L[8] && colors.D === block.D[0] && colors.F === block.F[6];
    });
    if (frame) return applyScramble(3, frame.value);
  }
}

/** Identify the target pieces at a completed block, then show those same
 * stickers in the player's grip immediately before each annotated line. */
export function rouxLineDiagrams(lines: readonly string[], setups: readonly string[]) {
  const rows = lines.flatMap((line, index) => {
    const match = /\/\/\s*(FB|SB|CMLL|LSE|L6E)\b/i.exec(line);
    return match ? [{ index, stage: match[1].toUpperCase() as Stage }] : [];
  });
  const diagrams = new Map<number, { faceletColors: string; view: 'iso' | 'plan' }>();
  if (!rows.length) return diagrams;
  let frame;
  for (const { index, stage } of rows) {
    const buildsBlock = stage === 'FB' || stage === 'SB';
    frame = blockFrame(setups[buildsBlock ? index + 1 : index], stage === 'FB' ? 'fb' : 'sb');
    if (frame) break;
  }
  frame ??= applyScramble(3, setups[rows[0].index]);
  for (const { index, stage } of rows) {
    const setup = setups[index];
    const faceletColors = maskedReconFacelets(setup, frame, stages[stage]);
    if (!faceletColors) continue;
    // Use a top view only when all four target corners are actually on top.
    const top = stage === 'CMLL' && [0, 2, 6, 8].every(i => faceletColors[i] !== 'd');
    diagrams.set(index, { faceletColors, view: top ? 'plan' : 'iso' });
  }
  return diagrams;
}
