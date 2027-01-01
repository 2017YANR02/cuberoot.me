'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { translateFtoFaceConvention } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import { Copy, Download, Play } from '@app-foundation/icons/lucide';
import { ReviewEditorLink } from '@cuberoot/timer-ui/video/notation-controls';
import AppLink from '@/components/AppLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { useCopy } from '@/hooks/useCopy';
import { useLang } from '@/i18n/tr';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import type { ReviewTiming } from '@/lib/video-recon/engine/review-diagnostic';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { isReplayRotation, referenceSource, reviewCubeEvent, usesCubeReplay, type MultiIssue, type MultiResult, type VideoEvent } from '@/lib/video-recon/multi/types';
import { PuzzleProgress } from './VideoReconProgress';
import { fourStageText } from '@/lib/video-recon/multi/four-stages';
import FourNotation from './FourNotation';
import type { VideoSolveAnalysisProps } from './VideoSolveAnalysis';

type View = ReturnType<VideoWorkspace['getSnapshot']>;
type Translate = ReturnType<typeof useT>;

// Keep the public event and console strictly separate from the user's local JSON.
export function puzzleDiagnostic(result: MultiResult, elapsed: ReviewTiming, hasScramble: boolean) {
  return {
    event: 'video_recon_result', version: 1, eventId: result.event, puzzle: result.puzzle,
    status: referenceSource(result) ? 'reference' : result.status, outcome: referenceSource(result) ?? result.issue ?? result.status, hasScramble,
    received: result.frameTimes?.length ?? result.frames, coverage: result.coverage, moves: result.moves.length,
    uncertain: result.moves.filter(turn => turn.uncertain).length,
    ...(result.additionalSegments?.length && {
      segments: 1 + result.additionalSegments.length,
      additionalMoves: result.additionalSegments.reduce((sum, part) => sum + part.moves.length, 0),
    }),
    elapsed: { totalMs: elapsed.totalMs, processingMs: elapsed.processingMs },
  };
}

function issueMessage(issue: MultiIssue, hasScramble: boolean, t: Translate) {
  const tips: Record<MultiIssue, string> = {
    'invalid-scramble': t('打乱记号与项目不符。检查打乱，或留空重试。', 'Check the event and scramble notation, or retry with the scramble blank.'),
    'no-puzzle': t('未能定位魔方。检查项目，或裁剪画面以突出魔方。', 'Puzzle not detected. Check the event or crop the video around the puzzle.'),
    'no-motion': t('未检测到清晰的转动。请确认区间包含还原动作。', 'No clear turns found. Check that the selected range includes the solve.'),
    'no-finish': hasScramble
      ? t('未能确认结尾是否还原。请延长选区并核对打乱。', 'Could not confirm a solved ending. Include more of the ending and check the scramble.')
      : t('未能确认结尾是否还原。请延长选区，或填入打乱。', 'Could not confirm a solved ending. Include more of the ending or enter the scramble.'),
    ambiguous: hasScramble
      ? t('有多种可能的转动。请核对原片和打乱，也可留空重试。', 'Several moves fit the footage. Check the video and scramble, or retry with the scramble blank.')
      : t('有多种可能的转动。请对照原片核对，或提供打乱。', 'Several moves fit the footage. Check the video or provide the scramble.'),
    inconsistent: t('推测的动作与画面或打乱不一致。请核对项目、打乱和区间。', 'The proposed moves conflict with the video or scramble. Check the event, scramble and range.'),
    insufficient: t('清晰画面不足。请调整区间，保留转动前后的画面。', 'Too few clear frames. Include footage before and after the turns.'),
    decode: t('无法读取选区。请尝试其他区间，或换用浏览器支持的视频。', 'Could not read this range. Try another range or a video format your browser supports.'),
    limit: t('选区超出处理上限。请只保留一次还原，最长 5 分钟。', 'This range exceeds the processing limit. Select a single solve of up to five minutes.'),
    timeout: t('已达到单把识别时限，本次复盘已停止。', 'This solve reached the recognition time limit. Processing has stopped.'),
    'local-stop': t('本机已暂停计算，请查看资源保护日志。', 'Local processing is paused. Check the resource monitor log.'),
    'local-limit': t('本机处理的视频上限为 1 GiB，请检查文件大小和磁盘剩余空间。', 'Check the available disk space and the 1 GiB local video limit.'),
    'local-engine': t('本机四阶识别未完成，请检查本机运行日志。', 'Local 4×4 analysis failed. Check the local run log.'),
    engine: t('识别程序运行出错。请保存复盘日志后重试。', 'The detector encountered an error. Save the review log and retry.'),
  };
  return tips[issue];
}

