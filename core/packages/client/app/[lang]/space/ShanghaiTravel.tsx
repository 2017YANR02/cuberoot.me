import { ArrowDown, Bike, CarFront, Drone, Footprints, House, Pause, Play, RotateCcw, ScanEye } from '@app-foundation/icons/lucide';
import { useCallback, useEffect, useState, type RefObject } from 'react';
import { CompactSelect } from '@/components/CompactSelect';
import { tr } from '@/i18n/tr';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import type { Navigation } from './space-scene';
import { walkTours, type TourStart } from './space-bund-trails';
import type { FlightAction, FlightPlan } from './space-bund-drone';
import { stops, type RideInfo, type RideAction, type RoadStop } from './space-bund-journey';

export const travelModes = ['walk','bike','car','drone'] as const;
export type TravelMode = typeof travelModes[number];

export function TravelChoices({mode, disabled, select}: {
  mode:Navigation; disabled:boolean; select:(mode:Navigation)=>void;
}) {
  const options = [
    {key:'walk', icon:Footprints, label:tr({zh:'第一人称',en:'Walk'})},
    {key:'bike', icon:Bike, label:tr({zh:'骑车',en:'Bike'})},
    {key:'car', icon:CarFront, label:tr({zh:'乘车',en:'Passenger'})},
    {key:'drone', icon:Drone, label:tr({zh:'无人机',en:'Drone'})},
  ] as const;
  return <div className="space-travel-choices" role="group" aria-label={tr({zh:'上海出行方式',en:'Explore Shanghai'})}>
    {options.map(({key,icon:Icon,label})=><button className="space-control" type="button" key={key}
      data-travel={key} disabled={disabled} aria-pressed={mode===key} onClick={()=>select(key===mode?'orbit':key)}>
      <Icon size={16}/>{label}
    </button>)}
  </div>;
}

const entrances = [
  'regentDoor', 'regentLobby', 'regentStair', 'regentLounge', 'regentLanding', 'regentBreakfast',
  'regentBallroom', 'regentTerrace', 'regentCafe', 'regentBar',
  'regentRoom', 'regentBath', 'regentVanity', 'regentView', 'regentRose',
  'regentSuite', 'regentPiano', 'regentPrivateDining', 'regentMaster', 'regentSpa', 'regentTwin', 'regentSteam',
  'suzhouQuay', 'quaySteps', 'quayGarden', 'quayCorner', 'quayEast',
  'redHallSteps', 'redHallCourt', 'redHallDoor', 'redHallArcade', 'redHallGrey',
  'receptionSteps', 'receptionGarden', 'receptionEntry', 'receptionLobby', 'receptionScreen',
  'creekBridge', 'creekMouth', 'creekPark', 'creekWalk', 'creekGarden', 'creekFlowers', 'creekBench', 'creekWest',
  'unionGate', 'unionHall', 'astorGate',
  'astorLobby', 'astorBook', 'astorGallery', 'astorSteps', 'astorPeacock', 'astorBalcony', 'astorJacket', 'astorPhone', 'astorGong', 'astorReverse',
  'broadwayHall', 'broadwayTea', 'waibaiduWalk', 'heroesGate', 'heroesWell',
] as const satisfies readonly ShanghaiView[];

