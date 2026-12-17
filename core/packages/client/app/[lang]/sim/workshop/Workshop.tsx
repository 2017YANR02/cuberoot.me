'use client';

import { useMemo, useState } from 'react';
import { Bookmark, Check, FlaskConical, Link2, RotateCcw, SlidersHorizontal, Trash2 } from '@app-foundation/icons/lucide';
import { browserClipboardTransport, useClipboardFeedback } from '@cuberoot/timer-ui/clipboard-feedback';
import { factoryResponse, workshop, type FactoryHardware } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { Toggle } from '../SettingDrawer';
import { PartialTurnHint, SkinToggle } from '../FactoryControls';
import Showroom from '../experience/Showroom';
import type { SpeedCubeControls, SimRendererChange, UpdateDesign } from '../simCaps';
import { Choice, Magnets, Properties } from './Controls';
import { designLink, presets, sample, useSchemes, writeScheme, type Scheme } from './schemes';
import styles from './Workshop.module.css';

type Design = workshop.Design;
type Props = {
  controls?: SpeedCubeControls | null;
  change: SimRendererChange;
  sound: boolean;
  onSound: (enable: boolean) => void;
  plainCaps: boolean;
  onOpen?: () => void;
  hold: boolean;
  setHold: (hold: boolean) => void;
  turns: boolean;
  enableTurns: () => void;
};
const sections = ['magnets', 'structure', 'surface', 'feel', 'saved'] as const;
const angle = (v: number) => Math.round(v * 10) / 10 + '°';

function Stats({ hw, outer, inner }: {
  hw: FactoryHardware; outer: ReturnType<typeof factoryResponse>; inner: ReturnType<typeof factoryResponse>;
}) {
  const t = useT();
  return <dl className={styles.stats}>
    <div><dt>{t('定位磁铁', 'Magnets')}</dt><dd>{hw.magnets}</dd></div>
    <div><dt>{t('估重', 'Est. mass')}</dt><dd>{hw.grams} g</dd></div>
    <div><dt>{t('外层回正', 'Outer pull')}</dt><dd>{angle(outer.rangeDegrees)}</dd></div>
    <div><dt>{t('中层回正', 'Slice pull')}</dt><dd>{angle(inner.rangeDegrees)}</dd></div>
    <div><dt>{t('正容错', 'Forward')}</dt><dd>{angle(outer.cut(0, 1).limit * 180 / Math.PI)}</dd></div>
    <div><dt>{t('逆容错', 'Reverse')}</dt><dd>{angle(outer.cut(.1, 1).limit * 180 / Math.PI)}</dd></div>
  </dl>;
}

function Library({ saved, current, builtins, apply }: {
  saved: Scheme[]; current: Design; builtins: Scheme[]; apply: (d: Design) => void;
}) {
  const t = useT();
  const [name, setName] = useState('');
  const [remove, setRemove] = useState<Scheme>();
  const [message, setMessage] = useState('');
  const title = name.trim();
  const replace = saved.some(s => s.name === title);
  const edition = { original: t('简洁', 'Simple'), uv: t('亮面 UV', 'UV'), matte: t('磨砂', 'Matte') };
  function save(item: Scheme, deleting = false) {
    if (!writeScheme(item, deleting)) {
      setMessage(t('保存失败，请检查浏览器的存储空间和权限。', 'Save failed. Check storage space and permission.'));
      return;
    }
    setName('');
    setRemove(undefined);
    setMessage(deleting ? t('已删除 ', 'Deleted ') + item.name : t('已保存在本机 ', 'Saved locally as ') + item.name);
  }
  return <div className={styles.stack}>
    <div className={styles.actions}>
      <input type="text" className={styles.name} value={name} maxLength={32}
        placeholder={t('给这套方案起个名字', 'Name this design')} aria-label={t('方案名称', 'Design name')}
        onKeyDown={e => {
          e.stopPropagation();
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && title && !replace) {
            e.preventDefault();
            save({ name: title, design: current });
          }
        }}
        onChange={e => { setName(e.target.value); setMessage(''); }}/>
      <button type="button" data-hardware-control className={styles.primary} disabled={!title}
        onClick={() => save({ name: title, design: current })}>
        <Bookmark size={15}/>{replace ? t('覆盖同名方案', 'Replace saved design') : t('保存方案', 'Save design')}
      </button>
    </div>
    <small role="status">{message || t('保存在此浏览器。复制链接可在其他设备上打开。', 'Saved in this browser. Copy a link to open on another device.')}</small>
    {saved.map(s => <div className={styles.saved} key={s.name}>
      <span><strong>{s.name}</strong><small><span>{edition[s.design.edition]}</span><span>{s.design.size} mm</span><span>{workshop.magnetCount(s.design)} {t('颗定位磁铁', 'magnets')}</span></small></span>
      {remove === s ? <>
        <button type="button" data-hardware-control onClick={() => setRemove(undefined)}>{t('取消', 'Cancel')}</button>
        <button type="button" data-hardware-control onClick={() => save(s, true)}>{t('确认删除', 'Confirm delete')}</button>
      </> : <>
        <button type="button" data-hardware-control onClick={() => { apply(s.design); setMessage(t('已应用 ', 'Applied ') + s.name); }}>
          {t('应用', 'Apply')}
        </button>
        <button type="button" data-hardware-control aria-label={t('删除方案 ', 'Delete design ') + s.name}
          onClick={() => setRemove(s)}><Trash2 size={15}/></button>
      </>}
    </div>)}
    <div className={styles.actions}>
      <span>{t('预设', 'Presets')}</span>
      {builtins.map(s => <button type="button" data-hardware-control key={s.name}
        onClick={() => { apply(s.design); setMessage(t('已应用 ', 'Applied ') + s.name); }}>{s.name}</button>)}
    </div>
  </div>;
}

