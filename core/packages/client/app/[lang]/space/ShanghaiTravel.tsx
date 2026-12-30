import { ArrowDown, Bike, Motorbike, ChevronDown, ChevronRight, Compass, CarFront, Drone, Footprints, House, Pause, Play, RotateCcw, ScanEye, Ship, Waves } from '@app-foundation/icons/lucide';
import type { CruiseView } from './space-shanghai-sailing';
import { useCallback, useEffect, useRef, useState, type RefCallback, type RefObject } from 'react';
import { GlassTabBar } from '@cuberoot/app-ui/appearance';
import { useMediaQuery } from '@/hooks/useIsMobile';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { district } from './space-shanghai-places';
import { Shortcut } from './SpaceChrome';
import { navigateChoices, searchViews, ShanghaiSearch } from './ShanghaiViews';
import { CompactSelect } from '@/components/CompactSelect';
import { tr } from '@/i18n/tr';
import type { ShanghaiView } from './space-shanghai';
import type { Navigation } from './space-scene';
import { isTourStart, walkTours, type TourStart } from './space-bund-trails';
import { bundPathGroups, bundPathTours, isBundPath } from './space-bund-paths';
import { buildingStarts } from './space-bund-walk';
import type { FlightAction, FlightPlan } from './space-bund-drone';
import { localStops, stops, type RideInfo, type RideAction } from './space-bund-journey';

export { travelModes, type TravelMode } from './space-travel-modes';

export function PerspectiveChoices({follow,select,expanded=false}:{
  follow:boolean; select:(follow:boolean)=>void; expanded?:boolean;
}) {
  const third=tr({zh:'跟随',en:'Follow'});
  const first=tr({zh:'第一人称（POV）',en:'First person'});
  const label=tr({zh:'视角',en:'Camera view'});
  // Moving focus off the canvas releases all movement keys. Pointer users
  // should be able to change perspective without lifting off the throttle.
  return <div className="space-perspective" aria-keyshortcuts="V"
    onPointerDownCapture={e=>{if (!expanded) e.preventDefault();}}>
    {expanded && <span>{label} <kbd>V</kbd></span>}
    <LiquidGlassChips<'follow'|'pov'> ariaLabel={label} value={follow?'follow':'pov'}
      items={[
        {value:'follow',label:third,title:tr({zh:'跟随视角，按 V 切换',en:'Follow view (V)'})},
        {value:'pov',label:expanded ? first : 'POV',title:tr({zh:'第一人称（POV），按 V 切换',en:'First person POV (V)'})},
      ]} onChange={key=>select(key==='follow')}/>
  </div>;
}

export function CruiseChoices({ view, select }: { view: CruiseView; select: (view: CruiseView) => void }) {
  const compact = useMediaQuery('(max-width: 480px), (max-height: 465px)');
  const options = [
    { value:'air', icon:<Drone/>, label:tr({zh:'航拍',en:'Aerial'}) },
    { value:'deck', icon:<Ship/>, label:tr({zh:'甲板',en:'Deck'}) },
    { value:'helm', icon:<Compass/>, label:tr({zh:'驾驶室',en:'Helm'}) },
    { value:'stern', icon:<Waves/>, label:tr({zh:'船尾',en:'Wake'}) },
  ] as const;
  const label = tr({zh:'巡游视角',en:'Cruise view'});
  return <nav className="space-travel-choices" aria-label={label}>
    {compact ? <LiquidGlassChips ariaLabel={label} value={view} onChange={select}
      items={options.map(({value,label})=>({value,label}))}/> :
      <GlassTabBar data-corner-shape="native" aria-label={label} items={[...options]} value={view}
        onValueChange={key=>{const item=options.find(item=>item.value===key); if (item) select(item.value);}}/>}
  </nav>;
}

