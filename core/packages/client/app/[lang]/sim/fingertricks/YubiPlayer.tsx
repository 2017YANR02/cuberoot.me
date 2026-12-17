import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { ChevronLeft, ChevronRight, LockKeyhole, LockKeyholeOpen, Pause, Play, SkipBack, SkipForward } from '@app-foundation/icons/lucide';
import { CompactSelect } from '@/components/CompactSelect';
import { useFingerT as useT } from './finger-locale';
import { displayRoute, options, section } from './yubi-engine';
import { cubeStyles, gripChange, pauseText, side, trick } from './yubi-labels';
import type { Frame, Route, Stage } from './yubi-types';
import type { Configure, Ready, Settings } from './useYubi';
import { YubiTimeline } from './YubiTimeline';

// CSS color-mix() serializes as color(srgb ...) in Chromium. Three's parser
// expects RGB values, so resolve the theme through the browser's color parser.
function styleScene(host: HTMLElement, player: Stage) {
  const color = getComputedStyle(host).backgroundColor;
  const srgb = color.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/);
  player.scene.background.setStyle(srgb ? 'rgb(' + srgb.slice(1).map(n => Math.round(Number(n) * 255)).join(',') + ')' : color);
  player.camera.zoom = 1.33 * Math.min(1, host.clientWidth / Math.max(1, host.clientHeight));
  player.camera.updateProjectionMatrix();
  player.needsRender = true;
}

