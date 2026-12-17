import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus } from '@app-foundation/icons/lucide';
import { workshop } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { useT } from '@/hooks/useT';
import FactoryDial from '../FactoryDial';
import type { SpeedCubeControls, UpdateDesign } from '../simCaps';
import type { MaglevDials } from '../maglevDials';
import { Toggle, ValueField } from '../SettingDrawer';
import styles from './Workshop.module.css';

type Design = workshop.Design;
type Numeric = keyof typeof workshop.designLimits;
type Patch = (value: Partial<Design> | UpdateDesign) => void;

export function Choice<K extends string>({ label, value, items, change }: {
  label: string; value: K; items: Record<K, string>; change: (value: K) => void;
}) {
  return <label className={styles.choice}>{label}
    <select className={`sim-puzzle-select ${styles.select}`} aria-label={label} value={value} onChange={e => change(e.target.value as K)}>
      {(Object.keys(items) as K[]).map(k => <option key={k} value={k}>{items[k]}</option>)}
    </select>
  </label>;
}

// Use real stops for the native range, so arrow keys always move exactly one
// magnet, one millimetre or one detent. Keep the simulator's numeric editor.
function Stop({ label, value, change, min = 0, max = 100, suffix = '%', stepper }: {
  label: string; value: number; change: (v: number) => void; min?: number; max?: number;
  suffix?: string; stepper?: (step: number) => void;
}) {
  const t = useT();
  return <div className="sim-slider" role="group" aria-label={label}>
    <div className="sim-slider-row">
      <label className={styles.numeric}>{label}
        <ValueField display={value} min={min} max={max} step={1} decimals={0} suffix={suffix}
          commit={v => { const n = Math.round(v); if (value !== n) change(n); return n; }}/>
      </label>
    </div>
    <div className={styles.rail}>
      {stepper && <button type="button" data-hardware-control aria-label={t('减一颗磁铁', 'Remove one magnet')}
        disabled={value <= min} onClick={() => stepper(-1)}><Minus size={14}/></button>}
      <input className={styles.range} type="range" aria-label={label} aria-valuetext={value + suffix} min={min} max={max} step={1} value={value}
        onChange={e => change(e.currentTarget.valueAsNumber)}/>
      {stepper && <button type="button" data-hardware-control aria-label={t('加一颗磁铁', 'Add one magnet')}
        disabled={value >= max} onClick={() => stepper(1)}><Plus size={14}/></button>}
    </div>
  </div>;
}

function Polarity({ bank, labels, change }: {
  bank: workshop.Bank; labels: [string, string]; change: (b: Partial<workshop.Bank>) => void;
}) {
  const t = useT();
  const repel = workshop.repels(bank.poles);
  const Left = repel ? ArrowLeft : ArrowRight;
  const Right = repel ? ArrowRight : ArrowLeft;
  function pole(i: number) {
    const current = bank.poles[i];
    const next = current === 'N' ? 'S' : 'N';
    return <button type="button" data-hardware-control data-pole={current} className={styles.pole}
      aria-label={labels[i] + ' ' + current + t(' 极，翻转至 ', ' pole, flip to ') + next}
      onClick={() => change({ poles: (i ? bank.poles[0] + next : next + bank.poles[1]) as workshop.Bank['poles'] })}>
      <span>{labels[i]}</span><strong>{current}</strong>
    </button>;
  }
  return <div className={styles.polarity}>
    {pole(0)}
    <div><Left size={16}/>{repel ? t('相斥', 'Repel') : t('相吸', 'Attract')}<Right size={16}/></div>
    {pole(1)}
  </div>;
}

