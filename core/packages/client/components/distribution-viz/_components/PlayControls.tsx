'use client';
// NOTE: 播放控制组件 — 播放/暂停 + 进度条 + 速度 + 同步模式

import { useCallback, useEffect } from 'react';
import { useVizStore } from '../_stores/viz_store';
import PlaybackScrubber from '@/components/PlaybackScrubber';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Pause, Play } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';

export default function PlayControls() {
  const t = useT();
  const isPlaying = useVizStore(s => s.isPlaying);
  const playSpeed = useVizStore(s => s.playSpeed);
  const currentFrame = useVizStore(s => s.currentFrame);
  const maxFrame = useVizStore(s => s.maxFrame);
  const syncMode = useVizStore(s => s.syncMode);
  const players = useVizStore(s => s.players);

  const setPlaying = useVizStore(s => s.setPlaying);
  const setPlaySpeed = useVizStore(s => s.setPlaySpeed);
  const setFrame = useVizStore(s => s.setFrame);
  const setSyncMode = useVizStore(s => s.setSyncMode);

  const togglePlay = useCallback(() => {
    const s = useVizStore.getState();
    if (s.isPlaying) {
      setPlaying(false);
    } else {
      // 如果已到末尾，从头开始
      if (s.currentFrame >= s.maxFrame) setFrame(0);
      setPlaying(true);
    }
  }, [setPlaying, setFrame]);

  const stepForward = useCallback((n: number) => {
    const s = useVizStore.getState();
    setFrame(Math.min(s.currentFrame + n, s.maxFrame));
  }, [setFrame]);

  const stepBackward = useCallback((n: number) => {
    const s = useVizStore.getState();
    setFrame(Math.max(s.currentFrame - n, 0));
  }, [setFrame]);

  // NOTE: 键盘快捷键（Space / 方向键）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !useVizStore.getState().maxFrame) return;
      const tag = (e.target as HTMLElement).tagName?.toLowerCase();
      if ((tag === 'button' && e.code === 'Space') || tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepForward(e.shiftKey ? 20 : 1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepBackward(e.shiftKey ? 20 : 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, stepForward, stepBackward]);

  if (maxFrame === 0 && players.length < 2) return null;
  const playLabel = isPlaying ? t('暂停', 'Pause') : t('播放', 'Play');
  return (
    <div className="controls">
      <button type="button" disabled={!maxFrame} className="ctrl-btn" title={playLabel + ' (Space)'} aria-label={playLabel} onClick={togglePlay}>
        {isPlaying ? <Pause fill="currentColor" size={21} /> : <Play fill="currentColor" size={21} />}
      </button>
      <PlaybackScrubber step={currentFrame} total={maxFrame} onScrub={setFrame}
        ariaLabel={t('播放进度', 'Playback position')} />
      <CompactSelect showArrow variant="plain" ariaLabel={t('播放速度', 'Playback speed')} side="top"
        items={[1, 3, 10].map(value => ({ value, label: value + '×' }))}
        label={playSpeed + '×'} value={playSpeed} onChange={setPlaySpeed} />
      {players.length > 1 && (
        <LiquidGlassChips ariaLabel={t('同步方式', 'Sync by')} value={syncMode} onChange={setSyncMode}
          items={[{ value: 'solve', label: t('把数', 'Solves') }, { value: 'date', label: t('日期', 'Date') }]} />
      )}
    </div>
  );
}
