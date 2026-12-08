'use client';

import { useState, type ClipboardEvent } from 'react';
import { useResource } from '@app-foundation/workspace-ui';
import { useT } from '@/hooks/useT';
import { prepareImageUpload } from '@/lib/image-upload';
import { WorkspaceButton, WorkspaceDialog } from './WorkspaceControls';

type DraftImage = { key: string; scope: string; src: string };
export function usePastedImages(scope: string, initial: string[] = []) {
  const t = useT();
  const [drafts, setDrafts] = useState<DraftImage[]>(() => initial.map((src, index) => ({ key: String(index), scope, src })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const images = drafts.filter(image => image.scope === scope);
  const sources = images.map(image => image.src);
  const oversized = sources.reduce((total, src) => total + src.length, 0) > 7 * 1024 * 1024;
  const error = errors[scope] || (oversized ? t('图片总大小过大，请减少图片后再发送。', 'Images are too large. Remove some before sending.') : '');
  function clear() {
    setDrafts(current => current.filter(image => image.scope !== scope));
    setErrors(current => ({ ...current, [scope]: '' }));
  }
  async function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const clipboard = event.clipboardData;
    const files = (clipboard.files.length ? Array.from(clipboard.files)
      : Array.from(clipboard.items).map(item => item.getAsFile()).filter((file): file is File => !!file))
      .filter(file => file.type.startsWith('image/'));
    if (!files.length) return;
    event.preventDefault();
    if (files.length + images.length > 9) {
      setErrors(current => ({ ...current, [scope]: t('每条消息最多 9 张图片。', 'A message can contain up to 9 images.') }));
      return;
    }
    const batch = files.map(() => ({ key: crypto.randomUUID(), scope, src: '' }));
    setErrors(current => ({ ...current, [scope]: '' }));
    setDrafts(current => [...current, ...batch]);
    try {
      const prepared: string[] = [];
      for (const file of files) prepared.push((await prepareImageUpload(file)).previewUrl);
      const ready = new Map(batch.map((image, index) => [image.key, prepared[index]]));
      setDrafts(current => current.map(image => ready.has(image.key) ? { ...image, src: ready.get(image.key)! } : image));
    } catch {
      const failed = new Set(batch.map(image => image.key));
      setDrafts(current => current.filter(image => !failed.has(image.key)));
      setErrors(current => ({ ...current, [scope]: t('无法读取图片，请重新粘贴 PNG、JPEG 或 WebP 图片。', 'Could not read the images. Paste PNG, JPEG or WebP images again.') }));
    }
  }
  return { sources, pending: sources.includes(''), oversized, error, clear, paste };
}

function SavedImage({ path, alt }: { path: string; alt: string }) {
  const t = useT();
  const { data, error } = useResource<{ src: string }>(path);
  return error ? <small role="alert">{t('图片加载失败', 'Image unavailable')}</small> : data ? <img src={data.src} alt={alt} /> : null;
}

export function CommunicationImages({ count, sources, id, source = 'post' }: {
  count: number; sources?: string[]; id?: string; source?: 'post' | 'reply' | 'comment';
}) {
  const t = useT();
  const [index, setIndex] = useState<number | null>(null);
  if (!count) return null;
  const label = (i: number) => t(`图片 ${i + 1} / ${count}`, `Image ${i + 1} of ${count}`);
  const image = (i: number) => sources ? <img src={sources[i]} alt={label(i)} />
    : <SavedImage path={`post-image?source=${source}&id=${encodeURIComponent(id!)}&index=${i}`} alt={label(i)} />;
  return <>
    <button type="button" className="communication-image-stack" data-stack={count > 1} aria-label={label(0)} onClick={() => setIndex(0)}>
      {image(0)}{count > 1 && <span>{count}</span>}
    </button>
    {index !== null && <WorkspaceDialog wide title={label(index)} onClose={() => setIndex(null)}>
      <div className="communication-image-view">{image(index)}</div>
      {count > 1 && <div className="staff-actions">
        <WorkspaceButton action="previous" disabled={index === 0} onClick={() => setIndex(index - 1)}>{t('上一张', 'Previous image')}</WorkspaceButton>
        <WorkspaceButton action="next" disabled={index === count - 1} onClick={() => setIndex(index + 1)}>{t('下一张', 'Next image')}</WorkspaceButton>
      </div>}
    </WorkspaceDialog>}
  </>;
}