type Props = {
  ctl: Ready; settings: Settings; configure: Configure; stage: RefObject<Stage | null>;
  yubi: boolean; notation(next: boolean): void; paused: boolean;
};
export function YubiPlayer({ ctl, settings, configure, stage, yubi, notation, paused }: Props) {
  const t = useT();
  const { doc, engine, target, setActive, setPlayable } = ctl;
  const { route } = doc;
  const { view, style, even, cubeU, cubeF } = settings;
  const mount = useRef<HTMLDivElement>(null);
  const cursor = useRef(0);
  const until = useRef<{ end: number; step: number } | null>(null);
  const [frame, setFrame] = useState<Frame>({ time: 0, duration: 0, index: 0 });
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState<{ source: Route; view: Route; even: boolean }>();
  const [failed, setFailed] = useState(false);
  const [timing, setTiming] = useState<{ source: Route; view: Route; even: boolean }>();
  const [attempt, retry] = useState(0);
  const loaded = ready?.source === route && ready.even === even;
  const schedule = loaded ? ready.view : timing?.source === route && timing.even === even ? timing.view : route;
  const fallbackIndex = Math.max(0, Math.min(target.step, route.moves.length - 1));
  const index = loaded && route.moves[frame.index] ? frame.index : fallbackIndex;
  const move = route.moves[index];
  const timedMove = schedule.moves[index] ?? move;
  const adjustment = schedule.displayAdjustments?.[timedMove.path_index];
  const { part, local, n } = section(doc, index);
  const locked = part.request.constraints.some(pin => pin.pos === local && pin.action_id);
  const styles = cubeStyles(t, settings.compare);
  const views: Record<string, string> = { right: t('右侧', 'Right'), front: t('正面', 'Front'), left: t('左侧', 'Left'), top: t('顶视', 'Top') };
  const real = settings.speed === 'real' && !!doc.seconds;
  const speed = !real && settings.speed === 'real' ? '1' : settings.speed;
  const speeds = ['0.25', '0.5', '1', '1.5', '2'].map(value => ({ value, label: value + '×' }));
  if (doc.seconds) speeds.push({ value: 'real', label: t('实际用时', 'Real time', '実時間') });
  const jump = useCallback((time: number, step?: number) => {
    const player = stage.current;
    if (!player?.route) return;
    until.current = null;
    player.playing = false;
    setRunning(false);
    player.seek(time);
    if (step !== undefined) {
      cursor.current = step;
      setFrame(f => ({ ...f, index: step }));
    }
  }, [stage]);
  useEffect(() => {
    const host = mount.current!;
    const observer = new MutationObserver(recolor);
    function recolor() {
      const player = stage.current;
      if (!player?.route || !host.clientHeight) return;
      styleScene(host, player);
    }
    const resize = new ResizeObserver(recolor);
    resize.observe(host);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    return () => { observer.disconnect(); resize.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, [stage, attempt]);
  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    until.current = null;
    setRunning(false);
    setFailed(false);
    void (async () => {
      const timed = await displayRoute(engine, route, even, signal);
      if (signal.aborted) return;
      setTiming({ source: route, view: timed, even });
      const host = mount.current!;
      const player = stage.current ??= new engine.lib.ScheduleStage(host, value => {
        const stop = until.current;
        if (stop && value.time >= stop.end - 1e-7) {
          until.current = null;
          player.playing = false;
          setRunning(false);
          if (value.time > stop.end + 1e-7) player.seek(stop.end);
          setFrame({ ...value, time: stop.end, index: stop.step });
          cursor.current = Math.min(stop.step + 1, player.route.moves.length - 1);
          return;
        }
        if (!stop) cursor.current = value.index;
        setFrame(stop ? { ...value, index: stop.step } : value);
        if (value.time >= value.duration) setRunning(false);
      }, () => {});
      await player.load(timed);
      if (signal.aborted) return;
      styleScene(host, player);
      setReady({ source: route, view: player.route, even });
      setPlayable(route);
    })().catch(() => { if (!signal.aborted) setFailed(true); });
    return () => {
      abort.abort();
      setPlayable(undefined);
      if (stage.current) stage.current.playing = false;
    };
  }, [engine, route, even, attempt, stage, setPlayable]);
  const lastTarget = useRef<{ route: Route; target: Ready['target'] } | null>(null);
  const lastIndex = useRef(0);
  useEffect(() => {
    if (!loaded) return;
    const same = lastTarget.current?.route === route && lastTarget.current.target === target;
    const step = same ? lastIndex.current : target.step;
    const rg = !same && target.regrip !== undefined ? ready.view.regrips[target.regrip] : undefined;
    jump((!same ? target.time : undefined) ?? rg?.start ?? (step ? ready.view.moves[step]?.start : ready.view.playback_start) ?? 0, step);
    lastTarget.current = { route, target };
  }, [loaded, ready, route, target, jump]);
  useEffect(() => {
    if (!loaded || !stage.current) return;
    const player = stage.current;
    player.view(view);
    player.needsRender = true;
  }, [loaded, view, stage]);
  useEffect(() => {
    const player = stage.current;
    if (!loaded || !player) return;
    let stale = false;
    const apply = async () => {
      if (player.cubeStyle !== style) await player.setCubeStyle(style);
      if (!stale) {
        engine.lib.paint(player, { cubeU, cubeF });
        player.needsRender = true;
      }
    };
    void apply().catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [engine, loaded, ready, style, cubeU, cubeF, stage]);
  useEffect(() => {
    const player = stage.current;
    if (loaded && player) player.speed = real ? (player.duration - (player.route.playback_start || 0)) / doc.seconds! : Number(speed) * 2;
  }, [loaded, stage, real, speed, doc.seconds, ready]);
  useEffect(() => {
    if (loaded) { lastIndex.current = index; setActive(index); }
  }, [index, loaded, setActive]);
  useEffect(() => {
    if (paused && stage.current?.playing) jump(stage.current.time);
  }, [paused, stage, jump]);

  function skip(action: 'prev' | 'next' | 'first' | 'last') {
    const player = stage.current;
    if (!loaded || !player) return;
    const next = engine.lib.stepTarget(action, cursor.current, route.moves.length, index);
    const m = player.route.moves[next.selected];
    jump(action === 'first' ? player.route.playback_start || 0 : action === 'last' ? player.duration : m.start, next.selected);
    cursor.current = next.cursor;
    if (next.play !== null) {
      until.current = { end: Math.min(player.duration, Math.max(m.end, m.start + .001)), step: next.selected };
      player.playing = true;
      setRunning(true);
    }
  }
  function toggle() {
    const player = stage.current;
    if (!loaded || !player) return;
    until.current = null;
    if (player.time >= player.duration) player.seek(player.route.playback_start ?? 0);
    player.playing = !player.playing;
    setRunning(player.playing);
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing || paused || e.altKey || ctl.busy || !loaded ||
        document.querySelector('.ft-step-menu') || (e.target as Element)?.closest('input, textarea, select, [contenteditable], [role=dialog]')) return;
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (key === 'z' || key === 'y' && e.ctrlKey) {
          e.preventDefault();
          (key === 'y' || e.shiftKey ? ctl.redo : ctl.undo)?.();
        }
        return;
      }
      if ((e.target as Element)?.closest('button, a, [role=slider], [role=radio]') && [' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      if (e.code === 'Space') toggle();
      else if (e.key === 'ArrowLeft') skip('prev');
      else if (e.key === 'ArrowRight') skip('next');
      else if (/^[1-5]$/.test(key) && part.routes[+key - 1]) ctl.choose(part.routes[+key - 1], local);
      else {
        const digit: Record<string, string> = { i: 'index', m: 'middle', r: 'ring', t: 'thumb', p: 'pinky', w: 'wrist' };
        if (!digit[e.key] && !['L', 'R'].includes(e.key)) return;
        const option = options(engine, part.route, local).find(o => digit[e.key] ? o.finger === digit[e.key] : o.hand === e.key);
        if (option) void ctl.edit(index, { kind: 'pin', key: option.engine_key });
        else ctl.setIssue('empty');
      }
      e.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  const seconds = real ? doc.seconds! : frame.duration;
  const start = loaded ? ready.view.playback_start || 0 : 0;
  return <>
    <div className="ft-player ft-yubi">
      <div className="ft-yubi-stage">
        <div ref={mount} className="ft-scene" role="img" aria-label={t('双手指法演示', '3D finger trick demonstration')}/>
        {(!loaded || failed) && <div className="ft-loading" role="status">{failed ? <>
          {t('手部动画加载失败', 'Could not load the hand animation')}
          <button data-finger-control data-ft-button onClick={() => retry(n => n + 1)}>{t('重试', 'Retry')}</button>
        </> : t('正在加载手部动作…', 'Loading hand movements…')}</div>}
        <div className="ft-readout" data-side={side(move)}>
          <strong>{move.input_move || move.move}</strong><span>{trick(move, t)}</span>
          <small>{gripChange(move)}</small>
          {timedMove.wait > 1e-9 && <small>{pauseText(timedMove, t)}</small>}
          {adjustment && <small title={adjustment.comparisons
            ? t('根据起手和收手相同的其他指法评分调整播放时长。', 'Playback duration reflects scores for alternatives with the same starting and ending holds.', '同じホールド遷移を保つ別の指使いとの評価差で表示時間を補正します。')
            : t('没有相同起手和收手的其他指法，保持标准时长。', 'No alternatives preserve both holds. The standard duration is used.', '同じホールド遷移を保つ比較候補がないため、標準時間を使います。')}>
            {t('显示', 'Display', '表示')} ×{adjustment.multiplier.toFixed(2)}
          </small>}
          {schedule.displayFallback && <small role="status">{t('时长校正失败，已用标准时长', 'Using standard timing because the adjustment failed', '補正に失敗したため標準時間で再生します')}</small>}
          {route.massanId && <small>{t('藤原实录', 'Fujiwara’s recordings', 'まっさんの記録')}</small>}
          {route.recon && <small>{n + 1} / {doc.parts.length} {part.comment}</small>}
        </div>
        <div className="ft-view">
          <CompactSelect ariaLabel={t('魔方外观', 'Cube style')} value={style} label={styles.find(item => item.value === style)!.label}
            items={styles} onChange={style => configure({ style })}/>
          <CompactSelect ariaLabel={t('视角', 'View')} label={views[view]} value={view} onChange={view => configure({ view })}
            items={Object.entries(views).map(([value, label]) => ({ value, label }))}/>
        </div>
      </div>
      <div className="ft-inspect">
        <button data-finger-control data-ft-button disabled={!loaded} aria-label={t('回到开头', 'Restart')} onClick={() => skip('first')}><SkipBack size={16}/></button>
        <button data-finger-control data-ft-button disabled={!loaded} aria-label={t('上一步', 'Previous move')} onClick={() => skip('prev')}><ChevronLeft size={19}/></button>
        <button data-finger-control data-ft-button disabled={!loaded} aria-label={running ? t('暂停', 'Pause') : t('播放', 'Play')} onClick={toggle}>
          {running ? <Pause size={19}/> : <Play size={19}/>}
        </button>
        <button data-finger-control data-ft-button disabled={!loaded} aria-label={t('下一步', 'Next move')} onClick={() => skip('next')}><ChevronRight size={19}/></button>
        <button data-finger-control data-ft-button disabled={!loaded} aria-label={t('跳到末尾', 'End')} onClick={() => skip('last')}><SkipForward size={16}/></button>
        <span>{index + 1} / {route.moves.length}</span>
        <span className="yf-clock">{(real ? Math.max(0, frame.time - start) / Math.max(.001, frame.duration - start) * seconds : frame.time).toFixed(2)} / {seconds.toFixed(2)} {real ? 's' : t('相对时间', 'Relative time', '相対時間')}</span>
        <CompactSelect ariaLabel={t('速度', 'Speed')} label={speeds.find(s => s.value === speed)?.label ?? '1×'} value={speed}
          items={speeds} onChange={speed => configure({ speed })}/>
        <button data-finger-control data-ft-button aria-pressed={locked} disabled={ctl.busy}
          onClick={() => void ctl.edit(index, locked ? { kind: 'unpin' } : { kind: 'pin', key: move.row.engine_key })}>
          {locked ? <LockKeyhole size={15}/> : <LockKeyholeOpen size={15}/>}{locked ? t('已锁定', 'Pinned') : t('锁定', 'Pin')}</button>
      </div>
      <input data-finger-control className="ft-yubi-scrub" type="range" min={0} max={frame.duration} value={frame.time} step="any" disabled={!loaded}
        aria-label={t('动画进度', 'Animation progress')} onChange={e => jump(e.currentTarget.valueAsNumber)}/>
    </div>
    <YubiTimeline ctl={ctl} settings={settings} configure={configure} view={schedule}
      frame={loaded ? frame : { index, time: schedule.moves[index].start, duration: schedule.t_end }}
      jump={loaded ? jump : (time, step) => ctl.position(step ?? schedule.moves.findLastIndex(m => m.start <= time), time)}
      yubi={yubi} notation={notation}/>
  </>;
}
