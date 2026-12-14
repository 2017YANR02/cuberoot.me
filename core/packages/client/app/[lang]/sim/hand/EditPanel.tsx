import { Diamond, Minus, Plus, Redo2, Undo2 } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Tooltip } from '@/components/Tooltip';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { HAND_DIGITS, type FingerName } from '../engine/hands/handModel';
import type { mountStudio } from './studio';
import { joints, selection, setFrame } from './editTrack';
import { rotationChannel } from './editKinematics';
import { axes, type Axis } from './editViews';
import type { Reading } from './editSession';
import type { StudyState } from './studyState';

type Props = {
  state: StudyState;
  update(change: Partial<StudyState>): void;
  digits: Record<FingerName, string>;
  studio: ReturnType<typeof mountStudio> | null;
  reading: Reading | null;
  undo?: () => void;
  redo?: () => void;
};

export function EditPanel({ state, update, digits, studio, reading, undo, redo }: Props) {
  const t = useT();
  const { copy, copied, feedback } = useCopy();
  const { side, track, time } = selection(state);
  const turn = state.mode === 'turn';
  const keyed = state.frames.some(k => k.track === track && k.time === time);
  const edited = state.frames.some(k => k.track === track);
  const spin = state.tool === 'axes' && state.spin;
  const fixed = !spin && ((state.joint === 'end' && state.pin) || (state.finger === 'thumb' && state.joint === 'root'));
  const locked = reading?.contact === 'nail' ? t('锁定甲面接触点', 'Pin nail contact')
    : reading?.contact === 'pad' ? t('锁定指腹接触点', 'Pin pad contact') : t('锁定指尖', 'Pin fingertip');
  const jointNames = { root: t('指根', 'Base'), mid: t('中间关节', 'Middle'), tip: t('末关节', 'Distal'), end: t('指尖', 'Tip') };
  function nudge(axis: Axis | 'pole', sign: number) {
    const Icon = sign === 1 ? Plus : Minus;
    const name = axis === 'pole' ? t('弯向', 'Bend') : axis.toUpperCase();
    const angle = axis === 'pole' || spin;
    const amount = angle ? 1 : .5;
    const label = name + ' ' + (sign > 0 ? '+' : '−') + amount + (angle ? '°' : ' mm');
    return <Tooltip content={label}>{tip =>
      <button data-hl-button {...tip} className="hl-icon" aria-label={label} disabled={axis !== 'pole' && fixed}
        onClick={() => studio?.nudge(axis, sign * amount)}><Icon size={14} /></button>}
    </Tooltip>;
  }
  return <>
    <section className="hl-editor">
      <div className="hl-row">
        <h2>{t('调整手指', 'Edit finger')}</h2>
        <div className="hl-ed-actions">
          <Tooltip content={t('撤销', 'Undo')}>{tip =>
            <button data-hl-button {...tip} className="hl-icon" disabled={!undo} aria-label={t('撤销', 'Undo')} onClick={undo}><Undo2 size={17} /></button>}
          </Tooltip>
          <Tooltip content={t('重做', 'Redo')}>{tip =>
            <button data-hl-button {...tip} className="hl-icon" disabled={!redo} aria-label={t('重做', 'Redo')} onClick={redo}><Redo2 size={17} /></button>}
          </Tooltip>
          <button data-hl-button className="hl-reset" disabled={!edited}
            onClick={() => update({ frames: state.frames.filter(k => k.track !== track) })}>{t('重置本指', 'Reset finger')}</button>
        </div>
      </div>
      {turn && <LiquidGlassChips className="hl-tool-select" ariaLabel={t('选择手', 'Select hand')} value={side}
          items={[{ value: 'L', label: t('左手', 'Left') }, { value: 'R', label: t('右手', 'Right') }] as const}
          onChange={hand => update({ hand })} />}
      <LiquidGlassChips className="hl-digit" ariaLabel={t('选择手指', 'Select finger')} value={state.finger}
        items={HAND_DIGITS} getLabel={d => digits[d]} onChange={finger => update({ finger, joint: 'mid' })} />
      {state.tool === 'pole' ? <div className="hl-row hl-pole">
        {nudge('pole', -1)}
        <span>{t('绕指根和落点旋转', 'Swivel around contact')} 1°</span>
        {nudge('pole', 1)}
      </div> : <LiquidGlassChips className="hl-joint" ariaLabel={t('选择关节', 'Select joint')} value={state.joint}
        items={joints} getLabel={j => jointNames[j]} onChange={joint => update({ joint })} />}
      {state.tool === 'axes' && <LiquidGlassChips className="hl-tool-select" ariaLabel={t('变换', 'Transform')}
        value={spin ? 'rotate' : 'move'} onChange={v => update({ spin: v === 'rotate' })}
        items={[{ value: 'move', label: t('移动', 'Move') }, { value: 'rotate', label: t('旋转', 'Rotate') }] as const} />}
      <div className="hl-readout" aria-label={spin ? t('相对原姿势的旋转角度', 'Rotation from original in degrees')
        : t('相对原姿势的位移，毫米', 'Offset from original pose in mm')}>
        {axes.map((axis, i) => {
          if (spin && rotationChannel(state.joint, i) < 0) return null;
          const value = +(reading?.[spin ? 'rotation' : 'delta'][i] ?? 0).toFixed(1);
          return <div key={axis} data-axis={axis}>
            <span><b>{axis.toUpperCase()}</b>{spin && [t('扭转', 'Roll'), t('屈伸', 'Curl'), t('侧摆', 'Spread')][i]}
              {value > 0 && '+'}{value}</span>
            {state.tool === 'axes' && <div>{nudge(axis, -1)}{nudge(axis, 1)}</div>}
          </div>;
        })}
        <span>{spin ? '°' : 'mm'}</span>
      </div>
      <p className="hl-edit-note" data-limited={reading?.limited || undefined}>
        {reading?.limited ? t('已到活动范围边界', 'Reached movement limit')
          : state.tool === 'pole' ? t('拖橙色球调弯向，N 表示平面法线', 'Drag the orange ball. N is the plane normal.')
            : fixed ? state.joint === 'end' ? t('解锁后可移动指尖', 'Unpin to move the tip') : t('拇指基部固定在手腕', 'Thumb base stays at the wrist')
              : spin ? t('沿圆环拖动，或点 ± 微调 1°', 'Drag a ring or tap ± for 1°')
                : state.tool === 'axes' ? t('拖动轴箭头，或点 ± 微调 0.5 mm', 'Drag an axis or tap ± for 0.5 mm')
                : t('拖关节点试摆，拖空白处旋转视角', 'Drag a joint to pose. Drag empty space to orbit.')}
      </p>
      <BoolToggle label={locked} value={state.pin} onChange={pin => update({ pin })} />
      {turn && <button data-hl-button className="hl-inline hl-key" onClick={() => keyed ? update({ frames: setFrame(state, null) }) : studio?.key()}>
        <Diamond size={14} fill={keyed ? 'currentColor' : 'none'} />{keyed ? t('删除当前关键帧', 'Remove keyframe') : t('添加关键帧', 'Add keyframe')}
      </button>}
    </section>
    <section className="hl-editor">
      <BoolToggle label={t('原姿势虚影', 'Original pose')} value={state.ghost} onChange={ghost => update({ ghost })} />
      <BoolToggle label={t('淡化其他手指', 'Fade other fingers')} value={state.dim} onChange={dim => update({ dim })} />
      <button data-hl-button className="hl-inline" onClick={() => {
        const snapshot = studio?.snapshot();
        if (snapshot) void copy(JSON.stringify({ ...snapshot, mode: state.mode, move: turn ? (state.side === 'L' ? "F'" : "F") : null,
          progress: state.progress, locked: state.pin, view: studio?.currentView() }, (_, v) => typeof v === 'number' ? +v.toFixed(6) : v, 2));
      }}>{copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制调整前后坐标', 'Copy before & after data')}</button>
    </section>
  </>;
}
