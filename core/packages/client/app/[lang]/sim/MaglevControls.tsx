'use client';

import { useId, useLayoutEffect, useRef, type PointerEvent } from 'react';
import { MAGLEV_DEFAULT, maglevClearance, type MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { useT } from '@/hooks/useT';
import { Toggle } from './SettingDrawer';
import type { SpeedCubeControls } from './simCaps';
import { degrees, detents, type Dial, type MaglevDials } from './maglevDials';

function angle(e: PointerEvent<SVGSVGElement>) {
  const { x, y, width, height } = e.currentTarget.getBoundingClientRect();
  const dx = (e.clientX - x) / width - .5, dy = (e.clientY - y) / height - .5;
  return { radius: Math.hypot(dx, dy), a: Math.atan2(dx, -dy) * 180 / Math.PI };
}

/** Enlarged top view, using the same dial orientation and index positions as
 * the mould. A tap clicks clockwise. A drag follows the chosen ring across 0°. */
function DialView({ dials, onChange }: {
  dials: MaglevDials; onChange: (value: Partial<MaglevSettings>) => void;
}) {
  const t = useT();
  const uid = useId();
  const drag = useRef<{ id: number; dial: Dial; last: number; delta: number; moved: boolean; start: number } | null>(null);
  const travelRing = useRef<SVGGElement>(null);
  const tensionRing = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const unbind = dials.bind('view', ({ travel, tension }) => {
      travelRing.current?.setAttribute('transform', `rotate(${travel * degrees.travel})`);
      tensionRing.current?.setAttribute('transform', `rotate(${(tension + 4) * degrees.tension})`);
    });
    return () => { unbind(); dials.release(); };
  }, [dials]);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const { radius, a } = angle(e);
    if (radius < .105 || radius > .51) return;
    const dial = radius < .287 ? 'travel' : 'tension';
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, dial, last: a, delta: 0, moved: false, start: 0 };
  };
  const rotate = (e: PointerEvent<SVGSVGElement>, released = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const { radius, a } = angle(e);
    if (radius > .08) {
      d.delta += (a - d.last + 540) % 360 - 180;
      d.last = a;
    }
    if (!d.moved && Math.abs(d.delta) >= 4) {
      d.moved = true;
      d.start = dials.position(d.dial);
    }
    if (d.moved) {
      const value = dials.follow(d.dial, d.start + d.delta / degrees[d.dial]);
      if (value != null) onChange({ [d.dial]: value });
    } else if (released) {
      onChange({ [d.dial]: dials.next(d.dial) });
    }
    if (released) {
      drag.current = null;
      dials.release();
    }
  };
  const rim = `url(#${uid}-rim)`;
  return <svg className="sim-ges-dial" viewBox="-100 -100 200 200" aria-hidden="true"
    onPointerDown={down} onPointerMove={e => rotate(e)} onPointerUp={e => rotate(e, true)}
    onLostPointerCapture={() => { drag.current = null; dials.release(); }}>
    <title>{t('点按进一档，沿内圈调轴距，沿外圈调弹力', 'Tap for one click or drag the inner travel or outer tension dial')}</title>
    <defs>
      <linearGradient id={uid + '-rim'} x2=".35" y2="1">
        <stop stopColor="#fffef8"/><stop offset=".55" stopColor="#e9e7dd"/><stop offset="1" stopColor="#bebbb1"/>
      </linearGradient>
      <radialGradient id={uid + '-bore'} cx=".48" cy=".66" r=".66">
        <stop stopColor="#886347"/><stop offset=".73" stopColor="#755138"/><stop offset="1" stopColor="#503422"/>
      </radialGradient>
      <radialGradient id={uid + '-well'}>
        <stop stopColor="#4a4038"/><stop offset=".84" stopColor="#997557"/><stop offset="1" stopColor="#785c47"/>
      </radialGradient>
    </defs>
    <rect x="-96" y="-96" width="192" height="192" rx="62" fill={rim}/>
    <circle r="81" fill={`url(#${uid}-well)`}/>
    {[45,135,225,315].map(a => <circle key={a} transform={`rotate(${a})`} cy="-92" r="10" fill={`url(#${uid}-bore)`} stroke="#f6f2ea"/>)}
    <g fill="#31302e" textAnchor="middle" fontSize="13" fontWeight="650">
      <g ref={tensionRing}>
        <circle r="60" fill="#d2cdc1"/>
        {Array.from({length: 12}, (_, i) => <g key={i} transform={`rotate(${-i * 30})`}>
          <path d="M-15 -58 Q-7.8 -59 -7.8 -66 L-7.8 -74 Q-7.8 -78 -4 -78 H4 Q7.8 -78 7.8 -74 L7.8 -66 Q7.8 -59 15 -58 L12 -53 H-12Z" fill={rim}/>
          <text y="-63.5" fontSize="11.5">{i || 12}</text>
        </g>)}
      </g>
      <circle r="57" fill={rim} stroke="#8d8679" strokeWidth="1.6"/>
      <g ref={travelRing}>
        {[0,120,240].map(a => <path key={a} transform={`rotate(${a})`} d="M-13 -51 Q0 -54 10 -51 L10 -54 L17 -49 L9 -48 L10 -50 Q0 -52 -13 -49Z"/>)}
        <circle r="48" fill={rim} stroke="#bcb7ac"/>
        {Array.from({length: 18}, (_, i) =>
          <text key={i} y="-31.5" transform={`rotate(${-i*20})`}>{i%6 || 6}</text>)}
      </g>
      <circle r="25" fill="#908c83"/><circle r="20" fill="#57554e" stroke="#d4d1c9" strokeWidth="2"/>
      <path d="M-9 0H9 M0 -9V9" stroke="#242422" strokeWidth="5"/>
      <path d="M-5 -13H5L0 -25Z" fill="#26251e"/>
      <path transform="rotate(120)" d="M-7 -96H7L0 -82Z"/>
    </g>
  </svg>;
}

