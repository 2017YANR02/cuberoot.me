'use client';

import { factoryResponse, maglevClearance, maglevResponse, type MaglevSettings, type WeiLongLight } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { useT } from '@/hooks/useT';
import { Toggle } from './SettingDrawer';
import { AlignmentNote, PartialTurnHint, SkinToggle, type HardwarePanelProps } from './FactoryControls';
import type { SpeedCubeControls } from './simCaps';
import HardwareDial from './HardwareDial';
import { magneticRods } from './factoryLabels';

export default function MaglevControls({ controls, holdPartial, onHoldChange, pointerTurns, onEnableTurns }: HardwarePanelProps) {
  const t = useT();
  const { maglev, dials, onMaglevChange, uncap, spread, part, onPartChange } = controls;
  if (!maglev || !dials || !onMaglevChange) return null;
  const { profile } = dials;
  const { drive, defaults } = profile;
  const { model } = maglev;
  const limited = controls.factory?.id === '333-gan16' && controls.factory.surface?.stickerKit;
  const rods = magneticRods(t, model, !!limited);
  const limits = maglevClearance(maglev);
  const hardware = controls.stock?.selected.hardware;
  const change = (patch: Partial<MaglevSettings>) => {
    dials.sync(patch, true);
    if (patch.edgeMagnet != null && maglev.edgeMagnet != null) dials.edgeRodChanged(maglev.edgeMagnet, patch.edgeMagnet);
    if (patch.repulsion != null && maglev.repulsion !== patch.repulsion) dials.edgeRodChanged(+maglev.repulsion, +patch.repulsion);
    onMaglevChange({ ...maglev, ...patch, travel: dials.value('travel'), tension: dials.value('tension') });
  };
  return <>
    {maglev.version === 'ai-guided' && <div className="sim-ges-row">
      <label>{t('灯光', 'Lights')}
        <select className="sim-puzzle-select" value={controls.light ?? 'guide'}
          onChange={e => controls.onLightChange?.(e.target.value as WeiLongLight)}>
          <option value="guide">{t('复原指引', 'Solve guide')}</option>
          <option value="white">{t('白光照明', 'White light')}</option>
          <option value="breathing">{t('彩色呼吸灯', 'Color cycle')}</option>
          <option value="off">{t('关闭', 'Off')}</option>
        </select>
      </label>
      <small>{t("蓝面顺时针快转 5 圈开关灯光。亮灯时，绿面同样操作切换白光，做 6 次 U R U' R' 切换呼吸灯。",
        "Turn blue clockwise 5 full turns quickly to switch the lights on or off. With lights on, do the same on green for white light or repeat U R U' R' 6 times to cycle colors.")}</small>
    </div>}
    <div className="sim-ges-grid">
      <HardwareDial key={maglev.version ?? maglev.model} dials={dials} stock={controls.factory} onChange={change}/>
    </div>
    {profile.magnets > 0 && <div className="sim-ges-row">
      <label>{profile.magnets > 3 ? t('角块磁力', 'Corner magnets') : t('角轴磁力', 'Corner-to-core magnets')}
        <select className="sim-puzzle-select" value={maglev.magnet}
          onChange={e => change({ magnet: Number(e.target.value) })}>
          {Array.from({ length: profile.magnets }, (_, i) =>
            <option key={i} value={i + 1}>{profile.magnets > 3 ? i + 1 : rods[i]}</option>)}
        </select>
      </label>
      {profile.edgeMagnets > 0 && <label>{t('棱轴磁力', 'Edge-to-core magnets')}
        <select className="sim-puzzle-select" value={maglev.edgeMagnet}
          onChange={e => change({ edgeMagnet: Number(e.target.value) })}>
          {rods.map((label, i) => <option key={i} value={i + 1}>{label}</option>)}
        </select>
      </label>}
      {profile.removable && <Toggle label={t('棱脚斥力棒', 'Edge rods')} value={maglev.repulsion} onChange={repulsion => change({ repulsion })}/>}
      {model === 'super-aolong-ai' && controls.factory?.edition !== 'uv' && <label>{t('弹力结构', 'Suspension')}
        <select className="sim-puzzle-select" value={maglev.spring ? 'spring' : 'maglev'}
          onChange={e => change({ spring: e.target.value === 'spring' })}>
          <option value="maglev">{t('磁悬浮', 'MagLev')}</option>
          <option value="spring">{t('弹簧', 'Spring')}</option>
        </select>
      </label>}
    </div>}
    <div className="sim-ges-row">
      <label>{t('查看零件', 'Inspect')}
        <select className="sim-puzzle-select" aria-label={t('查看零件', 'Inspect')} value={part ?? ''}
          onChange={e => onPartChange?.((e.target.value || undefined) as SpeedCubeControls['part'])}>
          <option value="">{t('整颗魔方', 'Full cube')}</option>
          <option value="center">{t('中心块', 'Center')}</option>
          <option value="adjuster">{t('调节组件', 'Adjustment assembly')}</option>
          <option value="corner">{t('角块', 'Corner')}</option>
          <option value="edge">{t('棱块', 'Edge')}</option>
          <option value="core">{t('轴心', 'Core')}</option>
        </select>
      </label>
      {(!part || part === 'center') && <Toggle label={t('中心盖', 'Center caps')} value={!uncap} onChange={on => onMaglevChange(maglev, !on)}/>}
      <SkinToggle controls={controls} />
    </div>
    <div className="sim-spread-tools">
      {(!!spread || uncap || part) && <button type="button" onClick={() => onMaglevChange(maglev, false, 0)}>
        {t('装回魔方', 'Reassemble')}
      </button>}
      <button type="button" onClick={() => change(defaults)}>{t('重置调校', 'Reset tuning')}</button>
    </div>
    <small>{drive === 'moyu'
      ? t('顺时针调轴距，逆时针调弹力。轻点外圈或内圈可进一档。', 'Drag clockwise for travel or counterclockwise for tension. Tap either ring for one click.')
      : drive === 'mfg'
        ? t('逆时针调轴距，顺时针调弹力。外侧指针读轴距，内侧指针读弹力。', 'Turn counterclockwise for travel and clockwise for tension. Read travel at the outer mark and tension at the inner mark.')
        : drive === 'tornado'
          ? t('逆时针调轴距，顺时针调弹力。圆孔读轴距，外侧标记读弹力。', 'Turn counterclockwise for travel and clockwise for tension. Read travel in the round window and tension at the outer mark.')
          : t('内圈调轴距，外圈调弹力。轻点或顺时针拖动，六面同步。', 'The inner dial sets travel and the outer dial sets tension. Tap or drag clockwise to adjust all six faces.')}</small>
    {controls.stock && <AlignmentNote stock={controls.stock} />}
    <div className="sim-ges-row">
      <small>{t('外层正容错约', 'Outer forward cut ≈')} {Math.round(limits.forward)}°&ensp;{t('逆容错约', 'Reverse cut ≈')} {Math.round(limits.reverse)}°</small>
      {pointerTurns && <Toggle label={t('半转停', 'Hold partial turn')} value={!!holdPartial} onChange={onHoldChange}/>}
    </div>
    {!pointerTurns ? (
      <div className="sim-spread-tools"><small>{t('手拧已关闭。', 'Drag turns are off.')}</small>
        <button type="button" onClick={onEnableTurns}>{t('开启手拧', 'Enable drag turns')}</button>
      </div>
    ) : holdPartial ? <PartialTurnHint response={maglevResponse(maglev, hardware?.alignment, hardware?.edition)}
      inner={hardware && factoryResponse(hardware, 90, 3, true)} /> :
      <small>{t('靠近原位或下一格松手都会归位。打开半转停，可以停在中途再试拧相邻层。', 'Release near the start or the next position to snap into place. Enable hold to try turning an adjacent layer mid-stroke.')}</small>}
  </>;
}