function resultLabel(status: MultiResult['status'], t: Translate) {
  switch (status) {
    case 'matched': return t('与打乱匹配', 'Matches the scramble');
    case 'inferred': return t('已推测解法', 'Solution inferred');
    case 'partial': return t('仅识别出部分动作', 'Partial reconstruction');
    case 'failed': return t('未能完成复盘', 'Reconstruction failed');
  }
}

function resultAdvice(result: MultiResult, hasScramble: boolean, t: Translate) {
  if (result.issue) return issueMessage(result.issue, hasScramble, t);
  switch (result.status) {
    case 'matched': return t('这组动作能还原给定的打乱。请对照原片核对每一步。', 'These moves solve the supplied scramble. Check each move against the video.');
    case 'inferred': return t('从还原末态反推。等效打乱可能与实际打乱不同。', 'Inferred from the solved ending. The equivalent scramble may differ from the original.');
    case 'partial': return t('这段动作可能有遗漏，请核对原片后再使用。', 'Some moves may be missing. Check the video before using these moves.');
    case 'failed': return t('请检查项目、区间和打乱后重试。', 'Check the event, range and scramble, then retry.');
  }
}

export function saveReviewLog(event: VideoEvent, data: object) {
  downloadBlob(`video-recon-${event}-${new Date().toISOString().replaceAll(':', '-')}.json`,
    new Blob([JSON.stringify({ version: 1, event, ...data }, null, 2)], { type: 'application/json' }));
}

export function PuzzleReviewStats({ result }: { result: MultiResult }) {
  const t = useT();
  return <>
    <dl><dt>{t('采样帧数', 'Sampled frames')}</dt><dd>{result.frameTimes?.length ?? result.frames}</dd></dl>
    <dl><dt>{t('可用画面占比', 'Usable frames')}</dt><dd>{Math.round(result.coverage * 100)}%</dd></dl>
  </>;
}

function MoveList({ puzzle, moves, position, segment, replayIndex, workspace }: {
  puzzle: MultiResult['puzzle'];
  moves: MultiResult['moves']; position: number; segment?: MultiResult['segment']; replayIndex?: number; workspace: VideoWorkspace;
}) {
  const t = useT();
  const list = useRef<HTMLOListElement>(null);
  const pastSegment = segment && position > segment.end + .001;
  const active = replayIndex ?? (pastSegment ? -1 : moves.findLastIndex(move => move.start <= position + 0.000001));
  const selected = moves[Math.max(0, active)];
  const uncertain = useMemo(() => moves.filter(turn => turn.uncertain).length, [moves]);
  const steps = useMemo(() => reviewCubeEvent(puzzle)
    ? moves.filter(move => !isReplayRotation(move.token)).length : moves.length, [puzzle, moves]);
  const inferredTime = puzzle === 'minx'
    ? t('背面转动，时间和分步由相邻动作推断。', 'This turn was on the back. Its timing and the division into moves were inferred from adjacent turns.')
    : t('该动作的时间由附近画面推断。', 'The timing of this move was inferred from nearby frames.');
  // A long 7×7 solve can have hundreds of buttons. Only the highlighted
  // move changes during playback. Reuse the rest across video frames.
  const renderMove = useCallback((move: MultiResult['moves'][number], index: number, current = false) =>
    <li key={index}>
      <button className="video-puzzle-move" type="button" dir="ltr" aria-current={current ? 'step' : undefined} title={move.inferredTiming ? inferredTime : undefined}
        onClick={() => puzzle === '444' && move.end > move.start
          ? void workspace.replayMove(index) : void workspace.requestReview(move.start)}>
        <strong>{move.token}{move.uncertain && <><span aria-hidden>?</span><span className="sr-only">{t('待核对', 'Uncertain')}</span></>}</strong>
        <span>{move.inferredTiming && <><span aria-hidden>≈</span><span className="sr-only">{t('时间为推测值', 'Estimated time')}</span></>}{timecode(move.start)}</span>
      </button>
    </li>, [inferredTime, t, workspace, puzzle]);
  const rows = useMemo(() => moves.map((move, i) => renderMove(move, i)), [moves, renderMove]);
  const marked = useMemo(() => {
    if (!moves[active]) return rows;
    const next = rows.slice();
    next[active] = renderMove(moves[active], active, true);
    return next;
  }, [active, moves, renderMove, rows]);
  useEffect(() => {
    const node = list.current;
    const item = node?.children[active];
    if (!node || !item) return;
    // Only scroll the move list. Playback must never drag the whole page.
    const { top, bottom } = item.getBoundingClientRect();
    const bounds = node.getBoundingClientRect();
    if (top < bounds.top || bottom > bounds.bottom) node.scrollTop += top - bounds.top - node.clientHeight / 3;
  }, [active]);
  return <>
    <div className="video-recon-section-heading">
      <h3>{t(`${steps} 步`, `Moves (${steps})`)}</h3>
      {uncertain > 0 && <button type="button" className="btn-secondary" onClick={() => {
        const next = moves.find((move, i) => i > active && move.uncertain) ?? moves.find(move => move.uncertain);
        if (next) void workspace.requestReview(next.start);
      }}>{t(`跳到待核对动作（${uncertain}）`, `Jump to uncertain move (${uncertain})`)}</button>}
    </div>
    <ol className="video-puzzle-moves" ref={list} aria-label={t('点击动作定位原片', 'Select a move to seek the video')}>
      {marked}
    </ol>
    {selected && selected.end > selected.start && <div className="video-recon-actions">
      <button type="button" className="btn-secondary" onClick={() => void workspace.replayMove(Math.max(0, active))}>
        <Play size={15} aria-hidden />{t('回放这一步', 'Replay move')} <code>{selected.token}</code> {workspace.replayMoveRate}×
      </button>
      <span className="video-recon-muted" dir="ltr">{selected.inferredTiming && '≈'}{timecode(selected.start)} – {timecode(selected.end)}</span>
    </div>}
    {selected?.inferredTiming && <p className="video-recon-muted">{inferredTime}</p>}
  </>;
}

