'use client';

import { ArrowUpRight } from '@app-foundation/icons/lucide';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { Tooltip } from '@/components/Tooltip';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { MaterialColors } from '@/lib/wca-hardware/MaterialColors';
import { coatName, constructionName } from '@/lib/wca-hardware/appearance';
import { localized, sizeForPuzzle } from '@/lib/wca-hardware/events';
import { hasKit } from '@/lib/wca-hardware/kits';
import type { Product } from '@/lib/wca-hardware/wca-types';
import { factoryInnerResponse, factoryResponse, fourDiscSeat, hasSpareFeet, inspectableParts, maglevResponse, removableSkin, tipResponse, type InspectionPart, type TurnResponse } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { Toggle } from './SettingDrawer';
import { BRANDS } from '../cube-history/_data/labels';
import { initialStops, resetFactory, selectFactory, useFactoryLines, type FactoryControls as Controls, type StopKey } from './factorySelection';
import type { SpeedCubeControls } from './simCaps';
import HardwareDial from './HardwareDial';
import FactoryDial from './FactoryDial';
import { cubeRootEditions, tuningLabels } from './factoryLabels';
import WeiLongSelector from './WeiLongSelector';

function modelLabel(p: Product) {
  const maker = BRANDS[p.brand] ? tr(BRANDS[p.brand]) : p.brand;
  const name = tr(localized(p.name));
  if (name.toLowerCase().startsWith(maker.toLowerCase())) return name;
  return (p.brand === 'X-Man Design' ? tr({ zh: '奇艺 ', en: 'QiYi ' }) : '') + maker + ' ' + name;
}

