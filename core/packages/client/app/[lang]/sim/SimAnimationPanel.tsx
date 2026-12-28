'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { ArrowLeftRight, Maximize2, Minimize2, X } from '@app-foundation/icons/lucide';
import { useMediaQuery } from '@/hooks/useIsMobile';
import { useSimText as useT } from './useSimText';
import PlaybackBar, { PlaybackBackViewButton, resolveBackViewOptions } from '@/components/PlaybackBar';
import { CompactSelect } from '@/components/CompactSelect';
import { SettingsPopover } from '@/components/TrainingSettings';
import { Tooltip } from '@/components/Tooltip';
import { runPlayerFullscreenTransition } from '@/lib/view-transition';
import { SIM_MAX_TPS, SIM_MIN_TPS, simSpeedToTps, simTpsToSpeed } from '@/lib/sim_timing';
import { Slider, Toggle, type SimSettings, type SliderUnit } from './SettingDrawer';
import type World from './engine/world';
import tweener, { type Tween } from './engine/tweener';
import './player-controls.css';
import './sim.css';

// Match the compact playback rules in player-controls.css; keep hydration deterministic.
const COMPACT_PLAYBACK = '(pointer: coarse) and (max-width: 767px), (pointer: coarse) and (orientation: landscape) and (min-width: 560px) and (max-height: 600px)';
const UNIT_TPS: SliderUnit = { to: simSpeedToTps, from: simTpsToSpeed, min: SIM_MIN_TPS, max: SIM_MAX_TPS, rangeInUnits: true, step: 0.1, decimals: 1 };

type PlaybackProps = Omit<ComponentProps<typeof PlaybackBar>, 'layout' | 'leading' | 'trailing' | 'labels'> & {
  settings: SimSettings;
  onSettingsChange(settings: SimSettings): void;
  backViewButton?: ReactNode;
  onResetView?: () => void;
  canvasTools?: ReactNode;
  options?: ReactNode;
  fullscreenButton?: ReactNode;
  settingsButtonRef?: RefObject<HTMLButtonElement | null>;
  preparation?: number | null;
  lesson?: boolean;
  endAnchor?: boolean;
};

export function SimPlaybackControls({
  settings, onSettingsChange, backViewButton, onResetView, canvasTools, options, fullscreenButton, settingsButtonRef,
  preparation, lesson = false, endAnchor = true, ...transport
}: PlaybackProps) {
  const t = useT();
  const controls = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const row = controls.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 390));
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  const compactPlayback = useMediaQuery(COMPACT_PLAYBACK) || narrow;
  const playbackMode = endAnchor ? settings.playbackMode : 'moves';
  const anchorSelect = <div className="sim-toggle sim-anchor-setting">
    <span>{t('锚定', 'Anchor')}</span>
    <CompactSelect
      value={playbackMode}
      label={playbackMode === 'algorithm' ? t('终点', 'End') : t('起点', 'Start')}
      items={[
        { value: 'moves', label: t('起点', 'Start') },
        { value: 'algorithm', label: t('终点', 'End') },
      ]}
      disabled={!endAnchor}
      ariaLabel={t('锚定起点或终点', 'Anchor: keep the scramble start or the solve end fixed')}
      triggerTooltip={t('选择将公式的起点或终点固定为指定状态', 'Keep the start or end of the algorithm at the specified state')}
      triggerClassName="sim-anchor-trigger"
      popupClassName="sim-anchor-menu"
      showArrow
      onChange={playbackMode => onSettingsChange({ ...settings, playbackMode })}
    />
  </div>;

  const speedControl = <div className="sim-playback-speed">
    <Slider label="TPS" value={settings.speed} onChange={speed => onSettingsChange({ ...settings, speed })} unit={UNIT_TPS} title={t('每秒转动步数', 'Turns per second')} />
  </div>;
  return (
    <div ref={controls} className="sim-stage-controls" data-compact={compactPlayback || undefined}>
      {preparation != null && <output className="sim-preparing">
        {t('正在准备手部动作', 'Preparing hand movements')} {Math.min(99, Math.round(preparation * 100))}%
      </output>}
      <PlaybackBar layout={compactPlayback ? 'wide' : 'balanced'}
        {...transport}
        leading={compactPlayback ? undefined : speedControl}
        trailing={lesson && !compactPlayback ? fullscreenButton : <SettingsPopover
          label={t('播放设置', 'Playback settings')}
          className="sim-playback-settings"
          panelClassName="sim-playback-settings-panel"
          align="end"
          triggerRef={settingsButtonRef}
          triggerSuffix={fullscreenButton}
          iconSize={14}
          modal={compactPlayback}
        >
          {compactPlayback && speedControl}
          {!lesson && <div className="sim-view-tools" role="toolbar" aria-label={t('画布工具', 'Canvas tools')}>
            {backViewButton}
            {onResetView && <Tooltip content={t('恢复默认视角和缩放', 'Restore the default view and zoom')}>{tip =>
              <button {...tip} type="button" className="playback-bar-btn" onClick={onResetView}>{t('重置视角', 'Reset view')}</button>
            }</Tooltip>}
            {canvasTools}
          </div>}
          {!lesson && <div className="sim-playback-options">
            {anchorSelect}
            {options}
            <Toggle tooltip={t('切换逐步转动动画', 'Toggle animated turns during playback')} label={t('动画', 'Animation')} value={settings.animatePlayback !== false} onChange={animatePlayback => onSettingsChange({ ...settings, animatePlayback })} />
          </div>}
        </SettingsPopover>}
        labels={{
          skipStart: t('回到起点', 'Skip to start'),
          stepBack: t('上一步', 'Step back'),
          play: t('播放', 'Play'),
          pause: t('暂停', 'Pause'),
          stepForward: t('下一步', 'Step forward'),
          skipEnd: t('跳到末尾', 'Skip to end'),
          scrub: t('拖动播放进度', 'Scrub playback'),
        }}
      />
    </div>
  );
}