function Inspect({ controls }: { controls: SpeedCubeControls }) {
  const t = useT();
  const { part, uncap, spread } = controls;
  const parts = {
    whole: t('整颗魔方', 'Whole cube'), core: t('轴心', 'Core'), corner: t('角块', 'Corner'), edge: t('棱块', 'Edge'),
    center: t('中心块', 'Center'), adjuster: t('调节组件', 'Adjustment assembly'),
  };
  return <div className={styles.inspect}>
    <Choice value={(part ?? 'whole') as keyof typeof parts} label={t('查看零件', 'Inspect')} items={parts}
      change={p => {
        controls.onMagnetView?.(undefined);
        controls.onPartChange?.(p === 'whole' ? undefined : p);
      }}/>
    {(!part || part === 'center') && <Toggle label={t('中心盖', 'Center caps')} value={!uncap}
      onChange={on => controls.onInspectDesign?.(!on)}/>}
    <SkinToggle controls={controls}/>
    {part || uncap || spread || controls.magnetView ? <button type="button" data-hardware-control onClick={() => {
      controls.onMagnetView?.(undefined);
      controls.onInspectDesign?.(false, true);
    }}>
      {t('装回魔方', 'Reassemble')}
    </button> : <button type="button" data-hardware-control onClick={() => controls.onSpreadChange(62)}>
      {t('拆开查看', 'Explode')}
    </button>}
  </div>;
}

