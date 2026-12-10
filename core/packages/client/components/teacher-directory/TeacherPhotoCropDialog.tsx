'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';
import { Minus, Plus, RotateCcw } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { formatPhotoRatio, reducePhotoRatio, type PhotoAspect } from '@/lib/teacher-bento-media';
import { encodeImageUpload, supportsImageUpload, type PreparedImageUpload } from '@/lib/image-upload';

export type TeacherPhotoUpload = File | PreparedImageUpload;

function encodeLockedCrop(canvas: HTMLCanvasElement, photoRatio: PhotoAspect): PreparedImageUpload {
  const [unitWidth, unitHeight] = reducePhotoRatio(photoRatio);
  const scale = Math.max(1, Math.floor(Math.min(canvas.width / unitWidth, canvas.height / unitHeight)));
  const output = document.createElement('canvas');
  output.width = unitWidth * scale;
  output.height = unitHeight * scale;
  const context = output.getContext('2d');
  if (!context) throw new Error('empty_crop');
  context.imageSmoothingQuality = 'high';
  context.drawImage(canvas, 0, 0, output.width, output.height);
  return encodeImageUpload(output);
}

function TeacherPhotoCropStage({ file, aspect, lockAspect, photoRatio, maxDimension, current, total, onSelect, onCancelCrop }: {
  file: File; aspect?: number; maxDimension: number; current: number; total: number;
  lockAspect?: boolean; photoRatio?: PhotoAspect;
  onSelect: (photo: TeacherPhotoUpload) => void;
  onCancelCrop: () => void;
}) {
  const t = useT();
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const supported = supportsImageUpload(file);
  const cropperRef = useRef<Cropper | null>(null);
  const initialZoom = useRef(1);
  const [zoom, setZoom] = useState(100);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<'load' | 'crop'>();
  const [ratio, setRatio] = useState<'free' | 'card'>('free');
  const fixed = lockAspect ? aspect : undefined;
  const ratioLabel = photoRatio && formatPhotoRatio(photoRatio);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !supported) return;
    const url = URL.createObjectURL(file);
    image.src = url;
    let disposed = false;
    let currentCropper: Cropper | undefined;
    void import('cropperjs').then(({ default: Cropper }) => {
      if (disposed) return;
      currentCropper = new Cropper(image, {
        viewMode: 1,
        dragMode: fixed ? 'move' : 'crop',
        aspectRatio: fixed,
        autoCropArea: 1,
        toggleDragModeOnDblclick: false,
        responsive: true,
        zoom: event => {
          if (!disposed) setZoom(Math.round(event.detail.ratio / initialZoom.current * 100));
        },
        ready: () => {
          if (disposed) return;
          const { width, naturalWidth } = currentCropper?.getCanvasData() ?? {};
          initialZoom.current = width && naturalWidth ? width / naturalWidth : 1;
          setZoom(100);
          setReady(true);
          if (current > 1) canvasRef.current?.focus({ preventScroll: true });
        },
      });
      cropperRef.current = currentCropper;
    }).catch(() => { if (!disposed) setError('load'); });
    return () => {
      disposed = true;
      currentCropper?.destroy();
      cropperRef.current = null;
      URL.revokeObjectURL(url);
    };
  }, [file, current, supported, fixed]);

  const exportCrop = () => {
    try {
      const canvas = cropperRef.current?.getCroppedCanvas({
        maxWidth: maxDimension, maxHeight: maxDimension, imageSmoothingQuality: 'high',
      });
      if (!canvas?.width || !canvas.height) throw new Error('empty_crop');
      onSelect(fixed && photoRatio ? encodeLockedCrop(canvas, photoRatio) : encodeImageUpload(canvas));
    } catch {
      setError('crop');
    }
  };
  const handleCropKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [4, 0], ArrowRight: [-4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4],
    };
    if (!ready) return;
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      cropperRef.current?.move(...move);
    } else if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      cropperRef.current?.zoom(event.key === '-' ? -.1 : .1);
    }
  };

  return <>
    <div ref={canvasRef} className="teacher-crop-canvas" data-corner-shape="native" role="group" tabIndex={0} aria-label={t('裁剪预览，方向键移动图片，加减键缩放', 'Crop preview. Use arrow keys to move the image and plus or minus to zoom.')}
      onKeyDown={handleCropKey}>
      <img ref={imageRef} alt={t('待裁剪的照片', 'Photo to crop')} onError={() => setError('load')} />
    </div>
    <p className="teacher-crop-hint">{!supported ? t('请选择 PNG、JPEG 或 WebP 照片。', 'Choose a PNG, JPEG or WebP photo.')
      : error === 'load' ? t('无法读取裁剪预览。', 'Could not open the crop preview.')
      : fixed ? t(`裁剪框比例固定为 ${ratioLabel ?? ''}。拖动或缩放照片，选择框内要保留的画面。`,
        `The crop frame stays at ${ratioLabel ?? ''}. Move or zoom the photo to choose what stays inside.`)
      : t('拖动裁剪框或调整边角，确认想保留的范围。', 'Drag or resize the crop box to select what to keep.')}</p>
    {error === 'crop' && <p className="directory-form-error" role="alert">{t('无法裁剪到所选范围，请调整后重试。', 'Could not crop the selected area. Adjust it and try again.')}</p>}
    <div className="teacher-crop-controls">
      {aspect && !fixed && <LiquidGlassChips ariaLabel={t('裁剪比例', 'Crop ratio')} value={ratio}
        items={[{ value: 'free', label: t('自由', 'Free'), disabled: !ready }, { value: 'card', label: t('卡片比例', 'Card ratio'), disabled: !ready }]}
        onChange={value => { setRatio(value); cropperRef.current?.setAspectRatio(value === 'card' ? aspect : Number.NaN); }} />}
      <div className="teacher-crop-zoom">
        <button type="button" className="platform-button" aria-label={t('缩小照片', 'Zoom out')} disabled={!ready} onClick={() => cropperRef.current?.zoom(-.1)}><Minus size={16} aria-hidden /></button>
        <input type="range" min={Math.min(50, zoom)} max={Math.max(400, zoom)} step={1} value={zoom} disabled={!ready}
          aria-label={t('照片缩放', 'Photo zoom')} aria-valuetext={`${zoom}%`}
          onChange={event => cropperRef.current?.zoomTo(initialZoom.current * Number(event.target.value) / 100)} />
        <output>{zoom}%</output>
        <button type="button" className="platform-button" aria-label={t('放大照片', 'Zoom in')} disabled={!ready} onClick={() => cropperRef.current?.zoom(.1)}><Plus size={16} aria-hidden /></button>
        <button type="button" className="platform-button" disabled={!ready} onClick={() => {
          cropperRef.current?.reset();
          setZoom(100);
        }}><RotateCcw size={15} aria-hidden />{t('重置', 'Reset')}</button>
      </div>
    </div>
    <div className="teacher-crop-actions">
      {total > 1 && <span className="teacher-crop-progress">{t(`第 ${current} 张，共 ${total} 张`, `Photo ${current} of ${total}`)}</span>}
      {!fixed && <button type="button" className="platform-button" disabled={!supported || (!ready && error !== 'load')} onClick={() => onSelect(file)}>{current < total ? t('使用原图并继续', 'Continue with full photo') : t('上传原图', 'Upload full photo')}</button>}
      {fixed && <button type="button" className="platform-button" onClick={onCancelCrop}>{t('取消', 'Cancel')}</button>}
      <button type="button" className="platform-button platform-button-primary" disabled={!ready} onClick={exportCrop}>
        {current < total ? t('确认裁剪并继续', 'Apply crop and continue') : t('裁剪并上传', 'Crop and upload')}
      </button>
    </div>
  </>;
}

