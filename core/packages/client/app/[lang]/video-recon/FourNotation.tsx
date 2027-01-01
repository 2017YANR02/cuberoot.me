'use client';

import { useMemo, useRef, useState } from 'react';
import PlaybackBar, { PlaybackSpeedSelect } from '@cuberoot/timer-ui/PlaybackBar';
import { ReconNotationBlock } from '@/components/ReconNotationBlock';
import { ReconNotationToolbar, ReconSourceText, type NotationView } from '@/components/recon/ReconNotationToolbar';
import { useT } from '@/hooks/useT';
import { reconPlaybackSegments, reconPlaybackTokenPositions } from '@/lib/recon-alg-utils';
import { buildCaptionHeader, computeStm } from '@/lib/recon-stats';
import { PLAYBACK_SPEEDS } from '@/lib/video-recon/engine/playback-timing';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import { referenceSource, reviewCubeEvent, type MultiResult } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

type View = ReturnType<VideoWorkspace['getSnapshot']>;

/** /recon notation and transport, with the original video as the only clock.
 * Inspection tokens have no turn timestamps. Every subsequent token, even
 * a cube rotation with zero STM, addresses one original video interval. */
export default function FourNotation({ view, result, workspace, solution }: {
  view: View; result: MultiResult; workspace: VideoWorkspace; solution: string;
}) {
  const t = useT();
  const [mode, setMode] = useState<NotationView>('recon');
  const imageRef = useRef<HTMLDivElement>(null);
  const { moves, officialSeconds, scramble } = result;
  const event = reviewCubeEvent(result.event) ?? '4x4';
  const { tokens, segments, counts, caption, opening } = useMemo(() => {
    const tokens = reconPlaybackTokenPositions(solution);
    const opening = tokens.length - moves.length;
    const segments = reconPlaybackSegments(solution).map(n => n - opening);
    const counts = solution.split('\n').map(line => computeStm(line, event)).filter(Boolean);
    const caption = officialSeconds && officialSeconds > 0
      ? buildCaptionHeader(solution, officialSeconds, event) : computeStm(solution, event) + 'STM';
    return { tokens: tokens.slice(opening), segments, counts, caption, opening };
  }, [solution, moves, officialSeconds, event]);

  const active = view.replayMoveIndex ?? moves.findLastIndex(m => m.start <= view.presentedTimestamp + 1e-6);
  const selected = moves[active];
  const pending = useMemo(() => moves.flatMap((m, i) => m.uncertain ? [i] : []), [moves]);
  const count = pending.length;
  const warning = count ? t(`${count} 步待核对`, `${count} moves to review`) : '';
  const source = referenceSource(result);
  const origin = source === 'ai-assisted'
    ? t('AI 看图标注，程序核验', 'AI frame annotations, checked by replay')
    : source ? t('导入的参考复盘', 'Imported reference reconstruction') : '';
  const header = [origin, caption, warning].filter(Boolean).join('  ');
  const step = active + 1;
  const seek = (n: number) => void workspace.seekMove(n - 1);
  const replay = (index: number) => {
    const move = moves[index];
    if (!move) return seek(0);
    if (move.end <= move.start) return seek(index + 1);
    void workspace.replayMove(index);
  };
  const playback = {
    offset: tokens[active]?.end ?? null,
    onSeek: (offset: number) => replay(tokens.findLastIndex(token => token.end <= offset)),
  };
  const inferred = result.status === 'inferred';
  const finish = result.diagnostics?.playerView && result.diagnostics.finishView;
  const pausedFrame = !view.running && view.replayMoveIndex === undefined;
  const atFinish = pausedFrame && finish && Math.abs(finish.time - view.presentedTimestamp) < 1e-4;
  const inGap = pausedFrame && selected && view.presentedTimestamp > selected.end + 1e-4;
  const skipEnd = () => {
    if (finish && finish.time >= moves.at(-1)!.end) void workspace.requestReview(finish.time);
    else seek(moves.length);
  };
  const sourceText = [scramble, result.initialGrip, moves.map(m => m.token).join(' ')].filter(Boolean).join('\n');
  return <div className="video-recon-notation video-four-notation" data-notation-view={mode}>
    <PlaybackBar layout="wide" step={step} total={moves.length}
      segmentEnds={segments} segmentCounts={counts} playing={view.running}
      onScrub={seek} onSkipStart={() => seek(0)} onSkipEnd={skipEnd}
      onStepBack={() => seek(Math.max(0, step - 1))} onStepForward={() => replay(step)}
      onTogglePlay={() => void workspace.togglePlayback()}
      leading={<span className="video-recon-muted" dir="ltr">{atFinish || inGap
        ? <>{atFinish && t('还原画面 ', 'Solved frame ')}{timecode(view.presentedTimestamp)}</>
        : <>{selected?.inferredTiming && '≈'}{timecode(selected?.start ?? view.presentedTimestamp)}
            {selected && ' – ' + timecode(selected.end)}</>}</span>}
      trailing={<PlaybackSpeedSelect label={t('播放倍速', 'Playback speed')} options={PLAYBACK_SPEEDS}
        value={view.playbackSpeed} onChange={workspace.changePlaybackSpeed} />}
      labels={{
        skipStart: t('回到起点', 'Skip to start'), skipEnd: t('跳到末尾', 'Skip to end'),
        stepBack: t('上一步', 'Previous move'), stepForward: t('下一步', 'Next move'),
        play: t('播放', 'Play'), pause: t('暂停', 'Pause'), scrub: t('拖动复盘进度', 'Scrub reconstruction'),
      }} />
    {count > 0 && <div className="video-recon-section-heading">
      <span className="video-recon-muted">
        {selected?.uncertain
          ? t(`当前动作 ${selected.token} 是推测，需核对。`, `The current move ${selected.token} is inferred. Please check it.`)
          : t('部分动作由前后状态推断。', 'Some moves were inferred from surrounding states.')}
      </span>
      <button type="button" className="btn-secondary"
        onClick={() => seek((pending.find(i => i > active) ?? pending[0]) + 1)}>
        {t(`跳到待核对动作（${count}）`, `Jump to uncertain move (${count})`)}
      </button>
    </div>}
    <ReconNotationToolbar view={mode} onChange={setMode} canSolve={false} imageRef={imageRef}
      formattedText={[header, scramble, solution].filter(Boolean).join('\n')} sourceText={sourceText}
      copyKey={solution} imageName={'video-recon-' + result.event} />
    {mode === 'source' && <ReconSourceText text={sourceText} />}
    <div className="detail-scramble-solution" ref={imageRef} hidden={mode !== 'recon'}>
      <ReconNotationBlock captionHeader={header} scramble={scramble} scrambleCubeOrder={Number(event[0])}
        displayScramble={inferred ? t('等效打乱', 'Equivalent scramble') : scramble}
        solutionText={solution} rawDisplayText={solution} displayText={solution} solve={{ event }}
        playback={opening >= 0 ? playback : undefined} />
    </div>
    {selected?.inferredTiming && !atFinish && !inGap && <p className="video-recon-muted">
      {t('当前这一步的时间为估计值。', 'The timing of this move is estimated.')}
    </p>}
  </div>;
}
