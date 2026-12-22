'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus } from 'lucide-react';
import { importPhoto, photoTypes, loadPhoto, selectPhoto, usePhoto, usePhotos, useWallpaperId, type Draft, type Scheme } from './wallpaper';
import { previewPhoto } from './WallpaperImage';
import { WallpaperEditor } from './WallpaperEditor';
import './wallpaper.css';

export function WallpaperPicker({ language, scheme, choice, onApply, onPreviewEnd, managePhotos }: {
  managePhotos?: () => void;
  language: 'zh' | 'en'; scheme: Scheme; choice: string;
  onApply: (both: boolean) => void; onPreviewEnd: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, edit] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const photos = usePhotos(!managePhotos);
  const [hover, setHover] = useState<string | null>(null);
  const hovered = usePhoto(hover);
  useEffect(() => {
    if (!hovered || draft) return;
    previewPhoto(hovered);
    return () => previewPhoto();
  }, [hovered, draft]);
  const active = useWallpaperId(scheme, choice);
  async function open(source: File | string) {
    if (busy) return;
    setHover(null);
    onPreviewEnd();
    setBusy(true);
    setError(false);
    try { edit(typeof source === 'string' ? await loadPhoto(source) : await importPhoto(source)); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  useEffect(() => edit(undefined), [scheme]);
  function apply(id: string, both: boolean) {
    setHover(null);
    selectPhoto(scheme, id);
    if (both) selectPhoto(scheme === 'light' ? 'dark' : 'light', id);
    onPreviewEnd();
    onApply(both);
    edit(undefined);
  }
  if (managePhotos) return <button type="button" className="wall-manage site-background-category"
    onClick={managePhotos}>{{ zh: '在 App 中管理自定义背景', en: 'Manage custom backgrounds in the app' }[language]}</button>;
  const add = { zh: '添加图片', en: 'Add photo' }[language];
  return <>
    <strong className="site-background-category" onPointerEnter={onPreviewEnd}>{{ zh: '自定义', en: 'Custom' }[language]}</strong>
    <input hidden ref={input} type="file" accept={photoTypes}
      onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void open(file); }} />
    <button type="button" className="wall-add" disabled={busy} onClick={() => input.current?.click()}
      onPointerEnter={onPreviewEnd} onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) void open(e.dataTransfer.files[0]); }}>
      <span><Plus size={21} /></span>{busy ? '…' : add}
    </button>
    {photos.map((p, i) => <div key={p.id} className="wall-thumb" onPointerEnter={onPreviewEnd}>
      <button type="button" className="site-background-option" aria-pressed={active === p.id}
        onPointerEnter={e => { if (e.pointerType === 'mouse' && active !== p.id) setHover(p.id); }}
        onPointerLeave={() => setHover(null)}
        onClick={() => { try { apply(p.id, false); } catch { setError(true); } }}>
        <img src={p.thumbnail} alt="" />
        <span className="site-background-caption">{{ zh: '图片', en: 'Photo' }[language]} {i + 1}
          {active === p.id && <Check size={13} />}</span>
      </button>
      <button type="button" aria-label={{ zh: '编辑图片', en: 'Edit photo' }[language] + ' ' + (i + 1)}
        onClick={() => void open(p.id)}><Pencil size={15} /></button>
    </div>)}
    {error && <span className="site-background-category" role="alert">{{ zh: '无法读取图片，请尝试其他图片或检查本机存储。', en: 'Try another photo or check device storage.' }[language]}</span>}
    {draft && <WallpaperEditor initial={draft} scheme={scheme} language={language}
      close={() => edit(undefined)} apply={apply} />}
  </>;
}