export function Magnets({ d, patch, circuit, choose, controls }: {
  controls: SpeedCubeControls;
  d: Design; patch: Patch; circuit: workshop.Circuit; choose: (c: workshop.Circuit) => void;
}) {
  const t = useT();
  const bank = d[circuit];
  const pairs = Math.floor(bank.count / 2);
  const change = (b: Partial<workshop.Bank>) => patch(prev => ({
    ...prev, [circuit]: { ...prev[circuit], ...b },
  }));
  const stepper = (step: number) => patch(prev => {
    const count = Math.max(0, Math.min(workshop.capacities[circuit], prev[circuit].count + step));
    return { ...prev, [circuit]: { ...prev[circuit], count } };
  });
  const side = circuit === 'side';
  const disabled = !side && d.hub !== 'magnetic';
  const { magnetView, onMagnetView } = controls;
  useEffect(() => () => onMagnetView?.(undefined), [onMagnetView]);
  function select(key: workshop.Circuit) {
    choose(key);
    if (magnetView) onMagnetView?.(key === 'side' || d.hub === 'magnetic' ? key : undefined);
  }
  const labels: [string, string] = [
    circuit === 'edge' ? t('棱脚', 'Edge foot') : side ? t('角块', 'Corner') : t('角脚', 'Corner foot'),
    side ? t('棱块', 'Edge') : t('球轴', 'Core'),
  ];
  const number = (k: workshop.Circuit) => ' (' + workshop.installed(d, k) + ')';
  return <div className={styles.stack}>
    <div className={styles.pair}>
      <Choice label={t('磁铁位置', 'Placement')} value={circuit} change={select} items={{
        side: t('角棱', 'Corner to edge') + number('side'),
        corner: t('角轴', 'Corner to core') + number('corner'),
        edge: t('棱轴', 'Edge to core') + number('edge'),
      }}/>
      {!disabled && <Polarity bank={bank} labels={labels} change={change}/>}
    </div>
    {disabled ? <div className={styles.actions}>
      <small>{t('这组磁铁需要磁力球轴，原来的设置已保留。', 'This pair needs a magnetic ball core. Your settings are retained.')}</small>
      <button type="button" data-hardware-control onClick={() => patch({ hub: 'magnetic' })}>
        {t('换成磁力球轴', 'Fit magnetic ball core')}
      </button>
    </div> : <>
      <div className={styles.three}>
        <Stop label={t('磁铁数量', 'Magnet count')} max={workshop.capacities[circuit]} suffix={' / ' + workshop.capacities[circuit]}
          value={bank.count} stepper={stepper} change={count => change({ count })}/>
        <Stop label={t('磁力强度', 'Strength')} value={bank.power} change={power => change({ power })}/>
        <Stop label={side ? t('向外偏移', 'Outward offset') : t('磁座伸出', 'Mount reach')}
          value={bank.position} change={position => change({ position })}/>
      </div>
      <div className={styles.actions}>
        <Toggle label={t('磁铁透视', 'See through shell')} value={!!magnetView} onChange={on => {
          if (on && (controls.part || controls.bare)) controls.onPartChange?.(undefined);
          onMagnetView?.(on ? circuit : undefined);
        }}/>
        <small>{magnetView ? t('只显示所选组。红色为 N 极，蓝色为 S 极。', 'Selected bank only. Red is N and blue is S.')
          : t('点 N 或 S 翻转磁极。', 'Tap N or S to flip a pole.')}{' '}
          {bank.count === 0 ? t('这组还没装磁铁。', 'This bank is empty.')
            : pairs === 1 ? t('已配对 1 组。', 'One pair installed. ')
            : t('已配对 ', 'Installed ') + pairs + t(' 组。', ' pairs. ')}
          {bank.count % 2 === 1 && t('单出的 1 颗计入重量，未配对时不产生定位力。', 'The unmatched magnet adds mass but no pair torque.')}
        </small>
      </div>
    </>}
  </div>;
}

function tint(color: number) {
  return workshop.hexColor(color).toUpperCase();
}