export function SimFullscreenButton({ fullscreen, setFullscreen }: {
  fullscreen: boolean; setFullscreen(value: boolean): void;
}) {
  const t = useT();
  const label = fullscreen ? t('退出全屏', 'Exit fullscreen') : t('全屏魔方', 'Fullscreen cube');
  return <Tooltip content={label}>{tip => <button {...tip} type="button" className="playback-bar-btn"
    onClick={() => runPlayerFullscreenTransition(() => setFullscreen(!fullscreen))} aria-label={label}>
    {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
  </button>}</Tooltip>;
}

export function SimBackViewButton({ settings, onSettingsChange, buttonRef }: {
  settings: SimSettings; onSettingsChange(settings: SimSettings): void; buttonRef: RefObject<HTMLButtonElement | null>;
}) {
  const t = useT();
  return <PlaybackBackViewButton buttonRef={buttonRef} visible={settings.backView} toggle
    onClick={() => onSettingsChange(resolveBackViewOptions({ ...settings, backView: !settings.backView }))}
    showLabel={t('显示背面视图', 'Show back view')} hideLabel={t('关闭背面视图', 'Hide back view')} />;
}

// Both the companion image and the rear camera use this square.
export function layoutSimOverlay(container: HTMLElement) {
  const size = Math.round(Math.min(184, Math.max(104, Math.min(container.clientWidth, container.clientHeight) * .3)));
  const px = size + 'px';
  if (container.style.getPropertyValue('--sim-float-size') !== px) container.style.setProperty('--sim-float-size', px);
  return size;
}

type PanelProps = Pick<ComponentProps<'div'>, 'onMouseDownCapture' | 'onDoubleClick' | 'children'> & {
  containerRef: RefObject<HTMLDivElement | null>;
  backFrameRef?: RefObject<HTMLDivElement | null>;
  active?: boolean; flat?: boolean; imageSwapped?: boolean;
  showFrame: boolean; backView: boolean; onSwap(): void; onHide(): void;
  beforeCanvas?: ReactNode; belowCanvas?: ReactNode;
  playbackRef?: ComponentProps<'div'>['ref'];
  playback?: ReactNode;
  boardBg: SimSettings['boardBg'];
};

export function SimAnimationPanel({
  containerRef, backFrameRef, active = true, flat, imageSwapped, showFrame, backView, onSwap, onHide,
  beforeCanvas, belowCanvas, playbackRef, playback, boardBg, children, ...events
}: PanelProps) {
  const t = useT();
  const swap = t('交换主视图与背面视图', 'Swap main / back view');
  const hide = t('关闭背面视图', 'Hide back view');
  return <div className="sim-stage" data-board-bg={boardBg} data-player-fullscreen-surface={active ? '' : undefined}>
    {beforeCanvas}
    <div ref={containerRef} {...events}
      className={`sim-canvas-wrap puzzle-art${flat ? ' sim-canvas-wrap--net' : ''}${imageSwapped ? ' sim-canvas-wrap--imgswap' : ''}`}>
      {children}
      {backFrameRef && <div ref={backFrameRef} className="sim-backview" aria-hidden
        style={{ display: showFrame ? 'block' : 'none', visibility: backView ? undefined : 'hidden' }} />}
      {showFrame && backView && <>
        <Tooltip placement="bottom" content={swap}>{tip => <button {...tip} type="button"
          className="sim-backview-swap" onClick={onSwap} aria-label={swap}>
          <ArrowLeftRight size={14} />
        </button>}</Tooltip>
        <Tooltip content={hide}>{tip => <button {...tip} type="button"
          className="sim-float-close sim-float-close--backview" onClick={onHide} aria-label={hide}>
          <X size={12} />
        </button>}</Tooltip>
      </>}
    </div>
    {belowCanvas}
    <div className="sim-playback-under" ref={playbackRef}>{playback}</div>
  </div>;
}

// The simulator editor can additionally fold the completed swing into its move history.
export function swapSimView(world: World, pending: RefObject<Tween | null>, onFinish?: (world: World) => void) {
  if (pending.current) tweener.finish(pending.current);
  const begin = world.scene.rotation.y;
  const end = begin + Math.PI;
  pending.current = tweener.tween(begin, end, 16, value => {
    world.scene.rotation.y = value;
    world.scene.updateMatrix();
    world.dirty = true;
    if (value < end) return false;
    pending.current = null;
    onFinish?.(world);
    return true;
  });
}
