'use client';

import { useId, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { weiLongVersion, type FactoryHardware, type HardwareModel, type MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { useT } from '@/hooks/useT';
import type { Dial, MaglevDials } from './maglevDials';
import { MfgDial, TornadoDial } from './QiYiDial';
import AoLongDial, { type DialRings } from './AoLongDial';

function angle(e: PointerEvent<SVGSVGElement>) {
  const { x, y, width, height } = e.currentTarget.getBoundingClientRect();
  const dx = (e.clientX - x) / width - .5, dy = (e.clientY - y) / height - .5;
  return { radius: Math.hypot(dx, dy), a: Math.atan2(dx, -dy) * 180 / Math.PI };
}

/** Enlarged top view with the same orientation and indices as the mould. */
export default function HardwareDial({ dials, stock = dials.factory, onChange }: {
  dials: MaglevDials;
  stock?: FactoryHardware;
  onChange: (value: Partial<Pick<MaglevSettings, Dial>>) => void;
}) {
  const t = useT();
  const { degrees, profile, detents } = dials;
  const { drive } = profile;
  const coupled = drive !== 'gan';
  const outerTravel = drive === 'moyu' || drive === 'mfg';
  const boundary = profile.defaults.model === 'weilong-v11' ? .32 : outerTravel ? .3 : .287;
  const drag = useRef<{ id: number; dial: Dial; last: number; delta: number; moved: boolean; start: number } | null>(null);
  const travelRing = useRef<SVGGElement>(null);
  const tensionRing = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const unbind = dials.bind('view', ({ travel, tension }) => {
      const travelAngle = travel * degrees.travel;
      const tensionAngle = tension * degrees.tension;
      const travelPose = drive === 'tornado' ? travelAngle + tensionAngle : travelAngle;
      const tensionPose = drive === 'gan' ? tensionAngle + 120
        : outerTravel ? tensionAngle + travelAngle : tensionAngle - degrees.tension;
      travelRing.current?.setAttribute('transform', `rotate(${travelPose})`);
      tensionRing.current?.setAttribute('transform', `rotate(${tensionPose})`);
    });
    return () => { unbind(); dials.release(); };
  }, [dials, drive, degrees, outerTravel]);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const { radius, a } = angle(e);
    if (radius < .105 || radius > .51) return;
    const dial = ((radius >= boundary) === outerTravel) ? 'travel' : 'tension';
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
    // In a two-way clutch the direction selects the ratchet. Reversing
    // direction hands the motion over at the current detent.
    const reversing = coupled && d.delta * degrees[d.dial] < 0;
    if ((!d.moved || reversing) && Math.abs(d.delta) >= 4) {
      if (d.moved) dials.release();
      if (coupled) d.dial = d.delta * degrees.travel > 0 ? 'travel' : 'tension';
      d.moved = true;
      d.start = dials.position(d.dial);
    }
    if (d.moved) {
      const clicks = d.delta / degrees[d.dial];
      if (!coupled || clicks > 0) {
        const value = dials.follow(d.dial, d.start + Math.max(0, clicks));
        if (value != null) onChange({ [d.dial]: value });
        if (coupled) {
          d.start += clicks;
          d.delta = 0;
        }
      }
    } else if (released) {
      onChange({ [d.dial]: dials.next(d.dial) });
    }
    if (released) {
      drag.current = null;
      dials.release();
    }
  };
  const keyPress = (dial: Dial, e: KeyboardEvent<SVGCircleElement>) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!delta && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    e.stopPropagation();
    const max = detents[dial];
    const next = e.key === 'Home' ? 1 : e.key === 'End' ? max : 1 + (dials.value(dial) + delta + max - 1) % max;
    onChange({ [dial]: delta === 1 ? dials.next(dial) : next });
  };
  const focus = (dial: Dial) => <circle role="slider" tabIndex={0}
    aria-label={dial === 'travel' ? t('轴距', 'Center travel') : t('弹力', 'Tension')}
    aria-valuemin={1} aria-valuemax={detents[dial]} aria-valuenow={dials.value(dial)}
    fill="none" pointerEvents="none" r={(dial === 'travel') === outerTravel ? 83 : 200 * boundary - 4}
    onKeyDown={e => keyPress(dial, e)}/>;
  const rings = { travelRing, tensionRing };
  const i4 = stock?.id === '333-gan-i4';
  const model = i4 ? 'gan16-ui' : profile.defaults.model;
  return <svg className="sim-ges-dial" viewBox="-100 -100 200 200" role="group" aria-label={t('调节转盘', 'Adjustment dial')}
    onPointerDown={down} onPointerMove={e => rotate(e)} onPointerUp={e => rotate(e, true)}
    onLostPointerCapture={() => { drag.current = null; dials.release(); }}>
    <g aria-hidden="true">
      {drive === 'moyu' ? <AoLongDial {...rings} stock={stock} variant={model === 'weilong-v11' ? weiLongVersion(profile.defaults.version) : undefined}/>
        : drive === 'mfg' ? <MfgDial {...rings} compact={model === 'mfg-compact'}/>
        : drive === 'tornado' ? <TornadoDial {...rings} clear={stock?.edition === 'zephyr'}/>
        : <GanDial {...rings} model={model} edition={stock?.edition} i4={i4}/>}
    </g>
    {focus('travel')}{focus('tension')}
  </svg>;
}