function Paint({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return <label className={styles.color}>{label}
    <span>{tint(value)}</span>
    <input type="color" aria-label={label} value={workshop.hexColor(value)}
      onChange={e => onChange(parseInt(e.target.value.slice(1), 16))}/>
  </label>;
}

export function Properties({ section, d, patch, dials, children }: {
  dials?: MaglevDials;
  section: 'structure' | 'surface' | 'feel'; d: Design; patch: Patch; children?: ReactNode;
}) {
  const t = useT();
  function control(key: Numeric, label: string, suffix = '%') {
    const [min, max] = workshop.designLimits[key];
    return <Stop label={label} min={min} max={max} suffix={suffix} value={d[key]} change={v => patch({ [key]: v })}/>;
  }
  if (section === 'structure') return <div className={styles.stack}>
    <div className={styles.pair}>
      <Choice label={t('轴体', 'Hub')} value={d.hub} change={hub => patch({ hub })} items={{
        spider: t('普通轴', 'Spider'), ball: t('球轴', 'Ball core'), magnetic: t('磁力球轴', 'Magnetic ball core'),
      }}/>
      <Choice label={t('弹力结构', 'Suspension')} value={d.suspension} change={suspension => patch({ suspension })}
        items={{ spring: t('弹簧', 'Spring'), maglev: t('磁悬浮', 'MagLev') }}/>
    </div>
    {dials ? <FactoryDial dials={dials} values={d} onStop={patch}/> : <div className={styles.pair}>
      {control('travel', t('轴距', 'Travel'), ' / 12')}
      {control('tension', t('弹力', 'Tension'), ' / 12')}
    </div>}
    <div className={styles.pair}>
      {d.hub !== 'spider' && control('diameter', t('球轴直径', 'Core diameter'), ' mm')}
      <Choice label={t('棱脚', 'Edge foot')} value={d.foot} change={foot => patch({ foot })} items={{
        flat: t('平底', 'Flat'), round: t('圆弧', 'Rounded'), double: t('双滑轨', 'Dual track'),
      }}/>
      {control('toe', t('卡角大小', 'Corner foot size'))}
      {control('rail', t('滑轨弧度', 'Rail curvature'))}
    </div>
    <small>{t('轴距越大越松，弹力越大越紧。', 'More travel loosens the puzzle. More tension stiffens it. ')}
      {d.suspension === 'maglev' && t('悬浮用的 12 枚磁环单独计算，不计入定位磁铁。', 'The 12 suspension rings are separate from the alignment magnets. ')}
      {d.hub !== 'magnetic' && t('已卸下角轴和棱轴磁铁，换回磁力球轴可恢复。', 'Core magnets are off until a magnetic ball core is fitted.')}
    </small>
  </div>;
  if (section === 'surface') return <div className={styles.pair}>
    <Choice label={t('面片', 'Faces')} value={d.skin} change={skin => patch({ skin })} items={{
      tile: t('独立贴片', 'Tiles'), sticker: t('贴纸', 'Stickers'), split: t('拼色外壳', 'Split shells'),
    }}/>
    <Paint label={t('内件颜色', 'Frame color')} value={d.frame} onChange={frame => patch({ frame })}/>
    {control('size', t('边长', 'Size'), ' mm')}
    {control('rounding', t('圆角', 'Rounding'))}
    <Paint label={t('轴心颜色', 'Core color')} value={d.core} onChange={core => patch({ core })}/>
    {control('transparency', t('轴心透明度', 'Core transparency'))}
  </div>;
  return <div className={styles.stack}>
    <div className={styles.three}>
      {control('friction', t('摩擦力', 'Friction'))}
      {control('inertia', t('惯性', 'Inertia'))}
      {control('rebound', t('回弹', 'Rebound'))}
    </div>
    <div className={styles.pair}>
      {control('forward', t('基础正容错', 'Base forward cut'), '°')}
      {control('reverse', t('基础逆容错', 'Base reverse cut'), '°')}
    </div>
    <small>{t('上方显示结构和手感共同影响后的模拟角度。基础容错设为 0° 可锁定该方向。', 'The estimates above include geometry and tuning. Set either base limit to 0° to disable that direction.')}</small>
    {children}
  </div>;
}
