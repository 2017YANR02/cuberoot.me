'use client';

import { useId, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { factoryPlastics, hasMetaHousing, innerTravel, usesStarDial } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { useT } from '@/hooks/useT';
import { HuangLongBand, HuangLongKey, Ms3rBand, SolarSeat, StarBand, TgBand, TgKey, WaveBand, WaveKey, YjAxle, YjBand, resin } from './FactoryDialFaces';
import { WorkshopBand, WorkshopBolt } from './workshop/Dial';
import type { Dial, MaglevDials } from './maglevDials';

const face = {
  CubeRoot: ['#087c83', '#f1ac43', '#192533'],
  MoYu: ['#fe8930', '#7ce7c3', '#773710'],
  GAN: ['#d8d7ce', '#faefe3', '#453b34'],
  DaYan: ['#88d1d8', '#e5f5f6', '#24545c'],
  YJ: ['#92d77a', '#e2f5bd', '#20441c'],
  QiYi: ['#6da3d7', '#f4ebd5', '#1a344d'],
  'X-Man Design': ['#b0b1b1', '#ed5950', '#3e2020'],
  DianSheng: ['#78ade6', '#b2f2fa', '#113956'],
  ShengShou: ['#f2b43c', '#f8f0d1', '#69401a'],
};
const wingyScale = [0x75c8e7, 0x91cb37, 0xf7df47, 0xefaa29, 0xf0abd3];
const track = (e: PointerEvent<SVGSVGElement>) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - .5;
  const y = (e.clientY - rect.top) / rect.height - .5;
  return { angle: 180 * Math.atan2(x, -y) / Math.PI, r: 200 * Math.hypot(x, y) };
};

/** Only render numbered rings for documented detents. A continuously
 * variable screw and interchangeable springs have separate controls. */
