'use client';

import { memo, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import type { FactoryChoice } from '../factorySelection';
import Bench from './lab/Bench';
import Setup, { EditionPicker, SampleName } from './lab/Setup';
import TraceChart from './lab/TraceChart';
import { available, designCircuit, installed, type Circuit } from './lab/field';
import { comparison, fresh, optionsFor, tune, type LabSource, type Tuning } from './lab/choices';
import { degrees, frameMs, limits, pitch, preset, rad, rebound, trial, type Pair, type Trial } from './lab/protocol';
import { gearTrain, isCut, tracks, type Mode, type Stroke } from './lab/tracks';
import { usePlayback } from './lab/usePlayback';
import styles from './lab/Lab.module.css';

type Props = { stock: LabSource; sound: boolean; onApply?: (choice: FactoryChoice) => void };
const names = ['A', 'B'] as const;

const Result = memo(function Result({ sample, mode, field, name, seek }: {
  sample: Trial; mode: Mode; field?: Circuit; name: string; seek: (frame: number) => void;
}) {
  const t = useT();
  const { contact, target, response } = sample;
  const design = sample.choice.hardware.design;
  const key = field && designCircuit(field);
  const bank = design && field && key && installed(sample.choice, field) ? design[key] : undefined;
  const { peak, frame, arrival } = rebound(sample);
  const peakHint = t('查看回弹峰值', 'Show peak overshoot');
  const overshoot = t('回弹 ', 'Overshoot ') + degrees(peak);
  const train = mode === 'gears' ? gearTrain(sample.layer) : undefined;
  const outcome = train ? t('正面联动 ', 'Front dials ') + train.front + t('，背面 ', ', back ') + train.back
    : contact ? contact.allowed ? t('通过', 'Clears') : t('卡住', 'Blocked')
    : mode === 'rebound' ? t('首次到位 ', 'Time to first alignment ') + Math.round(arrival * frameMs) + ' ms'
    : mode === 'spin' ? Math.round((target ?? 0) / Math.PI * 50) / 100 + t(' 圈', ' rev')
      : target == null ? t('停在原位', 'Held') : (sample.assist ? t('辅助到 ', 'Assisted to ') : t('归位到 ', 'Seats at ')) + degrees(target);
  return <div className={styles.result}>
    <strong>{outcome}</strong>
    {contact ? <span>{t('极限 ', 'Limit ')}{degrees(contact.limit)}</span>
      : train || mode === 'spin' || mode === 'rebound' ? <span>{t('稳定 ', 'Settled ')}{Math.round(sample.time)} ms</span>
        : <span>{response.rangeDegrees > 0 ? t('回正 ±', 'Pull ±') + degrees(response.rangeDegrees * rad)
          : sample.choice.hardware.design ? t('无磁力回正', 'No magnetic pull')
          : t('该层无磁', 'Non-magnetic layer')}</span>}
    {target != null && !train && mode !== 'spin' && (peak / rad >= .05 ? <Tooltip content={peakHint}>
      {tip => <button data-hardware-control {...tip} className={styles.peak} type="button" onClick={() => seek(frame)}
        aria-label={name + ' ' + peakHint + ' ' + degrees(peak)}>{overshoot}</button>}
    </Tooltip> : <span>{overshoot}</span>)}
    {bank && <span>{bank.poles} {bank.power}%</span>}
    {field && !design && !installed(sample.choice, field) && <span>{field === 'edges'
      ? t('未安装棱脚斥磁', 'No repelling edge magnets') : t('无独立中层磁铁', 'No middle track')}</span>}
  </div>;
});

export default function Lab({ stock, sound, onApply }: Props) {
  const t = useT();
  const samples = 'samples' in stock ? stock.samples : undefined;
  const options = useMemo(() => 'samples' in stock ? [] : optionsFor(stock), [stock]);
  const initial = (): Pair<FactoryChoice> => samples ? [stock.selected, samples[1] ?? stock.selected]
    : comparison(stock.selected, options);
  const [choices, setChoices] = useState(initial);
  const event = choices[0].product.event;
  const { modes, layers, paths } = tracks(event);
  const circuits = available(choices);
  const [stroke, setStroke] = useState<Stroke>(() => preset(choices));
  const [gears, setGears] = useState(false);
  const [showField, setShowField] = useState(false);
  const [circuit, setCircuit] = useState<Circuit>('corners');
  const [rate, setRate] = useState(.25);
  const [listen, setListen] = useState(0);
  const trials = useMemo<Pair<Trial>>(() => [trial(choices[0], stroke), trial(choices[1], stroke)], [choices, stroke]);
  const clock = usePlayback(trials, rate, sound ? listen : undefined);
  const { mode, layer, amount, path } = stroke;
  const field = showField ? circuits.includes(circuit) ? circuit : circuits[0] : undefined;
  const activeField = field && choices.some(choice => installed(choice, field)) ? field : undefined;
  const spin = mode === 'spin', cut = isCut(mode);
  const { min, max } = limits(mode, trials[0]);
  const modeLabel = {
    gears: t('齿轮联动', 'Gear train'), align: t('自动归位', 'Align'), forward: t('正容错', 'Forward'),
    reverse: t('逆容错', 'Reverse'), rebound: t('回弹', 'Rebound'), spin: t('空转', 'Spin'),
  };
  const circuitLabel = {
    shell: t('角棱定位', 'Corner to edge'), middle: t('中层定位', 'Middle track'),
    corners: samples ? t('角轴', 'Corner to core') : t('角轴吸引', 'Corner to core'),
    edges: samples ? t('棱轴', 'Edge to core') : t('棱轴排斥', 'Edge to core'),
    range: t('归位区间', 'Capture window'), rings: t('悬浮磁环', 'MagLev rings'),
  };
  const amountLabel = mode === 'gears' ? t('拨轮', 'Wheel') : spin ? t('初速度', 'Speed') : cut ? path.split(' ')[0] + t(' 偏角', ' offset')
    : mode === 'rebound' ? t('预拨角度', 'Pre-turn') : t('松手角度', 'Release');
  const display = amount + (mode === 'gears' ? t(' 格', ' ticks') : spin ? t(' 圈/秒', ' rev/s') : '°');
  const prev = t('上一帧', 'Previous frame'), next = t('下一帧', 'Next frame');

  function change(value: number) {
    clock.seek(0);
    setStroke({ ...stroke, amount: Math.max(min, Math.min(max, value)) });
  }

  function select(patch: Partial<Stroke>) {
    clock.seek(0);
    if (patch.layer && event === 'clock') clock.pin(choices[listen]);
    setStroke(preset(choices, { ...stroke, ...patch }));
  }

  function choose(i: number, choice: FactoryChoice) {
    clock.seek(0);
    const pair: Pair<FactoryChoice> = [...choices];
    pair[i] = choice;
    setChoices(pair);
    setStroke(preset(pair, stroke));
  }

  function adjust(i: number, patch: Tuning) {
    clock.seek(0);
    const copy: Pair<FactoryChoice> = [...choices];
    const { hardware } = choices[i];
    const choice = copy[i] = tune(choices[i], patch);
    for (const key of ['travel', 'tension', 'magnet'] as const) {
      if (patch[key] != null) clock.click(choice, key, key === 'magnet' ? 1 : patch[key] - hardware[key]);
    }
    if (patch.edgeMagnet != null) clock.click(choice, 'edgeMagnet', patch.edgeMagnet - hardware.edge);
    if (patch.repulsion != null) clock.click(choice, 'edgeMagnet', 1);
    setChoices(copy);
  }

  return <div className={styles.lab}>
    <div className={styles.toolbar}>
      <LiquidGlassChips<Mode> items={modes} getLabel={value => modeLabel[value]}
        ariaLabel={t('对比实验', 'Experiment')} value={mode} onChange={mode => select({ mode })} />
      <div className={styles.options}>
        {cut ? <select data-hardware-control value={path} aria-label={t('交叉层', 'Crossing layers')}
          onChange={e => select({ path: e.target.value as Stroke['path'] })}>
          {paths.map(value => <option key={value} value={value}>{value.replace(' ', ' → ')}</option>)}
        </select> : <select data-hardware-control value={layer} aria-label={t('转动层', 'Layer')}
          onChange={e => select({ layer: e.target.value as Stroke['layer'] })}>
          {layers.map(value => <option key={value} value={value}>{value === 'U' && event !== 'clock' && event !== 'skewb'
            ? t('U 顶层', 'U top') : value === 'M' ? t('M 中层', 'M middle')
            : value === '/' ? t('/ 切层', '/ Slice') : value === '(1,0)' ? t('(1,0) 上层', '(1,0) Top')
            : value === '(0,1)' ? t('(0,1) 下层', '(0,1) Bottom') : value}</option>)}
        </select>}
        {event === 'clock' && <BoolToggle label={t('查看齿轮', 'Show gears')} value={gears} onChange={setGears}/>}
        <BoolToggle label={circuits.length > 1 ? t('磁路', 'Magnets') : circuitLabel.range} value={showField} onChange={setShowField}/>
        {field && circuits.length > 1 && <select data-hardware-control value={field} aria-label={t('磁路示意', 'Magnetic interactions')}
          onChange={e => setCircuit(e.target.value as Circuit)}>
          {circuits.map(value => <option key={value} value={value}>{circuitLabel[value]}</option>)}
        </select>}
      </div>
    </div>

    <div className={styles.compare}>
      <div className={styles.pair}>
        {trials.map((sample, i) => <div key={i} className={styles.legend}>
          <SampleName name={names[i]}/>
          {samples ? <select data-hardware-control className={styles.designChoice} aria-label={names[i] + ' ' + t('设计方案', 'design')}
            value={sample.choice.edition.id} onChange={e => choose(i, samples.find(s => s.edition.id === e.target.value)!)}>
            {samples.map(({ edition }) => <option key={edition.id} value={edition.id}>{t(...edition.name)}</option>)}
          </select> : <EditionPicker name={names[i]} choice={sample.choice} options={options} choose={item => choose(i, fresh(item))}/>}
          <span>{sample.layer} {degrees(sample.at(clock.ms))}</span>
        </div>)}
      </div>
      <Bench gears={event === 'clock' && gears} plainCaps={stock.plainCaps} trials={trials} field={activeField} stroke={stroke} change={change} clock={clock} />
      <div className={styles.pair}>
        {trials.map((sample, i) => <Result key={i} name={names[i]} sample={sample} mode={mode}
          field={activeField && !samples ? undefined : field} seek={clock.seek}/>)}
      </div>
      {activeField === 'range' ? <div className={styles.fieldInfo}>
        <span>{t('蓝色扇区表示模拟磁吸范围，红针指向当前角度。表心显示偏角和回正范围。', 'Blue sectors show simulated capture zones. The red hand marks the current angle. The center reads offset and range.')}</span>
      </div> : activeField && <div className={styles.fieldInfo}>
        <strong>{samples && field !== 'rings' ? t('红色为 N 极，蓝色为 S 极', 'Red N, blue S')
          : field === 'edges' || field === 'rings' ? t('同色相斥', 'Like poles repel') : t('异色相吸', 'Unlike poles attract')}</strong>
        <span>{t('圈内磁铁放大示意。箭头表示方向，线越粗表示作用越强。', 'The inset magnifies the circled pair. Arrows show direction. Thicker lines indicate stronger interaction.')}</span>
      </div>}
    </div>

    <div className={styles.controls}>
      <label className={styles.amount}>
        {amountLabel}
        <input data-hardware-control type="range" min={min} max={max} step={mode === 'gears' ? 1 : .1} value={amount} aria-valuetext={display}
          onChange={e => change(e.target.valueAsNumber)} />
        <span>{display}</span>
      </label>
      <div className={styles.transport}>
        <Tooltip content={prev}>{tip => <button data-hardware-control {...tip} type="button" className={styles.step}
          aria-label={prev} disabled={!clock.frame} onClick={() => clock.seek(clock.frame - 1)}><SkipBack size={16}/></button>}</Tooltip>
        <button data-hardware-control type="button" className={styles.play} disabled={!clock.last}
          onClick={() => clock.playing ? clock.seek(clock.frame) : clock.play()}>
          {clock.playing ? <Pause size={15}/> : <Play size={15}/>}
          {clock.playing ? t('暂停', 'Pause') : !clock.last ? t('静止', 'At rest')
            : clock.frame === clock.last ? t('重播', 'Replay') : clock.frame ? t('继续', 'Resume') : t('测试', 'Run')}
        </button>
        <Tooltip content={next}>{tip => <button data-hardware-control {...tip} type="button" className={styles.step}
          aria-label={next} disabled={clock.frame >= clock.last} onClick={() => clock.seek(clock.frame + 1)}><SkipForward size={16}/></button>}</Tooltip>
        <select data-hardware-control aria-label={t('播放速度', 'Playback speed')} value={rate} onChange={e => setRate(Number(e.target.value))}>
          {[.1, .25, .5, 1].map(speed => <option key={speed} value={speed}>{speed}×</option>)}
        </select>
        {sound && <select data-hardware-control aria-label={t('试听配置', 'Audio source')} value={listen}
          onChange={e => {
            const index = Number(e.target.value);
            if (clock.playing) clock.monitor(index);
            setListen(index);
          }}>
          {names.map((name, i) => <option key={i} value={i}>{t('听 ', 'Hear ')}{name}</option>)}
        </select>}
      </div>
    </div>
    <TraceChart trials={trials} last={clock.last} frame={clock.frame} seek={clock.seek} zoom={mode === 'rebound'}/>
    <div className={styles.pair}>
      {choices.map((choice, i) => <Setup key={i} name={names[i]} choice={choice} onApply={onApply} change={patch => adjust(i, patch)}/>)}
    </div>

    <div className={styles.foot}>
      <details>
        <MoreToggle as="summary">{t('模拟结果与实测的区别', 'How the simulation works')}</MoreToggle>
        <p>{t('A 从当前调校开始，B 使用另一套配置。两颗共用同一输入和时钟，曲线每秒采样 120 帧。所有角度、时间和回弹量均为模拟值。',
          'A starts with your settings and B uses a contrasting setup. Both receive the same input at 120 samples per second. Angles, timing and overshoot are simulated.')}</p>
        <p>{t('超出回正范围时，靠近落点仍有松手辅助。当前辅助角度为 ±', 'Release assistance also acts near a seat, within ±')}
          {trials[0].response.assistDegrees}°{t('。回弹测试主动转向 ', '. Rebound drives the move to ')}{pitch(trials[0])}°{t('。', '.')}</p>
        {paths.length > 0 && <p>{t('容错测试将第一层固定在目标前或后，把下一层推向 65° 再松手。曲线显示后一层的驱动角，卡住时只有前一层轻微移动。',
          'For cuts, the first layer starts short of or past its seat. We drive the next layer toward 65° and release. The graph shows its drive angle. When blocked, only the first layer yields.')}</p>}
        {modes.includes('spin') && <p>{t('空转先估算减速，再用转动引擎计算落位。', 'Free spin uses estimated drag before the turn engine seats the layer.')}</p>}
        {circuits.length > 1 && <p>{samples
          ? t('磁路跟随磁铁位置。定位磁铁的红色端为 N 极，蓝色端为 S 极。箭头表示相吸或相斥。', 'The diagram tracks the magnets. Red marks north and blue marks south on alignment magnets. Arrows show attraction or repulsion.')
          : t('磁路按模型内磁铁的位置绘制，颜色只区分同极和异极。', 'Magnetic diagrams follow the model inserts. Colors distinguish like and unlike poles only.')}</p>}
        {event === 'clock' && <p>{t('联动测试在正面拨轮，背面对应角盘反向等量转动。', 'A front wheel also drives the matching back corner dials in reverse.')}</p>}
      </details>
      <button data-hardware-control type="button" className={styles.reset} onClick={() => {
        clock.seek(0);
        setChoices([choices[0], choices[0]]);
      }}>{t('复制 A 到 B', 'Copy A to B')}</button>
      <button data-hardware-control type="button" className={styles.reset} onClick={() => {
        clock.seek(0);
        const pair = initial();
        setGears(false);
        setChoices(pair);
        setStroke(preset(pair, stroke));
      }}><RotateCcw size={14}/>{t('重置对比', 'Reset comparison')}</button>
    </div>
  </div>;
}
