import type { CompetitionCubePhase } from '@cuberoot/shared/timer';

type CubeResetStage = CompetitionCubePhase['kind'] | 'idle' | 'resting';

const RESETTABLE = new Set<CubeResetStage>(['idle', 'resting', 'scrambling', 'finished']);

export function canResetCompetitionCube(stage: CubeResetStage, phaseKind?: CompetitionCubePhase['kind']) {
  return RESETTABLE.has(stage) && (phaseKind === undefined || RESETTABLE.has(phaseKind));
}
