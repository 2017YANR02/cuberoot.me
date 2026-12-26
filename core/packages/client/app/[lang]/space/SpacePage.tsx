'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import BackHome from '@/components/BackHome';
import MoreToggle from '@/components/MoreToggle';
import { useQueryState, parseAsStringEnum } from 'nuqs';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpFromLine, Bike, Camera, CarFront, CloudSun, Copy, Crosshair, Drone, Eye, EyeOff, Footprints, Maximize, Maximize2, Minimize2, Move, Plus, Redo2, RotateCcw, RotateCw, Trash2, Undo2 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { CompactSelect } from '@/components/CompactSelect';
import { ClearButton } from '@/components/ClearButton';
import NumberCommitInput from '@/components/NumberCommitInput';
import { Tooltip } from '@/components/Tooltip';
import { persistItem } from '@/lib/safe-storage';
import { tr, useLang } from '@/i18n/tr';
import { DRONE_MAX_HEIGHT, DRONE_MIN_SPEED, DRONE_MAX_SPEED, DRONE_DEFAULT_SPEED, DRONE_SPEEDS, SpaceScene, type Mode, type Navigation, type View } from './space-scene';
import { BRIDGE_LIGHTS, type BridgeLight, DEFAULT_BRIDGE_LIGHT, commitLayout, DESTINATIONS, ENVIRONMENTS, type Environment, INITIAL_LAYOUT, isPuzzleKind, layoutTime, validSceneTime, MAX_OBJECTS, MAX_OBJECT_MOVES, MAX_LAYOUT_BYTES, movePosition, parseLayout, PUZZLES, RIVER_COLORS, type RiverColor, ROOMS, SPACE_KEY, travelHistory, WEATHER, type Weather, type Destination, type History, type PuzzleKind, type RoomStyle, type SpaceObject } from './space-state';
import './space.css';
import { turnButtons } from './space-turn';
import { saveSpaceFile } from './space-photo';
import { jackets, loadOutfit, OUTFIT_KEY, type Outfit } from './space-bund-outfit';
import type { FlightPlan } from './space-bund-drone';
import { isTourStart, type TourStart } from './space-bund-trails';
import { FlightControls, MouseLookButton, RideControls, RideHelp, TravelChoices, WalkEntrances, WalkTours, travelModes, type TravelMode } from './ShanghaiTravel';
import type { RideInfo } from './space-bund-journey';
import { ShanghaiPoster } from './ShanghaiLoading';
import ShanghaiViews, { BundTour } from './ShanghaiViews';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import CREDITS from '../credits/credits_data.json';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import type { SpaceAssetProgress } from './space-blender';

const SPACE_CREDITS = CREDITS.filter(credit => 'space' in credit && credit.space);

// Altitude and road distance change while moving. Only a locale change
// should rebuild the hundreds of attribution links below the viewport.
const SpaceSources = memo(function SpaceSources() {
  const lang = useLang();
  return <details className="space-sources" open>
    <MoreToggle as="summary">{tr({ zh: '本页来源与建模说明', en: 'Sources and modeling notes' }, lang)}</MoreToggle>
    <ul>
      {SPACE_CREDITS.map(credit => <li key={credit.url}>
        <a href={credit.url} target="_blank" rel="noopener noreferrer">{credit.name}</a>
        <span>{tr(credit, lang)}</span>
      </li>)}
    </ul>
    <AppLink href="/credits" prefetch={false}>{tr({ zh: '查看全站致谢', en: 'All site credits' }, lang)}</AppLink>
  </details>;
});

const SHANGHAI_TIMES = [
  { time: '06:25', zh: '清晨', en: 'Dawn' },
  { time: '10:45', zh: '白天', en: 'Day' },
  { time: '17:45', zh: '黄昏', en: 'Dusk' },
  { time: '19:25', zh: '夜景', en: 'Night' },
] as const;
const DIRECTION_BUTTONS = [
  { move: 'forward', look: 'look-up', key: 'W', arrow: '↑', icon: ArrowUp, label: { zh: '向前', en: 'Move forward' }, lookLabel: { zh: '镜头上仰', en: 'Tilt camera up' } },
  { move: 'left', look: 'look-left', key: 'A', arrow: '←', icon: ArrowLeft, label: { zh: '向左', en: 'Move left' }, lookLabel: { zh: '镜头左转', en: 'Turn camera left' } },
  { move: 'back', look: 'look-down', key: 'S', arrow: '↓', icon: ArrowDown, label: { zh: '向后', en: 'Move backward' }, lookLabel: { zh: '镜头下俯', en: 'Tilt camera down' } },
  { move: 'right', look: 'look-right', key: 'D', arrow: '→', icon: ArrowRight, label: { zh: '向右', en: 'Move right' }, lookLabel: { zh: '镜头右转', en: 'Turn camera right' } },
];

type TravelStart = TravelMode | 'flyby' | 'visit';
const travelViews = parseAsStringEnum<TravelStart>([...travelModes,'flyby','visit']);
const cityViews = parseAsStringEnum(Object.keys(SHANGHAI_VIEWS) as ShanghaiView[]);

// A local review link opens a city camera without replacing the saved room
// or objects. The environment selector still controls the stored layout.
export function LinkedSpacePage() {
  const [camera, setCamera] = useQueryState('shanghai', cityViews);
  const [motion, setMotion] = useQueryState('travel', travelViews);
  return <SpacePage camera={camera} motion={motion} selectCamera={(key, mode) => {
    void setCamera(key);
    void setMotion(mode ?? null);
  }} />;
}

