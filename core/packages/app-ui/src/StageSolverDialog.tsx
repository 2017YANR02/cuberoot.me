import ScrambleStatistics, { type ScrambleStatisticsProps } from '@cuberoot/timer-ui/ScrambleStatistics';
import { loadMobileWcaCompetitionScrambles } from './data/wca-source-adapter';
import TimerSolverPanel, { SolverTargetContext, type TimerSolverPanelProps } from '@cuberoot/timer-ui/TimerSolverPanel';
import { configureStageSolverTables } from '@cuberoot/timer-ui/stage-solver/rust-cross-tables';

// Executable workers/WASM are local; only versioned table data is remote.
configureStageSolverTables('https://static.cuberoot.me/tools/solver/rust-cross/tables');

/** Installed hosts supply overlay/Back state; the full responsive surface is shared. */
async function loadOfficial(competitionId: string) {
  const rows = await loadMobileWcaCompetitionScrambles(competitionId);
  return rows?.map(row => ({ scramble: row.scramble, optimal_scramble: row.optimalScramble })) ?? null;
}

export default function StageSolverDialog({ official, renderLink, linked, ...props }: TimerSolverPanelProps & {
  renderLink: ScrambleStatisticsProps['renderLink'];
  official?: { competitionId: string; eventId: string } | null;
  linked?: URLSearchParams;
  onPrevScramble?(): void; onNextScramble?(): void;
}) {
  if (linked) {
    const stage = linked.get('stage');
    const optimal = linked.get('optimal') ?? undefined;
    const target = stage ? { stage, optimal, subset: linked.get('subset') ?? undefined, bottom: linked.get('bottom') ?? undefined } : null;
    return <SolverTargetContext.Provider value={target}>
      <TimerSolverPanel {...props} suppressRail renderStudyLink={renderLink} solutionsFooter={
        <ScrambleStatistics panel compId={linked.get('compId')} event="333" language={props.language}
          scramble={linked.get('statisticsScramble') || props.scramble} solutionScramble={props.scramble}
          optimalScramble={optimal} loadOfficial={loadOfficial} renderLink={renderLink} />} />
    </SolverTargetContext.Provider>;
  }
  return <TimerSolverPanel {...props} renderStudyLink={renderLink} solutionsFooter={official && <ScrambleStatistics panel compId={official.competitionId}
    event={official.eventId} scramble={props.scramble} language={props.language} loadOfficial={loadOfficial} renderLink={renderLink} />} />;
}
