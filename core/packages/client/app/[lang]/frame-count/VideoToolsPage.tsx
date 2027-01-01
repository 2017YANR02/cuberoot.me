'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { videoScramble } from '@cuberoot/shared/recon-video-run';
import { Clapperboard, Film, HelpCircle, MonitorDown, Scissors, Timer } from '@app-foundation/icons/lucide';
import dynamic from 'next/dynamic';
import { parseAsInteger, parseAsStringEnum, useQueryState } from 'nuqs';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import Link from '@/components/AppLink';
import { EventIcon } from '@/components/EventIcon';
import HeaderToggles from '@/components/HeaderToggles';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import PageBackLink from '@/components/PageBackLink';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { T } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import { formatReconSingle } from '@/lib/recon-utils';
import { trialEvent } from '@/lib/video-recon/review-target';
import { VIDEO_EVENTS, type VideoEvent } from '@/lib/video-recon/multi/types';
import { useRunTarget } from '../video-recon/useRunTarget';
import type { VideoReconHandoff } from '../video-recon/VideoReconClient';
import { SendToFilm, type FilmHandoff } from './film/handoff';
import FrameVideoWorkspace from './FrameCountPage';
import FrameReviewSetup, { ReviewHeaderSlot } from './FrameReviewSetup';
import { ClearButton } from '@/components/ClearButton';

export const VideoReconWorkspace = dynamic(
  () => import('../video-recon/VideoReconClient').then(module => module.VideoReconWorkspace),
  { loading: VideoToolsLoading },
);
const FilmEditor = dynamic(() => import('./film/FilmEditor'), { loading: VideoToolsLoading });
const MODES = ['frames', 'cut', 'film', 'detector', 'record'] as const;
export type VideoToolMode = (typeof MODES)[number];
const subscribe = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function VideoToolsLoading() {
  const t = useT();
  return <div className="fc-review-loading fc-panel" data-site-surface="panel">
    <LoadingIndicator>{t('正在载入视频工具', 'Loading video tools')}</LoadingIndicator>
  </div>;
}

export default function VideoToolsPage({ title }: { title: string }) {
  const t = useT();
  const [requestedMode, setMode] = useQueryState('mode', parseAsStringEnum<VideoToolMode>([...MODES]).withDefault('frames').withOptions({ history: 'push' }));
  const [reviewEvent, setReviewEvent] = useQueryState('event', parseAsStringEnum<VideoEvent>([...VIDEO_EVENTS]).withDefault('333'));
  const [reviewRecon] = useQueryState('reviewRecon', parseAsInteger);
  const [verifyRecon] = useQueryState('verifyRecon', parseAsInteger);
  const [localReview] = useQueryState('localReview');
  const admin = useIsAdmin();
  // The static shell cannot know the URL mode. Never paint the frame counter
  // (or mount its player) while opening a different tool in a new document.
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const trial = useRunTarget(hydrated && requestedMode === 'detector' && admin && reviewRecon !== null && reviewRecon > 0 && reviewRecon <= 999999999
    && verifyRecon === null && !localReview ? reviewRecon : undefined);
  if (!hydrated) return <main className="video-tools-page" aria-busy="true" />;
  const { solve, id } = trial;
  if (id && (trial.failed || (solve && trialEvent(solve) !== reviewEvent))) {
    return <main className="video-tools-page">
      <div className="video-four-set">
        <Link href={`/recon/${id}`} target="_blank" rel="noopener" prefetch={false}>{t('查看原复盘', 'View reconstruction')}</Link>
        {trial.failed ? <button className="btn-secondary" type="button" onClick={trial.retry}>
          {t('重试读取打乱', 'Retry loading scramble')}</button>
          : <span role="alert">{t('项目或打乱不匹配', 'Event or scramble mismatch')}</span>}
      </div>
    </main>;
  }
  const target = solve && {
    scramble: videoScramble(solve), seconds: solve.rawTime && solve.rawTime > 0 ? solve.rawTime : undefined,
    origin: <div className="video-review-origin">
      <Link href={`/recon/${solve.id}`} target="_blank" rel="noopener" prefetch={false}>
        <span>{formatReconSingle(solve.event, solve.value, solve.rawTime)}</span>
        <EventIcon event={reviewEvent} />
        <strong dir="auto">{solve.person}</strong>
      </Link>
    </div>,
  };
  return <VideoToolsWorkspace title={title} mode={requestedMode} setMode={setMode}
    key={id && `${trial.revision}-${id}`} reviewEvent={reviewEvent} onEventChange={setReviewEvent}
    trial={id ? target ?? null : undefined} />;
}