export default function FactoryDial({ dials, onStop, values }: {
  dials: MaglevDials;
  values?: Record<Dial, number>;
  onStop: (patch: Partial<Record<Dial | 'screw', number>>) => void;
}) {
  const t = useT();
  const id = useId().replaceAll(':', '');
  const { factory: hw, degrees, detents } = dials;
  const travel = useRef<SVGGElement>(null), tension = useRef<SVGGElement>(null);
  const screw = useRef<SVGGElement>(null);
  const drag = useRef<{ id: number; key: Dial | 'screw'; start: number; delta: number; last: number; moved: boolean } | null>(null);
  const both = !!(detents.travel && detents.tension);
  const gh = hw?.id === '333-guhong-pro-plus';
  const wave = hw?.id === '333-waverider-v2';
  const huang = hw?.id === '333-huanglong-v2';
  const square = hw?.id.startsWith('sq1-gan');
  const pocket = hw?.id === '222-gan251-ui';
  const ges = square || pocket;
  const yufeng = hw?.id === 'minx-shengshou-yufeng';
  const wingy = hw?.id === 'skewb-wingy-v2';
  const solar = hw?.id === 'pyram-solar-s';
  const plastic = hw && factoryPlastics(hw);
  const star = !!hw && usesStarDial(hw);
  const ms = hw?.id === '333-ms3r';
  const tg = hw?.id === '333-tg-v2';
  const anniversary = tg && hw?.edition === '20m-3rd';
  const meta = hasMetaHousing(hw);
  const yj = meta || hw?.id === '333-mgc3-beta';
  const aero = yj && hw?.edition === 'aero';
  const clearBeta = hw?.id === '333-mgc3-beta' && hw.surface?.faceClear;
  const betaTint = clearBeta && hw.surface?.frame ? resin(hw.surface.frame) : undefined;
  const screwRadius = hw?.controls.screw ? solar ? 43 : yj ? 45 : yufeng ? 31 : 19 : 0;
  const innerRadius = huang ? 70 : ms ? 66 : star ? 63 : aero ? 68 : 60;
  const scale = wingy ? wingyScale : undefined;
  const outerTravel = wingy || (hw?.id.startsWith('333-') ? !innerTravel(hw)
    : hw?.brand === 'MoYu' || hw?.brand === 'ShengShou');
  const outer: Dial = !detents.travel || (both && !outerTravel) ? 'tension' : 'travel';
  const coupled = both && (star || hw?.brand === 'MoYu' || hw?.brand === 'ShengShou' && !plastic?.travel);
  const [a, b, ink] = gh ? ['#fa7cbb', '#f988cb', '#833155']
    : yufeng ? ['#ff4726', '#e7a495', '#631810']
    : wingy ? ['#fffdf9', '#f7f5ed', '#29272b']
    : plastic?.travel && plastic.tension
      ? [resin(plastic[outer]!), resin(outerTravel ? plastic.tension : plastic.travel), resin(plastic.ink ?? 0x332e36)]
    : square ? ['#45b6cf', '#6bcee3', '#0a596e']
    : pocket ? ['#ebedea', '#faf9f2', '#302f32']
    : hw?.id === 'skewb-gan' ? ['#e7eeee', '#6698e3', '#223b60']
    : face[hw?.brand as keyof typeof face] ?? ['#82b2c2', '#faf3de', '#19363e'];
  const label = (key: Dial) => key === 'travel' ? t('轴距', 'Center travel') : t('弹力', 'Tension');
  useLayoutEffect(() => dials.bind('view', pose => {
    // GuHong Pro+ has no fixed index above the dial. The horizontal slot
    // reads travel. The inner 1 is the moving index for tension.
    const x = (pose.travel - 1) * degrees.travel + (gh ? 90 : ms ? .54 * 360 : 0);
    const y = (pose.tension - 1) * degrees.tension;
    screw.current?.setAttribute('transform', 'rotate(' + pose.screwTurns * 360 + ')');
    travel.current?.setAttribute('transform', 'rotate(' + (star || huang ? x + y : x) + ')');
    tension.current?.setAttribute('transform', 'rotate(' + (star ? y : y + (coupled || gh || ms ? x : 0)) + ')');
  }), [dials, coupled, degrees, gh, star, ms, huang]);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    const { angle, r } = track(e);
    if (drag.current || r > (yufeng ? 74 : solar ? 85 : 98) || r < (screwRadius ? 6 : 20) || e.button !== 0) return;
    const key = r <= screwRadius ? 'screw' : !both || r >= innerRadius ? outer : outer === 'travel' ? 'tension' : 'travel';
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, key, start: key === 'screw' ? Math.round(dials.screwTurns * 8) : dials.position(key), delta: 0, last: angle, moved: false };
  };
  const move = (e: PointerEvent<SVGSVGElement>, up = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const { r, angle } = track(e);
    if (r > (d.key === 'screw' ? 5 : 12)) {
      d.delta += (angle - d.last + 540) % 360 - 180;
      d.last = angle;
    }
    if (!d.moved && Math.abs(d.delta) >= 3) {
      d.moved = true;
      if (coupled && d.key !== 'screw') d.key = d.delta * degrees.travel > 0 ? 'travel' : 'tension';
      if (d.key !== 'screw') d.start = dials.position(d.key);
    }
    if (d.key === 'screw') {
      const next = Math.max(-8, Math.min(8, d.start + Math.round(d.delta / 45)));
      if (d.moved && next !== Math.round(dials.screwTurns * 8)) onStop({ screw: next });
    } else if (d.moved) {
      const clicks = d.delta / degrees[d.key];
      const value = dials.follow(d.key, d.start + clicks);
      if (value != null) onStop({ [d.key]: value });
    } else if (up) onStop({ [d.key]: dials.next(d.key) });
    if (up) {
      drag.current = null;
      dials.release();
    }
  };
  const cancel = () => { drag.current = null; dials.release(); };
  const keyDown = (e: KeyboardEvent, key: Dial) => {
    const n = detents[key];
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1
      : ['ArrowUp', 'ArrowRight', 'Enter', ' '].includes(e.key) ? 1 : 0;
    if (!delta && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    e.stopPropagation();
    const next = e.key === 'Home' ? 1 : e.key === 'End' ? n : (dials.value(key) - 1 + delta + n) % n + 1;
    onStop({ [key]: delta === 1 ? dials.next(key) : next });
  };
  const ring = (key: Dial) => {
    if (!detents[key]) return null;
    const depth = key === outer ? 90 : huang ? 70 : aero ? 68 : ms ? 65 : star ? 63 : 56;
    const step = degrees[key];
    const teeth = Math.round(360 / Math.abs(step));
    const center = depth - (key === outer ? 13 : 12);
    const smooth = scale || pocket || (key !== outer && (gh || square));
    const color = key === outer ? a : b;
    const digits = gh ? key === outer ? '#921735' : '#2f429a' : ink;
    const windowed = wingy && key === 'tension';
    return <g>
      <g ref={key === 'travel' ? travel : tension}>
        {hw?.design ? <WorkshopBand band={key} step={step} id={id}/> : huang ? <HuangLongBand band={key} vt={hw?.edition === 'vt'} id={id}/>
          : wave ? <WaveBand band={key}/> : star ? <StarBand band={key} dark={hw?.edition === 'pioneer-black'} ivory={hw?.id === '333-tornado-v5'} smart={hw?.smart} ink="#201927" />
          : tg ? <TgBand id={id} band={key} anniversary={anniversary}/>
          : yj ? <YjBand band={key} tint={betaTint} aero={aero} meta={meta}/>
          : ms ? <Ms3rBand band={key} id={id}/> : <>
        <circle r={depth - (smooth ? 0 : gh ? 6 : 11)} fill={color} stroke={ink} strokeWidth="1.1" />
        <circle r={depth - (smooth ? 4 : 14)} fill={'url(#'+id+'polymer)'} stroke="#fff" strokeOpacity=".46" strokeWidth="1.4" />
        {Array.from({ length: teeth }, (_, i) => {
          const width = Math.min(27, (gh ? 4.96 : 4.3) * center / teeth);
          return <g key={i} transform={'rotate(' + (-i * step) + ')'}>
            {scale && <path fill={resin(scale[i % scale.length])} stroke="#fff" strokeWidth=".8"
              d={key !== outer ? 'M-15-54H15L8-27H-8Z' : 'M-23-61L-2-88Q0-91 2-88L23-61Z'} />}
            {!smooth && <path d={'M'+(-width/2-3)+' '+(18-depth)+'q3 0 3 -5v-9q0-4 4-4h'+(width-8)+'q4 0 4 4v9q0 5 3 5'}
              fill={color} stroke={ink} strokeOpacity=".64" strokeWidth="1.2" />}
            {!smooth && <path d={'M'+(3-width/2)+' '+(6-depth)+'q0-3 3-3h'+(width-12)}
              fill="none" stroke="white" strokeWidth="1.5" strokeOpacity=".48" />}
            {(gh || ges) && <path d={'M-1 '+(8-depth)+'q.8 2 .2 7'} stroke={ink} strokeWidth=".6" opacity=".24" transform={'rotate('+step/2+')'} />}
            <text y={-center + (key === outer && scale ? 5 : 0)} dy=".34em" textAnchor="middle" fill={digits} fontWeight="700" fontSize={wingy ? 13 : teeth > 20 || depth < 60 ? 10 : 13}>{1 + i % detents[key]}</text>
            {pocket && <path d={'M-4 '+(-center)+'h8l-2-2.4'} stroke={ink} strokeWidth="1.3" fill="none" transform={'rotate('+step/2+')'} />}
          </g>;
        })}
        {key === 'travel' && gh && <path d="M-4-52H4L0-61Z M-4 52H4L0 61Z" fill="#671343"/>}
        {key === outer && coupled && <path d="M-6-64H6L0-56Z" fill={ink}/>}
        </>}
      </g>
      {windowed && <>
        <path fill={'url(#'+id+'rim)'} fillRule="evenodd" stroke="#aea7a0" strokeWidth=".9"
          d="M-59 0a59 59 0 1 0 118 0a59 59 0 1 0-118 0 M-10-44a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M-10 44a10 10 0 1 0 20 0a10 10 0 1 0-20 0" />
        <circle r="26" fill="#343333"/>
      </>}
      {!gh && !huang && !ms && !star && !yj && !tg && (!wave || key === outer) && !windowed && (!coupled || key === outer) && <path d={'M-6 ' + (-depth - 8) + 'h12l-6 9Z'} fill={ink}/>}
      <circle tabIndex={0} role="slider" aria-label={label(key)} aria-valuemin={1} aria-valuemax={detents[key]}
        aria-valuenow={values?.[key] ?? dials.value(key)} fill="none" r={depth - 1} onKeyDown={e => keyDown(e, key)} />
    </g>;
  };
  return <div className="sim-ges-grid">
    <svg viewBox="-100 -100 200 200" className="sim-ges-dial" aria-label={t('调校齿盘', 'Adjustment dials')}
      onPointerDown={down} onPointerMove={move} onPointerUp={e => move(e, true)}
      onPointerCancel={cancel} onLostPointerCapture={cancel}>
      <defs>
        <linearGradient id={id+'rim'} x1="0%" x2="22%" y1="0%" y2="100%">
          <stop stopColor="#fffefa"/><stop offset=".48" stopColor="#f2f0eb"/><stop offset="1" stopColor="#aaa7a1"/>
        </linearGradient>
        <radialGradient id={id+'bolt'} cx=".37" cy=".27">
          <stop stopColor="#aaa9a5"/><stop offset="1" stopColor="#454641"/>
        </radialGradient>
        <radialGradient id={id+'polymer'}>
          <stop stopColor="#fff" stopOpacity=".22"/>
          <stop offset=".62" stopColor={ink} stopOpacity=".20"/>
          <stop offset=".8" stopColor="#fff" stopOpacity=".16"/>
          <stop offset=".96" stopColor={ink} stopOpacity=".13"/>
          <stop offset="1" stopColor="#fff" stopOpacity=".48"/>
        </radialGradient>
        <radialGradient id={id+'shade'}>
          <stop offset=".32" stopColor="#080602" stopOpacity=".2"/><stop offset=".64" stopColor="#fff" stopOpacity=".1"/>
          <stop offset=".97" stopColor="#382111" stopOpacity=".17"/>
        </radialGradient>
      </defs>
      {solar ? <>
        <SolarSeat id={id} natural={hw.edition === 'primary'} rotor={tension} screw={screw}/>
        <circle tabIndex={0} role="slider" aria-label={label('tension')} aria-valuemin={1}
          aria-valuemax={detents.tension} aria-valuenow={dials.value('tension')} fill="none" r={73}
          onKeyDown={e => keyDown(e, 'tension')}/>
      </> : <>
      {yufeng
        ? <path d="M0-99 95-31 59 80H-59L-95-31Z" fill="#623498" stroke="#492574" strokeWidth="2" strokeLinejoin="round"/>
        : <rect x="-98" y="-98" width="196" height="196"
          fill={(clearBeta || ms || star && hw?.edition === 'pioneer-black') && hw?.surface?.frame ? resin(hw.surface.frame) : 'url(#'+id+'rim)'} rx="56" />}
      <g transform={yufeng ? 'scale(.76)' : undefined}>
      {huang && [45,135,225,315].map(a => <g key={a} transform={'rotate('+a+')'}>
        <circle cy="-104" r="13" fill="#fcf6e4" stroke="#cfb997"/>
        <circle cy="-104" r="7.5" fill="#67472a"/>
      </g>)}
      <circle r="93" fill={huang ? '#b27822' : yufeng ? '#b62214' : square ? '#176277' : gh ? '#efadd4' : yj ? betaTint ?? (meta ? '#327694' : aero ? '#988372' : '#d99a7d') : scale ? '#f5f3ef' : '#a8a6a3'} stroke={ink} strokeOpacity=".33" />
      {ring(outer)}
      {both && ring(outer === 'travel' ? 'tension' : 'travel')}
      {star && [0,180].map(angle => <path key={angle} transform={'rotate('+angle+')'}
        d="M-8-97V-86L0-82 8-86V-97" stroke="#fff" strokeWidth="1.5" fill="#544f4b"/>)}
      {!hw?.design && !star && !ms && !yj && !tg && !wave && !huang && <circle r={both ? 32 : yufeng ? 50 : 59} fill={ges || gh || yufeng ? b : 'url(#'+id+'rim)'} stroke={ink} strokeWidth="1.5" />}
      <circle r="86" fill={'url(#'+id+'shade)'}/>
      {hw?.design ? <WorkshopBolt id={id}/> : ms || star ? null : huang ? <HuangLongKey/> : wave ? <WaveKey/> : tg ? <TgKey anniversary={anniversary}/> : yj ? <YjAxle id={id} tint={betaTint} aero={aero} meta={meta} screw={screw}/> : gh ? <>
        <circle r="23" fill="#f77c2f" stroke="#be491c"/>
        <circle r="21.4" fill="none" stroke="#ffcf87"/>
        <path d="M-7 0l3.5-6.06H3.5L7 0 3.5 6.06H-3.5Z" fill="#ba3f24" stroke="#de551d" strokeWidth="1.3" />
        <path d="M-23 0H-12 M12 0H23" stroke="#b43526" strokeWidth="4.3"/>
        <path d="M-23 0H-34 M23 0H34" stroke="#fff" strokeWidth="5"/>
        <path d="M-23 0H-34 M23 0H34" stroke="#30317e" strokeWidth="3"/>
      </> : ges ? <>
        <circle r="24" fill="none" stroke={ink} strokeWidth="1.25" strokeOpacity=".45"/>
        <g transform={pocket ? 'rotate(45)' : ''}>
          <circle r="10" fill={'url(#'+id+'bolt)'}/>
          <rect x="-7" y="-15" width="14" height="30" rx="3.2" fill={'url(#'+id+'bolt)'} stroke={ink} strokeWidth="1.3" />
          <path d="M-5 13V-13H5" stroke="#eee" strokeOpacity=".62" strokeWidth="1.25" fill="none"/>
        </g>
      </> : yufeng ? <>
        <circle r="44" fill={'url(#'+id+'rim)'} stroke="#c8b7ab" strokeWidth="2"/>
        <circle r="31" fill={'url(#'+id+'bolt)'} stroke="#9c8d87" strokeWidth="2.6"/>
        <circle r="28" fill="none" stroke="#e4dad4" strokeOpacity=".7" strokeWidth="1.5"/>
        <g ref={screw}><path d="M-17 0H17 M0-17V17" stroke="#262626" strokeWidth="7.5"/></g>
      </> : <>
        <circle r="19" fill="#282b2c" stroke="#d5d4ce" strokeWidth="2" />
        <circle r="15" fill={'url(#'+id+'bolt)'}/>
        <g ref={screw}><path d="M-9 0H9 M0 -9V9" stroke="#262626" strokeWidth="4.3"/></g>
      </>}
      </g>
      </>}
    </svg>
    <small>{hw?.design ? t('外圈调轴距，内圈调弹力。轻点进一档，也可双向拖动。', 'Outer ring for travel, inner ring for tension. Tap to advance or drag either way.')
      : solar ? t('逆时针转蓝环调高弹力，转中间的螺丝调轴距。', 'Turn the blue ring counterclockwise to increase tension. Turn the center screw to adjust travel.')
      : star ? t('逆时针调轴距，读圆孔。顺时针调弹力，读缺口。',
      'Turn counterclockwise for travel at the round window. Turn clockwise for tension at the notch.')
      : yj && screwRadius ? t('转外圈调弹力，转中央螺丝调轴距。', 'Turn the outer ring for tension and the center screw for travel.')
      : aero ? t('正上方读弹力，右上方读轴距', 'Read tension at the top and travel at the upper right')
      : ms ? label('travel') + ' ' + dials.value('travel') + t(' 档，蓝圈箭头指向弹力档位', '. Read tension at the arrow on the blue ring.')
      : yufeng ? t('顺时针调弹力，1 档最快，6 档最稳', 'Turn clockwise for tension. 1 is fastest, 6 most stable.')
      : huang ? t('黄环三角指向轴距档位，外圈弹力为 ', 'Read travel at the amber triangle. The outer ring sets tension to ') + dials.value('tension') + t(' 档', ' of 6')
      : gh ? t('横槽读轴距，内圈的 1 指向弹力档位', 'Read travel at the slot and tension at the inner 1') : both ? label(outer) + t('在外圈，', ' outside, ') + label(outer === 'travel' ? 'tension' : 'travel') + t('在内圈', ' inside') : label(outer)}</small>
  </div>;
}
