import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { useT } from '@/hooks/useT';
import { installed, type Circuit } from './field';
import { createStage } from './stage';
import { pitch, rad, type Pair, type Trial } from './protocol';
import { isCut, orderOf, type Stroke } from './tracks';
import type { usePlayback } from './usePlayback';
import styles from './Lab.module.css';

type Props = {
  trials: Pair<Trial>;
  field?: Circuit;
  plainCaps?: boolean;
  gears?: boolean;
  stroke: Stroke;
  change: (value: number) => void;
  clock: ReturnType<typeof usePlayback>;
};

export default function Bench({ trials, field, plainCaps, gears, stroke, change, clock }: Props) {
  const t = useT();
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<typeof createStage>>(undefined);
  const [unsupported, setUnsupported] = useState(false);
  const drag = useRef<{ id: number; start: number; angle: number; active: boolean } | null>(null);
  const dragged = useRef(false);
  const scrub = stroke.mode === 'spin' || stroke.mode === 'gears';
  const layer = isCut(stroke.mode) ? stroke.path.split(' ')[0] : stroke.layer;
  const event = trials[0].choice.product.event;
  const vertical = !scrub && (orderOf(event) > 0 && layer !== 'U' || layer === '/');
  const width = pitch(trials[0]);
  const direction = vertical ? t('上下拖动', 'Drag vertically') : t('左右拖动', 'Drag horizontally');
  const gesture = scrub ? t('左右拖动查看过程，松手继续', 'Drag to scrub, release to continue')
    : direction + (stroke.mode === 'rebound'
      ? t('预拨，松手转到 ', ' to pre-turn, release to drive to ') + width + '°' + t('。点击回弹角度查看峰值。', '. Tap an overshoot angle to see the peak.')
      : t('任一样品，松手测试', ' on either sample, then release'));

  useLayoutEffect(() => {
    const instance = createStage(host.current!, plainCaps);
    if (!instance) {
      setUnsupported(true);
      return;
    }
    stage.current = instance;
    return () => {
      instance.dispose();
      stage.current = undefined;
    };
  }, [plainCaps]);

  useLayoutEffect(() => {
    stage.current?.show(trials, clock.ms, field, gears);
  }, [trials, clock.ms, field, plainCaps, gears]);

  function point(e: PointerEvent<HTMLButtonElement>) {
    return vertical ? e.clientY : -e.clientX;
  }

  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragged.current = false;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const sample = trials[e.clientX < left + width / 2 ? 0 : 1];
    const angle = scrub ? clock.frame : isCut(stroke.mode) ? stroke.amount : sample.at(clock.ms) / rad;
    drag.current = { id: e.pointerId, start: point(e), angle, active: false };
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== e.pointerId) return;
    const distance = point(e) - gesture.start;
    if (!gesture.active && Math.abs(distance) < 3) return;
    gesture.active = true;
    const size = Math.min(e.currentTarget.clientWidth / 2, e.currentTarget.clientHeight);
    if (scrub) clock.seek(gesture.angle - distance / size * clock.last);
    else change(Math.round((gesture.angle + distance / size * width * (stroke.mode === 'forward' ? -1.33 : 1.33)) * 10) / 10);
  }

  function up(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== e.pointerId) return;
    dragged.current = drag.current.active;
    drag.current = null;
    if (!dragged.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) clock.seek(clock.last);
    else clock.play(scrub ? clock.frame : 0);
  }

  return <>
    <div className={styles.bench} data-field={field}>
      <div className={styles.stage} data-field={field} ref={host} aria-hidden />
      {field && !unsupported && <div className={styles.scopeNotes}>
        {trials.map(({ choice }, i) => <div key={i}>{!installed(choice, field) && <span>
          {choice.hardware.design && field !== 'rings' ? t('这组没有成对的磁铁', 'No pairs fitted here')
            : field === 'edges' ? t('未安装棱脚斥磁', 'No repelling edge magnets')
            : field === 'corners' ? t('无角轴磁铁', 'No corner-to-core magnets')
            : field === 'rings' ? t('弹簧版无悬浮磁环', 'Spring version, no rings')
            : t('无独立中层磁铁', 'No middle track')}
        </span>}</div>)}
      </div>}
      {unsupported ? <div className={styles.unavailable}>
        {t('当前无法显示三维模型，仍可查看模拟曲线。', '3D unavailable. You can still inspect the simulated traces.')}
      </div> : <button data-hardware-control type="button" className={styles.drag} data-vertical={vertical} aria-label={gesture}
        onPointerDown={down} onPointerMove={move} onPointerUp={up}
        onLostPointerCapture={() => { drag.current = null; }}
        onClick={e => {
          if (!e.detail || !dragged.current) {
            if (clock.playing) clock.seek(clock.frame);
            else clock.play();
          }
        }}/>}
    </div>
    {!unsupported && <div className={styles.hint}>{gesture}</div>}
  </>;
}
