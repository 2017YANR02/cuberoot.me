import type { SimBoardBg } from './SettingDrawer';
import { useT } from '@/hooks/useT';
import { usePopoverPosition } from '@cuberoot/timer-ui/popover-position';
import { Tooltip } from '@/components/Tooltip';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pipette } from '@app-foundation/icons/lucide';
import { usePanelClamp } from '@/hooks/usePanelClamp';

/** 模拟器共用色块下拉:trigger 显当前色,面板列出色块选项。 */
export function SwatchPopup({
  trigger, title, children, className, floating = false,
}: {
  trigger: ReactNode;
  title: string;
  children: (close: () => void) => ReactNode;
  className?: string;
  floating?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  usePanelClamp(open && !floating, panelRef);
  const position = usePopoverPosition({ open: open && floating, triggerRef: ref, panelRef, contentKey: title });
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
  }, [open]);
  return (
    <div className={`sim-color-select${className ? ` ${className}` : ''}`} ref={ref}>
      <Tooltip content={title} disabled={open}>{tip => <button {...tip}
        type="button"
        className="sim-color-select-trigger"
        aria-label={title}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {trigger}
      </button>}</Tooltip>
      {open && <div ref={panelRef} className="sim-color-select-panel" popover={floating ? 'manual' : undefined}
        style={floating ? position : undefined} onKeyDown={event => {
          if (event.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); }
        }}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

export default function SwatchCell({
  color, label, title, active, onPick, onClick, custom,
}: {
  color: string;
  label?: string;
  title?: string;
  active?: boolean;
  onPick?: (c: string) => void;
  onClick?: () => void;
  /** 自定义取色格:角标 Pipette + 区别于预设色块,明示「点这里自选」。 */
  custom?: boolean;
}) {
  const labelEl = label ? <span className="sim-swatch-label">{label}</span> : null;
  const boxEl = custom ? (
    <span className="sim-swatch-box-wrap">
      <span className="sim-swatch-box" style={{ background: color }} />
      <span className="sim-swatch-custom-badge" aria-hidden><Pipette size={9} /></span>
    </span>
  ) : (
    <span className="sim-swatch-box" style={{ background: color }} />
  );
  const cls = 'sim-swatch' + (active ? ' active' : '');
  if (onPick) {
    return (
      <Tooltip content={title ?? ''}>{tip => <label {...tip} className={cls}>
        {labelEl}
        <input
          type="color"
          className="sim-swatch-input"
          value={color}
          onChange={(e) => onPick(e.target.value)}
          aria-label={title}
        />
        {boxEl}
      </label>}</Tooltip>
    );
  }
  return (
    <Tooltip content={title ?? ''}>{tip => <button {...tip} type="button" className={cls} onClick={onClick} aria-label={title}>
      {labelEl}
      {boxEl}
    </button>}</Tooltip>
  );
}

export function SimBackground({ value: background, onChange }: {
  value: SimBoardBg; onChange(value: SimBoardBg): void;
}) {
  const t = useT();
  return <div className="sim-bg-overlay-inner">
    <SwatchPopup
      title={t('背景', 'Background')}
      trigger={<span className={`sim-swatch-box sim-bg-box--${background}`} />}
    >
      {(close) =>
        ([
          ['auto', t('跟随主题', 'Theme')],
          ['white', t('纯白', 'White')],
          ['dark', t('深灰', 'Dark')],
          ['checkerDark', t('深色棋盘', 'Dark grid')],
          ['checkerLight', t('浅色棋盘', 'Light grid')],
        ] as [SimBoardBg, string][]).map(([value, label]) => (
          <Tooltip key={value} content={label}>{tip => <button {...tip}
            type="button"
            className={'sim-swatch' + (background === value ? ' active' : '')}
            aria-label={label}
            aria-pressed={background === value}
            onClick={() => { onChange(value); close(); }}
          >
            <span className={`sim-swatch-box sim-bg-box--${value}`} />
          </button>}</Tooltip>
        ))
      }
    </SwatchPopup>
  </div>;
}
