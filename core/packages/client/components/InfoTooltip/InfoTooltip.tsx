'use client';
/**
 * 小 popover:Info 图标点击展开多行说明,点外面 / Esc 关.
 * native title= 只在 hover 出, 这个是 click-toggle 兼桌面 + 移动.
 */
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Info, X, type LucideIcon } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { Tooltip } from '@/components/Tooltip';
import './info_tooltip.css';

interface Props {
  /** 多行内容,字面 \n 分隔会逐行渲染(段落间用 \n\n 空行分段) */
  content: ReactNode;
  /** Info 图标尺寸 (px),默认 11 配合 th 字号 */
  iconSize?: number;
  className?: string;
  /** 触发图标,默认 Info(ⓘ);传 HelpCircle 等换成圆圈问号 */
  icon?: LucideIcon;
  /** 展示形态:'popover'(默认,贴着图标的小气泡) / 'modal'(居中弹窗,内容多段时更从容) */
  variant?: 'popover' | 'modal';
  /** 触发按钮的无障碍名称。 */
  ariaLabel?: string;
}

export function InfoTooltip(props: Props) {
  const { content, iconSize = 11, className, icon: Icon = Info, variant = 'popover', ariaLabel } = props;
  // Plain help text must escape table-header backdrop roots to blur the rows beneath it.
  if (variant === 'popover' && typeof content === 'string') {
    return <span className={`info-tooltip ${className ?? ''}`}>
      <Tooltip content={content} openOnClick>{tip => <button
        {...tip} type="button" className="info-tooltip-trigger touch-target"
        aria-label={ariaLabel ?? tr({ zh: '更多信息', en: 'More info' })}
      ><Icon size={iconSize} /></button>}</Tooltip>
    </span>;
  }
  return <ExpandedInfoTooltip {...props} />;
}

function ExpandedInfoTooltip({ content, iconSize = 11, className, icon: Icon = Info, variant = 'popover', ariaLabel }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  usePanelClamp(open && variant === 'popover', panelRef);
  const body = typeof content === 'string'
    ? content.split('\n').map((line, i) => <div key={i}>{line || ' '}</div>)
    : content;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span ref={wrapRef} className={`info-tooltip ${className ?? ''}`}>
      <button
        type="button"
        className="info-tooltip-trigger touch-target"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-label={ariaLabel ?? tr({ zh: '更多信息', en: 'More info' })}
      >
        <Icon size={iconSize} />
      </button>
      {open && variant === 'modal' && (
        <div className="info-modal-overlay" onClick={() => setOpen(false)}>
          <div className="info-modal" data-af-glass-optics="frosted" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="info-modal-close touch-target" onClick={() => setOpen(false)} aria-label={tr({ zh: '关闭', en: 'Close' })}>
              <X size={16} />
            </button>
            <div className="info-modal-body">
              {body}
            </div>
          </div>
        </div>
      )}
      {open && variant === 'popover' && (
        <div ref={panelRef} className="info-tooltip-pop" role={typeof content === 'string' ? 'tooltip' : 'dialog'} aria-label={ariaLabel}>
          {body}
        </div>
      )}
    </span>
  );
}
