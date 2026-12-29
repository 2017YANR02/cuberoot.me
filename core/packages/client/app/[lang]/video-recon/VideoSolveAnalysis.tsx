import { SendToFilm } from '../frame-count/film/handoff';
import MoreToggle from '@/components/MoreToggle';
import { movieTrack } from '@/lib/video-tools/movie-layout';
import SettingsDialog from '@/components/SettingsDialog';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { isIdentityVideoTransform, type VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import { VideoShareButton, type VideoShareTransport } from '@cuberoot/timer-ui/video/share';
import { packCubeReplay } from '@/lib/video-recon/pack-replay';
import { directApiUrl } from '@/lib/api-base';
import { getSessionToken } from '@/lib/auth-store';
import { sessionFetch } from '@/lib/session-fetch';
import { lazy, Suspense, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlgorithmInputRow, type SimAlgHighlightSpan } from '@/components/AlgorithmInputRow';
import { ReviewCrossControl, ReviewOpeningControl, ReviewEditorLink } from '@cuberoot/timer-ui/video/notation-controls';
import { editTimeline } from '@cuberoot/timer-ui/video/solve-notation';
import AppLink from '@/components/AppLink';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import SolutionView from '@/components/SolutionView';
import { ReconNotationBlock } from '@/components/ReconNotationBlock';
import { ReconNotationToolbar, ReconSourceText, ReconStageSolver, type NotationView } from '@/components/recon/ReconNotationToolbar';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { buildCaptionHeader, computeStm } from '@/lib/recon-stats';
import { wcaToReconEvent } from '@/lib/wca-events';
import type { VideoEvent } from '@/lib/video-recon/multi/types';
import { encodeUrlAlg } from '@/lib/cubedb-url';
import { buildReconSubmitQuery } from '@/lib/sim-recon-link';
import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { orientedFaceColors } from '@cuberoot/shared/timer';
import { formatReconLine } from '@cuberoot/shared/timer/reconstruct/recon-text';
import type { Quaternion } from '@/lib/video-recon/engine/cube-motion';
import { openingGripView } from '@/lib/video-recon/engine/cube-orientation';
import type { MoveStep } from '@/lib/video-recon/engine/move-search-types';
import type { MeasuredCubeFrame } from '@/lib/video-recon/engine/projected-cube';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import {
  singleLayerCross, analyzeVideoSolve, compactVideoScramble, observeVideoSolve, playerGrip, videoGripOptions, videoNotationRanges, videoNotationTimeline, type VideoSolveObservation,
} from '@/lib/video-recon/solve-analysis';

import { stageCues } from '@/lib/video-recon/stage-cues';
import { measuredGestureTimes } from '@/lib/video-recon/gesture-times';
import { findTokenPositions } from '@/lib/recon-alg-utils';
import { editedCaptionCues, type CaptionCue } from '@/lib/video-tools/recon-captions';

function executionText(text: string) {
  return findTokenPositions(text).map(token => token.text).join(' ');
}

const CaptionEditor = lazy(() => import('./ReconCaptionDialog'));

export interface VerifiedVideoDraft {
  cues?: CaptionCue[];
  solution: string;
  inferredScramble?: string;
  captured?: ReturnType<typeof packCubeReplay>;
}

export type VerifiedNotation = Pick<ReviewResult, 'text' | 'scramble' | 'timeline' | 'openingMs' | 'rawMoves'>;

export interface VideoSolveAnalysisProps {
  reviewEvent?: Extract<VideoEvent, `333${string}`>;
  scramble: string;
  steps: readonly MoveStep[];
  measured: readonly MeasuredCubeFrame[];
  fps: number;
  clockFps?: number;
  start: number;
  end: number;
  position: number;
  onSeek: (timestamp: number) => void;
  onOpeningView?: (view: Quaternion) => void;
  creation?: { file: File; thumbnails?: string[]; crop?: SourceCrop; transform?: VideoImageTransform; pause(): void };
  shareMovie?: { transform?: VideoImageTransform; wireframes?(): import('@cuberoot/shared/timer/video-share').SharedWireframe[] | undefined; file: File; origin: number; frames: readonly import('@/lib/video-recon/engine/projected-cube').ProjectedCubeFrame[] };
  shareHost?: { transport: VideoShareTransport; upload(url: string, token: string, file: File): Promise<number> };
  onReviewComplete?: (review: ReviewResult, id: string, start: number) => void;
  onAnalysisResolved?: (verified: boolean, inferredScramble?: string, notation?: VerifiedNotation) => void;
  inferredScramble?: boolean;
  draftTarget?: {
    openEditor?: boolean;
    scramble: string;
    onPreview?: (draft?: VerifiedVideoDraft) => void;
    onReady?: (draft?: VerifiedVideoDraft) => void;
    onApply?: (draft: VerifiedVideoDraft) => void;
  };
}

type CrossMode = 'original' | 'rewrite' | 'single';
type Analysis = Awaited<ReturnType<typeof analyzeVideoSolve>>;

type MoveTimeline = ReturnType<typeof videoNotationTimeline>;

export function VideoSolveAnalysis({ reviewEvent = '333', scramble, steps, measured, fps, clockFps, start, end, position, onSeek, onOpeningView, onAnalysisResolved, onReviewComplete, draftTarget, inferredScramble,
  sourceAlgorithm, fallbackNotation, solutionOnly, shareMovie, shareHost, creation,
}: VideoSolveAnalysisProps & { solutionOnly?: boolean; sourceAlgorithm?: string; fallbackNotation?: ReactNode }) {
  const t = useT();
  const language = useLang();
  const reconEvent = wcaToReconEvent(reviewEvent);
  const segmentOnly = reviewEvent === '333fm' || reviewEvent === '333mbf';
  const executionOnly = segmentOnly || reviewEvent === '333bf';
  const observation = useMemo(() => observeVideoSolve(scramble, steps, measured, fps, start, end, clockFps),
    [scramble, steps, measured, fps, start, end, clockFps]);
  const [openingSelection, setOpeningSelection] = useState<{ observation: VideoSolveObservation; rotation: string }>();
  const selection = openingSelection?.observation === observation ? openingSelection.rotation : undefined;
  const [analysis, setAnalysis] = useState<{
    observation: VideoSolveObservation; executionOnly: boolean; grip?: string; language: typeof language; value?: Analysis;
    draftScramble?: string; draft?: VerifiedVideoDraft; inferred?: boolean; verifiedInferredScramble?: string;
  }>();
  const imageRef = useRef<HTMLDivElement>(null);
  const [selectedView, setSelectedView] = useState<{ observation: VideoSolveObservation; view: NotationView }>();
  const [crossChoice, setCrossChoice] = useState<{ analysis: NonNullable<Analysis>; mode: CrossMode }>();
  const notationView = selectedView?.observation === observation ? selectedView.view : 'recon';
  const canCreate = !!creation;
  const [creating, setCreating] = useState<{ draft: VerifiedVideoDraft; track: ReturnType<typeof movieTrack> }>();
  const draftScramble = draftTarget?.scramble ?? (canCreate || reviewEvent !== '333' ? (inferredScramble ? '' : scramble) : undefined);
  const current = analysis?.observation === observation && analysis.executionOnly === executionOnly && analysis.grip === selection && analysis.language === language
    && analysis.draftScramble === draftScramble && analysis.inferred === inferredScramble
    ? analysis : undefined;

  useEffect(() => {
    let active = true;
    void analyzeVideoSolve(observation, selection, language, inferredScramble).then(async value => {
      let draft: VerifiedVideoDraft | undefined;
      let verifiedInferredScramble: string | undefined;
      const solution = value?.result.text;
      // analyzeVideoSolve replays raw turns and checks every published stage against them.
      // Verify that exact stage notation against the original state before deriving any replacement scramble.
      const original = inferredScramble ? value?.result.scramble : draftScramble;
      if (active && value?.solved && solution?.trim() && original) {
        const completion = await checkReconCompletion({ event: '3x3', scramble: original, solution });
        if (completion.status === 'solved' && active) {
          if (inferredScramble) {
            verifiedInferredScramble = original;
            if (!solutionOnly || draftScramble !== undefined) {
              try {
                verifiedInferredScramble = await compactVideoScramble(original);
              } catch { /* The recognized opening already passed verification. */ }
            }
            if (draftScramble === '') draft = { solution, inferredScramble: verifiedInferredScramble };
          } else if (draftScramble) {
            draft = { solution };
          }
        }
      }
      if (draft && value) {
        const { result } = value;
        const gestureTimes = measuredGestureTimes(steps, measured, start, fps);
        const ranges = new Map(videoNotationRanges(result, 0).map(range => [range.offset, range]));
        let offset = 0;
        // Blind and FMC notation is one execution. Keep the original offsets
        // until each gesture has been matched, including the opening grip.
        const rows = executionOnly ? [result.text] : result.text.split('\n');
        const stages = rows.flatMap(text => {
          const marks = findTokenPositions(text).map(token => {
            const range = ranges.get(offset + token.end);
            if (!range) return null;
            const at = gestureTimes.get(range.startMs)?.start ?? start + range.startMs / 1000;
            const until = gestureTimes.get(range.timestampMs)?.end ?? start + range.timestampMs / 1000;
            return { start: at, end: until > at ? until : undefined, commit: until === at };
          });
          offset += text.length + 1;
          if (!executionOnly && /\/\/\s*(?:insp(?:ection)?|观察)\s*$/i.test(text)) return [];
          return [{ text: executionOnly ? executionText(text) : text, marks }];
        });
        if (executionOnly || stages.length === result.lines.length) draft.cues = stageCues(stages, start, end, fps);
      }
      if (active) setAnalysis({ observation, executionOnly, grip: selection, language, value, draftScramble, draft, inferred: inferredScramble, verifiedInferredScramble });
    }).catch(() => {
      if (active) setAnalysis({ observation, executionOnly, grip: selection, language, draftScramble, inferred: inferredScramble });
    });
    return () => { active = false; };
  }, [observation, selection, language, draftScramble, inferredScramble, solutionOnly, start, end, fps, steps, measured, executionOnly]);

  const value = current?.value;
  const { crossNotation, method, solved, fallback } = value ?? {};
  const original = crossNotation?.variants[0] ?? value?.result;
  const single = useMemo(() => original && singleLayerCross(original), [original]);
  const rewrite = crossNotation?.variants[crossNotation.preferred || 1];
  const mode = executionOnly ? 'original' : crossChoice && crossChoice.analysis === value ? crossChoice.mode : crossNotation?.preferred ? 'rewrite' : 'original';
  const result = (mode === 'single' ? single?.result : mode === 'rewrite' ? rewrite : original) ?? original;
  const crossLine = crossNotation?.lineIndex ?? 0;
  const [edit, setEdit] = useState<{ result: typeof result; text: string; timeline: MoveTimeline; error?: string; saving?: boolean }>();
  const [saved, setSaved] = useState<{ result: typeof result; text: string; timeline: MoveTimeline }>();
  const editing = edit && edit.result === result ? edit : undefined;
  const manual = saved && saved.result === result ? saved.text : undefined;
  // A blindfolded execution or an FMC try does not establish a speedsolving
  // method, memo time, a final written solution or a competition result.
  const notationText = useMemo(() => result && executionOnly
    ? executionText(result.text) : result?.text ?? '', [result, executionOnly]);
  const solution = manual ?? notationText;
  const generatedDraft = useMemo(() => {
    const draft = current?.draft;
    if (!draft || !result) return draft;
    if (executionOnly) return { ...draft, solution: notationText };
    if (draft.solution === result.text) return draft;
    return { ...draft, solution: result.text, cues: draft.cues?.map((cue, index) => index === crossLine
      ? { ...cue, text: formatReconLine(result.lines[index]), marks: mode === 'single' && single
        ? single.sourceIndices.map(i => cue.marks?.[i] ?? null) : cue.marks } : cue) };
  }, [current?.draft, result, crossLine, mode, single, executionOnly, notationText]);
  const verifiedDraft = useMemo(() => manual === undefined || !generatedDraft ? generatedDraft : {
    ...generatedDraft, solution: manual, cues: editedCaptionCues(executionOnly ? executionText(manual) : manual, generatedDraft.cues, start),
  }, [manual, generatedDraft, start, executionOnly]);
  const liveText = editing?.text;
  const onPreview = draftTarget?.onPreview;
  useEffect(() => {
    if (liveText !== undefined) onPreview?.({ ...generatedDraft, solution: liveText,
      cues: editedCaptionCues(executionOnly ? executionText(liveText) : liveText, generatedDraft?.cues, start) });
    else onPreview?.(undefined);
  }, [liveText, generatedDraft, start, onPreview, executionOnly]);
  useEffect(() => () => onPreview?.(undefined), [onPreview]);
  const verified = !!current?.value?.solved && (draftScramble === undefined || !!verifiedDraft);
  const onDraftReady = draftTarget?.onReady;
  const onDraftApply = draftTarget?.onApply;
  // Pack only at handoff, never on every video frame. A rewritten solution
  // can differ from the measured moves and must not drive a measured replay.
  function filmDraft(draft: VerifiedVideoDraft): VerifiedVideoDraft {
    if (!shareMovie?.frames.length || manual !== undefined) return draft;
    return { ...draft, captured: packCubeReplay(shareMovie.frames, clockFps ?? fps, 0, {}) };
  }
  const applyButton = onDraftApply && verifiedDraft && <button type="button" className="btn-primary" onClick={() => onDraftApply(filmDraft(verifiedDraft))}>
    {t('使用', 'Apply')}
  </button>;
  useEffect(() => {
    onDraftReady?.(verifiedDraft);
  }, [verifiedDraft, onDraftReady]);

  const openingRotation = selection ?? value?.cameraOpeningRotation;
  const openingPose = observation.opening?.pose.rotation;
  useEffect(() => {
    if (openingPose && openingRotation !== undefined) onOpeningView?.(openingGripView(openingPose, openingRotation));
  }, [openingPose, openingRotation, onOpeningView]);
  const relativeMs = Math.round((position - start) * 1000);
  const openingMs = Math.round(((observation.opening?.timestamp ?? start) - start) * 1000);
  const recorded = useMemo(() => {
    if (!result) return [];
    const raw = videoNotationTimeline(result, openingMs);
    return executionOnly ? editTimeline(result.text, notationText, raw) : raw;
  }, [result, openingMs, executionOnly, notationText]);
  const committedTimeline = saved && saved.result === result ? saved.timeline : recorded;
  const timeline = editing?.timeline ?? committedTimeline;
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const editorId = useId();
  const isEditing = !!editing;
  useEffect(() => { if (isEditing) editorRef.current?.focus(); }, [isEditing]);
  const activeOffset = timeline.findLast(move => move.timestampMs <= relativeMs)?.offset ?? null;
  const editorTokens = useMemo(() => findTokenPositions(editing?.text ?? ''), [editing?.text]);
  const spans: SimAlgHighlightSpan[] = [];
  if (editing) {
    let offset = 0;
    for (const move of editorTokens) {
      if (offset < move.start) spans.push({ text: editing.text.slice(offset, move.start) });
      spans.push({ text: move.text, moveEnd: move.end, current: move.end === activeOffset });
      offset = move.end;
    }
    spans.push({ text: editing.text.slice(offset) });
  }
  function seekEditorMove(offset: number) {
    const move = timeline.find(item => item.offset === offset);
    if (move) onSeek(start + move.timestampMs / 1000);
  }
  const displayMethod = method === 'roux' ? 'Roux' : method?.toUpperCase();
  const displayScramble = current?.verifiedInferredScramble ?? result?.scramble ?? '';
  const notation = useMemo<VerifiedNotation | undefined>(() => verified && solution ? {
    text: solution, scramble: displayScramble, timeline: committedTimeline, openingMs, rawMoves: observation.moves,
  } : undefined, [verified, solution, displayScramble, committedTimeline, openingMs, observation.moves]);
  useEffect(() => {
    if (current) onAnalysisResolved?.(verified, current.verifiedInferredScramble, notation);
  }, [current, verified, onAnalysisResolved, notation]);
  const captionHeader = useMemo(() => result && !executionOnly ? buildCaptionHeader(solution, result.seconds, reconEvent) : '',
    [result, solution, executionOnly, reconEvent]);
  const clipboard = result ? [captionHeader, displayScramble, solution].filter(Boolean).join('\n') : '';
  const sourceText = [scramble, sourceAlgorithm].filter(Boolean).join('\n');
  const canSolve = !executionOnly && Boolean(displayScramble.trim());
  const view = notationView === 'solver' && !canSolve ? 'recon' : notationView;
  let editorHref: string | undefined;
  if (!segmentOnly && (!draftTarget || draftTarget.openEditor) && result && displayScramble && (displayMethod || executionOnly) &&
    verified && (!inferredScramble || current?.verifiedInferredScramble)) {
    const params = new URLSearchParams(buildReconSubmitQuery(reconEvent, inferredScramble ? '' : displayScramble, solution,
      { method: executionOnly ? undefined : displayMethod }));
    if (inferredScramble) params.set('generic', encodeUrlAlg(displayScramble));
    editorHref = `/recon/submit?${params}`;
  }
  async function saveEdit() {
    if (!editing || editing.saving) return;
    const text = editing.text.trim();
    setEdit({ ...editing, saving: true });
    try {
      const completion = await checkReconCompletion({ event: '3x3', scramble: displayScramble, solution: text });
      if (completion.status === 'solved') {
        setSaved(text === notationText ? undefined : { result, text, timeline: editTimeline(editing.text, text, editing.timeline) });
        setEdit(undefined);
        return;
      }
      setEdit({ ...editing, error: t('这份解法无法还原当前打乱，请检查动作。', 'Check the moves. This solution does not solve the scramble.') });
    } catch {
      setEdit({ ...editing, error: t('暂时无法校验解法，请重试。', 'Could not verify the solution. Please try again.') });
    }
  }
  function applyOpeningGrip(rotation: string) {
    setOpeningSelection({ observation, rotation });
  }
  const options = useMemo(() => videoGripOptions(observation.centers), [observation.centers]);
  const initial = observation.estimatedGrip;
  const choice = options.find(option => option.grip.rotation === (openingRotation ?? initial?.rotation));
  const selected = choice?.grip ?? initial;
  const openingOrientation = observation.opening && selected ? (colors?: string) => (
    <ReviewOpeningControl language={language} value={choice?.value ?? ''} colors={colors}
      onChange={value => {
        const grip = options.find(option => option.value === value)?.grip;
        if (grip) applyOpeningGrip(grip.rotation);
      }} onRotate={() => {
        const { U, F } = orientedFaceColors(`${selected.rotation} y`);
        const next = playerGrip(U, F);
        if (next) applyOpeningGrip(next.rotation);
      }} />
  ) : undefined;
  const playback = { offset: activeOffset, onSeek: (offset: number) => {
    const move = timeline.findLast(item => item.offset <= offset);
    onSeek(start + (move?.timestampMs ?? openingMs) / 1000);
  } };
  const reportedReview = useRef<{ file: File; id: string; solution: string; scramble: string; grip?: string; mode: CrossMode } | undefined>(undefined);
  useEffect(() => {
    if (!onReviewComplete || !current || !verified || !value?.solved || !result || !shareMovie || !observation.moves.length) return;
    const rawName = shareMovie.file.name;
    let hash = 2166136261;
    for (let i = 0; i < rawName.length; i += 1) hash = Math.imul(hash ^ rawName.charCodeAt(i), 16777619);
    const safeName = rawName.length > 80 ? `${rawName.slice(0, 80)}-${(hash >>> 0).toString(36)}` : rawName;
    const id = `video-${safeName}-${shareMovie.file.lastModified}-${Math.round(start * 1000)}-${Math.round(end * 1000)}`;
    // Playback updates arrive every frame. Keep the storage ID stable across edits,
    // but only skip a delivery when the actual saved notation is unchanged.
    const previous = reportedReview.current;
    if (previous?.file === shareMovie.file && previous.id === id && previous.solution === solution &&
        previous.scramble === displayScramble && previous.grip === openingRotation && previous.mode === mode) return;
    reportedReview.current = { file: shareMovie.file, id, solution, scramble: displayScramble, grip: openingRotation, mode };
    const { centers: _centers, opening: _opening, ...observed } = observation;
    const views = Object.fromEntries(observation.opening ? options.map(({ grip }) =>
      [grip.rotation, openingGripView(observation.opening!.pose.rotation, grip.rotation)]) : []);
    const review: ReviewResult = {
      text: solution,
      scramble: displayScramble,
      timeline: committedTimeline,
      openingMs,
      rawScramble: scramble,
      rawMoves: observation.moves,
      captionHeader,
      cubeReplay: packCubeReplay(shareMovie.frames, clockFps ?? fps, shareMovie.origin, views),
      notation: {
        analysis: {
          ...value,
          result,
          cameraOpeningRotation: openingRotation ?? value.cameraOpeningRotation,
          crossNotation: manual === undefined && mode !== 'single' && crossNotation
            ? { ...crossNotation, preferred: crossNotation.variants.indexOf(result) } : undefined,
        },
        observation: { ...observed, opening: !!observation.opening || undefined },
        options,
        inferred: !!inferredScramble,
      },
    };
    onReviewComplete(review, id, Math.max(0, start - shareMovie.origin));
  }, [onReviewComplete, current, verified, value, result, shareMovie, observation, options, start, end, displayScramble, committedTimeline, openingMs, openingRotation, mode, manual, solution, crossNotation, scramble, captionHeader, clockFps, fps, inferredScramble]);
  const sendToFilm = useContext(SendToFilm);
  const createVideo = creation && !editing && verifiedDraft?.cues?.length ? () => {
    creation.pause();
    setCreating({ draft: verifiedDraft, track: movieTrack(shareMovie?.wireframes?.()) });
  } : undefined;
  const shareButton = !executionOnly && shareMovie && result && !editing && <VideoShareButton
    key={JSON.stringify([shareMovie.file.name, shareMovie.file.lastModified, shareMovie.transform, start, end, displayScramble, solution, openingRotation])}
    onCreateVideo={creation && !solutionOnly ? createVideo ?? null : undefined}
    language={language} transport={shareHost?.transport ?? { apiUrl: directApiUrl, fetcher: sessionFetch, token: getSessionToken, origin: window.location.origin }}
    snapshot={() => ({
      text: solution, scramble: displayScramble, captionHeader, timeline, openingMs, rawScramble: scramble, rawMoves: observation.moves,
      transform: isIdentityVideoTransform(shareMovie.transform) ? undefined : shareMovie.transform,
      start: start - shareMovie.origin, end: end - shareMovie.origin, wireframes: shareMovie.wireframes?.(),
      cubeReplay: packCubeReplay(shareMovie.frames, clockFps ?? fps, shareMovie.origin,
        openingPose && openingRotation !== undefined ? { '': openingGripView(openingPose, openingRotation) } : {}),
    })}
    upload={shareHost
      ? (url, token) => shareHost.upload(url, token, shareMovie.file)
      : async (url, token) => (await sessionFetch(url, {
          method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: shareMovie.file,
        })).status} />;
  if (solutionOnly) {
    if (!current) return <ContentSkeleton variant="text" label={t('正在识别解法和分段…', 'Identifying the method and stages…')} />;
    if (!verified || !result) return <span role="status">{t('未能完成复盘', 'Reconstruction incomplete')}</span>;
    return <div className="detail-scramble-solution">{shareButton}
      <SolutionView text={solution} event={reconEvent} scramble={displayScramble} autoWaste
        playback={playback} />
    </div>;
  }
  return <div className="video-recon-notation" data-notation-view={result ? view : undefined}>
    {!result?.text && openingOrientation?.()}
    {!openingOrientation && <span className="video-recon-muted">{t('起手时魔方朝向不清，按固定朝向分段。', 'The initial cube orientation is unclear. Stage detection assumes a fixed orientation.')}</span>}
    {!current && <ContentSkeleton variant="text" label={t('正在识别解法和分段…', 'Identifying the method and stages…')} />}
    {current && !result && <span role="status" className="video-recon-muted">{t('无法生成与识别状态一致的分段复盘。', 'Could not generate a reconstruction consistent with the recognized states.')}</span>}
    {current && !result && fallbackNotation}
    {draftTarget && solved && !verifiedDraft && <span role="status" className="video-recon-muted">
      {t('这份解法与打乱未通过还原校验。', 'The scramble and solution could not be verified together.')}
    </span>}
    {result && <>
      {executionOnly && <p className="video-recon-muted">{t('仅显示选区中的实际转动，不计算比赛成绩。',
        'Only turns in this segment are shown. No competition score is calculated.')}</p>}
      {fallback && <span className="video-recon-muted">{t('转体改写未通过状态校验，以下使用固定朝向。',
        'The reoriented moves failed state verification. The steps below use a fixed orientation.')}</span>}
      {!fallback && observation.uncertain.length > 0 && <details className="video-recon-muted">
        <MoreToggle as="summary">{t('有些区间的转体待核对', 'Some intervals need rotation review')}</MoreToggle>
        <div className="video-recon-actions">
          {observation.uncertain.map(({ startMs, endMs }, index) => (
            <button type="button" className="btn-secondary" key={index} onClick={() => onSeek(start + startMs / 1000)}>
              {timecode(startMs / 1000)}–{timecode(endMs / 1000)}
            </button>
          ))}
        </div>
      </details>}
      <ReconNotationToolbar view={view} canSolve={canSolve} onChange={view => setSelectedView({ observation, view })}
        formattedText={clipboard} sourceText={sourceText} copyKey={view === 'source' ? sourceText : clipboard}
        imageRef={imageRef} imageName="video-recon" onEdit={editing ? undefined : () => setEdit({ result, text: solution, timeline })}>
        {shareButton}
        {!shareButton && createVideo && <button type="button" className="btn-primary" onClick={createVideo}>
          {t('制作视频', 'Make video')}
        </button>}
      </ReconNotationToolbar>
      {creation && !editing && !verifiedDraft?.cues?.length && <p className="video-recon-muted">
        {t('解法或分段时间不完整，暂时无法制作视频。', 'Video creation needs a verified solution and stage timings.')}
      </p>}
      {creation && creating && creating.draft === verifiedDraft && <SettingsDialog heading label={t('制作视频', 'Make video')}
        panelClassName="recon-movie-panel" onClose={() => setCreating(undefined)}>
        {!executionOnly && sendToFilm && creating.draft.cues?.length && <div className="video-recon-actions">
          <button type="button" className="btn-primary" onClick={() => {
            const { captured, solution } = filmDraft(creating.draft);
            sendToFilm({ file: creation.file, transform: creation.transform, captions: creating.draft.cues!,
              replay: { solution, scramble: displayScramble, captured, simulation: !!captured } });
            setCreating(undefined);
          }}>{shareMovie?.frames.length && manual === undefined
            ? t('制作仿真复盘成片', 'Make a simulated replay') : t('制作比赛成片', 'Make a competition film')}</button>
        </div>}
        <Suspense fallback={<ContentSkeleton variant="text" label={t('正在准备预览', 'Preparing preview')} />}>
          <CaptionEditor file={creation.file} recognition={creating.draft} solution={solution} scramble={displayScramble} event={reconEvent}
            movie={{ start, end, fps, track: creating.track, thumbnails: creation.thumbnails, crop: creation.crop, transform: creation.transform,
              startMs: Math.round(start * 1000) + observation.solveStartMs, elapsedMs: observation.timeMs }} />
        </Suspense>
      </SettingsDialog>}
      {view === 'recon' && editing && <div className="recon-caption-editor">
        <label className="sr-only" htmlFor={editorId + 'sim-alg'}>{t('编辑复盘', 'Edit reconstruction')}</label>
        <div inert={editing.saving}>
          <AlgorithmInputRow idPrefix={editorId} is3x3 algStm={computeStm(editing.text, reconEvent)}
            onHoverMove={seekEditorMove} alg={{
              text: editing.text, elementRef: editorRef, spans, showOverlay: true, error: editing.error ?? '', autoSpace: true,
              onChange: text => {
                const next = editTimeline(editing.text, text, timeline);
                setEdit({ result, text, timeline: next.length ? next : editTimeline(result.text, text, recorded) });
              },
              onCaretChange: (text, caret) => {
                if (text !== editing.text) return;
                const move = editorTokens.find(token => token.start < caret && caret <= token.end)
                  ?? editorTokens.find(token => token.start === caret);
                if (move) seekEditorMove(move.end);
              },
            }} />
        </div>
        {editing.error && <p id={editorId + 'sim-alg-error'} role="alert">{editing.error}</p>}
        <div className="video-recon-actions">
          <button type="button" className="btn-primary" disabled={editing.saving || !editing.text.trim()}
            onClick={() => void saveEdit()}>{t('保存', 'Save')}</button>
          <button type="button" className="btn-secondary" disabled={editing.saving} onClick={() => setEdit(undefined)}>{t('取消', 'Cancel')}</button>
        </div>
      </div>}
      {view === 'source' && <ReconSourceText text={sourceText} />}
      {view === 'solver' && <ReconStageSolver scramble={displayScramble} lang={language} />}
      <div className="detail-scramble-solution" ref={imageRef} hidden={view !== 'recon' || !!editing}>
        <ReconNotationBlock openingOrientation={manual === undefined ? openingOrientation : undefined} captionHeader={captionHeader} scramble={displayScramble} scrambleCubeOrder={3}
          displayScramble={displayScramble} solutionText={solution} displayText={solution} rawDisplayText={solution}
          optimalScrambleTag={inferredScramble ? t('（等效打乱）', ' (equivalent scramble)') : ''}
          canToggle={!executionOnly && manual === undefined && !!(single || rewrite)} crossLineIdx={crossLine + Number(!!result.inspection)}
          crossControl={!executionOnly && manual === undefined && value && (single || rewrite) && <ReviewCrossControl language={language} value={mode} rewrite={!!rewrite} single={!!single}
            onChange={mode => setCrossChoice({ analysis: value, mode })} />}
          solve={{ event: reconEvent }} playback={timeline.length ? playback : undefined} />
      </div>
      {(applyButton || editorHref) && <div className="video-recon-actions">
        {applyButton}
        {editorHref && <ReviewEditorLink language={language} href={editorHref} Link={AppLink} />}
      </div>}
    </>}
  </div>;
}
