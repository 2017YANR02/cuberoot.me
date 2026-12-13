import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, LockKeyhole, Redo2, Undo2 } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { at, duration, middle, prepShare } from './sequence';
import { colorSide, label, laneLabel } from './labels';
import type { Plan, Locks } from './search';

interface Props {
  plans: Plan[]; plan: Plan; locks: Locks; position: number; seek(position: number): void;
  undo?: () => void; redo?: () => void; clear(): void;
}

export function Timeline({ plans, plan, locks, position, seek, undo, redo, clear }: Props) {
  const t = useT();
  const [open, setOpen] = useState(true);
  const [scale, setScale] = useState<'time' | 'even'>('even');
  const viewport = useRef<HTMLDivElement>(null);
  const { index, fraction } = at(plan, position);
  // Keep the cube framing and lane order fixed when comparing candidates.
  const lanes = useMemo(() => {
    const active = new Set(plans.flatMap(p => p.steps.flatMap(s => [...s.lanes, ...s.changes.map(hand => hand + 'W')])));
    return ['R', 'L'].flatMap(side => [...'WTIMRP'].map(digit => side + digit)).filter(lane => active.has(lane));
  }, [plans]);
  const widths = plan.steps.map(step => scale === 'time' ? duration(step) : 1);
  const total = widths.reduce((a, b) => a + b);
  const offset = (widths.slice(0, index).reduce((a, b) => a + b, 0) + fraction * widths[index]) / total;
  useLayoutEffect(() => {
    const row = viewport.current;
    const node = row?.querySelector<HTMLElement>('[aria-current=step]');
    if (!row || !node) return;
    const reveal = () => {
      const x = node.getBoundingClientRect().left - row.getBoundingClientRect().left;
      if (x < 0) row.scrollLeft += x - 32;
      else if (x + node.offsetWidth > row.clientWidth) row.scrollLeft += x + node.offsetWidth - row.clientWidth + 32;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [index, open, scale, plan]);
  const count = Object.keys(locks).length;
  return <section className="ft-time">
    <div className="ft-time-head">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? <ChevronDown size={16}/> : <ChevronUp size={16}/>}
        {t('指法时间轴', 'Finger timeline')}
      </button>
      <button disabled={!undo} onClick={undo} title={t('撤销锁定操作', 'Undo pin change')}><Undo2 size={16}/></button>
      <button disabled={!redo} onClick={redo} title={t('重做锁定操作', 'Redo pin change')}><Redo2 size={16}/></button>
      {count > 0 && <button onClick={clear}>{t(`解锁全部 (${count})`, `Unlock all (${count})`)}</button>}
      {open && <LiquidGlassChips ariaLabel={t('时间轴间距', 'Spacing')} value={scale} onChange={setScale}
        items={[{ value: 'even', label: t('等距', 'Even') }, { value: 'time', label: t('按时长', 'Timing') }] as const} />}
    </div>
    {open && <div className="ft-tracks">
      <div className="ft-legend">
        <span>{t('转动', 'Moves')}</span><span>{t('指法', 'Fingers')}</span>
        {lanes.map(lane => <span key={lane} data-side={lane[0]}>{laneLabel(lane, t)}</span>)}
      </div>
      <div className="ft-scroll" ref={viewport}>
        <div className="ft-track" style={{ gridTemplateColumns: widths.map(w => w + 'fr').join(' '),
          minWidth: total / Math.min(...widths) * 62 }}>
          {plan.steps.map((step, i) => {
            const prep = prepShare(step);
            return <button key={i} className="ft-column" aria-current={index === i ? 'step' : undefined}
              data-side={colorSide(step)} title={step.take.move + ' · ' + label(step, t)} onClick={() => seek(middle(plan, i))}>
              <strong>{step.take.move}{locks[i] && <LockKeyhole size={11}/>}</strong>
              <span>{label(step, t, true)}</span>
              {lanes.map(lane => {
                const j = step.lanes.indexOf(lane);
                const n = step.driver.kind === 'weld' ? 1 : step.lanes.length;
                const width = (1 - prep) / n;
                return <i key={lane} data-side={lane[0]}>
                  {step.changes.some(s => s + 'W' === lane) && <em style={{ width: 100 * prep + '%' }}
                    title={t('换握', 'Regrip')} />}
                  {j >= 0 && <b style={{ left: 100 * (prep + (j % n) * width) + '%', width: width * 100 + '%' }} />}
                </i>;
              })}
            </button>;
          })}
          <div className="ft-playhead" style={{ left: offset * 100 + '%' }} />
        </div>
      </div>
    </div>}
  </section>;
}