export function TravelChoices({ mode, city, select, host, tour, walkHint }: {
  tour?: () => void; walkHint?: string;
  mode:Navigation; city:boolean; select:(mode:Navigation)=>void; host:RefObject<HTMLElement | null>;
}) {
  const compact = useMediaQuery('(max-width: 470px), (max-height: 465px)');
  const options = [
    {value:'orbit', icon:<Compass/>, label:tr({zh:'环绕',en:'Orbit'})},
    {value:'walk', icon:<Footprints/>, label:tr({zh:'步行',en:'Walk'})},
    ...(city ? [
      {value:'bike', icon:<Bike/>, label:tr({zh:'骑车',en:'Bike'})},
      {value:'motorcycle', icon:<Motorbike/>, label:tr({zh:'摩托车',en:'Moto'})},
      {value:'car', icon:<CarFront/>, label:tr({zh:'乘车',en:'Ride'})},
      {value:'ship', icon:<Ship/>, label:tr({zh:'轮船',en:'Ship'})},
    ] as const : []),
    {value:'drone', icon:<Drone/>, label:tr({zh:'无人机',en:'Drone'})},
    ...(tour ? [{value:'tour', icon:<Play/>, label:tr({zh:'导览',en:'Tour'})}] as const : []),
  ] as const;
  function choose(key: string) {
    const item = options.find(option => option.value === key);
    if (item?.value === 'tour') tour?.();
    else if (item) select(item.value);
  }
  const label=city ? tr({zh:'上海出行方式',en:'Explore Shanghai'}) : tr({zh:'镜头控制模式',en:'Camera controls'});
  // Clicking the selected mode emits no change event. Give pointer users
  // the camera back and keep native arrow navigation for Tab users.
  return <nav className="space-travel-choices" aria-label={label} onClickCapture={event=>{
    if (event.detail>0) host.current?.querySelector('canvas')?.focus({preventScroll:true});
  }}>
    {compact ? <LiquidGlassChips ariaLabel={label} value={mode} onChange={choose}
      items={options.map(({value,label})=>({value,label}))}/> :
      <GlassTabBar data-corner-shape="native" aria-label={label} value={mode} onValueChange={choose}
        items={options.map(item=>item.value==='walk' && walkHint
          ? {...item, label:<span title={walkHint}><span>{item.label}</span> <kbd aria-hidden="true">WASD</kbd></span>} : item)}/>}
  </nav>;
}

export const walkStarts = [
  'tankMeadow', 'tankPoppies', 'tankPortholes', 'tankGrasses', 'tankWater', 'tankSquare', 'tankMist', 'tankStands', 'tankStage', 'tankProject',
  'westBundRun','westBundSkywalk','westBundPromenade','westBundApronWalk','westBundDomeWalk','westBundDomeEntry',
  'westBundTheatreEntry','westBundGate1Entry','westBundGate2Entry','westBundGate3Entry','westBundGate4Entry','westBundDreamWalk','westBundWaves','westBundDockEntry',
  'westBundAICourt','westBundAIShade','westBundAILobby','westBundAIHotel','westBundLuminaDoor','westBundLuminaLink','westBundMediaSteps',
  'westBundMediaLobby','westBundMediaNobu','westBundMediaSpiral',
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
  ...bundPathTours.map(item=>item.key),
  ...buildingStarts,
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
    title={tr({zh:'在画面中按 M 开启鼠标环顾，再按 M 或 Esc 释放鼠标',en:'Press M in the scene to look around with the mouse. Press M again or Esc to release it.'})}>
    <ScanEye size={15}/><span aria-live="polite">{state==='on' ? tr({zh:'释放鼠标',en:'Release mouse'})
      : state==='denied' ? tr({zh:'请拖动环顾',en:'Drag to look around'})
      : tr({zh:'鼠标环顾',en:'Mouse look'})}</span><kbd>M</kbd>
  </button>;
}

