import { useMemo } from 'react';
import { useT } from '@/hooks/useT';
import { frameMs, pitch, rad, type Pair, type Trial } from './protocol';
import styles from './Lab.module.css';

function plot(trials: Pair<Trial>, last: number, zoom: boolean) {
  // Draw the same samples that the frame buttons visit. Leave room at the
  // ends so the dashed trace is legible when both profiles coincide.
  const step = pitch(trials[0]);
  const ticks = Math.max(1, last);
  const values = trials.map(t => Array.from({ length: ticks + 1 }, (_, i) => t.at(frameMs * i) / rad));
  const ceiling = Math.max(...values[0], ...values[1]);
  const floor = zoom ? step - Math.max(1, ceiling - step) : Math.min(...values[0], ...values[1]);
  const padding = Math.max(1, (ceiling - floor) * .08);
  const min = Math.floor(floor - padding), max = Math.ceil(ceiling + padding);
  const y = (value: number) => 100 * (max - value) / (max - min);
  const guides: number[] = [];
  for (let seat = Math.ceil(min / step) * step; seat < max; seat += step) guides.push(y(seat));
  const paths = values.map(row => row.map((a, i) => (i ? 'L' : 'M') + i * 800 / ticks + ',' + y(a)).join(''));
  return { paths, min, max, guides };
}

type Props = { trials: Pair<Trial>; last: number; frame: number; seek: (frame: number) => void; zoom: boolean };

export default function TraceChart({ trials, last, frame, seek, zoom }: Props) {
  const t = useT();
  const { min, max, guides, paths } = useMemo(() => plot(trials, last, zoom), [trials, last, zoom]);
  const pct = last ? frame * 100 / last : 0;
  const ms = Math.round(frame * frameMs);
  return <div className={styles.chart}>
    <div className={styles.key}>
      <span className={styles.a} aria-label={t('A 实线', 'A solid')}>A</span>
      <span className={styles.b} aria-label={t('B 虚线', 'B dashed')}>B</span>
    </div>
    <div className={styles.scale} aria-hidden><span>{max}°</span><span>{min}°</span></div>
    <div className={styles.plot}>
      <svg viewBox="0 0 800 100" preserveAspectRatio="none" fill="none" aria-hidden>
        {guides.map(y => <path key={y} d={'M0,' + y + 'h800'} stroke="var(--border-default)" vectorEffect="non-scaling-stroke"/>)}
        {paths.map((path, i) => <path key={i} d={path} className={i ? styles.b : styles.a} stroke="currentColor"
          strokeWidth="2" strokeDasharray={i ? '5 4' : undefined} vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>)}
      </svg>
      <span className={styles.cursor} style={{ left: pct + '%' }} aria-hidden />
      <input data-hardware-control aria-label={t('拖动查看角度曲线', 'Scrub the angle graph')} aria-valuetext={ms + ' ms, ' + t('帧 ', 'frame ') + frame}
        type="range" max={last} min={0} step={1} value={frame} disabled={!last} onChange={e => seek(e.target.valueAsNumber)} />
    </div>
    <div className={styles.clock} aria-hidden>
      <span>{zoom ? pitch(trials[0]) + '° ' + t('放大', 'detail') : t('模拟时间', 'Sim. time')}</span>
      <strong>{ms} ms</strong>
      <span>{t('帧 ', 'Frame ')}{frame}/{last}</span>
    </div>
  </div>;
}