type DraftReady = NonNullable<VideoSolveAnalysisProps['draftTarget']>['onReady'];

function PuzzleEditor({ result, input, lowCubes, solution, onDraftReady }: {
  result: MultiResult; input: string; lowCubes: boolean; solution?: string; onDraftReady?: DraftReady;
}) {
  const language = useLang();
  const t = useT();
  const [link, setLink] = useState<{ result: MultiResult; href: string }>();
  useEffect(() => {
    let current = true;
    void import('./puzzle-editor').then(({ matchedPuzzleEditor }) => matchedPuzzleEditor(result, input, solution))
      .then(editor => {
        if (!current || !editor) return;
        if (onDraftReady) onDraftReady({ solution: editor.solution });
        else setLink({ result, href: editor.href });
      })
      .catch(() => { /* Unsupported notation still has a local log and original playback. */ });
    return () => { current = false; };
  }, [result, input, solution, onDraftReady]);
  return link?.result === result ? <>
    <ReviewEditorLink language={language} href={link.href} Link={AppLink} />
    {result.puzzle === 'fto' && !lowCubes && <span className="video-recon-muted">
      {t('编辑器会将面名改写为 LowCubes 记号。', 'The editor uses LowCubes face names.')}
    </span>}
  </> : null;
}

type ReviewSegment = NonNullable<MultiResult['segment']>;
function setupKind(segment: ReviewSegment) {
  return segment.kind === 'suffix' ? 'equivalent' : segment.setup.trim() ? 'supplied' : 'solved';
}

function segmentOptions(source: MultiResult | undefined, t: Translate) {
  if (source?.status !== 'partial' || !source.segment || !source.additionalSegments?.length) return;
  // Sort only the picker. Indices in the source packet remain stable for
  // replay and export, including when the strongest segment was the ending.
  const parts = [{ segment: source.segment, moves: source.moves }, ...source.additionalSegments]
    .map(({ segment, moves }, value) => ({ ...segment, count: moves.length, value }))
    .sort((a, b) => a.start - b.start);
  const [opening, ending] = parts;
  const pair = parts.length === 2 && opening.kind === 'prefix' && ending.kind === 'suffix';
  const count = (n: number) => n === 1 ? '1 move' : `${n} moves`;
  return {
    heading: pair
      ? t(`仅识别出开头 ${opening.count} 步和尾段 ${ending.count} 步`,
        `Only the opening (${count(opening.count)}) and ending (${count(ending.count)}) were reconstructed`)
      : t(`仅识别出 ${parts.length} 个独立片段`, `Only ${parts.length} separate segments were reconstructed`),
    items: parts.map(({ value, kind }, index) => ({
      value,
      label: pair ? kind === 'prefix' ? t('开头', 'Opening') : t('尾段', 'Ending') : t(`片段 ${index + 1}`, `Segment ${index + 1}`),
    })),
  };
}

