'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { Copy, Download, Ellipsis, Pencil } from '@app-foundation/icons/lucide';
import { CompactSelect } from '@/components/CompactSelect';
import { Tooltip } from '@/components/Tooltip';
import Link from '@/components/AppLink';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { useCopy } from '@/hooks/useCopy';
import { tr } from '@/i18n/tr';
import { saveBlob } from '@/lib/puzzle-image/image-export';
import { exportReconImages, type ReconImageFont, type ReconImageStyle } from '@/lib/export-recon-image';
import { Glass, animateGlassMorph, useHoverDisclosure } from '@cuberoot/app-ui/appearance';
import { ACTION_PITCH, glassActionOutline } from './recon-glass-morph';
import { ReconSourceText as SharedSourceText, ReconNotationViewSelector, type NotationView } from '@cuberoot/timer-ui/recon/notation-toolbar';
import './recon-notation-toolbar.css';

const StageSolver = dynamic(() => import('@/components/StageSolver'), { ssr: false });
export type { NotationView };

type DetailActions = {
  editHref?: string;
  renderShare?: (onOpenChange: (open: boolean) => void) => ReactElement;
};

export function ReconNotationToolbar({ children, view, onChange, canSolve, formattedText, sourceText, copyKey, imageRef, imageName, className, onEdit, detailActions }: {
  view: NotationView;
  onChange: (view: NotationView) => void;
  canSolve: boolean;
  formattedText: string;
  sourceText: string;
  copyKey: string;
  imageRef: RefObject<HTMLDivElement | null>;
  imageName: string;
  className?: string;
  children?: ReactNode;
  onEdit?: () => void;
  detailActions?: DetailActions;
}) {
  const { copiedKey, copy } = useCopy();
  const sourceView = view === 'source';
  const key = `${copyKey}:${view}`;
  const copied = copiedKey === key;
  const copyLabel = sourceView ? tr({ zh: '复制原文', en: 'Copy raw text' }) : tr({ zh: '复制复盘', en: 'Copy reconstruction' });

  const editLabel = tr({ zh: '编辑复盘', en: 'Edit reconstruction' });

  async function downloadImage(style: ReconImageStyle, font: ReconImageFont) {
    if (!imageRef.current) throw new Error('Reconstruction image unavailable');
    const images = await exportReconImages(imageRef.current, [style], font);
    for (const { color, blob } of images) saveBlob(blob, `${imageName}-${color}${font === 'original' ? '' : '-roboto-condensed'}.png`);
  }

  const copyButton = (
    <button type="button" className="detail-source-copy" title={copyLabel} onClick={() => copy(sourceView ? sourceText : formattedText, key)}>
      {copied ? <CopySuccessIcon size={14} /> : <Copy size={14} aria-hidden />}
      <span className="sr-only" aria-live="polite">{copied ? tr({ zh: '已复制', en: 'Copied' }) : copyLabel}</span>
    </button>
  );

  return <div className={className ? `${className} detail-notation-toolbar` : 'detail-notation-toolbar'}>
    <ReconNotationViewSelector view={view} onChange={onChange} canSolve={canSolve} tr={tr} />
    {view !== 'solver' && <>
      {detailActions ? (
        <ReconMoreActions copyButton={copyButton} key={key} {...detailActions} onDownload={downloadImage} />
      ) : <>{copyButton}<ReconImageDownload onDownload={downloadImage} /></>}
      {!sourceView && onEdit && <Tooltip content={editLabel}>{tip => (
        <button {...tip} type="button" className="detail-source-copy" aria-label={editLabel} onClick={onEdit}>
          <Pencil size={14} aria-hidden />
        </button>
      )}</Tooltip>}
    </>}
    {children}
  </div>;
}

export function ReconSourceText({ text }: { text: string }) {
  return <SharedSourceText text={text} label={tr({ zh: '复盘原文', en: 'Reconstruction source' })} />;
}

export function ReconStageSolver({ scramble, lang }: { scramble: string; lang: 'zh' | 'en' }) {
  return <StageSolver scramble={scramble} lang={lang} compact allowProgressiveReveal inlineSolutions />;
}

type DownloadImage = (style: ReconImageStyle, font: ReconImageFont) => Promise<void>;