export default function MaglevControls({ controls, holdPartial, onHoldChange, pointerTurns, onEnableTurns }: {
  controls: SpeedCubeControls;
  holdPartial: boolean;
  onHoldChange: (enabled: boolean) => void;
  pointerTurns: boolean;
  onEnableTurns: () => void;
}) {
  const t = useT();
  const { maglev, dials, onMaglevChange, uncap, spread, part, onPartChange } = controls;
  if (!maglev || !dials || !onMaglevChange) return null;
  const limits = maglevClearance(maglev);
  const change = (patch: Partial<MaglevSettings>) => {
    dials.sync(patch, true);
    onMaglevChange({ ...maglev, ...patch, travel: dials.value('travel'), tension: dials.value('tension') });
  };
  const slider = (dial: Dial, label: string, description: string) =>
    <label className="sim-slider">
      <span className="sim-slider-row">{label}<strong>{maglev[dial]} / {detents[dial]}</strong></span>
      <input type="range" min={1} max={detents[dial]} step={1} value={maglev[dial]} aria-label={label}
        onChange={e => change({ [dial]: Number(e.target.value) })}/>
      <small>{description}</small>
    </label>;

  return <details className="sim-ges" open>
    <summary>GAN16 Maglev MAX {t('调校', 'Tuning')}</summary>
    <div className="sim-ges-grid">
      <DialView dials={dials} onChange={change}/>
      <div className="sim-ges-scales">
        {slider('travel', t('轴距', 'Center travel'), t('内圈，1 紧，6 松', 'Inner 1 tight, 6 loose'))}
        {slider('tension', t('弹力', 'Tension'), t('外圈，1 松，12 紧', 'Outer 1 loose, 12 tight'))}
      </div>
    </div>
    <div className="sim-ges-row">
      <label>{t('角轴磁力', 'Corner magnets')}
        <select className="sim-puzzle-select" value={maglev.magnet} aria-label={t('角轴磁力', 'Corner magnets')}
          onChange={e => change({ magnet: Number(e.target.value) })}>
          <option value="1">{t('弱 蓝棒', 'Weak Blue')}</option>
          <option value="2">{t('中 白棒', 'Medium White')}</option>
          <option value="3">{t('强 绿棒', 'Strong Green')}</option>
        </select>
      </label>
      <Toggle label={t('棱脚斥力棒', 'Edge rods')} value={maglev.repulsion} onChange={repulsion => change({ repulsion })}/>
    </div>
    <div className="sim-ges-row">
      <label>{t('查看零件', 'Inspect')}
        <select className="sim-puzzle-select" aria-label={t('查看零件', 'Inspect')} value={part ?? ''}
          onChange={e => onPartChange?.((e.target.value || undefined) as SpeedCubeControls['part'])}>
          <option value="">{t('整颗魔方', 'Full cube')}</option>
          <option value="center">{t('中心块', 'Center')}</option>
          <option value="corner">{t('角块', 'Corner')}</option>
          <option value="edge">{t('棱块', 'Edge')}</option>
          <option value="core">{t('轴心', 'Core')}</option>
        </select>
      </label>
      {(!part || part === 'center') && <Toggle label={t('取下中心盖', 'Remove caps')} value={!!uncap} onChange={open => onMaglevChange(maglev, open)}/>}
    </div>
    <div className="sim-spread-tools">
      {(!!spread || uncap || part) && <button type="button" onClick={() => onMaglevChange(maglev, false, 0)}>
        {t('装回魔方', 'Reassemble')}
      </button>}
      <button type="button" onClick={() => change(MAGLEV_DEFAULT)}>{t('重置调校', 'Reset tuning')}</button>
    </div>
    <small>{t('点按或拖动齿盘，全套同步调校。', 'Tap or drag a dial to adjust all pieces together.')}</small>
    <div className="sim-ges-row">
      <small>{t('模拟正容错约', 'Forward cut ≈')} {Math.round(limits.forward)}°&ensp;{t('逆容错约', 'Reverse cut ≈')} {Math.round(limits.reverse)}°</small>
      {pointerTurns && <Toggle label={t('半转停', 'Hold partial turn')} value={holdPartial} onChange={onHoldChange}/>}
    </div>
    {!pointerTurns ? (
      <div className="sim-spread-tools"><small>{t('手拧已关闭。', 'Drag turns are off.')}</small>
        <button type="button" onClick={onEnableTurns}>{t('开启手拧', 'Enable drag turns')}</button>
      </div>
    ) : <small>{holdPartial
      ? t('松手后保持转角，拖动相邻层可试容错。关闭半转停可体验回弹。', 'Release to hold the angle, then drag an adjacent layer to test corner cutting. Turn hold off to feel the rebound.')
      : t('松手自动回弹。开启半转停后，可让一层停在任意角度再试拧相邻层。', 'Release to feel the rebound. Enable hold to leave a layer at an angle, then turn an adjacent layer.')}</small>}
  </details>;
}