export function WalkTours({current, select, disabled}: {
  current?:ShanghaiView|null; select:(key:TourStart)=>void; disabled:boolean;
}) {
  const [query,setQuery]=useState('');
  const list=useRef<HTMLDivElement>(null);
  const [area,setArea]=useState<'west'|'bund'>(current && district(current)==='west'?'west':'bund');
  const [expanded,setExpanded]=useState(()=>bundPathGroups.findIndex(group=>group.tours.some(t=>t.key===current)));
  const matches=searchViews(query)?.filter(isTourStart);
  function tourButton(item:typeof walkTours[number]) {
    const path=isBundPath(item.key);
    return <Shortcut key={item.key} disabled={disabled} label={tr(item)}
      icon={path ? <Play aria-hidden="true"/> :
        <img className="space-thumb" loading="lazy" alt="" width="64" height="44"
          src={'/assets/space/shanghai-v1/places/'+item.key+'.webp'}/>}
      hint={!path && <Play aria-hidden="true"/>} onClick={()=>select(item.key)}/>;
  }
  return <section className="space-group space-walks space-view-menu">
    <ShanghaiSearch query={query} hint={tr({zh:'搜索步行导览',en:'Search guided walks'})} list={list}
      change={setQuery} pick={!disabled && matches?.length ? ()=>select(matches[0]) : undefined}/>
    {!matches && <LiquidGlassChips<'west'|'bund'> value={area} onChange={next=>{
      setArea(next);
      list.current?.scrollTo(0,0);
    }}
      ariaLabel={tr({zh:'步行导览',en:'Guided walks'})} items={[
        {value:'west',label:tr({zh:'徐汇滨江',en:'Xuhui'})},
        {value:'bund',label:tr({zh:'外滩',en:'The Bund'})},
      ]}/>}
    <div className="space-view-choices" ref={list} onKeyDown={navigateChoices}>
      {matches ? matches.map(key=>tourButton(walkTours.find(t=>t.key===key)!)) : <>
        {area==='bund' && bundPathGroups.map(({title,tours},i)=>
          <section key={title.en} className="space-place-area">
            <button type="button" className="space-shortcut" aria-expanded={expanded===i}
              onClick={()=>setExpanded(expanded===i?-1:i)}>
              <Footprints aria-hidden="true"/><span>{tr(title)}</span><small>{tours.length}</small>
              {expanded===i ? <ChevronDown aria-hidden="true"/> : <ChevronRight aria-hidden="true"/>}
            </button>
            {expanded===i && tours.map(tourButton)}
          </section>)}
        {walkTours.filter(t=>district(t.key)===area && !isBundPath(t.key)).map(tourButton)}
      </>}
      {matches?.length===0 && <div className="space-view-empty" role="status">
        {tr({zh:'未找到匹配的导览',en:'No matching walks'})}
      </div>}
    </div>
  </section>;
}

