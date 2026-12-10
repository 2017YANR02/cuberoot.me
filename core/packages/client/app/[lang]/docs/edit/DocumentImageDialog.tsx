'use client';

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { ImagePlus } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Spinner } from '@/components/Spinner/Spinner';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { T, tr } from '@/i18n/tr';
import { prepareImageUpload, supportsImageUpload, uploadImageBlob } from '@/lib/image-upload';

type ImageMode = 'upload' | 'url';

export interface InsertedImage {
  src: string;
  alt?: string;
}

function htmlHasVisibleText(html: string): boolean {
  if (!html) return false;
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    return Boolean(parsed.body.textContent?.trim());
  }
  return Boolean(html.replace(/<[^>]+>/g, '').trim());
}

export function extractPastedImageFiles(clipboard: DataTransfer | null): File[] {
  if (!clipboard) return [];
  const html = clipboard.getData('text/html');
  const plain = clipboard.getData('text/plain').trim();
  // Spreadsheets and word processors often put a bitmap preview alongside rich HTML text.
  if (plain && htmlHasVisibleText(html)) return [];
  const raw = clipboard.files.length > 0
    ? Array.from(clipboard.files)
    : Array.from(clipboard.items)
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
  return raw.filter((file) => file.type.startsWith('image/'));
}

export function formatDocumentImageError(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : '';
  if (message === 'unsupported_image_type') {
    return tr({ zh: '请选择或粘贴 PNG、JPEG 或 WebP 图片。', en: 'Choose or paste a PNG, JPEG or WebP image.' });
  }
  return message || tr({ zh: '图片上传失败，请重试。', en: 'Image upload failed. Please try again.' });
}

export async function uploadDocumentImages(
  fileList: FileList | File[],
  options?: {
    onProgress?: (current: number, total: number) => void;
    isCancelled?: () => boolean;
  },
): Promise<InsertedImage[]> {
  const files = Array.from(fileList);
  if (!files.length) return [];
  const supported = files.filter(supportsImageUpload);
  if (!supported.length) throw new Error('unsupported_image_type');

  const inserted: InsertedImage[] = [];
  for (const [index, file] of supported.entries()) {
    if (options?.isCancelled?.()) return [];
    options?.onProgress?.(index + 1, supported.length);
    const prepared = await prepareImageUpload(file, 1920);
    if (options?.isCancelled?.()) return [];
    const uploaded = await uploadImageBlob(prepared.dataB64, prepared.mime);
    if (options?.isCancelled?.()) return [];
    const alt = file.name.replace(/\.[^.]+$/, '').trim();
    inserted.push(alt ? { src: uploaded.url, alt } : { src: uploaded.url });
  }
  return inserted;
}

function parseHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function DocumentImageDialog({
  canUpload,
  onInsert,
  onClose,
}: {
  canUpload: boolean;
  onInsert: (images: InsertedImage[]) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<ImageMode>('upload');
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);
  const uploadingRef = useRef(false);

  const backdrop = useModalDismiss(onClose, uploading);

  const handleFilesRef = useRef<(fileList: FileList | File[]) => Promise<void>>(async () => {});

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (mode === 'url') urlInputRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (mode !== 'upload' || !canUpload) return;
    const onPaste = (event: ClipboardEvent) => {
      const files = extractPastedImageFiles(event.clipboardData);
      if (!files.length) return;
      event.preventDefault();
      void handleFilesRef.current(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [canUpload, mode]);

  const handleFiles = async (fileList: FileList | File[]) => {
    if (!canUpload || uploadingRef.current) return;
    const files = Array.from(fileList);
    if (!files.length) return;

    uploadingRef.current = true;
    setUploading(true);
    setError('');
    setProgress(null);

    try {
      const inserted = await uploadDocumentImages(files, {
        isCancelled: () => !mountedRef.current,
        onProgress: (current, total) => {
          if (mountedRef.current && total > 1) setProgress({ current, total });
        },
      });
      if (!mountedRef.current || !inserted.length) return;
      onInsert(inserted);
      onClose();
    } catch (cause) {
      if (!mountedRef.current) return;
      setError(formatDocumentImageError(cause));
    } finally {
      uploadingRef.current = false;
      if (mountedRef.current) {
        setUploading(false);
        setProgress(null);
      }
    }
  };
  handleFilesRef.current = handleFiles;

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (!canUpload || uploading) return;
    const files = event.dataTransfer?.files;
    if (files?.length) void handleFiles(files);
  };

  const handleUrlSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseHttpUrl(url);
    if (!parsed) {
      setError(tr({
        zh: '请输入以 http:// 或 https:// 开头的有效图片地址。',
        en: 'Enter a valid image URL starting with http:// or https://.',
      }));
      return;
    }
    onInsert([{ src: parsed }]);
    onClose();
  };

  const handleModeChange = (next: ImageMode) => {
    if (uploading) return;
    setMode(next);
    setError('');
  };

  return (
    <div className="doc-dialog-backdrop" role="presentation" {...backdrop}>
      <section
        className="doc-dialog doc-image-dialog"
        data-site-surface="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-image-dialog-title"
        aria-busy={uploading}
      >
        <ClearButton
          variant="standalone"
          ariaLabel={tr({ zh: '关闭', en: 'Close' })}
          onClick={onClose}
          disabled={uploading}
        />
        <h2 id="doc-image-dialog-title"><T zh="插入图片" en="Insert image" /></h2>
        <div className="doc-image-tabs">
          <LiquidGlassChips
            ariaLabel={tr({ zh: '图片来源', en: 'Image source' })}
            items={[
              { value: 'upload', label: tr({ zh: '本地上传', en: 'Upload' }), disabled: uploading },
              { value: 'url', label: tr({ zh: '图片地址', en: 'Image URL' }), disabled: uploading },
            ] as const}
            value={mode}
            onChange={handleModeChange}
          />
        </div>

        {mode === 'upload' ? (
          <div className="doc-image-upload-pane">
            {canUpload ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sr-only"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={(event) => {
                    const files = event.currentTarget.files;
                    if (files?.length) void handleFiles(files);
                    event.currentTarget.value = '';
                  }}
                />
                <button
                  type="button"
                  className={`doc-image-dropzone${dragOver ? ' is-drag-over' : ''}`}
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!uploading) setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                >
                  {uploading ? <Spinner size={22} /> : <ImagePlus size={22} aria-hidden="true" />}
                  <span className="doc-image-dropzone-title">
                    {uploading
                      ? progress
                        ? tr({
                          zh: `正在上传（${progress.current}/${progress.total}）…`,
                          en: `Uploading (${progress.current}/${progress.total})…`,
                        })
                        : tr({ zh: '正在上传…', en: 'Uploading…' })
                      : tr({ zh: '选择本地图片或拖放到此处', en: 'Choose local images or drop them here' })}
                  </span>
                  <small className="doc-image-dropzone-hint">
                    <T zh="支持 PNG、JPEG、WebP，也可直接粘贴" en="PNG, JPEG, or WebP — or paste directly" />
                  </small>
                </button>
              </>
            ) : (
              <p className="doc-image-note">
                <T
                  zh="登录后可上传本地图片，或切换至「图片地址」插入。"
                  en="Sign in to upload local images, or switch to Image URL."
                />
              </p>
            )}
          </div>
        ) : (
          <form className="doc-image-url-form" onSubmit={handleUrlSubmit}>
            <input
              ref={urlInputRef}
              type="url"
              autoComplete="off"
              className="doc-image-url-input"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                if (error) setError('');
              }}
              placeholder="https://example.com/photo.png"
              aria-label={tr({ zh: '图片地址', en: 'Image URL' })}
            />
            <div className="doc-image-actions">
              <button type="button" className="doc-image-cancel" onClick={onClose}>
                <T zh="取消" en="Cancel" />
              </button>
              <button type="submit" className="doc-image-submit" disabled={!url.trim()}>
                <T zh="插入" en="Insert" />
              </button>
            </div>
          </form>
        )}

        {error && <p className="doc-image-error" role="alert">{error}</p>}
      </section>
    </div>
  );
}
