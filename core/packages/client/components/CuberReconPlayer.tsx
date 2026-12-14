'use client';

import LiquidGlassChips from './LiquidGlassChips';
import { formatTimeInput } from '@/lib/recon-utils';
import { fingertrickSolution } from './recon/fingertrickSolution';
import dynamic from 'next/dynamic';
import { useMemo, useRef, useState, type ComponentProps } from 'react';
import SharedCuberReconPlayer from '@cuberoot/timer-ui/CuberReconPlayer';
import { trackFeatureUse } from '@/lib/analytics-signal';
import { SettingsPopover } from './TrainingSettings';
import { resolveBackViewOptions } from './PlaybackBar';
import BoolToggle from './BoolToggle';
import StickeringSelect from '@/app/[lang]/sim/StickeringSelect';
import { useSimMasks } from '@/app/[lang]/sim/useSimMasks';
import { isPresetMask, presetMaskFn } from '@/app/[lang]/sim/engine/nxn/maskConfig';
import { tr } from '@/i18n/tr';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { reconPlaybackOrientation } from '@/lib/recon-alg-utils';
import '@/app/[lang]/sim/player-controls.css';
import './cuber-recon-player.css';
export * from '@cuberoot/timer-ui/CuberReconPlayer';

const ReconFingertricks = dynamic(() => import('./recon/ReconFingertricks'), {
  ssr: false,
  loading: () => <div role="status">{tr({ zh: '正在加载双手…', en: 'Loading hands…' })}</div>,
});

type Props = ComponentProps<typeof SharedCuberReconPlayer> & { solveSeconds?: number | null; showPlaybackOptions?: boolean; reconText?: string; showScrambleNet?: boolean };

/** Only the full reconstruction pane opts into the simulator's extra controls. */
export default function CuberReconPlayer({ solveSeconds, showPlaybackOptions, reconText, showScrambleNet = true, ...props }: Props) {
  const onPlaybackStart = () => { props.onPlaybackStart?.(); trackFeatureUse('recon_play'); };
  return showPlaybackOptions && !props.hideControls
    ? <CuberWithOptions {...props} solveSeconds={solveSeconds} onPlaybackStart={onPlaybackStart} reconText={reconText} showScrambleNet={showScrambleNet} />
    : <SharedCuberReconPlayer {...props} onPlaybackStart={onPlaybackStart} />;
}