function ReconMoreActions({ copyButton, editHref, renderShare, onDownload }: DetailActions & { copyButton: ReactElement; onDownload: DownloadImage }) {
  const { open, popupOpen, close, onPopupOpenChange, groupProps, triggerProps } = useHoverDisclosure();
  const preview = useRef(false);
  const root = groupProps.ref;
  const id = useId();
  const outline = useRef<SVGPathElement>(null);
  const progress = useRef(0);
  const count = 3 + Number(Boolean(editHref)) + Number(Boolean(renderShare));
  const pathId = `recon-outline-${id}`;
  const clipId = `recon-clip-${id}`;
  const lightId = `recon-rim-${id}`;
  usePopoverDismiss(open && !popupOpen, close, root, triggerProps.ref);

  useLayoutEffect(() => {
    const group = root.current;
    const path = outline.current;
    if (!group || !path) return;
    return animateGlassMorph(progress.current, open ? 1 : 0, value => {
      progress.current = value;
      group.style.setProperty('--action-offset', `${value * ACTION_PITCH}px`);
      group.style.setProperty('--action-opacity', String(Math.min(1, value * 1.8)));
      path.setAttribute('d', glassActionOutline(value, count));
    });
  }, [open, count, root]);

  return <div className="recon-more" style={{ width: ACTION_PITCH * count }} data-expanded={open} {...groupProps}>
    <Glass aria-hidden="true" className="recon-more-glass" variant="regular"
      style={{ clipPath: `url(#${clipId})` }} />
    <svg aria-hidden="true" className="recon-more-outline" width={ACTION_PITCH * count} height={ACTION_PITCH}>
      <defs>
        <path id={pathId} ref={outline} />
        <clipPath id={clipId}><use href={`#${pathId}`} /></clipPath>
        <linearGradient id={lightId} x1="0%" y1="0%" x2="35%" y2="100%">
          <stop stopColor="currentColor" stopOpacity=".58" />
          <stop offset=".55" stopColor="currentColor" stopOpacity=".12" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".32" />
        </linearGradient>
      </defs>
      <use href={`#${pathId}`} fill="none" stroke={`url(#${lightId})`} strokeWidth=".85" />
    </svg>
    <button type="button" {...triggerProps} className="detail-source-copy recon-more-trigger"
      onPointerEnter={event => {
        preview.current = event.pointerType === 'mouse' && !open;
        triggerProps.onPointerEnter(event);
      }}
      onClick={event => {
        // A mouse click also enters the button. Keep the actions it just revealed.
        const justOpened = preview.current && event.detail > 0;
        preview.current = false;
        if (!justOpened) triggerProps.onClick();
      }}
      aria-controls={id} aria-label={tr({ zh: '更多操作', en: 'More actions' })}>
      <Ellipsis size={18} aria-hidden />
    </button>
    <div id={id} inert={!open} className="recon-more-items">
      <div className="recon-more-copy">{copyButton}</div>
      <div className="recon-more-download"><ReconImageDownload onDownload={onDownload} onOpenChange={onPopupOpenChange} /></div>
      {renderShare && <div className="recon-more-share">{renderShare(onPopupOpenChange)}</div>}
      {editHref && <Link href={editHref} prefetch={false} className="detail-source-copy recon-more-edit"
        aria-label={tr({ zh: '编辑复盘', en: 'Edit reconstruction' })}><Pencil size={16} aria-hidden /></Link>}
    </div>
  </div>;
}

function ReconImageDownload({ onDownload, onOpenChange }: {
  onDownload: DownloadImage;
  onOpenChange?: (open: boolean) => void;
}) {
  const [imageStatus, setImageStatus] = useState<'idle' | 'busy' | 'error'>('idle');
  const [imageFont, setImageFont] = useState<ReconImageFont>('original');
  const download = async (imageStyle: ReconImageStyle) => {
    if (imageStatus === 'busy') return;
    setImageStatus('busy');
    try {
      await onDownload(imageStyle, imageFont);
      setImageStatus('idle');
    } catch {
      setImageStatus('error');
    }
  };

  return (
    <CompactSelect<ReconImageStyle>
      popupClassName="recon-image-menu"
      onOpenChange={onOpenChange}
      triggerClassName="detail-source-copy"
      unstyledTrigger
      showArrow={false}
      ariaLabel={tr({ zh: '下载 PNG', en: 'Download PNG' })}
      title={tr({ zh: '下载 PNG', en: 'Download PNG' })}
      disabled={imageStatus === 'busy'}
      label={<span className="recon-png-label"><Download size={14} aria-hidden="true" />
        <span className="sr-only" aria-live="polite">{imageStatus === 'busy'
          ? tr({ zh: '正在生成…', en: 'Generating…' })
          : imageStatus === 'error'
            ? tr({ zh: '下载失败，点击重试', en: 'Download failed, retry' })
            : 'PNG'}</span>
      </span>}
      items={[
        { value: 'black-outline', label: tr({ zh: '黑字白边', en: 'Black text, white outline' }) },
        { value: 'white-outline', label: tr({ zh: '白字黑边', en: 'White text, black outline' }) },
      ]}
      onChange={style => { void download(style); }}
      footer={() => <label className="recon-image-font">
        <span>{tr({ zh: '字体', en: 'Font' })}</span>
        <select className="recon-image-font-select" value={imageFont} onChange={e => setImageFont(e.target.value as ReconImageFont)}>
          <option value="original">{tr({ zh: '原始字体', en: 'Original font' })}</option>
          <option value="roboto-condensed">Roboto Condensed Regular</option>
        </select>
      </label>}
    />
  );
}