type Submission = Omit<ComponentProps<typeof FrameReviewSetup>, 'active' | 'initial' | 'onRecord' | 'onScrambleChange' | 'children'> & {
  options?: ReactNode;
  onEditRange: () => void;
};

// Only the standalone host owns URL state. A submission keeps its competition and draft in place.
export function VideoToolsWorkspace({ title, mode, setMode, trial, reviewEvent, onEventChange, submission, children }: {
  title: string;
  mode: VideoToolMode;
  setMode: (mode: VideoToolMode) => void;
  trial?: ComponentProps<typeof VideoReconWorkspace>['trial'];
  reviewEvent?: VideoEvent;
  onEventChange?: (event: VideoEvent) => void;
  submission?: Submission;
  children?: ReactNode;
}) {
  const t = useT();
  const [hasOpenedFrames, setHasOpenedFrames] = useState(false);
  const [hasOpenedRecon, setHasOpenedRecon] = useState(false);
  const [lastReconMode, setLastReconMode] = useState<Exclude<VideoToolMode, 'frames' | 'cut' | 'film'>>('detector');
  const [handoff, setHandoff] = useState<VideoReconHandoff>();
  const [timerBusy, setTimerBusy] = useState(false);
  const [reviewBarSlot, setReviewBarSlot] = useState<HTMLDivElement | null>(null);
  const [incoming, setIncoming] = useState<FilmHandoff>();
  const [hasOpenedFilm, setHasOpenedFilm] = useState(false);
  const film = mode === 'film';
  const editing = mode === 'frames' || mode === 'cut';
  const embedded = !!submission;
  const reviewingExisting = trial !== undefined;
  const selecting = mode === 'detector' && !children;

  useEffect(() => {
    if (embedded && mode !== 'record') setTimerBusy(false);
    if (editing) setHasOpenedFrames(true);
    else if (mode === 'film') setHasOpenedFilm(true);
    else {
      setHasOpenedRecon(true);
      if (!embedded) setLastReconMode(mode);
    }
  }, [editing, mode, embedded]);

  const replace = useRef(submission?.onReplace);
  useEffect(() => { replace.current = submission?.onReplace; }, [submission?.onReplace]);
  const acceptRecording = useCallback((file: File) => {
    replace.current?.(file);
    setMode('detector');
  }, [setMode]);
  const help = editing ? t('逐帧计时说明', 'Frame-by-frame timing guide') : t('视频复盘说明', 'Video reconstruction guide');
  const tabs = [
    { value: 'frames' as const, label: t('数帧', 'Frame count'), Icon: Timer },
    { value: 'cut' as const, label: t('截取片段', 'Trim'), Icon: Scissors },
    { value: mode === 'record' ? mode : lastReconMode, label: <T zh="视频复盘" en={
      <abbr aria-label="Video reconstruction">Video recon<span className="max-lg:hidden">struction</span></abbr>
    } />, Icon: Film },
    { value: 'film' as const, label: t('比赛成片', 'Competition film'), Icon: Clapperboard },
  ];

  const Root = submission ? 'div' : 'main';
  return <Root className={editing ? 'video-tools-page frame-count-page' : 'video-tools-page'}>
    {!(reviewingExisting && mode === 'detector') && <div className="fc-top-bar" ref={setReviewBarSlot}>
      <header className="fc-header">
        <PageBackLink target={submission ? '_blank' : undefined} />
        <h1 className="fc-title">
          {title}
          {!film && <Tooltip content={help}>{tip => <Link {...tip}
            target={submission ? '_blank' : undefined} href={editing ? '/frame-count-about' : '/video-recon-about'} className="fc-title-help touch-target" aria-label={help}>
            <HelpCircle size={18} strokeWidth={1.75} aria-hidden />
          </Link>}</Tooltip>}
        </h1>
        <fieldset className="segment-fieldset" disabled={timerBusy}>
            <LiquidGlassChips
              ariaLabel={title}
              items={tabs.map(({ value, label, Icon }) => ({ value, label: <><Icon size={16} aria-hidden />{label}</> }))}
              value={mode}
              onChange={value => { if (value !== mode) void setMode(value); }}
            />
          </fieldset>
        <Link target={submission ? '_blank' : undefined} className="fc-offline-link" href="/download#frame-count-desktop" aria-label={t('离线桌面版', 'Offline desktop app')}>
          <MonitorDown size={15} strokeWidth={1.75} aria-hidden />
          <span>{t('离线桌面版', 'Offline desktop app')}</span>
        </Link>
        {film && <HeaderToggles />}
      </header>
      {submission && !selecting &&
        <ClearButton variant="standalone" ariaLabel={t('关闭', 'Close')} onClick={submission.onClose} />}
    </div>}
    {(editing || hasOpenedFrames) && <FrameVideoWorkspace active={editing} cutting={mode === 'cut'} reviewBarSlot={reviewBarSlot}
      initialFile={submission?.file} onReconstruct={next => {
        submission?.onEditRange();
        if (submission && submission.file !== next.file) submission.onReplace(next.file);
        setHandoff(next);
        void setMode('detector');
      }} />}
    {(film || hasOpenedFilm) && <FilmEditor active={film} incoming={incoming} consume={setIncoming} />}
    <div className="fc-review" data-mode={mode} data-trial={reviewingExisting || undefined} hidden={editing || film}>
      <SendToFilm.Provider value={solve => { setIncoming(solve); void setMode('film'); }}>
        <ReviewHeaderSlot.Provider value={reviewBarSlot}>
          {submission ? <>
            <FrameReviewSetup {...submission} active={selecting}
              initial={handoff?.file === submission.file ? handoff : undefined}
              onRecord={reviewEvent ? () => setMode('record') : undefined}>
              {submission.options}
            </FrameReviewSetup>
            {children}
            {mode === 'record' && <VideoReconWorkspace mode="record" reviewEvent={reviewEvent}
              onTimerBusyChange={setTimerBusy}
              timerSource={{ scramble: submission.scramble, recordOnly: true, onReviewFile: acceptRecording,
                onSelectFile: acceptRecording, captureOptions: <button type="button" className="btn-secondary"
                  onClick={() => setMode('detector')}>{t('返回视频复盘', 'Back to video reconstruction')}</button> }} />}
          </> : ((!editing && !film) || hasOpenedRecon) && <VideoReconWorkspace mode={editing || film ? null : mode}
            handoff={handoff} trial={trial} fileSetup={FrameReviewSetup} onModeChange={setMode} onTimerBusyChange={setTimerBusy}
            reviewEvent={reviewEvent} onEventChange={onEventChange} />}
        </ReviewHeaderSlot.Provider>
      </SendToFilm.Provider>
      {!reviewingExisting && <aside className="fc-panel fc-review-guide" data-site-surface="panel">
        <div className="fc-marks-empty">
          <h2 className="fc-marks-empty-heading">{t('怎么复盘', 'How to reconstruct a solve')}</h2>
          <ol className="fc-marks-empty-steps">
            <li>{t('选择项目，导入视频或用摄像头录制。', 'Choose an event and import or record a video.')}</li>
            <li>{t('选取还原区间，有打乱就填入。', 'Select the solve and enter the scramble if you have it.')}</li>
            <li>{t('开始复盘，点击每一步回看原片。', 'Start reconstruction and select a move to check it in the video.')}</li>
          </ol>
        </div>
      </aside>}
    </div>
  </Root>;
}