export function RideControls({ride, speedRef, bike, motorcycle, action, dismount}: {
  speedRef: RefCallback<HTMLSpanElement>;
  ride: RideInfo; bike:boolean; motorcycle:boolean; action:(key:RideAction)=>void; dismount:()=>void;
}) {
  const {speed,stop,metres,auto,end,reverse,free}=ride;
  const remaining=metres>=1000 ? (metres/1000).toFixed(2)+' km' : metres+' m';
  const toggle = speed>0 || auto
    ? tr({zh:'停车',en:'Stop'})
    : free ? tr({zh:'定速前进',en:'Cruise ahead'}) : end ? tr({zh:'返程',en:'Return'}) : tr({zh:'继续导览',en:'Resume tour'});
  return <div className="space-flight-settings space-ride space-row">
    {free ? <span>{motorcycle ? tr({zh:'摩托车',en:'Motorcycle'}) : bike ? tr({zh:'自由骑行',en:'Free cycling'}) : tr({zh:'自由驾驶',en:'Free driving'})}</span> :
    <CompactSelect variant="plain" value={stop} label={tr(stops[stop])} showArrow
      ariaLabel={tr({zh:'途经地点',en:'Route stops'})} valueText={tr(stops[stop])}
      items={localStops(stop).map(value=>({value,label:tr(stops[value])}))}
      onChange={action} />}
    <span className="space-trip-meter" ref={speedRef}/>
    {motorcycle && ride.motor && <span className="space-trip-meter">
      {ride.motor.gear === 0 ? 'N' : tr({zh:ride.motor.gear+' 挡',en:'Gear '+ride.motor.gear})} {ride.motor.rpm} rpm
    </span>}
    <span className="space-trip-distance">{free ? tr({zh:'已行驶',en:'Travelled'}) :
      tr(reverse ? {zh:'往北',en:'North'} : {zh:'往南',en:'South'})} {remaining}</span>
    <button className="space-control" onClick={()=>action(free?'tour':'free')}>
      {free ? tr({zh:'前往沿江导览路线',en:'Join riverside tour'}) : tr({zh:'自己控制方向',en:'Steer freely'})}
    </button>
    <button className="space-control space-auto" onClick={()=>action(speed>0||auto?'pause':'auto')}>
      {speed>0||auto ? <Pause size={14}/> : <Play size={14}/>}{toggle}
    </button>
    <button className="space-control" onClick={()=>action('turn')}><RotateCcw size={14}/>{tr({zh:'掉头',en:'Turn around'})}</button>
    <button className="space-control" onClick={()=>action('centre')}>{tr({zh:'看前方',en:'Face forward'})}</button>
    {!bike && !motorcycle && <button className="space-control" aria-keyshortcuts="V" onClick={()=>action('camera')}>
      {ride.chase ? tr({zh:'切回座舱',en:'Cabin view'}) : tr({zh:'跟车视角',en:'Chase view'})} <kbd>V</kbd>
    </button>}
    <button className="space-control" aria-keyshortcuts="R" onClick={()=>action('recover')}>{tr({zh:'回到路面',en:'Return to road'})} <kbd>R</kbd></button>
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
      {circling ? <Pause size={14}/> : <RotateCcw size={14}/>}{circling ? tr({zh:'悬停',en:'Hover'}) : tr({zh:'环绕航拍',en:'Orbit landmark'})}
    </button>}
    <button className="space-control" aria-keyshortcuts="B" onClick={()=>action('down')}><ArrowDown size={14}/>{tr({zh:'俯瞰',en:'Look down'})} <kbd>B</kbd></button>
    <button className="space-control" aria-keyshortcuts="C" onClick={()=>action('horizon')}><ScanEye size={14}/>{tr({zh:'平视',en:'Level'})} <kbd>C</kbd></button>
    <button className="space-control" onClick={()=>action('home')}><House size={14}/>{tr({zh:'返航',en:'Return to launch'})}</button>
  </div>;
}

export function RideHelp({bike, motorcycle}:{bike:boolean; motorcycle:boolean}) {
  return <>
    {bike ? tr({zh:'W 蹬车。',en:'W pedals. '}) : motorcycle
      ? tr({zh:'W 加油，车身随速度压弯。',en:'W opens the throttle. The bike leans as you turn. '})
      : tr({zh:'按住 W 或屏幕上的前进按钮加速。V 切换座舱和跟车视角。',en:'Hold W or the on-screen forward button to accelerate. V switches between cabin and chase views. '})}
    {(bike || motorcycle) && tr({zh:'V 切换跟随和第一人称（POV）视角。',en:'V switches between follow and first person (POV). '})}
    {tr({
      zh:'A 和 D 转向。松开 W，按住 S 或屏幕上的后退按钮刹车，停稳后继续按住可倒车。同时按住 W 和 S 只会制动。方向键或拖动画面环顾，C 看前方，T 掉头。仍受阻时可转向挪车，或按 R 回到路面。按住空格制动。F 切换定速，导览时可暂停或继续。按 WASD 接管导览。在空旷处停稳后按 E 下车。Esc 退出。',
      en:'A and D steer. Release W and hold S or the on-screen reverse button to brake. Keep holding after stopping to reverse. Holding W and S together applies the brakes. Use the arrow keys or drag to look around. C faces forward and T turns around. If stuck, steer as you move or press R to return to the road. Hold Space to brake. F toggles cruise control or pauses and resumes a tour. Use WASD to take over a tour. Stop in a clear spot, then press E to get off. Esc exits.',
    })}
    <br/>
    {tr({zh:'手柄按住 RT 加速。松开 RT，按住 LT 刹车，停稳后继续按住可倒车。两个扳机同时按住只会制动。A 切换定速或导览，B 停车，X 下车。',en:'On a controller, hold RT to accelerate. Release RT and hold LT to brake. Keep holding after stopping to reverse. Holding both triggers applies the brakes. A toggles cruise or the tour, B stops and X lets you get off. '})}
    {tr({zh:'Y 切换视角。',en:'Y switches views.'})}
  </>;
}
