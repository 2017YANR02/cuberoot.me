'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Clapperboard, Film, HelpCircle, MonitorDown, Scissors, Timer } from '@app-foundation/icons/lucide';
import dynamic from 'next/dynamic';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from '@/components/AppLink';
import HeaderToggles from '@/components/HeaderToggles';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import PageBackLink from '@/components/PageBackLink';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { T } from '@/i18n/tr';
import { VIDEO_EVENTS, type VideoEvent } from '@/lib/video-recon/multi/types';
import type { VideoReconHandoff } from '../video-recon/VideoReconClient';
import { SendToFilm, type FilmHandoff } from './film/handoff';
import FrameCountPage from './FrameCountPage';

const VideoReconWorkspace = dynamic(
  () => import('../video-recon/VideoReconClient').then(module => module.VideoReconWorkspace),
  { loading: VideoToolsLoading },
);
const FilmEditor = dynamic(() => import('./film/FilmEditor'), { loading: VideoToolsLoading });
const MODES = ['frames', 'cut', 'film', 'detector', 'record'] as const;
type Mode = (typeof MODES)[number];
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
  const [requestedMode, setMode] = useQueryState('mode', parseAsStringEnum<Mode>([...MODES]).withDefault('frames').withOptions({ history: 'push' }));
  const [reviewEvent, setReviewEvent] = useQueryState('event', parseAsStringEnum<VideoEvent>([...VIDEO_EVENTS]).withDefault('333'));
  // The prerendered shell is the same for every query. Read the mode after hydration.
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const mode = hydrated ? requestedMode : 'frames';
  const [hasOpenedFrames, setHasOpenedFrames] = useState(false);
  const [hasOpenedRecon, setHasOpenedRecon] = useState(false);
  const [lastReconMode, setLastReconMode] = useState<Exclude<Mode, 'frames' | 'cut' | 'film'>>('detector');
  const [handoff, setHandoff] = useState<VideoReconHandoff>();
  const [timerBusy, setTimerBusy] = useState(false);
  const [reviewBarSlot, setReviewBarSlot] = useState<HTMLDivElement | null>(null);
  const [incoming, setIncoming] = useState<FilmHandoff>();
  const [hasOpenedFilm, setHasOpenedFilm] = useState(false);
  const film = mode === 'film';
  const editing = mode === 'frames' || mode === 'cut';

  useEffect(() => {
    if (!hydrated) return;
    if (editing) setHasOpenedFrames(true);
    else if (mode === 'film') setHasOpenedFilm(true);
    else {
      setHasOpenedRecon(true);
      setLastReconMode(mode);
    }
  }, [editing, hydrated, mode]);

  const help = editing ? t('逐帧计时说明', 'Frame-by-frame timing guide') : t('视频复盘说明', 'Video reconstruction guide');
  const tabs = [
    { value: 'frames' as const, label: t('数帧', 'Frame count'), Icon: Timer },
    { value: 'cut' as const, label: t('裁切', 'Cut'), Icon: Scissors },
    { value: lastReconMode, label: <T zh="视频复盘" en={
      <abbr aria-label="Video reconstruction">Video recon<span className="max-lg:hidden">struction</span></abbr>
    } />, Icon: Film },
    { value: 'film' as const, label: t('比赛成片', 'Competition film'), Icon: Clapperboard },
  ];

  return <main className={editing ? 'video-tools-page frame-count-page' : 'video-tools-page'}>
    <div className="fc-top-bar" ref={setReviewBarSlot}>
      <header className="fc-header">
        <PageBackLink />
        <h1 className="fc-title">
          {title}
          {!film && <Tooltip content={help}>{tip => <Link {...tip}
            href={editing ? '/frame-count-about' : '/video-recon-about'} className="fc-title-help touch-target" aria-label={help}>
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
        <Link className="fc-offline-link" href="/download#frame-count-desktop" aria-label={t('离线桌面版', 'Offline desktop app')}>
          <MonitorDown size={15} strokeWidth={1.75} aria-hidden />
          <span>{t('离线桌面版', 'Offline desktop app')}</span>
        </Link>
        {!editing && <HeaderToggles />}
      </header>
    </div>
    {(editing || hasOpenedFrames) && <FrameCountPage active={editing} cutting={mode === 'cut'} reviewBarSlot={reviewBarSlot} onReconstruct={next => {
      setHandoff(next);
      void setMode('detector');
    }} />}
    {(film || hasOpenedFilm) && <FilmEditor active={film} incoming={incoming} consume={setIncoming} />}
    <div className="fc-review" data-mode={mode} hidden={editing || film}>
      <SendToFilm.Provider value={solve => { setIncoming(solve); void setMode('film'); }}>
        {((!editing && !film) || hasOpenedRecon) && <VideoReconWorkspace mode={editing || film ? null : mode}
          handoff={handoff} onModeChange={setMode} onTimerBusyChange={setTimerBusy}
          reviewEvent={reviewEvent} onEventChange={setReviewEvent} />}
      </SendToFilm.Provider>
      <aside className="fc-panel fc-review-guide" data-site-surface="panel">
        <div className="fc-marks-empty">
          <h2 className="fc-marks-empty-heading">{t('怎么复盘', 'How to reconstruct a solve')}</h2>
          <ol className="fc-marks-empty-steps">
            <li>{t('选择项目，导入视频或用摄像头录制。', 'Choose an event and import or record a video.')}</li>
            <li>{t('选取还原区间，有打乱就填入。', 'Select the solve and enter the scramble if you have it.')}</li>
            <li>{t('开始复盘，点击每一步回看原片。', 'Start reconstruction and select a move to check it in the video.')}</li>
          </ol>
        </div>
      </aside>
    </div>
  </main>;
}
