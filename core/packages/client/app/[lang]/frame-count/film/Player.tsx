import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Move, Pause, Play, RotateCw } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import { framingKey } from '@/lib/video-tools/round/framing';
import { SIMULATION_ROOM_VOLUME } from '@/lib/video-tools/round/timing';
import { filmInset, filmLayout, showHands, simulated } from '@/lib/video-tools/round/simulation';
import { filmCube, type FilmCube } from '@/lib/video-tools/round/cube';
import { makePainter, type Artwork } from '@/lib/video-tools/round/paint';
import { bounds, filmTableKey, originalFraming, playbackRange, type Clip, type Project } from '@/lib/video-tools/round/project';
import type { VideoRotation } from '@/lib/video-tools/orientation';

interface Props {
  project: Project;
  art: Artwork;
  index: number;
  edit: (patch: Partial<Clip>) => void;
  moveInset?: (position: Project['inset']) => void;
  active: boolean;
  disabled: boolean;
  playing: boolean;
  play: (value: boolean) => void;
  next: () => void;
}

export function Player({ project, art, index, edit, moveInset, active, disabled, playing, play, next }: Props) {
  const t = useT();
  const clip = project.clips[index];
  const { file, duration, timeline } = clip.source;
  const { start, stop, from, to, length, score, ready } = playing ? playbackRange(project, index) : bounds(clip, index === project.clips.length - 1);
  const paint = useMemo(() => makePainter(project, art), [project, art]);
  const tableKey = filmTableKey(project);
  const { width, height, landscape } = filmLayout(project);
  // Keep transient pointer moves out of the project and caption preparation.
  const [moving, setMoving] = useState<Project['inset']>();
  const inset = filmInset(moving ?? project.inset);
  const grab = useRef<{ id: number; dx: number; dy: number; point?: Project['inset'] } | null>(null);
  const [sceneError, setSceneError] = useState(false);
  // A new clock can reuse the notation object. Tie drawing and audio to
  // the exact renderer lifetime, including seeks during an alignment scan.
  const hands = showHands(clip);
  const aligned = clip.replay?.manual?.sync?.view === framingKey(clip);
  const sceneKey = useMemo(() => ({}), [clip.source, clip.replay, clip.captions, clip.score, clip.stop, hands, aligned, active, tableKey, landscape]);
  const [model, setModel] = useState<{ key: object; cube: FilmCube }>();
  useEffect(() => {
    setSceneError(false);
    if (!active || !clip.replay) return;
    const ctrl = new AbortController();
    let instance: FilmCube | undefined;
    void filmCube(clip, ctrl.signal, tableKey, landscape).then(cube => {
      if (!cube) return;
      if (ctrl.signal.aborted) { cube.dispose(); return; }
      instance = cube;
      setModel({ key: sceneKey, cube });
    }).catch(error => {
      if (ctrl.signal.aborted) return;
      console.error(error);
      setSceneError(true);
    });
    return () => { ctrl.abort(); instance?.dispose(); setModel(undefined); };
  }, [sceneKey]);
  const cube = model?.key === sceneKey ? model.cube : undefined;
  const scene = cube && 'sound' in cube ? cube : undefined;
  const canMoveInset = landscape && !!scene && !disabled && !!moveInset;
  useEffect(() => {
    // A scene swap can remove the captured element before pointerup.
    if (!canMoveInset) {
      grab.current = null;
      setMoving(undefined);
    }
  }, [canMoveInset]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(true);
  const [error, setError] = useState(false);
  const [adjust, setAdjust] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const point = (v: number) => timeline ? timeline.timeAt(timeline.frameAt(v)) : v;
  const last = timeline ? timeline.timeAt(timeline.count - 1) : duration;
  function seek(v: number) {
    const el = video.current!;
    el.pause();
    const pos = Math.max(0, Math.min(last, v));
    el.currentTime = timeline ? timeline.midpoint(timeline.frameAt(pos)) : pos;
    setTime(point(pos));
  }
  function step(by: number) {
    seek(timeline ? timeline.timeAt(Math.max(0, timeline.frameAt(time) + by)) : time + by / 30);
  }
  useEffect(() => {
    const el = video.current!;
    const url = URL.createObjectURL(file);
    el.src = url;
    return () => { el.pause(); el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); };
  }, [file]);

  const waiting = simulated(clip) && !scene && (!sceneError || hands);
  useEffect(() => {
    const el = video.current!;
    if (!active || disabled || waiting) {
      el.pause();
      if (sceneError && playing) play(false);
      return;
    }
    if (!playing) return;
    let cancelled = false;
    // WebKit may discard a pre-metadata seek when the next attempt loads.
    function begin() {
      el.currentTime = from;
      void el.play().catch(() => { if (!cancelled) play(false); });
    }
    if (el.readyState >= HTMLMediaElement.HAVE_METADATA) begin();
    else el.addEventListener('loadedmetadata', begin, { once: true });
    return () => {
      cancelled = true;
      el.removeEventListener('loadedmetadata', begin);
      el.pause();
    };
  }, [file, active, playing, from, play, disabled, waiting, sceneError]);

  useEffect(() => {
    const el = video.current!;
    if (!scene || project.mute || !active || !playing || disabled || typeof AudioContext === 'undefined') return;
    const audio = new AudioContext();
    const volume = el.volume;
    let cancelled = false;
    const begin = async () => {
      try {
        await audio.resume();
        if (cancelled) return;
        scene.sound(audio, el.currentTime - audio.currentTime, from + length);
        el.volume = volume * SIMULATION_ROOM_VOLUME;
      } catch {
        // Leave the original audio intact if simulated sound is unavailable.
      }
    };
    // Unmuting or changing the end of a clip need not fire another playing event.
    if (!el.paused && !el.ended && !el.seeking && el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) void begin();
    else el.addEventListener('playing', begin, { once: true });
    return () => {
      cancelled = true;
      el.volume = volume;
      el.removeEventListener('playing', begin);
      void audio.close();
    };
  }, [scene, playing, active, disabled, project.mute, from, length]);

  useEffect(() => {
    const el = video.current!;
    if (!active || !loaded || waiting) return;
    let request = 0;
    let hold = 0;
    function tick() {
      const now = el.currentTime;
      if (playing && (el.ended || now >= to)) {
        el.pause();
        if (!hold) hold = performance.now();
        const display = to + (performance.now() - hold) / 1000;
        setTime(display);
        if (display >= from + length) { next(); return; }
      } else if (!el.seeking) setTime(now);
      if (playing || !el.paused) request = requestAnimationFrame(tick);
    }
    if (!paused || playing) request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [active, paused, playing, loaded, next, from, to, length, waiting]);

  useEffect(() => {
    const el = video.current!;
    const ctx = canvas.current!.getContext('2d');
    if (!ctx || !active) return;
    const draw = () => { if (el.readyState >= 2) paint(ctx, el, index, time, cube, false, moving); };
    draw();
    el.addEventListener('seeked', draw);
    return () => el.removeEventListener('seeked', draw);
  }, [paint, time, index, active, loaded, cube, moving]);

  return <>
    <video playsInline hidden ref={video} preload="auto" muted={project.mute}
      onLoadedMetadata={() => {
        if (!playing) seek(clip.stop ?? (score && duration < score.raw + 4 ? Math.min(last, (duration + score.raw) / 2) : 0));
      }}
      onLoadedData={() => setLoaded(true)} onPlay={() => setPaused(false)} onPause={() => setPaused(true)}
      onError={() => { setError(true); play(false); }} />
    <div className="rf-preview" data-landscape={landscape}>
      <canvas className="rf-canvas" width={width / 2} height={height / 2} ref={canvas}
        aria-label={t('成片预览', 'Film preview')} data-adjust={adjust}
        onPointerDown={e => {
          if (!adjust || disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, left: clip.x, top: clip.y };
        }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d || !adjust || disabled) return;
          const clamp = (v: number) => Math.max(0, Math.min(1, v));
          edit({ x: clamp(d.left + (d.x - e.clientX) / 180), y: clamp(d.top + (d.y - e.clientY) / 180) });
        }} onLostPointerCapture={() => { drag.current = null; }} />
      {canMoveInset && <button type="button" className="rf-inset"
        aria-label={t('移动实拍小窗', 'Move live video')}
        title={t('拖动或用方向键移动实拍小窗，Home 键复位', 'Drag or use arrow keys to move the live video. Press Home to reset.')}
        style={{ left: inset.x / width * 100 + '%', top: inset.y / height * 100 + '%',
          width: inset.width / width * 100 + '%', height: inset.height / height * 100 + '%' }}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0 || grab.current) return;
          const box = e.currentTarget.getBoundingClientRect();
          grab.current = { id: e.pointerId, dx: e.clientX - box.left, dy: e.clientY - box.top };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          const d = grab.current;
          if (d?.id !== e.pointerId) return;
          const box = canvas.current!.getBoundingClientRect();
          const { x, y } = filmInset({ x: (e.clientX - d.dx - box.left) * width / box.width,
            y: (e.clientY - d.dy - box.top) * height / box.height });
          d.point = { x, y };
          setMoving(d.point);
        }}
        onPointerUp={e => {
          const d = grab.current;
          if (d?.id === e.pointerId && d.point) moveInset(d.point);
        }}
        onLostPointerCapture={e => {
          if (grab.current?.id !== e.pointerId) return;
          grab.current = null;
          setMoving(undefined);
        }}
        onKeyDown={e => {
          const step = e.shiftKey ? 40 : 8;
          let { x, y } = inset;
          switch (e.key) {
            case 'ArrowUp': y -= step; break;
            case 'ArrowDown': y += step; break;
            case 'ArrowLeft': x -= step; break;
            case 'ArrowRight': x += step; break;
            case 'Home': x = y = 0; break;
            default: return;
          }
          e.preventDefault();
          const pos = filmInset({ x, y });
          moveInset({ x: pos.x, y: pos.y });
        }}><Move size={16} /></button>}
    </div>
    {canMoveInset && !playing && <small className="rf-inset-tip">{t('拖动实拍小窗可调整位置', 'Drag the live video to reposition it.')}</small>}
    {hands && waiting && !sceneError && <small role="status">{t('正在准备手指动作…', 'Preparing hand movements…')}</small>}
    {sceneError && <p role="alert">{hands
      ? t('无法生成手指动作，请关闭「显示手指」后重试。', 'Could not animate hands. Turn off Show hands and retry.')
      : t('仿真场景加载失败，请检查 WebGL 或关闭仿真复盘。', 'Could not load the scene. Check WebGL or turn off simulated replay.')}</p>}
    {error && <p role="alert">{t('无法播放该视频，请换用 H.264 MP4', 'Cannot play this file. Try H.264 MP4.')}</p>}
    {playing ? <button className="rf-button rf-soft" onClick={() => play(false)}><Pause size={16} />{t('停止预览', 'Stop preview')}</button> :
    <fieldset className="rf-transport" disabled={disabled}>
      <div className="rf-bar">
        <input className="rf-range" type="range" min={0} max={last} step="any" value={Math.min(time, last)}
          aria-label={t('视频位置', 'Video position')} onChange={e => seek(e.target.valueAsNumber)} />
        {clip.stop != null && [start, stop].map((v, i) => <i key={i} style={{ left: Math.max(0, v / duration * 100) + '%' }} />)}
      </div>
      <div className="rf-row">
        <button className="rf-button" aria-label={t('上一帧', 'Previous frame')} onClick={() => step(-1)}><ChevronLeft size={20} /></button>
        <button className="rf-button" disabled={waiting} aria-label={paused ? t('播放', 'Play') : t('暂停', 'Pause')} onClick={() => {
          const el = video.current!;
          if (el.paused) void el.play().catch(() => setError(true)); else el.pause();
        }}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>
        <button className="rf-button" aria-label={t('下一帧', 'Next frame')} onClick={() => step(1)}><ChevronRight size={20} /></button>
        <output>{timecode(time)}</output>
        <button className="rf-button rf-soft" disabled={!loaded} onClick={() => {
          const pos = point(video.current!.currentTime);
          seek(pos);
          const inside = clip.estimated && pos <= to && pos - (score?.raw ?? 0) >= from;
          edit({ stop: pos, estimated: false, from: inside ? from : undefined, to: inside ? to : undefined, ...(clip.replay?.captured || clip.replay?.manual ? {} : { captions: undefined }) });
        }}>{t('标记拍表', 'Mark stop')}</button>
      </div>
      {clip.stop != null && <div className="rf-row">
        <button className="rf-button" onClick={() => seek(start)}>{t('起表', 'Start')} {timecode(start)}</button>
        <button className="rf-button" onClick={() => seek(stop)}>{t('拍表', 'Stop')} {timecode(stop)}</button>
        <button className="rf-button" onClick={() => setAdjust(!adjust)} aria-expanded={adjust}>{t('剪辑', 'Edit')}</button>
      </div>}
      {clip.stop != null && !ready && <div role="alert">{!score ? t('请输入单次成绩', 'Enter a result') :
        t('计时超出选段，请核对拍表位置和成绩', 'Time outside the clip. Check the stop and result.')}</div>}
      {adjust && <>
        <div className="rf-row">
          <button className="rf-button" disabled={time > start} onClick={() => edit({ from: point(time) })}>{t('设为片头', 'Trim start')} {timecode(from)}</button>
          <button className="rf-button" disabled={time < stop} onClick={() => edit({ to: timeline ? timeline.timeAt(timeline.frameAt(time) + 1) : time })}>{t('设为片尾', 'Trim end')} {timecode(to)}</button>
          <button className="rf-button" aria-label={t('旋转', 'Rotate')} onClick={() => edit({ rotation: (clip.rotation + 90) % 360 as VideoRotation })}><RotateCw size={16} /></button>
        </div>
        <div className="rf-row">
          <label>{t('缩放后拖动画面', 'Zoom and drag')}<input className="rf-range" type="range" min=".5" max="3" step=".01" value={clip.zoom} onChange={e => edit({ zoom: e.target.valueAsNumber })} /></label>
          <button className="rf-button" onClick={() => edit({ from: undefined, to: undefined, ...originalFraming })}>{t('重置', 'Reset')}</button>
        </div>
      </>}
    </fieldset>}
  </>;
}