type SpacePageProps = {
  camera?: ShanghaiView | null; motion?: TravelStart | null;
  selectCamera?: (key: ShanghaiView | null, mode?:TravelStart) => void;
};
export default function SpacePage({ camera, motion, selectCamera }: SpacePageProps = {}) {
  const host = useRef<HTMLDivElement>(null);
  const landing = useRef(camera);
  const firstView = useRef(true);
  useEffect(() => { landing.current = camera; }, [camera]);
  const settings = useRef<HTMLDetailsElement>(null);
  const scene = useRef<SpaceScene | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const pending = useRef<PuzzleKind | null>(null);
  const [history, setHistory] = useState<History>({ past: [], current: INITIAL_LAYOUT, future: [] });
  const [selected, setSelected] = useState<string | null>(null);
  const [kind, setKind] = useState<PuzzleKind>('333');
  const [placing, setPlacing] = useState(false);
  const [mode, setMode] = useState<Mode>('translate');
  const [snap, setSnap] = useState(false);
  const [inverse, setInverse] = useState(false);
  const [turnBlocked, setTurnBlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [navigation, setNavigation] = useState<Navigation>('orbit');
  const [outfit, setOutfit] = useState(loadOutfit);
  const [altitude, setAltitude] = useState(0);
  const [visiting, setVisiting] = useState(false);
  const [hiddenControls, setHiddenControls] = useState(false);
  const [photo, setPhoto] = useState<'saving'|'ready'|'error'|null>(null);
  const [ride, setRide] = useState<RideInfo | null>(null);
  const [flightPlan, setFlightPlan] = useState<FlightPlan>(null);
  const [immersive, setImmersive] = useState(false);
  const [customSpeed, setDroneSpeed] = useState<number | null>(null);
  const navigating = navigation !== 'orbit';
  const [zoom, setZoom] = useState(50);
  const [walkState, setWalkState] = useState<'loading' | 'error' | null>(null);
  const [cityState, setCityState] = useState<'loading' | 'ready' | 'error' | null>(null);
  const [roomState, setRoomState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [assetProgress, setAssetProgress] = useState<{ room: SpaceAssetProgress | null; city: SpaceAssetProgress | null }>({ room: null, city: null });
  const [cruising, setCruising] = useState(false);
  const [storage, setStorage] = useState<'saved' | 'blocked' | 'failed'>('saved');
  const [message, setMessage] = useState<'import' | 'size' | 'time' | 'limit' | 'weather' | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const objects = history.current.objects;
  const room = history.current.room ?? 'minimal';
  const previewCity = !!camera && history.current.environment !== 'shanghai';
  const displayLayout = useMemo(() => previewCity ? { ...history.current, environment: 'shanghai' as const }
    : history.current, [previewCity, history.current]);
  const environment = displayLayout.environment ?? 'original';
  const weather = history.current.weather ?? 'sunny';
  const droneSpeed = customSpeed ?? (environment === 'shanghai' ? 10 : DRONE_DEFAULT_SPEED);
  const bridgeLight = history.current.bridgeLight ?? DEFAULT_BRIDGE_LIGHT;
  const riverColor = history.current.riverColor ?? 'huangpu';
  const active = objects.find(o => o.id === selected);
  const assetError = roomState === 'error' || (environment === 'shanghai' && cityState === 'error');
  const sceneReady = ready && roomState === 'ready' && (environment !== 'shanghai' || cityState === 'ready') && !unavailable;
  const turnLimitReached = (active?.moves?.length ?? 0) >= MAX_OBJECT_MOVES;
  const pendingCity = environment === 'shanghai' && cityState !== 'ready';
  const downloadingCity = pendingCity && assetProgress.city?.phase === 'download';
  const downloading = downloadingCity ? assetProgress.city : roomState !== 'ready' && assetProgress.room?.phase === 'download' ? assetProgress.room : null;
  const preparing = !downloading && (pendingCity && assetProgress.city?.phase === 'prepare' || roomState !== 'ready' && assetProgress.room?.phase === 'prepare');
  const localModel = typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const downloadLabel = downloadingCity
    ? tr(localModel ? { zh: '正在加载本地城市模型', en: 'Loading local city model' } : { zh: '正在下载城市模型', en: 'Downloading city model' })
    : tr(localModel ? { zh: '正在加载本地房间模型', en: 'Loading local room model' } : { zh: '正在下载房间模型', en: 'Downloading room model' });

  function changeDroneSpeed(speed: number) {
    setDroneSpeed(speed);
    scene.current?.setDroneSpeed(speed);
  }

  function change(object: SpaceObject) {
    setHistory(h => commitLayout(h, { ...h.current, objects: h.current.objects.map(o => o.id === object.id ? object : o) }));
  }
  function cancel() {
    scene.current?.setNavigation('orbit');
    scene.current?.cancel();
    pending.current = null;
    setPlacing(false);
  }
  function navigate(next: Navigation) {
    if (next !== 'orbit') { pending.current = null; setPlacing(false); setSelected(null); }
    scene.current?.setDroneSpeed(droneSpeed);
    scene.current?.setNavigation(next);
  }
  function walkAt(key:ShanghaiView, guide=false) {
    const start=guide ? 'visit' : 'walk';
    if (selectCamera && (camera !== key || motion !== start)) {
      cancel();
      selectCamera(key, start);
    } else {
      goToView(key);
      navigate('walk');
      if (guide) scene.current?.startVisit();
    }
  }
  function guidedWalk(key:TourStart) {
    const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    walkAt(still && key==='regentDoor' ? 'regentLobby' : key,!still);
  }
  function enterRegent() { guidedWalk('regentDoor'); }
  function toggleImmersive() {
    if (!sceneReady) return;
    setHiddenControls(false);
    setImmersive(current=>!current);
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
  }
  function dress(next: Outfit) {
    setOutfit(next);
    persistItem(OUTFIT_KEY, JSON.stringify(next));
  }
  function setSceneTime(timeOfDay: string) {
    if (validSceneTime(timeOfDay)) setHistory(h => commitLayout(h, { ...h.current, timeOfDay }));
  }
  function closeImmersiveSettings() {
    if (immersive && settings.current?.open) {
      settings.current.open = false;
      host.current?.querySelector('canvas')?.focus({ preventScroll: true });
    }
  }
  function toggleControls() {
    closeImmersiveSettings();
    setHiddenControls(current=>!current);
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
  }
  async function capturePhoto() {
    if (photo==='saving' || !sceneReady || !scene.current || environment!=='shanghai') return;
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
    setPhoto('saving');
    try {
      const image = await scene.current.captureCity();
      saveSpaceFile(image, 'shanghai-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png');
      setPhoto('ready');
    } catch { setPhoto('error'); }
  }
  useEffect(()=>{
    if (!photo || photo==='saving') return;
    const timer=window.setTimeout(()=>setPhoto(null),1800);
    return ()=>window.clearTimeout(timer);
  },[photo]);
  function remove() {
    if (!active) return;
    setHistory(h => commitLayout(h, { ...h.current, objects: h.current.objects.filter(o => o.id !== active.id) }));
    setSelected(null);
  }
  function duplicate() {
    if (!active) return;
    if (objects.length >= MAX_OBJECTS) { setMessage('limit'); return; }
    const copy = { ...active, id: crypto.randomUUID(), position: movePosition([active.position[0] + 2, active.position[1] + 1], snap) };
    setHistory(h => commitLayout(h, { ...h.current, objects: [...h.current.objects, copy] }));
    setSelected(copy.id);
  }
  function travel(direction: 'undo' | 'redo') {
    cancel();
    setHistory(h => travelHistory(h, direction));
  }
  function goToView(view: View) {
    cancel();
    scene.current?.view(view);
  }
  function chooseCityCamera(key: ShanghaiView) {
    if (!selectCamera || key === camera) goToView(key);
    else { cancel(); selectCamera(key); }
  }
  function retryAssets() {
    pending.current = null;
    setPlacing(false);
    scene.current?.retryAssets(displayLayout);
  }
  function exportLayout() {
    saveSpaceFile(new Blob([JSON.stringify(history.current, null, 2)], { type: 'application/json' }), 'cuberoot-space.json');
  }
  async function importLayout(upload: File | undefined) {
    if (!upload) return;
    try {
      if (upload.size > MAX_LAYOUT_BYTES) throw new Error('size');
      const next = parseLayout(await upload.text());
      if (camera) selectCamera?.(null);
      cancel();
      setHistory(h => commitLayout(h, next));
      setSelected(null);
      setMessage(null);
    } catch (error) { setMessage(error instanceof Error && error.message === 'timeOfDay' ? 'time' : error instanceof Error && error.message === 'size' ? 'size' : 'import'); }
    if (file.current) file.current.value = '';
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SPACE_KEY);
      if (saved) setHistory({ past: [], current: parseLayout(saved), future: [] });
    } catch { setStorage('blocked'); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || storage === 'blocked') return;
    setStorage(persistItem(SPACE_KEY, JSON.stringify(history.current)) ? 'saved' : 'failed');
  }, [history.current, ready, storage]);
  useEffect(() => {
    if (!ready || !host.current) return;
    let world: SpaceScene;
    try {
      world = new SpaceScene(host.current, {
        select: setSelected,
        change,
        place: (position, level, scale) => {
          const puzzle = pending.current;
          if (!puzzle) return;
          const object: SpaceObject = { id: crypto.randomUUID(), kind: puzzle, position, level, rotation: [0, 0, 0], scale };
          setHistory(h => h.current.objects.length >= MAX_OBJECTS ? h : commitLayout(h, { ...h.current, objects: [...h.current.objects, object] }));
          setSelected(object.id);
          pending.current = null;
          setPlacing(false);
        },
        unavailable: () => setUnavailable(true),
        navigation: setNavigation,
        ride: setRide,
        visiting: setVisiting,
        flightPlan: setFlightPlan,
        altitude: setAltitude,
        weatherError: () => setMessage('weather'),
        walkState: setWalkState,
        landing: () => landing.current,
        cityState: setCityState,
        roomState: setRoomState,
        assetProgress: (asset, progress) => setAssetProgress(current => ({ ...current, [asset]: progress })),
        cruising: setCruising,
        zoom: setZoom,
      });
      scene.current = world;
    } catch { setUnavailable(true); return; }
    return () => { scene.current = null; world.dispose(); };
  }, [ready]);
  useEffect(() => {
    scene.current?.sync(displayLayout, active?.id ?? null, mode, snap, placing);
  }, [displayLayout, active?.id, mode, snap, placing, ready]);
  useEffect(() => { scene.current?.setDroneSpeed(droneSpeed); }, [droneSpeed, ready]);
  useEffect(() => { scene.current?.dress(outfit); }, [outfit, ready]);
  useEffect(() => {
    if (!sceneReady) { firstView.current = true; return; }
    const instant=firstView.current;
    firstView.current=false;
    if (!camera) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = motion==='visit' && !isTourStart(camera) ? 'regentDoor' : camera;
    scene.current?.view(still && motion==='visit' && start==='regentDoor' ? 'regentLobby' : start, instant);
    if (motion==='flyby') {
      scene.current?.setNavigation('drone');
      if (!still) scene.current?.flightAction('flyby');
    } else if (motion==='visit') {
      scene.current?.setNavigation('walk');
      if (!still) scene.current?.startVisit();
    } else if (motion) scene.current?.setNavigation(motion);
  }, [camera, motion, sceneReady]);
  useEffect(() => { if (!sceneReady || environment !== 'shanghai') setImmersive(false); }, [environment, sceneReady]);
  useEffect(() => { setTurnBlocked(false); }, [active?.id, mode]);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || !(event.target instanceof HTMLElement)) return;
      const element = event.target;
      if (!host.current?.closest('.cube-space')?.contains(element)) return;
      if (element.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"], [role="menu"], [role="listbox"]')) return;
      if (event.key === 'Escape') {
        if (document.pointerLockElement && document.pointerLockElement === host.current?.querySelector('canvas')) {
          document.exitPointerLock(); return;
        }
        if (immersive && settings.current?.open) closeImmersiveSettings();
        else if (immersive && hiddenControls) toggleControls();
        else if (immersive) toggleImmersive();
        else cancel();
        return;
      }
      if (!event.metaKey && !event.ctrlKey && !event.altKey && environment==='shanghai' && !event.repeat) {
        if (event.code==='KeyI') { toggleImmersive(); return; }
        if (event.code==='KeyU' && immersive) { toggleControls(); return; }
        if (event.code==='KeyP') { void capturePhoto(); return; }
      }
      if (event.altKey) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault(); travel(event.shiftKey ? 'redo' : 'undo');
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault(); travel('redo');
      } else if (!event.ctrlKey && !event.metaKey && element === host.current?.querySelector('canvas')) {
        if (scene.current?.navigating) return;
        if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove(); }
        if (event.key.toLowerCase() === 'f') scene.current?.focus();
        if (active && !scene.current?.navigating && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
          event.preventDefault();
          const step = event.shiftKey ? 1 : 0.5;
          change({ ...active, position: movePosition([active.position[0] + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0), active.position[1] + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0)], snap) });
        }
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const navigationModes = [
    { value: 'orbit' as const, label: tr({ zh: '环绕', en: 'Orbit' }), icon: Move },
    { value: 'walk' as const, label: tr({ zh: '漫游', en: 'Walk' }), icon: Footprints },
    ...(environment === 'shanghai' ? [
      { value: 'bike' as const, label: tr({ zh: '骑车', en: 'Bike' }), icon: Bike },
      { value: 'car' as const, label: tr({ zh: '乘车', en: 'Passenger' }), icon: CarFront },
    ] : []),
    { value: 'drone' as const, label: tr({ zh: '无人机', en: 'Drone' }), icon: Drone },
  ];
  const navigationMode = navigationModes.find(item => item.value === navigation) ?? navigationModes[0];
  const NavigationIcon = navigationMode.icon;
  const views: { value: View; label: string }[] = [
    { value: 'home', label: tr({ zh: '全景', en: 'Overview' }) },
    { value: 'interior', label: tr({ zh: '室内', en: 'Interior' }) },
    { value: 'exterior', label: tr({ zh: '建筑外观', en: 'Exterior' }) },
    { value: 'front', label: tr({ zh: '正面', en: 'Front' }) },
    { value: 'side', label: tr({ zh: '侧面', en: 'Side' }) },
    { value: 'top', label: tr({ zh: '俯视', en: 'Top' }) },
  ];
  const name = active ? tr(PUZZLES[active.kind]) : '';
  const destinations = room === 'company'
    ? [
      { value: 'interior' as const, label: tr({ zh: '办公室 406', en: 'Office 406' }) },
      { value: 'study' as const, label: tr({ zh: '公共休息区', en: 'Shared lounge' }) },
      { value: 'courtyard' as const, label: tr({ zh: '电话亭', en: 'Phone booths' }) },
    ]
    : (Object.keys(DESTINATIONS) as Destination[]).map(value => ({ value, label: tr(DESTINATIONS[value]) }));

  const sceneSettings = <details className="space-settings" ref={settings} onToggle={e=>{
    if (!e.currentTarget.open && navigating && e.currentTarget.contains(document.activeElement))
      host.current?.querySelector('canvas')?.focus({preventScroll:true});
  }}>
    <MoreToggle as="summary"><CloudSun size={16} /><span>{tr({ zh: '场景设置', en: 'Scene settings' })}</span><span className="space-settings-current">{tr(WEATHER[weather])}&ensp;{layoutTime(history.current)}</span></MoreToggle>
    <div className="space-settings-controls space-row">
      <CompactSelect label={<span className="space-weather-label"><CloudSun size={16} />{tr(WEATHER[weather])}</span>} ariaLabel={tr({ zh: '切换天气', en: 'Change weather' })} value={weather} valueText={tr(WEATHER[weather])} items={(Object.keys(WEATHER) as Weather[]).map(value => ({ value, label: tr(WEATHER[value]) }))} onChange={weather => { if (placing) cancel(); setHistory(h => commitLayout(h, { ...h.current, weather })); }} />
      <label className="space-time">{tr({ zh: '时间', en: 'Time' })}<input className="space-time-input" type="time" aria-label={tr({ zh: '场景时间', en: 'Scene time' })} min="00:00" max="23:59" step={60} required value={layoutTime(history.current)} onChange={e => setSceneTime(e.currentTarget.value)} /></label>
      {environment === 'shanghai' && <div className="space-time-choices" role="group" aria-label={tr({ zh: '快捷时段', en: 'Time presets' })}>
        {SHANGHAI_TIMES.map(preset => <button className="space-control" type="button" key={preset.time}
          title={preset.time} aria-pressed={layoutTime(history.current) === preset.time} onClick={() => setSceneTime(preset.time)}>
          {tr(preset)}
        </button>)}
      </div>}
      {environment === 'shanghai' && <CompactSelect label={<>{tr({ zh: '水色', en: 'Water' })}: {tr(RIVER_COLORS[riverColor])}</>} ariaLabel={tr({ zh: '江水颜色', en: 'River color' })} value={riverColor} valueText={tr(RIVER_COLORS[riverColor])} items={(Object.keys(RIVER_COLORS) as RiverColor[]).map(value => ({ value, label: tr(RIVER_COLORS[value]) }))} onChange={riverColor => setHistory(h => commitLayout(h, { ...h.current, riverColor }))} />}
      {environment === 'shanghai' && <CompactSelect
        label={<>{tr({ zh: '外白渡桥夜灯', en: 'Waibaidu at night' })}&ensp;{tr(BRIDGE_LIGHTS[bridgeLight])}</>}
        ariaLabel={tr({ zh: '外白渡桥夜灯', en: 'Waibaidu at night' })} value={bridgeLight} valueText={tr(BRIDGE_LIGHTS[bridgeLight])}
        items={(Object.keys(BRIDGE_LIGHTS) as BridgeLight[]).map(value => ({ value, label: tr(BRIDGE_LIGHTS[value]) }))}
        onChange={bridgeLight => setHistory(h => commitLayout(h, { ...h.current, bridgeLight }))} />}
      {(weather !== 'sunny' || environment !== 'original') && <BoolToggle value={history.current.weatherMotion ?? true} onChange={weatherMotion => setHistory(h => commitLayout(h, { ...h.current, weatherMotion }))} label={tr({ zh: '动态天气', en: 'Animate weather' })} />}
      {environment === 'shanghai' && <div className="space-person space-row">
        <CompactSelect label={<>{tr({zh:'我的外套',en:'My jacket'})}&ensp;{tr(jackets[outfit.jacket])}</>} value={outfit.jacket}
          ariaLabel={tr({zh:'我的外套',en:'My jacket'})} valueText={tr(jackets[outfit.jacket])}
          items={(Object.keys(jackets) as Outfit['jacket'][]).map(value => ({value,label:tr(jackets[value])}))}
          onChange={jacket => dress({...outfit,jacket})} />
        <BoolToggle label={tr({zh:'戴眼镜',en:'Glasses'})} value={outfit.glasses} onChange={glasses => dress({...outfit,glasses})} />
      </div>}
    </div>
  </details>;

  return (
    <main className="cube-space" data-immersive={immersive || undefined} data-hide-controls={immersive && hiddenControls || undefined}>
      <header className="space-header">
        <div className="space-heading">
          <div className="space-title"><BackHome /><h1>{tr({ zh: '魔方空间', en: 'Cube space' })}</h1></div>
          <CompactSelect label={tr(ROOMS[room])} ariaLabel={tr({ zh: '选择房间风格', en: 'Choose room style' })} value={room} valueText={tr(ROOMS[room])} items={(Object.keys(ROOMS) as RoomStyle[]).map(value => ({ value, label: tr(ROOMS[value]) }))} onChange={room => { cancel(); setHistory(h => commitLayout(h, { ...h.current, timeOfDay: layoutTime(h.current), room })); }} />
          <CompactSelect label={tr(ENVIRONMENTS[environment])} ariaLabel={tr({ zh: '选择环境', en: 'Choose environment' })} value={environment} valueText={tr(ENVIRONMENTS[environment])} items={(Object.keys(ENVIRONMENTS) as Environment[]).map(value => ({ value, label: tr(ENVIRONMENTS[value]) }))} onChange={environment => { cancel(); if (camera) selectCamera?.(null); setHistory(h => commitLayout(h, { ...h.current, environment })); }} />
        </div>
        <div className="space-header-actions">
          <button className="space-control" aria-label={tr({ zh: '导入布局', en: 'Import layout' })} disabled={!ready} onClick={() => file.current?.click()}><ArrowUpFromLine size={16} /><span>{tr({ zh: '导入', en: 'Import' })}</span></button>
          <button className="space-control" aria-label={tr({ zh: '导出布局', en: 'Export layout' })} disabled={!ready} onClick={exportLayout}><ArrowDownToLine size={16} /><span>{tr({ zh: '导出', en: 'Export' })}</span></button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => void importLayout(e.target.files?.[0])} />
          <AppLink href="/sim">{tr({ zh: '模拟器', en: 'Simulator' })}</AppLink>
        </div>
      </header>
      <div className="space-scene-options">
        {!immersive && sceneSettings}
        <nav className="space-destinations" aria-label={tr({ zh: '前往地点', en: 'Go to a location' })}>
          <CompactSelect label={tr({ zh: '前往房间', en: 'Go to a room' })} ariaLabel={tr({ zh: '前往房间', en: 'Go to a room' })} showArrow disabled={!ready || unavailable} items={destinations} onChange={goToView} />
          {environment === 'island' && <>
            <CompactSelect label={tr({ zh: '海岛视角', en: 'Island views' })} ariaLabel={tr({ zh: '海岛视角', en: 'Island views' })} showArrow disabled={!ready || unavailable} items={[
              { value: 'island' as const, label: tr({ zh: '全岛鸟瞰', en: 'Island overview' }) },
              { value: 'shore' as const, label: tr({ zh: '海边观浪', en: 'Watch the waves' }) },
            ]} onChange={goToView} />
          </>}
          {environment === 'shanghai' && <>
            <ShanghaiViews disabled={cityState !== 'ready' || unavailable} onChange={chooseCityCamera} />
            <BundTour current={camera} disabled={!sceneReady} onChange={chooseCityCamera} />
            <TravelChoices mode={navigation} disabled={!sceneReady} select={navigate} />
            <WalkTours select={guidedWalk} disabled={!sceneReady} />
            <button className="space-destination" onClick={enterRegent} disabled={!sceneReady}>{tr({zh:'走进丽晶',en:'Enter the Regent'})}</button>
            <button className="space-destination" aria-pressed={cruising} disabled={cityState !== 'ready' || unavailable} onClick={() => { cancel(); scene.current?.cruise(!cruising); }}>{cruising ? tr({ zh: '暂停巡游', en: 'Pause cruise' }) : tr({ zh: '沿江巡游', en: 'Cruise the river' })}</button>
          </>}
        </nav>
      </div>
      {sceneReady && walkState && <div className="space-load-status" role={walkState === 'error' ? 'alert' : 'status'}>
        {walkState === 'loading' ? <LoadingIndicator>{tr({zh:'正在加载步行区域…',en:'Loading the walking area…'})}</LoadingIndicator>
          : tr({zh:'步行区域加载失败，请重新选择步行起点。',en:'The walking area failed to load. Select a starting point to retry.'})}
      </div>}
      {!unavailable && !sceneReady && <div className="space-load-status" role={assetError ? 'alert' : 'status'}>
        {assetError ? <>
          <span>{tr({ zh: '场景加载失败，布局已保留。', en: 'The scene failed to load. Your layout is preserved.' })}</span>
          <button className="space-control" onClick={retryAssets}><RotateCw size={16} />{tr({ zh: '重试加载', en: 'Retry loading' })}</button>
        </> : <LoadingIndicator>{downloading ? `${downloadLabel} ${Math.floor(downloading.loaded / downloading.total * 100)}% ${(downloading.loaded / 1_000_000).toFixed(1)} / ${(downloading.total / 1_000_000).toFixed(1)} MB` : preparing ? tr({ zh: '正在准备场景…', en: 'Preparing the scene…' }) : environment === 'shanghai' ? tr({ zh: '正在载入黄浦江两岸…', en: 'Loading both banks of the Huangpu…' }) : tr({ zh: '正在载入房间模型…', en: 'Loading the room model…' })}</LoadingIndicator>}
      </div>}
      {message && <p className="space-message" role="alert">{message === 'weather' ? tr({ zh: '天气加载失败，请刷新重试。已保存的空间布局仍然保留。', en: 'Weather failed to load. Refresh to retry. Your saved layout is preserved.' }) : message === 'time' ? tr({ zh: '无法导入：时间必须为 00:00 至 23:59，格式为 HH:mm。当前布局未更改。', en: 'Import failed. Time must be HH:mm from 00:00 to 23:59. Your layout has not changed.' }) : message === 'size' ? tr({ zh: `文件超过 ${MAX_LAYOUT_BYTES / 1_000_000} MB，当前布局未更改。`, en: `The file exceeds ${MAX_LAYOUT_BYTES / 1_000_000} MB. Your layout has not changed.` }) : message === 'import' ? tr({ zh: '无法导入：请使用有效的魔方空间 JSON，最多 64 个物件。当前布局未更改。', en: 'Import failed. Use a valid Cube space JSON with up to 64 objects. Your layout has not changed.' }) : tr({ zh: '空间最多容纳 64 个魔方。', en: 'The space holds up to 64 cubes.' })}<ClearButton variant="standalone" onClick={() => setMessage(null)} ariaLabel={tr({ zh: '关闭提示', en: 'Dismiss message' })} /></p>}
      <div className="space-workspace">
        <div ref={host} className="space-canvas" onPointerDownCapture={closeImmersiveSettings} role="region" aria-label={tr({ zh: '三维魔方空间', en: '3D cube space' })} />
        {camera && !sceneReady && !assetError && !unavailable &&
          <div style={{position:'absolute',inset:'0 0 auto',height:'var(--space-canvas-height)',pointerEvents:'none'}}>
            <ShanghaiPoster camera={camera} />
          </div>}
        {environment === 'shanghai' && sceneReady && <div className="space-immersive-buttons space-row">
          {immersive && <>
            {sceneSettings}
            <TravelChoices mode={navigation} disabled={false} select={navigate} />
            {navigating && <MouseLookButton host={host} />}
            <WalkTours select={guidedWalk} disabled={!sceneReady} />
            <button className="space-control" onClick={enterRegent}>{tr({zh:'走进丽晶',en:'Enter the Regent'})}</button>
          </>}
          <button type="button" className="space-control" disabled={photo==='saving'} onClick={()=>void capturePhoto()} aria-keyshortcuts="P"
            title={tr({zh:'保存当前画面为 PNG (P)',en:'Save this view as PNG (P)'})}>
            <Camera size={15}/><span aria-live="polite">{photo==='ready' ? tr({zh:'已拍照',en:'Captured'}) : photo==='error' ? tr({zh:'重试拍照',en:'Try again'}) : tr({zh:'拍照',en:'Photo'})}</span>
          </button>
          {immersive && <button type="button" className="space-control space-show-controls" onClick={toggleControls} aria-keyshortcuts="U"
            title={tr({zh:'切换操作栏 (U)',en:'Toggle controls (U)'})}>
            {hiddenControls ? <Eye size={15}/> : <EyeOff size={15}/>}
            {hiddenControls ? tr({zh:'显示操作',en:'Show controls'}) : tr({zh:'隐藏操作',en:'Hide controls'})}
          </button>}
          <button type="button" className="space-control space-immersive-button" onClick={toggleImmersive} aria-pressed={immersive} aria-keyshortcuts="I">
            {immersive ? <Minimize2 size={15}/> : <Maximize2 size={15}/>}
            {immersive ? tr({zh:'退出沉浸',en:'Exit immersive view'}) : tr({zh:'沉浸',en:'Immersive view'})}
          </button>
        </div>}
        {immersive && <a className="space-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
        <div className="space-top-tools">
          <div className="space-row">
            <PuzzlePicker selectedEvent={kind} onSelect={id => { if (isPuzzleKind(id)) setKind(id); }} groups={[{ id: 'space', label: tr({ zh: '选择项目', en: 'Choose a puzzle' }), items: Object.entries(PUZZLES).map(([id, p]) => ({ id, label: tr(p), iconClass: p.icon })) }]} />
            <button className="space-control space-add" disabled={!sceneReady || objects.length >= MAX_OBJECTS} onClick={() => { cancel(); pending.current = kind; setPlacing(true); setSelected(null); setMessage(null); }}><Plus size={16} />{tr({ zh: '放入空间', en: 'Place a cube' })}</button>
          </div>
          <div className="space-row">
            <Tooltip content={tr({ zh: '撤销（⌘ / Ctrl + Z）', en: 'Undo (⌘ / Ctrl + Z)' })}>{tip => <button {...tip} className="space-control" aria-label={tr({ zh: '撤销', en: 'Undo' })} disabled={!history.past.length} onClick={() => travel('undo')}><Undo2 size={18} /></button>}</Tooltip>
            <Tooltip content={tr({ zh: '重做（⌘ / Ctrl + Shift + Z）', en: 'Redo (⌘ / Ctrl + Shift + Z)' })}>{tip => <button {...tip} className="space-control" aria-label={tr({ zh: '重做', en: 'Redo' })} disabled={!history.future.length} onClick={() => travel('redo')}><Redo2 size={18} /></button>}</Tooltip>
          </div>
        </div>
        <aside className="space-inspector" aria-label={tr({ zh: '摆放工具', en: 'Placement tools' })}>
          <CompactSelect label={name || tr({ zh: '选择物件', en: 'Select object' })} ariaLabel={tr({ zh: '空间中的魔方', en: 'Cubes in the space' })} value={active?.id ?? ''} valueText={name || tr({ zh: '选择物件', en: 'Select object' })} items={objects.map((o, i) => ({ value: o.id, label: `${tr(PUZZLES[o.kind])} ${i + 1}` }))} onChange={id => { cancel(); setSelected(id); }} />
          {active ? <>
            <LiquidGlassChips ariaLabel={tr({ zh: '操作模式', en: 'Interaction mode' })}
              items={[
                { value: 'translate', label: <><Move size={16} />{tr({ zh: '移动', en: 'Move' })}</> },
                { value: 'rotate', label: <><RotateCw size={16} />{tr({ zh: '摆放旋转', en: 'Rotate object' })}</> },
                { value: 'twist', label: <><RotateCcw size={16} />{tr({ zh: '拧魔方', en: 'Twist puzzle' })}</> },
              ] as const} value={mode} onChange={next => {
                setMode(next);
                if (next === 'twist') scene.current?.focus();
              }} />
            {mode === 'twist' ? <div className="space-turns space-row">
              {active.kind !== 'sq1' && <button className="space-control" aria-pressed={inverse} onClick={() => setInverse(v => !v)}>{tr({ zh: '逆时针', en: 'Inverse' })}</button>}
              {turnButtons(active.kind).map(move => <button className="space-control" key={move} disabled={!sceneReady || turnLimitReached} onClick={() => setTurnBlocked(!scene.current?.twist(move + (inverse && active.kind !== 'sq1' ? "'" : '')))}>{move}{inverse && active.kind !== 'sq1' ? "'" : ''}</button>)}
              <button className="space-control" onClick={() => { change({ ...active, moves: [] }); setTurnBlocked(false); }}>{tr({ zh: '还原魔方', en: 'Reset puzzle' })}</button>
              {turnLimitReached ? <span role="status">{tr({ zh: `转动记录已达 ${MAX_OBJECT_MOVES} 步，可撤销或还原魔方后继续。`, en: `The turn history has reached ${MAX_OBJECT_MOVES} moves. Undo or reset the puzzle to continue.` })}</span> : turnBlocked && <span role="status">{tr({ zh: '请等当前转动结束；Square-1 切缝对齐后才能斜切。', en: 'Wait for the turn to finish. Square-1 slices require aligned cuts.' })}</span>}
            </div> : null}
            <CompactSelect label={`${Math.round(active.scale * 100)}%`} ariaLabel={tr({ zh: '魔方大小', en: 'Cube size' })} value={active.scale} valueText={`${Math.round(active.scale * 100)}%`} items={[0.04, 0.06, 0.1, 0.2, 0.4, 0.6, 0.85, 1, 1.15, 1.5, 2, 2.5].map(value => ({ value, label: `${Math.round(value * 100)}%` }))} onChange={scale => change({ ...active, scale })} />
            <div className="space-row">
              <button className="space-control" aria-label={tr({ zh: '向左旋转 15°', en: 'Rotate left 15°' })} onClick={() => change({ ...active, rotation: [active.rotation[0], (active.rotation[1] - Math.PI / 12) % (Math.PI * 2), active.rotation[2]] })}><RotateCcw size={17} /></button>
              <button className="space-control" aria-label={tr({ zh: '向右旋转 15°', en: 'Rotate right 15°' })} onClick={() => change({ ...active, rotation: [active.rotation[0], (active.rotation[1] + Math.PI / 12) % (Math.PI * 2), active.rotation[2]] })}><RotateCw size={17} /></button>
              <button className="space-control" aria-label={tr({ zh: '聚焦魔方', en: 'Focus cube' })} onClick={() => scene.current?.focus()}><Crosshair size={17} /></button>
            </div>
            <div className="space-row"><button className="space-control" onClick={duplicate} disabled={objects.length >= MAX_OBJECTS}><Copy size={16} />{tr({ zh: '复制', en: 'Duplicate' })}</button><button className="space-control" onClick={remove}><Trash2 size={16} />{tr({ zh: '删除', en: 'Delete' })}</button></div>
          </> : null}
          <BoolToggle value={snap} onChange={setSnap} label={tr({ zh: '网格吸附', en: 'Snap to grid' })} />
        </aside>
        <div className="space-view-tools space-row">
          <label className="space-zoom">{tr({ zh: '缩放', en: 'Zoom' })}<span aria-hidden="true">−</span><input className="space-zoom-input" type="range" min={0} max={100} step={0.1} value={zoom} disabled={!ready || unavailable} aria-label={tr({ zh: '画面缩放', en: 'Scene zoom' })} title={tr({ zh: '也可将鼠标移到画面上，滚动滚轮缩放', en: 'You can also scroll over the scene to zoom' })} onChange={e => scene.current?.setZoom(Number(e.currentTarget.value))} /><span aria-hidden="true">+</span></label>
          <CompactSelect label={<span className="space-weather-label"><NavigationIcon size={17} />{navigationMode.label}</span>} ariaLabel={tr({ zh: '镜头控制模式', en: 'Camera controls' })} value={navigation} disabled={!sceneReady} items={navigationModes} onChange={navigate} />
          <CompactSelect label={tr({ zh: '视角', en: 'View' })} ariaLabel={tr({ zh: '切换视角', en: 'Change view' })} disabled={!ready || unavailable} items={views} onChange={goToView} />
          <Tooltip content={tr({ zh: '回到全景', en: 'Reset view' })}>{tip => <button {...tip} className="space-control" aria-label={tr({ zh: '回到全景', en: 'Reset view' })} disabled={!ready || unavailable} onClick={() => goToView(environment === 'shanghai' ? 'huangpu' : environment === 'island' ? 'island' : 'home')}><Maximize size={17} /></button>}</Tooltip>
        </div>
        {navigating && !unavailable && <div className="space-navigation" aria-label={tr({ zh: '镜头操作', en: 'Camera navigation' })}>
          {navigation === 'walk' && environment==='shanghai' && <WalkEntrances move={walkAt} visiting={visiting} takeOver={()=>{
            scene.current?.takeOver();
            host.current?.querySelector('canvas')?.focus({preventScroll:true});
          }}/>}
          {ride && <RideControls ride={ride} bike={navigation==='bike'} action={value=>scene.current?.rideAction(value)} dismount={()=>navigate('walk')} />}
          {navigation === 'drone' && <div className="space-flight-settings space-row">
            <FlightControls city={environment==='shanghai'} plan={flightPlan} action={value=>scene.current?.flightAction(value)} />
            <label className="space-altitude">{tr({ zh: '高度', en: 'Height' })}<NumberCommitInput className="space-flight-input" value={altitude} min={scene.current?.droneMinHeight ?? 1} max={DRONE_MAX_HEIGHT} step={1} aria-label={tr({ zh: '无人机高度（米）', en: 'Drone height in metres' })} title={tr({ zh: '相对场景基准面，输入后按回车确认', en: 'Relative to the scene datum. Press Enter to apply.' })} onFocus={() => scene.current?.cancel()} onCommit={height => scene.current?.setDroneHeight(height)} /><span>m</span></label>
            <div className="space-flight-speed">
              <NumberCommitInput className="space-flight-input" value={droneSpeed} min={DRONE_MIN_SPEED} max={DRONE_MAX_SPEED} allowDecimal step="any" inputMode="decimal" aria-label={tr({ zh: '飞行速度（米/秒）', en: 'Flight speed in metres per second' })} title={tr({ zh: `自定义速度 ${DRONE_MIN_SPEED}–${DRONE_MAX_SPEED} m/s，按回车确认`, en: `Custom speed ${DRONE_MIN_SPEED}–${DRONE_MAX_SPEED} m/s. Press Enter to apply.` })} onFocus={() => scene.current?.cancel()} onCommit={changeDroneSpeed} />
              <CompactSelect variant="plain" label="m/s" value={droneSpeed} valueText={`${droneSpeed} m/s`} ariaLabel={tr({ zh: '快捷飞行速度', en: 'Preset flight speed' })} items={DRONE_SPEEDS.map(value => ({ value, label: `${value} m/s` }))} onChange={changeDroneSpeed} />
            </div>
          </div>}
          <div className="space-direction-pad" data-navigation={navigation}>
            {[
              ...DIRECTION_BUTTONS.map(direction => ({
                id: navigation === 'drone' ? direction.look : direction.move,
                icon: direction.icon,
                label: navigation === 'drone' ? direction.lookLabel : ride
                  ? direction.move === 'forward' ? (navigation==='bike' ? {zh:'蹬车',en:'Pedal'} : {zh:'加速',en:'Accelerate'})
                  : direction.move === 'back' ? {zh:'刹车',en:'Brake'} : navigation==='car' ? direction.lookLabel : direction.label
                  : direction.label,
                shortcut: navigation === 'drone' ? direction.arrow : ride ? direction.key : `${direction.key} / ${direction.arrow}`,
              })),
              ...(navigation === 'drone' ? [
                { id: 'up', icon: ArrowUpFromLine, label: { zh: '上升', en: 'Ascend' }, shortcut: 'R / E' },
                { id: 'down', icon: ArrowDownToLine, label: { zh: '下降', en: 'Descend' }, shortcut: 'F / Q' },
                ...DIRECTION_BUTTONS.map(direction => ({ id: direction.move, icon: null, label: direction.label, shortcut: direction.key })),
              ] : []),
            ].map(({ id, icon: Icon, label, shortcut }) => <button className="space-control space-direction" data-direction={id} key={id} aria-label={tr(label)} title={`${tr(label)} (${shortcut})`}
              onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); scene.current?.navigationInput(id, true, `pointer:${e.pointerId}`); }}
              onPointerUp={e => scene.current?.navigationInput(id, false, `pointer:${e.pointerId}`)}
              onPointerCancel={e => scene.current?.navigationInput(id, false, `pointer:${e.pointerId}`)}
              onLostPointerCapture={e => scene.current?.navigationInput(id, false, `pointer:${e.pointerId}`)}
              onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); scene.current?.navigationInput(id, true, `button:${id}`); } }}
              onKeyUp={() => scene.current?.navigationInput(id, false, `button:${id}`)}
              onBlur={() => scene.current?.navigationInput(id, false, `button:${id}`)}
            >{Icon ? <Icon size={18} /> : shortcut}{(id === 'up' || id === 'down') && <span>{tr(label)}</span>}</button>)}
          </div>
        </div>}
        {placing && <div className="space-placement" role="status"><span>{tr({ zh: '点击地面、展台或桌面；桌上自动使用手持大小', en: 'Click a floor, plinth or tabletop. Tables use a handheld cube size.' })}</span><ClearButton variant="standalone" onClick={cancel} ariaLabel={tr({ zh: '取消摆放', en: 'Cancel placement' })} /></div>}
        {unavailable && <div className="space-unavailable" role="alert"><p>{tr({ zh: '3D 画面暂时不可用。可先导出布局，再刷新页面重试。', en: 'The 3D view is unavailable. Export your layout, then reload the page to retry.' })}</p><button className="space-control" onClick={exportLayout}><ArrowDownToLine size={16} />{tr({ zh: '导出布局', en: 'Export layout' })}</button><button className="space-control" onClick={() => window.location.reload()}><RotateCw size={16} />{tr({ zh: '刷新页面', en: 'Reload page' })}</button></div>}
      </div>
      <footer className="space-footer">
        {environment === 'shanghai' && <span>{tr({ zh: '部分建筑和桥梁已单独重建，仍有估算尺寸；其余多为简化底模。', en: 'Selected buildings and bridges have individual reconstructions with estimated dimensions; much of the city remains simplified.' })} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></span>}
        <span id="space-instructions">{ride ? <RideHelp bike={navigation==='bike'} /> : navigation === 'drone' ? <>{environment==='shanghai' && tr({zh:'空格开始低空航拍或悬停。',en:'Space starts the flyby or hovers. '})}{tr({ zh: 'WASD 平移，E 上升，Q 下降。拖动或用方向键转镜头，滚轮缩放。V 俯瞰，C 平视，H 返航，Esc 退出。', en: 'WASD moves, E ascends and Q descends. Drag or use arrow keys to look, scroll to zoom. V looks down, C levels the camera, H returns to launch and Esc exits.' })}</> : navigation === 'walk' ? tr({ zh: 'WASD、方向键或按住箭头行走；拖动画面环顾、滚轮缩放，Esc 退出漫游。', en: 'Walk with WASD, arrow keys or hold the arrows. Drag to look, scroll to zoom; Esc exits walking.' }) : mode === 'twist' ? tr({ zh: '拖动魔方表面转层，也可点击转动按钮；拖动空白处环绕，双指或滚轮缩放。', en: 'Drag a puzzle face or use the move buttons to turn a layer. Drag empty space to orbit; pinch or scroll to zoom.' }) : tr({ zh: '选中后拖动魔方；拖动空白处环绕，双指或滚轮缩放。方向键也可移动。', en: 'Select, then drag a cube. Drag empty space to orbit; pinch or scroll to zoom. Arrow keys move the selected cube.' })}</span>
        {weather === 'rainbow' && <span>{tr({ zh: '彩虹出现在太阳的相反方向，清晨或傍晚更容易看到；夜间不显示。', en: 'Look away from the sun for the rainbow, best seen in the morning or late afternoon. It is hidden at night.' })}</span>}
        <span role="status">{storage === 'saved' ? tr({ zh: '布局已保存在此浏览器', en: 'Layout saved in this browser' }) : storage === 'blocked' ? tr({ zh: '原有存档未覆盖；请导出当前布局保存', en: 'Existing save preserved; export to save this layout' }) : tr({ zh: '自动保存失败，请导出布局', en: 'Autosave failed; export your layout' })}</span>
      </footer>
      <SpaceSources />
    </main>
  );
}