function GanDial({ travelRing, tensionRing, model, edition, i4 }: DialRings & { model?: HardwareModel; edition?: string; i4: boolean }) {
  const t = useT();
  const uid = useId();
  const rim = `url(#${uid}-rim)`;
  const gold = edition === 'umbra', pink = edition === 'aqualis', purple = edition === 'amyth';
  const banana = i4 && edition === 'minions';
  const housing = purple ? '#bb70e7' : banana ? '#ffdc18' : gold || edition === 'new-black' ? '#252324' : pink ? '#f9b2c8' : edition === 'minions' ? '#dffd2a' : rim;
  const keyed = model === 'gan17';
  const dark = gold || edition === 'new-black';
  const gear = purple ? '#f8ebff' : banana ? '#edb22f' : pink ? '#f9dd28' : gold ? '#e0e1ed' : rim;
  const ink = gold ? '#292745' : model ? '#514f4a' : '#31302e';
  const ramp = purple ? '#d486e8' : banana ? '#f7df6e' : pink ? '#ea3a50' : gold ? '#f7a124' : '#bcb7ac';
  return <>
    <title>{t('点按进一档，顺时针拖动内圈调轴距，外圈调弹力', 'Tap for one click or turn clockwise. The inner dial sets travel and the outer dial sets tension.')}</title>
    <defs>
      <linearGradient id={uid + '-rim'} x2=".35" y2="1">
        <stop stopColor={purple ? '#fffaff' : '#fffef8'}/><stop offset=".55" stopColor={purple ? '#f4e4f4' : '#e9e7dd'}/><stop offset="1" stopColor={purple ? '#d8b1e3' : '#bebbb1'}/>
      </linearGradient>
      <radialGradient id={uid + '-bore'} cx=".48" cy=".66" r=".66">
        <stop stopColor={purple ? '#db8fff' : '#886347'}/><stop offset=".73" stopColor={purple ? '#8825c8' : '#755138'}/><stop offset="1" stopColor={purple ? '#4b176e' : '#503422'}/>
      </radialGradient>
      <radialGradient id={uid + '-well'}>
        <stop stopColor="#4a4038"/><stop offset=".84" stopColor="#997557"/><stop offset="1" stopColor="#785c47"/>
      </radialGradient>
    </defs>
    <rect x="-96" y="-96" width="192" height="192" rx="62" fill={housing}/>
    <circle r="81" fill={dark ? '#19181b' : banana ? '#bc7c16' : pink ? '#b02c57' : purple ? '#9b3ac9' : `url(#${uid}-well)`}/>
    {[45,135,225,315].map(a => <circle key={a} transform={`rotate(${a})`} cy="-92" r="10" fill={i4 ? '#292936' : dark ? '#0d0d10' : `url(#${uid}-bore)`} stroke={dark ? '#484649' : '#f6f2ea'}/>)}
    {i4 && [45,135,225,315].map(a => <circle key={a} transform={`rotate(${a})`} cy="-92" r="4.2" fill={housing}/>)}
    <g fill={ink} textAnchor="middle" fontSize="13" fontWeight="650">
      <g ref={tensionRing}>
        <circle r="60" fill={pink || gold || banana || purple ? gear : '#d2cdc1'}/>
        {Array.from({length: 12}, (_, i) => <g key={i} transform={`rotate(${-i * 30})`}>
          <path d="M-15 -58 Q-7.8 -59 -7.8 -66 L-7.8 -74 Q-7.8 -78 -4 -78 H4 Q7.8 -78 7.8 -74 L7.8 -66 Q7.8 -59 15 -58 L12 -53 H-12Z" fill={gear}/>
          <text y="-63.5" fontSize="11.5">{i || 12}</text>
        </g>)}
      </g>
      <circle r="57" fill={pink || gold || purple ? ramp : rim} stroke="#8d8679" strokeWidth="1.6"/>
      <g ref={travelRing}>
        {keyed ? [60,180,300].map(a => <g key={a} transform={`rotate(${a})`}>
          <path d="M-4-55H4V-49H-4Z" fill={gold ? '#945116' : '#716d67'}/>
          <path d="M-4-55V-49H4" stroke={gold ? '#ffd06c' : '#fdfbf5'} strokeWidth=".9" fill="none"/>
        </g>) : [0,120,240].map(a => <path key={a} transform={`rotate(${a})`} d="M-13 -51 Q0 -54 10 -51 L10 -54 L17 -49 L9 -48 L10 -50 Q0 -52 -13 -49Z"/>)}
        <circle r="48" fill={gold ? '#c3ccf4' : rim} stroke={ramp}/>
        {keyed && <g fill="none" stroke={ink} strokeWidth=".86">
          <circle r="45"/><circle r="28"/>
        </g>}
        {Array.from({length: 18}, (_, i) =>
          <text key={i} y="-31.5" transform={`rotate(${-i*20})`}>{i%6 || 6}</text>)}
      </g>
      <circle r="25" fill="#908c83"/>
      {keyed ? <>
        <circle r="25" fill={gold ? '#c3ccf4' : rim}/>
        <path d="M-11-9Q-16 0-11 9V14Q-11 17-8 17H8Q11 17 11 14V9Q16 0 11-9V-14Q11-17 8-17H-8Q-11-17-11-14Z"
          fill={ink} stroke={dark ? '#676478' : '#a49f96'}/>
        <circle r="9.6" fill={gold ? '#da9135' : '#777471'}/>
        <circle r="6.8" fill={gold ? '#6d3816' : '#2e2b29'} stroke={gold ? '#ffcb66' : '#908e86'}/>
      </> : model ? <>
        <circle r="23" fill={rim}/>
        <path d="M-22 -7H22V7H-22Z" fill="#7f7b6f"/>
        <circle r="17" fill={model === 'gan16-ui' ? rim : '#373633'} stroke="#cecbc0" strokeWidth="2"/>
      </> : <>
        <circle r="20" fill={purple ? '#d894ca' : '#57554e'} stroke={purple ? '#ffebff' : '#d4d1c9'} strokeWidth="2"/>
        <path d="M-9 0H9 M0 -9V9" stroke="#242422" strokeWidth="5"/>
      </>}
      <path d="M-5 -18H5L0 -28Z" fill="#26251e"/>
      <path transform="rotate(120)" d="M-7 -96H7L0 -82Z" fill={dark ? '#e0d8c5' : ink}/>
    </g>
  </>;
}
