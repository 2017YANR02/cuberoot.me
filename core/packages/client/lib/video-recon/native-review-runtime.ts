// The installed apps host this computation in JavaScriptCore or QuickJS using bundled models and algorithms.
import { configureAlgFileLoader, type AlgFile } from '@cuberoot/shared/alg';
import { installOllLookup } from '@cuberoot/shared/recon/oll-lookup';
import { installZbllLabels } from '@cuberoot/shared/recon/zbll-lookup';
import { installPllLookup } from '@cuberoot/shared/recon/pll-lookup';
import { decode, decodeCube, letterbox, roiTransform, RoiTracker, type Transform, type FrameResult } from '@/lib/video-recon/engine/detector';
import manifest from '@/public/vendor/video-recon/models/detector.json';
import { pipelineFrame } from '@/lib/video-recon/engine/pose-fitter';
import { buildColorTimeline, centerColorsForScramble } from '@/lib/video-recon/engine/cube-colors';
import { packCubeReplay } from './pack-replay';
import { openingGripView } from '@/lib/video-recon/engine/cube-orientation';
import { buildCubeReplayTimelines } from '@/lib/video-recon/engine/projected-cube';
import { observeVideoSolve, analyzeVideoSolve, videoNotationTimeline, videoGripOptions } from '@/lib/video-recon/solve-analysis';
import { createSearchConfig } from '@/lib/video-recon/pose-fitter/runtime/reconstruction-policy.mjs';
import type { FittedPose } from '@/lib/video-recon/engine/pose-types';
import { reviewDiagnostic as buildReviewDiagnostic } from './engine/review-diagnostic';
import type { MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';

import { videoCubeProjection } from '@/lib/video-recon/engine/cube-projection';
import { poseIsFlagged, projectedGeometryIndex } from '@/lib/video-recon/engine/reconstruction-view';
import { buildCaptionHeader } from '@/lib/recon-stats';
import { encodeUrlAlg } from '@/lib/cubedb-url';
import { reconInspectionOrientations, reconWasteBrackets } from '@/lib/recon-alg-utils';

declare function reviewPredict(pose: boolean, transform: Transform): Float32Array;
declare const reviewCandidates: undefined | ((pose: boolean, transform: Transform, threshold: number) => Float32Array);
declare function reviewAlgorithm(name: string): string;
declare const reviewPresentation: undefined | ((fields: object) => void);
declare const reviewNotationStage: undefined | ((stage: string) => void);
const mark = (stage: string) => { if (typeof reviewNotationStage === 'function') reviewNotationStage(stage); };
declare const reviewDiagnostic: undefined | ((stage: string, reason: string, tick: number) => void);
function diagnostic(stage: string, reason: string, tick = -1) {
  if (typeof reviewDiagnostic === 'function') reviewDiagnostic(stage, reason, tick);
}
declare function reviewComplete(text: string, error: string): void;
const tracker = new RoiTracker();
let captureTracking = false;
let sourceWidth = 0, sourceHeight = 0;
const settings = { thresholds: manifest.classThresholds, presenceThreshold: manifest.presenceThreshold,
  bboxThreshold: manifest.bbox.threshold, roiPadding: manifest.tracking.roiPadding };
export const centerKey = (scramble: string) => JSON.stringify(centerColorsForScramble(scramble));
export function setSourceSize(width: number, height: number) { sourceWidth = width; sourceHeight = height; }
const minimumPoseScore = Math.min(...settings.thresholds);
function prediction(pose: boolean, transform: Transform) {
  const shape = pose ? manifest.variants[0].outputShape : manifest.bbox.outputShape;
  if (typeof reviewCandidates !== 'function') return { data: reviewPredict(pose, transform), shape };
  const data = reviewCandidates(pose, transform, pose ? minimumPoseScore : settings.bboxThreshold);
  return { data, shape: [1, shape[1], data.length / shape[1]] };
}
export function frame(width: number, height: number, tick: number) {
  sourceWidth = width; sourceHeight = height;
  if (!tracker.roi) {
    const t = letterbox(width, height, manifest.bbox.size, false);
    const {data, shape} = prediction(false, t);
    const cube = decodeCube(data, shape, t, settings.bboxThreshold);
    if (cube) tracker.initialize(cube, width, height, settings.roiPadding);
  }
  const t = tracker.roi ? roiTransform(width, height, manifest.defaultSize, tracker.roi)
    : letterbox(width, height, manifest.defaultSize, false);
  const output = tracker.roi && prediction(true, t);
  const detections = output ? decode(output.data, output.shape, t, manifest, settings) : [];
  tracker.observe(detections, width, height, manifest.tracking.gain, manifest.tracking.padding);
  const observations = pipelineFrame({ transform: t, detections } as FrameResult, tick);
  return JSON.stringify(captureTracking ? { ...observations, tracking: tracker.state } : observations);
}
// A repair window may begin mid-turn with more than one cube in view.
export function restoreTracking(observations: string) {
  tracker.restore(JSON.parse(observations).tracking);
}
export function configuration(scramble: string, fps: number, start: number, end: number, preview = false, cachedNeighbors = false) {
  captureTracking = !preview;
  const config = createSearchConfig({scramble, fps, video: true, originSeconds:start, startSeconds:start, endSeconds:end,
    inferScramble: !scramble, bidirectional: !!scramble, diagnostics:false});
  return JSON.stringify({config, preview, cached_neighbors: cachedNeighbors, input:{frames:[], fps:config.fps, turning_start_frame:config.turning_start_frame,
    expected_center_colors:centerColorsForScramble(scramble)}});
}
// QuickJS and JavaScriptCore do not provide the browser URLSearchParams API.
export function nativeEditorQuery(event: '333' | '333oh', method: string, inferred: boolean, scramble: string, text: string) {
  const displayMethod = method === 'roux' ? 'Roux' : method.toUpperCase();
  return 'event=' + (event === '333oh' ? 'oh' : '3x3') + '&method=' + encodeURIComponent(displayMethod)
    + (inferred ? '&generic=' : '&scramble=') + encodeURIComponent(encodeUrlAlg(scramble))
    + '&alg=' + encodeURIComponent(encodeUrlAlg(text));
}
export async function notation(raw: string, current: string, fps: number, start: number, end: number, language: 'zh'|'en',
  event: '333' | '333oh' = '333') {
  let stage = 'decode_result';
  let search: MoveSearchResult | undefined;
  let missingTick: number | undefined;
  let memory: { prepared: number; verifying: boolean; budget_mib: number } | undefined;
  try {
    const data: {search:MoveSearchResult; poses:FittedPose[]; error?:string; search_memory?:typeof memory; missing_tick?:number; location?:'first'|'last'|'interior'} = JSON.parse(raw);
    if (data.error) {
      search = data.search ?? undefined;
      if (data.error === 'review_memory_budget') memory = data.search_memory;
      missingTick = data.missing_tick;
      stage = data.missing_tick !== undefined ? 'cache_merge' : 'native';
      if (data.missing_tick !== undefined) diagnostic(stage, 'missing_pose_' + data.location, data.missing_tick);
      throw Error(data.error);
    }
    search = data.search;
    stage = 'move_search';
    if (search.bidirectional_fallback || search.inference_failure === 'no_solved_end') diagnostic('end_anchor', 'missing');
    if (!['solved','already_solved'].includes(search.status)) {
      if (search.inference_failure) diagnostic(stage, search.inference_failure);
      diagnostic(stage, search.status);
      throw Error(search.inference_failure ?? search.status);
    }
    diagnostic(stage, search.status);
    stage = 'notation_setup';
    mark('parse');
    configureAlgFileLoader(async (_, set) => JSON.parse(reviewAlgorithm(set)) as AlgFile);
    const lookup = JSON.parse(reviewAlgorithm('lookup')).lookup;
    await installOllLookup(lookup.oll);
    installPllLookup(lookup.pll);
    if (lookup.zbll) installZbllLabels(lookup.zbll);
    mark('lookup');
    const scramble = search.inferred_scramble ?? current;
    stage = 'replay';
    const colors = buildColorTimeline(scramble, search.steps);
    const steps = new Map(search.steps.map(step => [step.frame_index,step]));
    const { measured, projected } = buildCubeReplayTimelines(data.poses.map(fittedPose => ({
      timestamp: fittedPose.sourceFrame! / 1000, result: { fittedPose } as FrameResult,
    })), colors, {fps: 1000, solved: true, steps: search.steps});
    mark('replay');
    const observation = observeVideoSolve(scramble, search.steps, measured, fps, start, end, 1000);
    mark('observe');
    stage = 'verify_moves';
    const value = await analyzeVideoSolve(observation, undefined, language, !current, solved => {
      diagnostic('verify_moves', solved ? 'solved' : 'unsolved');
      stage = 'notation_text';
    }, () => diagnostic('notation_text', 'retry_verified_moves'));
    mark('formula');
    if (value && !value.solved) {
      // The replay outcome was already recorded before formatting started.
      stage = 'verify_moves';
      throw Error('unverified');
    }
    if (!value?.result.text) throw Error('unverified');
    stage = 'presentation';
    if (typeof reviewPresentation === 'function') {
      const openingMs = Math.round(((observation.opening?.timestamp ?? start) - start) * 1000);
      const flagged = new Set(search.flagged_frames?.map(row => row.frame));
      const wireframes = data.poses.flatMap(pose => {
        const tick = pose.sourceFrame!;
        const step = steps.get(tick);
        if (!pose.pose || poseIsFlagged(pose, step?.pose_flagged || flagged.has(tick))) return [];
        const fit = pose.bank[projectedGeometryIndex(pose, step?.geometry_option_index)];
        if (!fit) return [];
        const polygons = videoCubeProjection(fit, sourceWidth, sourceHeight).map(face =>
          face.points.map(([x, y]) => [Math.round(x), Math.round(y)]));
        return [{ timestamp: tick / 1000, polygons }];
      });
      mark('wireframes');
      const editorQuery = nativeEditorQuery(event, value.method, !!search.inferred_scramble, value.result.scramble, value.result.text);
      const { centers, opening, ...observed } = observation;
      const options = videoGripOptions(centers);
      const views = Object.fromEntries(opening ? options.map(({grip}) =>
        [grip.rotation, openingGripView(opening.pose.rotation, grip.rotation)]) : []);
      mark('presentation rows');
      const diagnostic = buildReviewDiagnostic({ searchResult: search, searchError: '', sourceFps: fps,
        initialScramble: current, solveStart: start, solveEnd: end, videoSize: { width: sourceWidth, height: sourceHeight } });
      reviewPresentation({ diagnostic, cubeReplay: packCubeReplay(projected, 1000, 0, views), notation: { analysis: value, observation: { ...observed, opening: !!opening || undefined },
        options, inferred: !current }, rawScramble: scramble, rawMoves: observation.moves, editorQuery,
        captionHeader: buildCaptionHeader(value.result.text, value.result.seconds, event === '333oh' ? 'oh' : '3x3'), wireframes, width: sourceWidth, height: sourceHeight, timeline: videoNotationTimeline(value.result, openingMs), scramble: value.result.scramble, openingMs,
        inspectionColors: reconInspectionOrientations(value.result.text).map(row => [row.line, row.colors]),
        wasteBrackets: [...reconWasteBrackets(value.result.text, value.result.scramble)] });
    }
    mark('bridge');
    reviewComplete(value.result.text, '');
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    if (stage !== 'move_search' && stage !== 'cache_merge') {
      diagnostic(stage, stage === 'native' && ['review_memory_budget', 'review_search_limit'].includes(reason)
        ? reason : 'failed');
    }
    // Send only the same allowlisted diagnostic as the web player. Never bridge raw poses or errors as UI text.
    if (typeof reviewPresentation === 'function') {
      const report = buildReviewDiagnostic({ searchResult: search, searchError: '', sourceFps: fps,
        initialScramble: current, solveStart: start, solveEnd: end, videoSize: { width: sourceWidth, height: sourceHeight } });
      const outcome = stage === 'move_search' ? report.outcome
        : reason === 'review_memory_budget' ? 'memory_limit'
        : reason === 'review_search_limit' ? 'timeout' : stage;
      // Display-only moves are stripped by the local export action.
      reviewPresentation({ diagnostic: { ...report, outcome, partial: search?.partial_review, missingTick, prepared: memory?.prepared ?? report.prepared,
        searchBudgetMiB: memory?.budget_mib, verifyingMoves: memory?.verifying } });
    }
    reviewComplete('', reason);
  }
}
