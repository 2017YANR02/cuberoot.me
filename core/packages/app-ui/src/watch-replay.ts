export { configureGSolverBudget as configureWatchReferenceBudget } from '@cuberoot/puzzle-solvers/cstimer-gsolver';
let analysisClock = () => Date.now();
export function configureWatchAnalysisClock(clock: () => number) { analysisClock = clock; }
import type { ReportAction } from '@cuberoot/timer-ui/reconstruct/report-content';
import { reportMoveHighlight } from '@cuberoot/timer-ui/reconstruct/report-notation';
import { reportPlayerAction, playbackMoveDurationTicks } from '@cuberoot/timer-ui/reconstruct/report-player';
import type { createNativeCubeScene } from '@cuberoot/timer-ui/native-cube-scene';
import { playbackTrack, playbackEndMs, playbackSeek, playbackFrame, playbackIndexAt } from '@cuberoot/timer-ui/reconstruct/playback-track';
import { createReconstructionAnalyzer, type AnalysisWorker } from '@cuberoot/timer-ui/reconstruct/analysis-core';
import { runReconstructionAnalysis } from '@cuberoot/timer-ui/reconstruct/analysis-runner';
import { emptyAnalysis } from '@cuberoot/timer-ui/reconstruct/analysis-protocol';
import { reconLineSetups } from '@cuberoot/timer-ui/recon/line-setups';
import { reconLineThumbnail, reconStickerPalette } from '@cuberoot/timer-ui/recon/diagram-mask';
import { projectReconComment, reconCommentFills, reportHasLibraryNotation, projectReconNotation, reconstructionSummary, reportSeconds } from '@cuberoot/timer-ui/reconstruct/report-presentation';
import { decodeGyroTrack, sampleGyroAt } from '@cuberoot/shared/smart-cube/gyro-track';
import { applyOrientation, mirrorForBrand, sensorBasisForBrand } from '@cuberoot/shared/smart-cube/orientation';
import { prepareReconstruction } from '@cuberoot/shared/timer/reconstruct/recon-text';
import { detectSolveMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';
import { notationQuaternion } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { watchTimerSolve, type WatchTimerRecord } from './watch-timer';

// Only the worker transport differs from the web: QuickJS runs on the native
// serial queue. Never overlap a cancelled job with the next native request.
let queue = Promise.resolve();
export const watchReconstructionAnalyzer = createReconstructionAnalyzer(() => {
  let stopped = false;
  const worker: AnalysisWorker = { onmessage: null, onerror: null, onmessageerror: null,
    terminate() { stopped = true; },
    postMessage(data) {
      queue = queue.then(async () => {
        if (stopped) return;
        await runReconstructionAnalysis(data, response => {
          if (!stopped) worker.onmessage?.({ data: response } as MessageEvent);
        }, () => stopped);
      }).catch(error => { console.error('native analysis', String(error), error?.stack); if (!stopped) worker.onerror?.({ message: String(error) } as ErrorEvent); });
    },
  };
  return worker;
});

export function exportWatchReplayCache() { return {analysis:watchReconstructionAnalyzer.exportCache()}; }
export function importWatchReplayCache(cache: ReturnType<typeof exportWatchReplayCache>) {
  watchReconstructionAnalyzer.importCache(cache.analysis);
}

export function createWatchReplay(scene: ReturnType<typeof createNativeCubeScene>, record: WatchTimerRecord, language: 'zh' | 'en' = 'en') {
  const solve = watchTimerSolve(record), raw = record.moves ?? [];
  if (!raw.length) throw new Error('No recorded replay');
  const gyro = decodeGyroTrack(record.gyro);
  const method = detectSolveMethod(solve.scramble,raw,solve.timeMs);
  const prepared = prepareReconstruction(solve, method, language);
  let analysis = emptyAnalysis(), unsubscribe = () => {};
  let posed=false, revision=0, analysisMs=0, run=0;
  let track = playbackTrack(raw, undefined, false), moves = track.moves;
  let lastTs = playbackEndMs(moves, raw);
  let index = 0, timeMs = 0, playing = false, lastNow = 0, speed = 1;
  let details: ReturnType<typeof describeReplay>;
  function seek(next: number, atMs?: number) {
    ({ index, timeMs } = playbackSeek(moves, lastTs, next, atMs));
    scene.resetOrientation(null);
    scene.replaySetup([solve.scramble, track.rebuilt ? prepared.view.rotation : '', ...moves.slice(0,index).map(m => m.m)].filter(Boolean).join(' '));
  }
  type Highlight = { row: number; start: number; end: number };
  let highlightAt: (idx: number, rawIdx: number) => Highlight | undefined = () => undefined;
  let renderedText: typeof analysis.text | undefined;
  function refresh() {
    const previous = timeMs;
    track = playbackTrack(raw, analysis.text?.lines, posed); moves = track.moves;
    lastTs = playbackEndMs(moves, raw);
    seek(previous > 0 ? playbackIndexAt(moves, previous) : 0, previous);
    if (renderedText !== analysis.text) {
      details = describeReplay();
      renderedText = analysis.text;
    }
    revision++;
  }
  function describeReplay() {
    const projection = projectReconNotation(analysis.text, method, true);
    const gestures = analysis.text?.lines.flatMap(line =>
      line.moveRanges?.map((_, index) => ({ line, index })) ?? []);
    highlightAt = (idx, rawIdx) => {
      if (!idx) return;
      const gesture = track.rebuilt ? gestures?.[idx - 1] : undefined;
      for (const [row, { line, moves, sourceIndices }] of projection.lines.entries()) {
        const range = reportMoveHighlight(line, moves, sourceIndices, rawIdx, gesture);
        if (range) return { row, start: range[0], end: range[1] };
      }
    };
    const labels = projection.lines.map(({ line }) => line.label);
    const library = reportHasLibraryNotation(analysis.text, method);
    const setups = analysis.text ? reconLineSetups(analysis.text.scramble, projection.displayText) : [];
    const summary = reconstructionSummary(raw, solve.timeMs, analysis.text, null);
    return {
      stm: Number(summary.stm), tps: Number(summary.tps),
      palette: reconStickerPalette,
      lines: projection.lines.map(({line, moves: tokens}, index) => {
        const label = line.label || line.key;
        const comment = projectReconComment(label, library ? 'cfop' : method, new Map()).map(part => ({
          text: part.text, fills: part.colors ? reconCommentFills(part.colors, labels) : [],
        }));
        const setup = setups[index + projection.inspectionOffset];
        let thumbnail;
        if (setup && line.kind !== 'inspection') {
          try { thumbnail = reconLineThumbnail(setup, label, labels); }
          catch { /* Unsupported notation should never interrupt playback. */ }
        }
        const fromMs = line.fromMs ?? (raw[line.fromIdx - 1]?.ts ?? 0);
        const toMs = line.toMs ?? raw[line.toIdx]?.ts ?? fromMs;
        return {label, comment, thumbnail, moves: tokens.join(' '), fromIdx: line.fromIdx,
          toIdx: line.toIdx, fromMs, duration: reportSeconds(Math.max(0, toMs - fromMs))};
      }),
    };
  }
  // Only request notation and case recognition. The watch has no reference-solution table.
  if (prepared.text) {
    const started = analysisClock();
    unsubscribe = watchReconstructionAnalyzer.subscribe({text: prepared.text, scoreable: false}, snapshot => {
      analysis = snapshot;
      analysisMs = analysisClock() - started;
      refresh();
    });
  } else refresh();
  return {
    dispose: () => unsubscribe(),
    analysisPending: () => analysis.status === 'pending',
    dispatch(input: Record<string, any>) {
      const now = Number(input.now) || 0; scene.advance(now);
      let action:ReportAction|undefined=input.kind==='replay-action'?input.action:undefined;
      // Lifecycle suspension is a transport event, not a separate player policy.
      if(input.kind==='replay-pause')action={type:'pause'};
      if(action){
        const result=reportPlayerAction({index,timeMs,playing,speed,posed,run},action,moves,raw,lastTs,gyro.length>0);
        const previousPosed=posed, previousIndex=index;
        ({index,timeMs,playing,speed,posed,run}=result.state);
        if(result.seek){
          if(result.jump)seek(index,timeMs);
          else for(let i=previousIndex;i<index;i++)scene.replayMove(moves[i].m,playbackMoveDurationTicks(moves,i+1,solve.timeMs,speed)!);
        }
        lastNow=now;
        if (previousPosed !== posed) refresh();
      }
      if (playing) {
        const frame = playbackFrame(moves,lastTs,timeMs+Math.max(0,now-lastNow)*speed);
        for (;index<frame.index;index++) {
          scene.replayMove(moves[index].m,playbackMoveDurationTicks(moves,index+1,solve.timeMs,speed)!);
        }
        timeMs = frame.timeMs; playing = frame.playing;
      }
      lastNow = now;
      if (posed) {
        const pose = sampleGyroAt(gyro,timeMs);
        scene.pose(gyro[0].frame === 'scramble' ? pose : applyOrientation(pose,null,{
          basis:sensorBasisForBrand(record.device?.model),mirror:mirrorForBrand(record.device?.model) }));
      } else if (!track.rebuilt) {
        scene.pose(notationQuaternion([prepared.view.rotation, ...(analysis.text?.rotations ?? []).filter(r=>r.tMs<=timeMs).map(r=>r.token)].join(' ')));
      }
      const rawIndex=index?moves[index-1].rawAfter:0;
      const frame = scene.frame(now);
      return {...frame,active:frame.active||playing||analysis.status==='pending',replay:{...details,
        highlight: highlightAt(index, rawIndex),
        posed,hasGyro:gyro.length>0,htm:details.stm,timeMs,totalMs:solve.timeMs,index,count:moves.length,rawIndex,playing,speed,
        method,analyzing:!analysis.text&&analysis.status==='pending',analysisPending:analysis.status==='pending',
        analysisError:analysis.status==='error'?'Analysis failed':'',analysisMs,revision,
      }};
    },
  };
}