export function TeacherPhotoCropDialog({ files, aspect, lockAspect, photoRatio, maxDimension, onCancel, onConfirm }: {
  files: File[]; aspect?: number; maxDimension: number; onCancel: () => void; onConfirm: (photos: TeacherPhotoUpload[]) => void;
  lockAspect?: boolean; photoRatio?: PhotoAspect;
}) {
  const t = useT();
  const [photos, setPhotos] = useState<TeacherPhotoUpload[]>([]);
  const confirmed = useRef<TeacherPhotoUpload[] | null>(null);
  const index = photos.length;

  return <SettingsDialog label={t('裁剪照片', 'Crop photo')} heading surface="solid" panelClassName="teacher-photo-crop"
    onClose={() => { if (confirmed.current) onConfirm(confirmed.current); else onCancel(); }}>
    {close => <TeacherPhotoCropStage key={index} file={files[index]} aspect={aspect} lockAspect={lockAspect} photoRatio={photoRatio}
      onCancelCrop={close} maxDimension={maxDimension} current={index + 1} total={files.length}
      onSelect={photo => {
        if (confirmed.current) return;
        const next = [...photos, photo];
        if (next.length === files.length) { confirmed.current = next; close(); }
        else setPhotos(next);
      }} />}
  </SettingsDialog>;
}