export function ModelPicker({ puzzle, active, stock, finish, choose: onChoose }: {
  puzzle: string | number;
  active: boolean;
  stock?: Controls;
  finish?: SpeedCubeControls['finish'];
  choose: (model: string, edition?: string, kit?: string) => void;
}) {
  const t = useT();
  const catalog = useFactoryLines(active && !stock, puzzle);
  const lines = stock?.lines ?? catalog;
  const model = stock?.selected.product.id ?? 'cuberoot';
  function choose(id: string, edition?: string) {
    const size = sizeForPuzzle(puzzle);
    const target = size && id !== 'cuberoot' ? selectFactory(lines, size, {
      ...resetFactory, hardware: id, edition: edition ?? null, film: null,
    }) : undefined;
    onChoose(id, edition, target && hasKit(target) ? target.product.id + '/' + target.edition.id : undefined);
  }
  const groups = [
    { name: t('原厂旗舰', 'Factory flagships'), items: lines.filter(p => p.role === 'flagship' && !p.smart) },
    { name: t('智能魔方', 'Smart cubes'), items: lines.filter(p => p.smart) },
    { name: t('其他原厂系列', 'Other factory lines'), items: lines.filter(p => p.role === 'alternative' && !p.smart) },
    { name: t('经典原厂版', 'Classic factory models'), items: lines.filter(p => (p.role === 'historic' || p.role === 'milestone') && !p.smart) },
  ];
  return <div className="sim-ges-row sim-stock-choice">
    <label>{t('型号', 'Model')}
      <select className="sim-puzzle-select" value={model} aria-label={t('型号', 'Model')}
        onChange={e => choose(e.target.value)}>
        <option value="cuberoot">{t('魔方根 CubeRoot', 'CubeRoot')}</option>
        {groups.map(g => !!g.items.length && <optgroup label={g.name} key={g.name}>
          {g.items.map(p => <option key={p.id} value={p.id}>{modelLabel(p)}</option>)}
        </optgroup>)}
      </select>
    </label>
    {stock ? <FactoryEdition stock={stock} choose={choose} /> : (
      <label>{t('版本', 'Edition')}
        <select className="sim-puzzle-select" value={finish ?? 'original'} aria-label={t('版本', 'Edition')}
          onChange={e => choose(model, e.target.value)}>
          {Object.entries(cubeRootEditions(t)).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
    )}
  </div>;
}

function FactoryEdition({ stock, choose }: { stock: Controls; choose: (model: string, edition?: string) => void }) {
  const t = useT();
  const { product, edition, hardware, legacy, archived } = stock.selected;
  const rings = !archived && !legacy?.spring ? edition.suspensionMagnets : undefined;
  const v11 = legacy?.model === 'weilong-v11';
  const coat = coatName(hardware);
  return <>
    {v11 ? <WeiLongSelector value={legacy.version} onChange={version => choose('weilong-v11', version)} />
      : product.editions && product.editions.length > 1 && <label>{t('版本', 'Edition')}
          <select className="sim-puzzle-select" value={edition.id} aria-label={t('版本', 'Edition')}
            onChange={e => choose(product.id, e.target.value)}>
            {product.editions.map(e => <option key={e.id} value={e.id}>{tr(localized(e.name))}</option>)}
          </select>
        </label>}
    {hardware.surface?.stickerKit && <label>{t('附送贴纸', 'Included stickers')}
        <select className="sim-puzzle-select" aria-label={t('附送贴纸', 'Included stickers')}
          value={hardware.surface.artwork ? 'theme' : hardware.surface.form === 'sticker' ? '1' : ''}
          onChange={e => stock.applyFilm(e.target.value === 'theme' ? 'theme' : e.target.value === '1' ? '1' : null)}>
          <option value="">{t('不贴', 'No stickers')}</option>
          <option value="1">{t('六色贴纸', 'Six-color stickers')}</option>
          <option value="theme">{edition.id === 'umbra'
            ? t('Umbra 星轨透明贴纸', 'Umbra orbit stickers')
            : edition.id === 'amyth' ? t('AMYTH 水晶图案膜', 'AMYTH crystal stickers')
            : t('Aqualis 海洋透明贴纸', 'Aqualis ocean stickers')}</option>
        </select>
      </label>}
    {!archived && <div className="sim-stock-summary">
      {product.editions?.length === 1 && <span>{tr(localized(edition.name))}</span>}
      {hardware.surface && <span>{tr(constructionName(hardware.surface))}</span>}
      {hardware.surface?.filmMm && <span>{t('贴纸约 ', 'Film approx. ')}{hardware.surface.filmMm} mm</span>}
      {coat && !tr(localized(edition.name)).includes(coat) && <span>{coat}</span>}
      <MaterialColors surface={hardware.surface} />
      {!!hardware.mm && <span>{hardware.mm} mm</span>}
      {!!hardware.grams && <span>{hardware.grams} g</span>}
      {!!hardware.magnets && <span>{hardware.magnets}{rings || hardware.id === '333-mgc3-beta' || hasSpareFeet(hardware)
        ? t(' 颗定位磁铁', ' positioning magnets') : t(' 颗磁铁', ' magnets')}</span>}
      {!!rings && <span>{fourDiscSeat(hardware)
        ? t('每轴 1 枚磁环和 4 颗圆磁', '1 ring and 4 discs per axis')
        : <>{rings}{t(' 枚悬浮磁环', ' suspension rings')}</>}</span>}
      <AppLink href={stock.archiveHref} prefetch={false}>{t('型号资料', 'Model details')}<ArrowUpRight size={13} /></AppLink>
    </div>}
  </>;
}

export function TuningInfo({ stock, instructions, clearance }: {
  stock: Controls; instructions?: string; clearance?: string;
}) {
  const t = useT();
  const { hardware: hw, product, edition, legacy, archived } = stock.selected;
  const n = Number(product.event) / 111 || 0;
  const degrees = n ? 90 : ['clock', 'sq1'].includes(product.event) ? 30 : product.event === 'minx' ? 72 : 120;
  const response = legacy ? maglevResponse(legacy, hw.alignment, hw.edition) : factoryResponse(hw, degrees, n);
  const ref = !archived && !(hasSpareFeet(hw) && hw.cap === 2) && (edition.alignment ?? product.alignment);
  const flip = edition.sliceAlignment ?? product.sliceAlignment;
  const sq1 = product.event === 'sq1';
  const pyram = product.event === 'pyram';
  const secondary = sq1 ? factoryResponse(hw, 180) : pyram ? tipResponse(hw)
    : n >= 3 ? factoryInnerResponse(hw, n) : null;
  const primaryLabel = !secondary ? '' : sq1 ? t('上下层', 'U/D ') : pyram ? t('主体', 'Main ') : t('外层', 'Outer ');
  const secondaryLabel = pyram ? t('尖角', 'Tips ') : sq1 ? t('翻切层', 'Slice ')
    : n === 3 ? t('中层', 'Slice ') : t('内层', 'Inner ');
  const angle = (r: TurnResponse) => r.rangeDegrees
    ? t('约 ', '≈ ') + Math.round(r.rangeDegrees * 10) / 10 + '°'
    : t('无磁', 'non-magnetic');
  const assist = response.rangeDegrees < response.assistDegrees;
  const secondaryAssist = secondary && secondary.rangeDegrees < secondary.assistDegrees;
  const sharedAssist = assist && secondaryAssist && secondary.assistDegrees === response.assistDegrees;
  const description = [
    instructions,
    (response.rangeDegrees || secondary?.rangeDegrees) && (
      t('模拟回正范围 ', 'Simulated self-alignment ') + primaryLabel + angle(response)
      + (secondary ? t('，', ', ') + secondaryLabel + angle(secondary) : '')
    ),
    assist && (sharedAssist ? '' : primaryLabel) + t('松手辅助', 'Release assist') + ` ±${response.assistDegrees}°`,
    secondaryAssist && !sharedAssist && secondaryLabel + t('松手辅助', 'release assist') + ` ±${secondary.assistDegrees}°`,
    clearance,
  ].filter(Boolean).join('\n');
  return <>
    {description && <InfoTooltip iconSize={16} ariaLabel={t('调校说明', 'Tuning details')} content={description} />}
    {ref && <Tooltip content={ref.note ? tr(localized(ref.note)) : ''}>{tip =>
      <a {...tip} href={ref.source} target="_blank" rel="noopener noreferrer">
        {ref.basis === 'manufacturer' ? t('原厂说明', 'Manufacturer')
          : ref.basis === 'review' ? t('评测参考', 'Review') : t('角度出处', 'Reference')}<ArrowUpRight size={12} />
      </a>}</Tooltip>}
    {flip && <Tooltip content={flip.note ? tr(localized(flip.note)) : ''}>{tip =>
      <a {...tip} href={flip.source} target="_blank" rel="noopener noreferrer">
        {t('翻切出处', 'Slice source')}<ArrowUpRight size={12} />
      </a>}</Tooltip>}
  </>;
}

function partialTurnHint(t: ReturnType<typeof useT>, response?: TurnResponse, inner?: TurnResponse) {
  if (!response) return t('在两格中间可以停住，靠近对齐位置时松手会自动归位。按住 Shift 拖动可以保留偏角。',
    'Pause between positions or release near a detent to snap into place. Shift-drag to keep an exact angle.');
  // Leftward on the top row, then up on the right column. Leave room
  // for a few degrees of pointer error on both sides of the example.
  const snap = Math.max(response.rangeDegrees, response.assistDegrees);
  const limit = Math.min(45, response.cut(0, 1).limit * 180 / Math.PI);
  const trial = 5 * Math.round((90 - (snap + limit) / 2) / 5);
  const free = 90 - trial > snap + 2 && 90 - trial < limit - 2;
  // A mixed pair may have less travel than either track on its own.
  const safe = inner && Math.min(...[response, inner].flatMap(track =>
    [track.cut(1, 1).limit, track.cut(1, 1, 'mixed').limit]));
  const sliceTrial = safe && Math.min(12, Math.floor(.65 * safe * 180 / Math.PI));
  return (free
    ? t(`顶层向左转约 ${trial}° 后松手，再慢慢向上推右列。`,
      `Drag the top row left about ${trial}°, release, then slowly push the right column up.`)
    : t('靠近对齐位置时会自动回正。', 'A layer snaps into place near alignment.'))
    + '\n' + (sliceTrial ? t(
      `按住 Shift 把任意一层转约 ${sliceTrial}°，先松鼠标再松 Shift，再转与它垂直的一层。拖内层时按住 Alt（Mac 上按 Option）可以连同外层一起转。`,
      `Shift-drag any layer about ${sliceTrial}°. Release the mouse before Shift, then turn a perpendicular layer. Hold Alt (Option on Mac) while dragging an inner layer for a wide turn.`)
      : t('要停在任意角度，按住 Shift 拖动，先松鼠标再松 Shift。',
        'To hold any angle, Shift-drag and release the mouse before Shift.'));
}

export function PartialTurnToggle({ value, onChange, response, inner }: {
  value: boolean; onChange: (enabled: boolean) => void; response?: TurnResponse; inner?: TurnResponse;
}) {
  const t = useT();
  const label = t('半转停', 'Hold partial turn');
  return <div className="sim-partial-turn">
    <Toggle label={label} value={value} onChange={onChange} />
    <InfoTooltip iconSize={16} ariaLabel={t('半转停说明', 'Partial turn help')}
      content={value ? partialTurnHint(t, response, inner)
        : t('靠近原位或下一格松手都会归位。打开半转停，可以停在中途再试拧相邻层。',
          'Release near the start or the next position to snap into place. Enable hold to try turning an adjacent layer mid-stroke.')} />
  </div>;
}

export type HardwarePanelProps = {
  controls: SpeedCubeControls;
  /** Omitted on boards without partial turns, such as Clock. */
  holdPartial?: boolean;
  onHoldChange: (enabled: boolean) => void;
  pointerTurns: boolean;
  onEnableTurns: () => void;
};

export function SkinToggle({ controls }: { controls: SpeedCubeControls }) {
  const t = useT();
  const kind = removableSkin(controls.factory, controls.part);
  if (!kind || !controls.onBareChange) return null;
  const label = kind === 'sticker' ? t('揭下贴纸', 'Remove stickers')
    : controls.factory?.id === 'fto-qiyi' ? t('隐藏嵌片', 'Hide tiles') : t('取下面片', 'Remove tiles');
  return <Toggle label={label} value={!!controls.bare} onChange={controls.onBareChange} />;
}

export default function FactoryControls({ controls, holdPartial, onHoldChange, pointerTurns, onEnableTurns }: HardwarePanelProps) {
  const t = useT();
  const { dials, stock, part, spread, uncap, onPartChange } = controls;
  if (!stock || !dials) return null;
  const { hardware: hw, product, edition } = stock.selected;
  const { id, controls: c } = hw;
  const three = product.event === '333';
  const order = Number(product.event) / 111 || 0;
  const clock = product.event === 'clock';
  const parts = inspectableParts(order, hw);
  const names: Record<InspectionPart, string> = {
    center: clock ? t('中心齿轮', 'Center gears') : order === 6 ? t('内角心块', 'Inner X-center') : t('中心块', 'Center'),
    adjuster: t('调节组件', 'Adjustment assembly'),
    corner: product.event === 'pyram' ? t('轴块', 'Axial piece')
      : product.event === 'skewb' ? t('轴角块', 'Fixed corner') : t('角块', 'Corner'),
    edge: order === 6 ? t('内翼棱', 'Inner wing') : order > 4 ? t('中棱', 'Midge') : t('棱块', 'Edge'),
    core: product.event === 'sq1' ? t('主轴', 'Spindle') : t('轴心', 'Core'),
    equator: t('中层块', 'Equator piece'),
    tip: t('尖角', 'Tip'),
    runner: t('游离角块', 'Moving corner'),
    gears: t('齿轮组', 'Gear train'),
    wheel: t('拨轮', 'Wheel'),
    pin: t('按钮组件', 'Pin assembly'),
    guide: t('内导轨', 'Internal guide'),
    anchor: t('定位角块', 'Anchor corner'),
    contact: t('充电角块', 'Charging corner'),
    wing: order === 5 ? t('翼棱', 'Wing') : t('外翼棱', 'Outer wing'),
    innerWing: t('内翼棱', 'Inner wing'),
    tCenter: order === 5 ? t('棱心块', 'T-center') : t('外棱心块', 'Outer T-center'),
    xCenter: order === 5 ? t('角心块', 'X-center') : t('外角心块', 'Outer X-center'),
    innerT: t('内棱心块', 'Inner T-center'),
    innerX: t('内角心块', 'Inner X-center'),
    obliqueX: t('斜心 1', 'Oblique 1'),
    obliqueY: t('斜心 2', 'Oblique 2'),
  };
  const sharedDial = three && (hw.brand === 'GAN' || hw.brand === 'MoYu');
  const { nuts, springs, tension, travel, cap, carriers, magnetic } = tuningLabels(t, stock.selected);
  const hasStops = c.travel || c.tension || c.magnet || c.edge || c.cap || c.screw;
  const change = (patch: Partial<Record<StopKey, number>>) => {
    dials.sync({ ...patch, cap: patch.capMagnet, screwTurns: patch.screw == null ? undefined : patch.screw / 8 }, true);
    stock.adjust(patch);
  };
  const stepSelect = (key: StopKey, label: string, count: number | undefined, value: number, labels?: string[]) =>
    !!count && count > 1 && <label>{label}
      <select className="sim-puzzle-select" value={value} aria-label={label} onChange={e => change({ [key]: +e.target.value })}>
        {Array.from({ length: count }, (_, i) => <option key={i + 1} value={i + 1}>{labels?.[i] ?? i + 1}</option>)}
      </select>
    </label>;
  return <>
    {edition.note && <small>{tr(localized(edition.note))}</small>}
    {sharedDial ? <div className="sim-ges-grid">
      <HardwareDial key={id} dials={dials} stock={hw} onChange={change}/>
    </div> : !nuts && !springs && !!(c.travel || c.tension) && <FactoryDial dials={dials} onStop={change}/>}
    <div className="sim-ges-row">
      {nuts && stepSelect('travel', t('轴距', 'Travel'), c.travel, hw.travel, travel)}
      {(nuts || springs) && stepSelect('tension', nuts ? t('弹力螺母', 'Elasticity nut') : t('更换弹簧', 'Spring set'),
        c.tension, hw.tension, tension)}
      {stepSelect('magnet', id === 'clock-estar' ? t('每轮磁铁数（中齿 / 边齿）', 'Magnets per gear (center / edge)')
        : c.edge ? t('角磁', 'Corner magnets') : t('磁力', 'Magnet strength'), c.magnet, hw.magnet, magnetic)}
      {stepSelect('edgeMagnet', t('棱磁', 'Edge magnets'), c.edge, hw.edge)}
      {stepSelect('capMagnet', cap, c.cap, hw.cap, carriers)}
    </div>
    {c.screw && <label className="sim-screw-range">
      <span>{t('螺丝松紧', 'Screw tension')}</span>
      <input type="range" min={-8} max={8} step={1} value={(hw.screwTurns ?? 0) * 8}
        onChange={e => change({ screw: +e.target.value })} />
      <span>{(hw.screwTurns ?? 0) > 0 ? '+' : ''}{hw.screwTurns ?? 0}{t(' 圈', ' turns')}</span>
    </label>}
    {parts.length > 0 && <div className="sim-ges-row">
      <label>{t('查看零件', 'Inspect')}
        <select className="sim-puzzle-select" value={part ?? ''} aria-label={t('查看零件', 'Inspect')}
          onChange={e => onPartChange?.((e.target.value || undefined) as SpeedCubeControls['part'])}>
          <option value="">{clock ? t('整只魔表', 'Full clock') : t('整颗魔方', 'Full cube')}</option>
          {parts.map(p => <option key={p} value={p}>{names[p]}</option>)}
        </select>
      </label>
      {three && (!part || part === 'center') && <Toggle label={t('中心盖', 'Center caps')} value={!uncap} onChange={on => stock.reveal(!on)} />}
      <SkinToggle controls={controls} />
    </div>}
    <div className="sim-spread-tools sim-tuning-tools">
      {(!!spread || uncap || part) && <button type="button" onClick={() => stock.reveal(false, true)}>
        {clock ? t('装回魔表', 'Reassemble') : t('装回魔方', 'Reassemble')}
      </button>}
      {!!hasStops && <button type="button" onClick={() => {
        dials.sync(initialStops(hw), true);
        stock.adjust('reset');
      }}>{t('重置调校', 'Reset tuning')}</button>}
      <TuningInfo stock={stock} />
      {pointerTurns && holdPartial != null && <PartialTurnToggle value={holdPartial} onChange={onHoldChange}
        response={order ? factoryResponse(hw, 90, order) : undefined}
        inner={order > 2 ? factoryInnerResponse(hw, order) : undefined} />}
    </div>
    {!pointerTurns && <div className="sim-spread-tools">
      <button type="button" onClick={onEnableTurns}>{t('开启手拧', 'Enable drag turns')}</button>
    </div>}
  </>;
}