// Only mounted for immersive travel. Losing focus or leaving that mode must
// return the cursor, including when the browser denies a second lock request.
export function MouseLookButton({host}: {host:RefObject<HTMLElement | null>}) {
  const [state, setState] = useState<'off' | 'on' | 'denied'>('off');
  const canvas = host.current?.querySelector('canvas');
  const toggle = useCallback(() => {
    if (!canvas?.requestPointerLock) return;
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock();
      return;
    }
    canvas.focus({preventScroll:true});
    try {
      canvas.requestPointerLock()?.catch(() => setState('denied'));
    } catch { setState('denied'); }
  }, [canvas]);
  useEffect(() => {
    if (!canvas?.requestPointerLock) return;
    const events = new AbortController();
    const options = {signal:events.signal};
    const release = () => {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
    document.addEventListener('pointerlockchange', () => {
      setState(document.pointerLockElement === canvas ? 'on' : 'off');
    }, options);
    document.addEventListener('pointerlockerror', () => setState('denied'), options);
    window.addEventListener('blur', release, options);
    canvas.addEventListener('keydown', e => {
      if (e.code !== 'KeyM' || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      toggle();
    }, options);
    return () => { events.abort(); release(); };
  }, [canvas,toggle]);
  if (!canvas?.requestPointerLock) return null;
  return <button className="space-control space-mouselook" type="button" aria-pressed={state==='on'}
    aria-keyshortcuts="M" onClick={toggle}
    title={tr({zh:'移动鼠标转向，按 M 或 Esc 释放鼠标',en:'Move the mouse to look around. Press M or Esc to release it.'})}>
    <ScanEye size={15}/><span aria-live="polite">{state==='on' ? tr({zh:'释放鼠标',en:'Release mouse'})
      : state==='denied' ? tr({zh:'请拖动环顾',en:'Drag to look around'})
      : tr({zh:'鼠标环顾',en:'Mouse look'})}</span><kbd>M</kbd>
  </button>;
}

export function WalkTours({select, disabled}: {select:(key:TourStart)=>void; disabled:boolean}) {
  const label=tr({zh:'步行导览',en:'Guided walks'});
  return <CompactSelect showArrow label={<span className="space-weather-label"><Footprints size={15}/>{label}</span>}
    ariaLabel={label} disabled={disabled} onChange={select}
    items={walkTours.map(item=>({value:item.key,label:tr(item)}))}/>;
}

export function WalkEntrances({move, visiting, takeOver}: {move:(view:ShanghaiView)=>void; visiting:boolean; takeOver:()=>void}) {
  const label=tr({zh:'步行起点',en:'Start walking at'});
  return <div className="space-flight-settings space-row">
    {visiting && <button className="space-control" type="button" onClick={takeOver} aria-keyshortcuts="Space">
      <Footprints size={15}/>{tr({zh:'自己走',en:'Walk freely'})}
    </button>}
    <CompactSelect variant="plain" showArrow label={<span className="space-weather-label"><Footprints size={16}/>{label}</span>}
      ariaLabel={label} onChange={move} items={entrances.map(value=>({value,label:tr(SHANGHAI_VIEWS[value])}))}/>
  </div>;
}

export function RideControls({ride, bike, action, dismount}: {
  ride: RideInfo; bike:boolean; action:(key:RideAction)=>void; dismount:()=>void;
}) {
  const {speed,stop,metres,auto,end,reverse}=ride;
  const remaining=metres>=1000 ? (metres/1000).toFixed(2)+' km' : metres+' m';
  const toggle = speed>0 || auto
    ? tr({zh:'停车',en:'Stop'})
    : end ? tr({zh:'返程',en:'Return'}) : bike ? tr({zh:'自动骑行',en:'Auto ride'}) : tr({zh:'出发',en:'Go'});
  return <div className="space-flight-settings space-ride space-row">
    <CompactSelect variant="plain" value={stop} label={tr(stops[stop])} showArrow
      ariaLabel={tr({zh:'途经地点',en:'Route stops'})} valueText={tr(stops[stop])}
      items={(Object.keys(stops) as RoadStop[]).map(value=>({value,label:tr(stops[value])}))}
      onChange={action} />
    <span className="space-trip-meter">{speed} km/h</span>
    <span className="space-trip-distance">{tr(reverse ? {zh:'往北',en:'North'} : {zh:'往南',en:'South'})} {remaining}</span>
    <button className="space-control space-auto" onClick={()=>action(speed>0||auto?'pause':'auto')}>
      {speed>0||auto ? <Pause size={14}/> : <Play size={14}/>}{toggle}
    </button>
    <button className="space-control" onClick={()=>action('turn')}><RotateCcw size={14}/>{tr({zh:'掉头',en:'Turn around'})}</button>
    <button className="space-control" onClick={()=>action('centre')}>{tr({zh:'看前方',en:'Face forward'})}</button>
    <button className="space-control" onClick={dismount}>{tr({zh:'下车',en:'Get off'})}</button>
  </div>;
}

export function FlightControls({city, plan, action}: {
  city:boolean; plan:FlightPlan; action:(key:FlightAction)=>void;
}) {
  const circling=plan==='circle', cruising=plan==='flyby';
  return <div className="space-flight-actions space-row">
    {city && <button className="space-control" aria-pressed={cruising} onClick={()=>action('flyby')}>
      {cruising ? <Pause size={14}/> : <Play size={14}/>}
      {cruising ? tr({zh:'悬停',en:'Hover'}) : plan==='paused' ? tr({zh:'继续航拍',en:'Resume flyby'}) : tr({zh:'低空航拍',en:'Low flyby'})}
    </button>}
    {city && <button className="space-control" aria-pressed={circling} onClick={()=>action('circle')}>
      {circling ? <Pause size={14}/> : <RotateCcw size={14}/>}{circling ? tr({zh:'悬停',en:'Hover'}) : tr({zh:'环飞北岸',en:'Circle the Bund'})}
    </button>}
    <button className="space-control" onClick={()=>action('down')}><ArrowDown size={14}/>{tr({zh:'俯瞰',en:'Look down'})}</button>
    <button className="space-control" onClick={()=>action('horizon')}><ScanEye size={14}/>{tr({zh:'平视',en:'Level'})}</button>
    <button className="space-control" onClick={()=>action('home')}><House size={14}/>{tr({zh:'返航',en:'Return to launch'})}</button>
  </div>;
}

export function RideHelp({bike}:{bike:boolean}) {
  return <>{bike
    ? tr({zh:'W 蹬车，S 刹车，A 和 D 在车道内左右移动。空格切换自动骑行，拖动或用方向键环顾，C 看前方，T 掉头，E 下车，Esc 退出。',en:'W pedals, S brakes, A and D steer in the lane. Space toggles auto ride. Drag or use the arrow keys to look. C faces forward, T turns around, E dismounts and Esc exits.'})
    : tr({zh:'坐在前排随车游览。拖动或用方向键看窗外，C 看前方。空格停车或出发，W 加速，S 刹车，T 掉头，E 下车，Esc 退出。',en:'Ride in the front passenger seat. Drag or use the arrow keys to look, C to face forward. Space stops or resumes, W speeds up, S brakes, T turns around, E gets out and Esc exits.'})}</>;
}
