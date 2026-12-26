'use client';
import { useState, type ReactNode } from 'react';
import { Copy, Download, Pencil } from 'lucide-react';
import LiquidGlassChips from '../LiquidGlassChips';
import { CopySuccessIcon } from '../CopySuccessIcon';
import { CompactSelect } from '../CompactSelect';
import { Tooltip } from '../Tooltip';
import { browserClipboardTransport, useClipboardFeedback } from '../browser-clipboard';
import './recon-notation-toolbar.css';

import type { ReconImageFont, ReconImageStyle } from './export-image';
const NOTATION_VIEWS = ['recon', 'source'] as const;
const SOLVER_NOTATION_VIEWS = ['recon', 'source', 'solver'] as const;
export type NotationView = typeof SOLVER_NOTATION_VIEWS[number];

export function ReconNotationViewSelector({ view, onChange, canSolve, tr }: {
  view: NotationView;
  onChange: (view: NotationView) => void;
  canSolve: boolean;
  tr: (labels: { zh: string; en: string }) => string;
}) {
  return <LiquidGlassChips items={canSolve ? SOLVER_NOTATION_VIEWS : NOTATION_VIEWS} value={view} onChange={onChange}
      getLabel={item => item === 'solver' ? tr({ zh: '求解', en: 'Solve' }) : item === 'source' ? tr({ zh: '原始', en: 'Raw' }) : tr({ zh: '复盘', en: 'Recon' })}
      ariaLabel={tr({ zh: '复盘展示方式', en: 'Reconstruction view' })} />;
}

export function ReconNotationToolbar({ children, view, onChange, canSolve, formattedText, sourceText, copyKey, copyText, downloadImage, className, onEdit, tr }: {
  view: NotationView;
  onChange: (view: NotationView) => void;
  canSolve: boolean;
  formattedText: string;
  sourceText: string;
  copyKey: string;
  copyText?: (text: string) => Promise<void>;
  downloadImage?: (style: ReconImageStyle | 'both', font: ReconImageFont) => Promise<void>;
  tr: (labels: { zh: string; en: string }) => string;
  className?: string;
  children?: ReactNode;
  onEdit?: () => void;
}) {
  const writeText = copyText
    ? async (text: string) => {
        try { await copyText(text); }
        catch { await browserClipboardTransport(text); }
      }
    : browserClipboardTransport;
  const { feedback, copy } = useClipboardFeedback(copyKey, writeText);
  const sourceView = view === 'source';
  const key = `${copyKey}:${view}`;
  const copied = feedback?.copied && feedback.target === key;
  const copyLabel = sourceView ? tr({ zh: '复制原文', en: 'Copy raw text' }) : tr({ zh: '复制复盘', en: 'Copy reconstruction' });

  const editLabel = tr({ zh: '编辑复盘', en: 'Edit reconstruction' });

  return <div className={className ? `${className} detail-notation-toolbar` : 'detail-notation-toolbar'}>
    <ReconNotationViewSelector view={view} onChange={onChange} canSolve={canSolve} tr={tr} />
    {view !== 'solver' && <>
      <button type="button" className="detail-source-copy" title={copyLabel} onClick={() => copy(sourceView ? sourceText : formattedText, key)}>
        {copied ? <CopySuccessIcon size={14} /> : <Copy size={14} aria-hidden />}
        <span className="sr-only" aria-live="polite">{copied ? tr({ zh: '已复制', en: 'Copied' }) : copyLabel}</span>
      </button>
      {downloadImage && <ReconImageDownload onDownload={downloadImage} tr={tr} />}
      {!sourceView && onEdit && <Tooltip content={editLabel}>{tip => (
        <button {...tip} type="button" className="detail-source-copy" aria-label={editLabel} onClick={onEdit}>
          <Pencil size={14} aria-hidden />
        </button>
      )}</Tooltip>}
    </>}
    {children}
  </div>;
}

export function ReconSourceText({ text, label }: { text: string; label: string }) {
  return <pre className="detail-source-text" tabIndex={0} aria-label={label}><code>{text}</code></pre>;
}

function ReconImageDownload({ onDownload, tr }: {
  tr: (labels: { zh: string; en: string }) => string;
  onDownload: (style: ReconImageStyle | 'both', font: ReconImageFont) => Promise<void>;
}) {
  const [imageStatus, setImageStatus] = useState<'idle' | 'busy' | 'error'>('idle');
  const [imageFont, setImageFont] = useState<ReconImageFont>('original');
  const download = async (imageStyle: ReconImageStyle | 'both') => {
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
    <CompactSelect<ReconImageStyle | 'both'>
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
        { value: 'both', label: tr({ zh: '黑白两版', en: 'Black & white versions' }) },
        { value: 'black', label: tr({ zh: '黑字', en: 'Black text' }) },
        { value: 'white', label: tr({ zh: '白字', en: 'White text' }) },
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
