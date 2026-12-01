// The installed apps host this computation in JavaScriptCore or QuickJS using bundled models and algorithms.
import { configureAlgFileLoader, type AlgFile } from '@cuberoot/shared/alg';
import { installOllLookup } from '@cuberoot/shared/recon/oll-lookup';
import { installZbllLabels } from '@cuberoot/shared/recon/zbll-lookup';
import { installPllLookup } from '@cuberoot/shared/recon/pll-lookup';
import { decode, decodeCube, letterbox, roiTransform, RoiTracker, type Transform, type FrameResult } from '../../../packages/client/lib/video-recon/engine/detector';
import manifest from '../../../packages/client/public/vendor/video-recon/models/detector.json';
import { pipelineFrame } from '../../../packages/client/lib/video-recon/engine/pose-fitter';
import { buildColorTimeline, centerColorsForScramble } from '../../../packages/client/lib/video-recon/engine/cube-colors';
import { measuredCubeFrame } from '../../../packages/client/lib/video-recon/engine/projected-cube';
import { observeVideoSolve, analyzeVideoSolve, videoNotationTimeline } from '../../../packages/client/lib/video-recon/solve-analysis';
import { createSearchConfig } from '../../../packages/client/lib/video-recon/pose-fitter/runtime/reconstruction-policy.mjs';
import type { FittedPose } from '../../../packages/client/lib/video-recon/engine/pose-types';
import type { MoveSearchResult } from '../../../packages/client/lib/video-recon/engine/move-search-types';

import { videoCubeProjection } from '../../../packages/client/lib/video-recon/engine/cube-projection';
import { poseIsFlagged, projectedGeometryIndex } from '../../../packages/client/lib/video-recon/engine/reconstruction-view';
import { reconInspectionOrientations, reconWasteBrackets } from '../../../packages/client/lib/recon-alg-utils';

declare function reviewPredict(pose: boolean, transform: Transform): Float32Array;
declare function reviewAlgorithm(name: string): string;
declare const reviewPresentation: undefined | ((fields: object) => void);
declare function reviewComplete(text: string, error: string): void;
const tracker = new RoiTracker();
let sourceWidth = 0, sourceHeight = 0;
const settings = { thresholds: manifest.classThresholds, presenceThreshold: manifest.presenceThreshold,
  bboxThreshold: manifest.bbox.threshold, roiPadding: manifest.tracking.roiPadding };
export function frame(width: number, height: number, tick: number) {
  sourceWidth = width; sourceHeight = height;
  if (!tracker.roi) {
    const t = letterbox(width, height, manifest.bbox.size, false);
    const cube = decodeCube(reviewPredict(false, t), manifest.bbox.outputShape, t, settings.bboxThreshold);
    if (cube) tracker.initialize(cube, width, height, settings.roiPadding);
  }
  const t = tracker.roi ? roiTransform(width, height, manifest.defaultSize, tracker.roi)
    : letterbox(width, height, manifest.defaultSize, false);
  const detections = tracker.roi ? decode(reviewPredict(true, t), manifest.variants[0].outputShape, t, manifest, settings) : [];
  tracker.observe(detections, width, height, manifest.tracking.gain, manifest.tracking.padding);
  return JSON.stringify(pipelineFrame({ transform: t, detections } as FrameResult, tick));
}
export function configuration(scramble: string, fps: number, start: number, end: number, preview = false) {
  const config = createSearchConfig({scramble, fps, video: true, originSeconds:start, startSeconds:start, endSeconds:end,
    inferScramble: !scramble, bidirectional: !!scramble, diagnostics:false});
  return JSON.stringify({config, preview, input:{frames:[], fps:config.fps, turning_start_frame:config.turning_start_frame,
    expected_center_colors:centerColorsForScramble(scramble)}});
}
export async function notation(raw: string, current: string, fps: number, start: number, end: number, language: 'zh'|'en') {
  try {
    const data: {search:MoveSearchResult; poses:FittedPose[]; error?:string} = JSON.parse(raw);
    if (data.error) throw Error(data.error);
    const {search} = data;
    if (!['solved','already_solved'].includes(search.status)) throw Error(search.inference_failure ?? search.status);
    configureAlgFileLoader(async (_, set) => JSON.parse(reviewAlgorithm(set)) as AlgFile);
    const lookup = JSON.parse(reviewAlgorithm('lookup')).lookup;
    await installOllLookup(lookup.oll);
    installPllLookup(lookup.pll);
    if (lookup.zbll) installZbllLabels(lookup.zbll);
    const scramble = search.inferred_scramble ?? current;
    const colors = buildColorTimeline(scramble, search.steps);
    const steps = new Map(search.steps.map(step => [step.frame_index,step]));
    const measured = data.poses.flatMap(fittedPose => {
      const tick = fittedPose.sourceFrame!;
      const row = measuredCubeFrame({timestamp:tick / 1000,result:{fittedPose}}, colors,
        {fps:1000,solved:true}, steps.get(tick));
      return row ? [row] : [];
    });
    const observation = observeVideoSolve(scramble, search.steps, measured, fps, start, end, 1000);
    const value = await analyzeVideoSolve(observation, undefined, language, !current);
    if (!value?.solved || !value.result.text) throw Error('unverified');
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
      reviewPresentation({ wireframes, width: sourceWidth, height: sourceHeight, timeline: videoNotationTimeline(value.result, openingMs), scramble: value.result.scramble, openingMs,
        inspectionColors: reconInspectionOrientations(value.result.text).map(row => [row.line, row.colors]),
        wasteBrackets: [...reconWasteBrackets(value.result.text, value.result.scramble)] });
    }
    reviewComplete(value.result.text, '');
  } catch (error) { reviewComplete('', error instanceof Error ? error.message : String(error)); }
}