function Editor({ controls, hw, d, change, sound, onSound, onOpen, plainCaps, hold, setHold, turns, enableTurns }:
  Props & { controls: SpeedCubeControls; hw: FactoryHardware; d: Design }) {
  const t = useT();
  const [section, setSection] = useState<typeof sections[number]>('magnets');
  const [circuit, choose] = useState<workshop.Circuit>('side');
  const [compare, setCompare] = useState(false);
  const [undo, setUndo] = useState<Design>();
  const saved = useSchemes();
  const labels = {
    magnets: t('磁铁', 'Magnets'), structure: t('结构', 'Build'), surface: t('外观', 'Finish'),
    feel: t('手感', 'Feel'), saved: t('方案', 'Designs'),
  };
  const defaults = useMemo(() => presets(d.edition), [d.edition]);
  const builtins = [
    { name: t('均衡', 'Balanced'), design: defaults.balanced },
    { name: t('无磁弹簧', 'Non-magnetic'), design: defaults.plain },
    { name: t('强磁定位', 'Strong pull'), design: defaults.strong },
  ];
  const current = workshop.encodeDesign(d);
  const { feedback, copy } = useClipboardFeedback(d.edition + current, browserClipboardTransport);
  const load = (design: Design) => {
    if (design.edition === d.edition) controls.dials?.sync({ travel: design.travel, tension: design.tension }, true);
    change('group', 'cuberoot', design.edition, design);
  };
  const apply = (design: Design) => {
    setUndo(d);
    load(design);
  };
  const patch = (value: Partial<Design> | UpdateDesign) => {
    if (typeof value !== 'function' && (value.travel != null || value.tension != null)) {
      controls.dials?.sync({ travel: value.travel, tension: value.tension }, true);
    }
    setUndo(undefined);
    change('group', 'cuberoot', undefined, typeof value === 'function' ? value : prev => ({ ...prev, ...value }));
  };
  const samples = compare ? [
    { name: t('当前设计', 'Current design'), design: d },
    // Keep named saves in the selector even when the current cube matches
    // one exactly, but start B on a visibly different design.
    ...[...saved, ...builtins].sort((a, b) => Number(same(a)) - Number(same(b))),
  ].map(sample) : [];
  function same(s: Scheme) {
    return s.design.edition === d.edition && workshop.encodeDesign(s.design) === current;
  }
  const response = factoryResponse(hw, 90, 3);
  const inner = factoryResponse(hw, 90, 3, true);
  return <div className={styles.workshop}>
    <div className={styles.actions}>
      <strong>{t('设计工坊', 'Design workshop')}</strong>
      <button type="button" data-hardware-control aria-haspopup="dialog" onClick={() => { onOpen?.(); setCompare(true); }}>
        <FlaskConical size={15}/>{t('对比实验', 'Compare')}
      </button>
      <button type="button" data-hardware-control onClick={() => void copy(designLink(d), 'design')}>
        {feedback?.copied ? <Check size={15}/> : <Link2 size={15}/>}
        {feedback?.copied ? t('已复制', 'Copied') : t('分享方案', 'Share')}
      </button>
    </div>
    {feedback && !feedback.copied && <label className={styles.choice}>{t('请手动复制', 'Copy manually')}
      <input type="text" className={styles.name} value={designLink(d)} readOnly onFocus={e => e.target.select()}/>
    </label>}
    <Stats hw={hw} outer={response} inner={inner}/>
    <LiquidGlassChips className={styles.tabs} items={sections} getLabel={value => labels[value]} value={section} onChange={setSection}
      ariaLabel={t('自定义调校', 'Custom tuning')}/>
    {section === 'magnets' ? <Magnets d={d} patch={patch} circuit={circuit} choose={choose} controls={controls}/>
      : section === 'saved' ? <Library current={d} saved={saved} builtins={builtins} apply={apply}/>
      : <Properties d={d} patch={patch} dials={controls.dials} section={section}>
        {turns ? <>
          <div className="sim-ges-row">
            <Toggle label={t('半转停', 'Hold partial turn')} value={hold} onChange={setHold}/>
            <small>{t('松手辅助 ±', 'Release assist ±')}{response.assistDegrees}°</small>
          </div>
          {hold && <PartialTurnHint response={response} inner={inner}/>}
        </> : <div className={styles.actions}>
          <button type="button" data-hardware-control onClick={enableTurns}>{t('开启手拧', 'Enable drag turns')}</button>
        </div>}
      </Properties>}
    <Inspect controls={controls}/>
    <div className={styles.footer}>
      <small>{t('虚拟设计，重量和角度为估算，音效为合成。', 'Virtual design with estimated mass and angles, and synthesized sound.')}</small>
      {undo && <button type="button" data-hardware-control onClick={() => {
        load(undo);
        setUndo(undefined);
      }}>{t('撤销应用', 'Undo')}</button>}
      <button type="button" data-hardware-control onClick={() => apply(defaults.balanced)}
        disabled={current === workshop.encodeDesign(defaults.balanced)}>
        <RotateCcw size={13}/>{t('重置设计', 'Reset design')}
      </button>
      <button type="button" data-hardware-control onClick={() => change('group', 'cuberoot', d.edition, null)}>
        {t('退出工坊', 'Exit workshop')}
      </button>
    </div>
    {compare && <Showroom initial="lab" sound={sound} onSound={onSound} onClose={() => setCompare(false)}
      stock={{ samples, selected: samples[0], plainCaps, applySetup: choice => {
        if (choice.hardware.design) apply(choice.hardware.design);
      } }}/>}
  </div>;
}

export default function Workshop(props: Props) {
  const t = useT();
  const { controls, change } = props;
  const hw = controls?.factory;
  if (controls && hw?.design) return <Editor {...props} controls={controls} hw={hw} d={hw.design}/>;
  const edition = controls?.finish === 'uv' || controls?.finish === 'matte' ? controls.finish : 'original';
  return <div className={styles.entry}>
    <button type="button" data-hardware-control className={styles.primary}
      onClick={() => change('group', 'cuberoot', edition, 'resume')}>
      <SlidersHorizontal size={15}/>{t('设计工坊', 'Design workshop')}
    </button>
    <small>{t('自定义磁铁、轴体、外观和转动手感', 'Customize magnets, core, finish and feel')}</small>
  </div>;
}