function CuberWithOptions({ solveSeconds, reconText, showScrambleNet, ...props }: ComponentProps<typeof SharedCuberReconPlayer> & { solveSeconds?: number | null; reconText?: string; showScrambleNet: boolean }) {
  const [stage, setStage] = useState('full');
  const [showHands, setShowHands] = useState(false);
  const { start, solution, inspection } = useMemo(() => fingertrickSolution(props.alg), [props.alg]);
  const supported = props.order === 3 && !props.mirror && !!solution;
  const hands = supported && showHands;
  const [pace, setPace] = useState<'demo' | 'actual'>('demo');
  const durationMs = supported && solveSeconds && Number.isFinite(solveSeconds) && solveSeconds > 0
    ? Math.round(solveSeconds * 1000) : undefined;
  const timed = pace === 'actual' ? durationMs : undefined;
  const time = formatTimeInput(solveSeconds);
  const actualLabel = time.includes(':') ? tr({ zh: `实速 ${time}`, en: `Real time ${time}` })
    : tr({ zh: `实速 ${time} 秒`, en: `Real time ${time}s` });
  const text = reconText ?? props.alg;
  const source = `${props.scramble}\n${text}`;
  const automaticOrientation = useMemo(() => reconPlaybackOrientation(text), [text]);
  const [manualOrientation, setManualOrientation] = useState<{ source: string; value: string } | null>(null);
  const orientation = manualOrientation?.source === source ? manualOrientation.value : automaticOrientation;
  const setOrientation = (value: string) => setManualOrientation({ source, value });
  const [{ backView, hint }, setBackViewOptions] = useState(() => resolveBackViewOptions({
    backView: props.backView ?? false,
    hint: props.hintFacelets ?? !props.transparent,
  }));
  const backViewAnchorRef = useRef<HTMLButtonElement>(null);
  const { rows } = useSimMasks();
  const mask = useMemo(() => isPresetMask(stage) ? presetMaskFn(props.order, stage, rows) : undefined, [stage, rows, props.order]);
  return <div className="cuber-recon-preview">
    <SharedCuberReconPlayer {...props}
    durationMs={timed}
    sceneStart={hands || timed ? start : 0}
    renderScene={hands ? controls => <ReconFingertricks {...controls} key={source}
      alg={solution} scramble={props.anchorAtEnd ? props.scramble : props.scramble + ' ' + inspection} anchorAtEnd={props.anchorAtEnd}
      stage={stage} orientation={orientation} mask={mask} hint={hint} /> : undefined}
    backView={backView && !hands}
    hintFacelets={hint}
    backViewAnchorRef={hint ? undefined : backViewAnchorRef}
    stickering={stage} stickeringOrientation={orientation} stickeringOverride={mask}
    leadingControls={!props.mirror && <StickeringSelect puzzleKind={props.order as 2 | 3 | 4 | 5 | 6 | 7}
      value={stage} onChange={setStage} orientation={orientation} onOrientationChange={isPresetMask(stage) ? undefined : setOrientation} editable={false} />}
    trailingControls={<SettingsPopover label={tr({ zh: '播放设置', en: 'Playback settings' })}
      triggerRef={backViewAnchorRef} triggerClassName="playback-bar-btn" panelClassName="cuber-recon-options">
      {durationMs && <LiquidGlassChips ariaLabel={tr({ zh: '播放节奏', en: 'Playback pace' })}
        value={pace} onChange={setPace} className="recon-pace"
        items={[
          { value: 'demo', label: tr({ zh: '演示', en: 'Demo' }) },
          { value: 'actual', label: actualLabel,
            title: tr({ zh: '按选手成绩平均分配每步用时', en: 'Divide the solve time evenly across moves' }) },
        ]} />}
      {!hands && <BoolToggle className="cuber-recon-backview-control" label={tr({ zh: '小窗', en: 'Back view' })} value={backView}
        onChange={value => setBackViewOptions(options => resolveBackViewOptions({ ...options, backView: value }))} />}
      <BoolToggle label={tr({ zh: '提示贴片', en: 'Hint facelets' })} value={hint} disabled={props.transparent}
        onChange={value => {
          if (value) setShowHands(false);
          setBackViewOptions(options => resolveBackViewOptions({ ...options, hint: value }, 'hint'));
        }} />
      {supported && <BoolToggle label={tr({ zh: '指法', en: 'Finger tricks' })}
        value={hands} onChange={value => {
          if (value) setBackViewOptions(options => ({ ...options, hint: false }));
          setShowHands(value);
        }} />}
    </SettingsPopover>}
    controlLabels={{
      skipStart: tr({ zh: '回到起点', en: 'Skip to start' }), stepBack: tr({ zh: '上一步', en: 'Step back' }),
      play: tr({ zh: '播放', en: 'Play' }), pause: tr({ zh: '暂停', en: 'Pause' }),
      stepForward: tr({ zh: '下一步', en: 'Step forward' }), skipEnd: tr({ zh: '跳到末尾', en: 'Skip to end' }),
      scrub: tr({ zh: '拖动播放进度', en: 'Scrub playback' }),
    }} />
    {!hands && showScrambleNet && !props.mirror && props.scramble.trim() && <div className="cuber-recon-scramble-net"
      role="img" aria-label={tr({ zh: '打乱平面展开图', en: 'Scramble net' })}>
      <ScramblePreview2D event={String(props.order).repeat(3)} scramble={props.scramble} size={44} />
    </div>}
  </div>;
}
