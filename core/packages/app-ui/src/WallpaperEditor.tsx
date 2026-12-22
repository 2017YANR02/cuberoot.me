import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Eye, RotateCcw, Smartphone, Monitor, Trash2 } from 'lucide-react';
import { useTimerConfirm } from '@cuberoot/timer-ui';
import { center, defaults, moveWallpaper, importPhoto, photoTypes, updatePhoto, type Adjustments, type Draft, type Scheme } from './wallpaper';
import { previewPhoto, useViewport, WallpaperImage } from './WallpaperImage';

type Point = { x: number; y: number };
function gesture(points: Map<number, Point>) {
  const [a, b = a] = points.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
}

export function WallpaperEditor({ initial, scheme, language, close, apply }: {
  initial: Draft; scheme: Scheme; language: 'zh' | 'en'; close: () => void; apply: (id: string, both: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const confirm = useTimerConfirm();
  const stage = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const tap = useRef<{ point: Point; time: number } | null>(null);
  const points = useRef(new Map<number, Point>());
  const [photo, set] = useState(initial);
  const [both, setBoth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const [preview, show] = useState(false);
  const [rotated, rotate] = useState(false);
  const [dragging, drag] = useState(false);
  const viewport = useViewport();
  const factor = Math.min(viewport.h / viewport.w, viewport.w / viewport.h);
  const { w, h } = rotated ? { w: viewport.h * factor, h: viewport.w * factor } : viewport;
  const orientation = h > w ? 'portrait' : 'landscape';
  const settings = photo[scheme];
  const crop = settings[orientation] ?? settings.landscape ?? settings.portrait ?? center;
  const t = (zh: string, en: string) => ({ zh, en })[language];
  function change(patch: Partial<Adjustments>) {
    set(current => ({ ...current, [scheme]: { ...current[scheme], ...patch } }));
  }
  function move(from: Point, to: Point, zoom: number) {
    change({ [orientation]: moveWallpaper(photo, crop, w, h, from, to, zoom) });
  }
  function point(e: PointerEvent) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function release(e: PointerEvent) {
    points.current.delete(e.pointerId);
    if (!points.current.size) drag(false);
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!preview) return;
    previewPhoto(photo);
    return () => previewPhoto();
  }, [photo, preview]);
  useEffect(() => {
    const el = stage.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      move(p, p, crop.zoom * Math.exp(-e.deltaY * .002));
    }
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  async function save(remove = false) {
    if (remove && !await confirm({
      message: t('从本机删除这张背景图片？', 'Delete this photo from device backgrounds?'),
      confirmLabel: t('删除', 'Delete'),
      destructive: true,
      portalTarget: dialog.current,
    })) return;
    setBusy(true);
    try {
      const other = scheme === 'light' ? 'dark' : 'light';
      await updatePhoto(both ? { ...photo, [other]: settings } : photo, remove);
      if (remove) close();
      else apply(photo.id, both);
    } catch { fail(t('保存失败，请检查本机存储空间。', 'Unable to save. Check device storage.')); }
    finally { setBusy(false); }
  }
  async function replace(file: File) {
    setBusy(true);
    fail('');
    try {
      const next = await importPhoto(file);
      set(next);
    } catch { fail(t('无法读取图片', 'Unable to read photo')); }
    finally { setBusy(false); }
  }
  const midpoint = { x: w / 2, y: h / 2 };
  const slider = (name: string, value: number, min: number, max: number, update: (n: number) => void) =>
    <label className="wall-slider">{name}<input type="range" min={min} max={max} value={value}
      onChange={e => update(e.target.valueAsNumber)} /><span>{value}{max === 30 ? 'px' : '%'}</span></label>;
  return <dialog ref={dialog} className="wall-editor" data-preview={preview} aria-label={t('编辑背景', 'Edit background')}
    onKeyDown={e => e.stopPropagation()} onCancel={e => { e.preventDefault(); if (preview) show(false); else if (!busy) close(); }}>
    <div ref={stage} className="wall-stage" style={{ width: w, height: h }} data-drag={dragging}
      tabIndex={0} aria-label={t('拖动调整位置，用方向键微调', 'Drag or use arrow keys to reposition')}
      onPointerDown={e => {
        if (e.button || points.current.size >= 2) return;
        if (e.pointerType === 'touch') {
          const start = point(e);
          const last = tap.current;
          if (last && !points.current.size && e.timeStamp - last.time < 300
            && Math.hypot(last.point.x - start.x, last.point.y - start.y) < 20) {
            change({ [orientation]: center });
            tap.current = null;
            return;
          }
          tap.current = points.current.size ? null : { point: start, time: e.timeStamp };
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        points.current.set(e.pointerId, point(e)); drag(true);
      }}
      onPointerMove={e => {
        const list = points.current;
        if (!list.has(e.pointerId)) return;
        const start = tap.current?.point;
        if (start && Math.hypot(point(e).x - start.x, point(e).y - start.y) > 8) tap.current = null;
        const from = gesture(list);
        list.set(e.pointerId, point(e));
        const to = gesture(list);
        move(from, to, from.distance ? crop.zoom * to.distance / from.distance : crop.zoom);
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onDoubleClick={() => change({ [orientation]: center })}
      onKeyDown={e => {
        if (!e.key.startsWith('Arrow')) return;
        e.preventDefault();
        move(midpoint, { x: midpoint.x + (e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0),
          y: midpoint.y + (e.key === 'ArrowDown' ? 5 : e.key === 'ArrowUp' ? -5 : 0) }, crop.zoom);
      }}>
      <WallpaperImage photo={photo} scheme={scheme} size={{ w, h }} />
    </div>
    {preview ? <button type="button" className="wall-back" onClick={() => show(false)}>{t('继续编辑', 'Edit')}</button> : <>
      <div className="wall-top">
        <button type="button" disabled={busy} onClick={close}>{t('取消', 'Cancel')}</button>
        <button type="button" aria-label={t('预览当前页面', 'Preview page')} onClick={() => show(true)}><Eye size={19} /></button>
        <button type="button" className="wall-done" disabled={busy} onClick={() => void save()}>{t('完成', 'Done')}</button>
      </div>
      <div className="wall-panel">
        {slider(t('缩放', 'Zoom'), Math.round(crop.zoom * 100), 100, 400, n => move(midpoint, midpoint, n / 100))}
        {slider(t('不透明度', 'Opacity'), settings.opacity, 0, 100, opacity => change({ opacity }))}
        {slider(t('模糊', 'Blur'), settings.blur, 0, 30, blur => change({ blur }))}
        <label className="wall-both"><input type="checkbox" checked={both} onChange={e => setBoth(e.target.checked)} />
          {t('同时用于浅色和深色', 'Apply to light and dark modes')}</label>
        <div className="wall-actions">
          <input hidden ref={input} type="file" accept={photoTypes}
            onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void replace(file); }} />
          <button type="button" disabled={busy} onClick={() => input.current?.click()}>{t('换图', 'Replace')}</button>
          <button type="button" aria-label={orientation === 'portrait' ? t('横屏', 'Landscape') : t('竖屏', 'Portrait')}
            onClick={() => rotate(!rotated)}>{orientation === 'portrait' ? <Monitor size={18} /> : <Smartphone size={18} />}</button>
          <button type="button" aria-label={t('重置调整', 'Reset')} onClick={() => change({ ...defaults, [orientation]: center })}><RotateCcw size={17} /></button>
          {!photo.fresh && <button type="button" className="wall-delete" disabled={busy} aria-label={t('删除图片', 'Delete photo')}
            onClick={() => void save(true)}><Trash2 size={17} /></button>}
        </div>
        {error && <span role="alert">{error}</span>}
      </div>
    </>}
  </dialog>;
}