export function PuzzleReviewPanel({ view, workspace, statusAbove, onDraftReady, onEditRange, actions }: {
  view: View; workspace: VideoWorkspace; statusAbove?: 'running' | 'solved'; onDraftReady?: DraftReady; onEditRange?: () => void; actions?: ReactNode;
}) {
  const t = useT();
  const { multiProgress: progress, multiResult: source, activeMultiResult: result } = view;
  const options = useMemo(() => segmentOptions(source, t), [source, t]);
  const lowCubes = result?.event === 'fto' && view.ftoNotation === 'lowcubes';
  const moves = useMemo(() => lowCubes && result
    ? result.moves.map(move => ({ ...move, token: translateFtoFaceConvention(move.token, 'lowcubes') }))
    : result?.moves ?? [], [result, lowCubes]);
  const { copy, feedback } = useCopy({ scope: String(view.multiSegmentIndex) });
  const four = useMemo(() => {
    if (!result?.moves.length || !usesCubeReplay(result)) return;
    if (result.event === '444' && (result.status === 'matched' || result.status === 'inferred')) return fourStageText(result);
    if (result.status === 'matched') return result.solution;
  }, [result]);
  const label = t('复盘结果', 'Reconstruction');
  if (statusAbove === 'running') return null;
  if (!source || !result) return <aside className="video-recon-result-notation video-puzzle-review" aria-label={label}>
    {progress && <>
      <PuzzleProgress event={view.videoEvent} progress={progress} startedAt={view.reviewStartedAt} />
      <div className="video-recon-actions">
        <button type="button" className="btn-secondary" onClick={onEditRange ?? (() => void workspace.editSolveRange())}>
          {t('取消复盘', 'Cancel reconstruction')}
        </button>
      </div>
    </>}
  </aside>;
  const input = view.initialScramble.trim();
  const reference = referenceSource(result);
  const display = (text: string) => lowCubes ? translateFtoFaceConvention(text, 'lowcubes') : text;
  const showMoves = result.status !== 'failed' && moves.length > 0;
  const segment = result.status === 'partial' ? result.segment : undefined;
  const scramble = segment ? display(segment.setup) : input || (result.status === 'inferred' ? display(result.scramble) : '');
  const suffix = segment?.kind === 'suffix';
  const solvedStart = segment?.kind === 'prefix' && !segment.setup.trim();
  const grip = result.initialGrip && display(result.initialGrip.trim());
  const exportLog = () => saveReviewLog(result.event, {
    ...(four && { solution: four }),
    ...source, inputScramble: input, range: { start: view.solveStart, end: view.solveEnd },
    ...(result.event === 'fto' && {
      inputNotation: view.ftoNotation, resultNotation: 'simulator', detectorScramble: view.detectorScramble,
      ...(lowCubes && { display: { notation: view.ftoNotation, moves, initialGrip: grip, scramble } }),
    }),
    scrambleKind: input ? 'supplied' : result.status === 'inferred' ? 'equivalent' : result.scramble ? 'candidate' : 'none',
    ...(source.segment && { segmentSetupKind: setupKind(source.segment) }),
    ...(options && {
      selectedSegmentIndex: view.multiSegmentIndex,
      additionalSegments: source.additionalSegments?.map(part => ({ ...part, segmentSetupKind: setupKind(part.segment) })),
    }),
    crop: view.sourceCrop, transform: view.sourceTransform, sourceFps: view.sourceFps, videoSize: view.videoSize,
  });
  const seconds = reviewCubeEvent(result.event) ? Math.round(result.elapsedMs / 1000) : (result.elapsedMs / 1000).toFixed(2);
  return <aside className="video-recon-result-notation video-puzzle-review" aria-label={label} data-recon-status={reference ? 'reference' : result.status}>
    {four && <FourNotation key={view.fileReviewId} view={view} result={result} workspace={workspace} solution={four} />}
    {statusAbove !== 'solved' && <div className="video-recon-section-heading">
      <h2><span role="status">{reference ? t('参考复盘回放', 'Reference playback') : options?.heading ?? (segment
        ? suffix ? t('仅识别出尾段', 'Only the ending was reconstructed') : t('仅识别出开头', 'Only the opening was reconstructed')
        : resultLabel(result.status, t))}</span></h2>
      {result.localNxN && !result.savedReview && <span className="video-recon-muted">
        {result.localNxN === 'camera' ? t('自动校色后还原', 'Solved with colour calibration')
          : result.localNxN === 'timing' ? t('复查收尾后还原', 'Solved after rechecking the finish')
          : t('整把已还原', 'Full solve verified')}
      </span>}
      {result.localFour && !result.savedReview && <span className="video-recon-muted">{t('四阶本机完整版', 'Full local 4×4 analysis')}</span>}
      {!result.savedReview && result.elapsedMs > 0 &&
        <span className="video-recon-muted">{t(`用时 ${seconds} 秒`, `Processed in ${seconds} s`)}</span>}
    </div>}
    {options && <LiquidGlassChips items={options.items} value={view.multiSegmentIndex}
      ariaLabel={t('复盘片段', 'Reconstructed segment')} onChange={index => void workspace.selectMultiSegment(index)} />}
    {segment && <div className="video-recon-actions">
      <button type="button" className="btn-secondary" onClick={() => void workspace.requestReview(segment.start)}>
        {t('定位片段', 'Go to segment')} {timecode(segment.start)} – {timecode(segment.end)}
      </button>
      <strong>{options
        ? t('中间的动作未确认，请分段查看。', 'Moves in the gap are unconfirmed. Review each segment separately.')
        : t('片段以外的动作未确认', 'Moves outside this segment are unconfirmed')}</strong>
    </div>}
    {(statusAbove !== 'solved' || result.issue) && <p>{reference
      ? t('这里回放的是已有动作。即使能还原打乱，也不计入视频自动识别成功率。', 'This replay uses previously recorded moves. It does not count toward automatic video recognition accuracy.')
      : solvedStart
      ? t('片段从已还原状态开始。请对照原片核对这段转动，无法确认整段视频的解法。', 'This segment starts from a solved puzzle. Check these turns against the video. No full solve was verified.')
      : options
        ? t('只复制当前片段的动作。保存复盘日志可保留所有片段。', 'Copy applies to the selected segment. The reconstruction log includes every segment.')
        : resultAdvice(result, !!input, t)}</p>}
    {showMoves && !input && result.event === 'fto' && <p className="video-recon-muted">
      {t('未提供打乱。持方方向不同，同一动作的面名也会不同。', 'No scramble was supplied. A different starting orientation can change the face names for the same moves.')}
    </p>}
    {!four && showMoves && <MoveList key={view.multiSegmentIndex} puzzle={result.puzzle} moves={moves} segment={segment} position={view.presentedTimestamp} replayIndex={view.replayMoveIndex} workspace={workspace} />}
    {!four && (scramble || grip || solvedStart && input) && <div className="video-puzzle-scramble">
      {scramble && <>
        <h3>{suffix ? t('尾段的等效打乱', 'Equivalent scramble for the ending')
          : input ? t('输入的打乱', 'Supplied scramble') : t('等效打乱', 'Equivalent scramble')}</h3>
        <code dir="ltr">{scramble}</code>
      </>}
      {grip && <p>{t('起手转体', 'Opening rotation')} <code dir="ltr">{grip}</code></p>}
      {(suffix || solvedStart) && input && <>
        <h3>{t('整段视频输入的打乱', 'Supplied scramble for the full solve')}</h3>
        <code dir="ltr">{input}</code>
      </>}
    </div>}
    <div className="video-recon-actions">
      {!four && showMoves && <button type="button" className="btn-primary" onClick={() =>
        void copy([grip, ...moves.map(move => move.token)].filter(Boolean).join(' '), 'moves')}>
        <Copy size={16} aria-hidden />
        {result.status === 'partial' ? t('复制部分动作', 'Copy partial moves') : t('复制候选解法', 'Copy proposed solution')}
      </button>}
      {!four && scramble && <button type="button" className="btn-secondary" onClick={() => void copy(scramble, 'scramble')}>
        <Copy size={16} aria-hidden />{suffix ? t('复制尾段打乱', 'Copy segment scramble')
          : input ? t('复制打乱', 'Copy scramble') : t('复制等效打乱', 'Copy equivalent scramble')}
      </button>}
      <button type="button" className="btn-secondary" onClick={exportLog}>
        <Download size={16} aria-hidden />{t('保存复盘日志', 'Save reconstruction log')}
      </button>
      {result.status === 'matched' && input && (!onDraftReady || (result.event === view.videoEvent &&
        !reference && !result.savedReview && !result.segment && !result.additionalSegments?.length && result.frames > 0)) &&
        <PuzzleEditor result={result} input={view.detectorScramble} lowCubes={lowCubes} solution={four} onDraftReady={onDraftReady} />}
      {feedback && <span role="status">{feedback.copied ? t('已复制', 'Copied') : t('复制失败', 'Copy failed')}</span>}
    </div>
    {actions}
  </aside>;
}
