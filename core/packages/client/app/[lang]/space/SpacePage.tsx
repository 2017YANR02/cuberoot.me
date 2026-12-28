'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { GlassButton, GlassSlider } from '@cuberoot/app-ui/appearance';
import { MoreTools, Shortcut, SpaceCorners, SpaceHeader, SpacePanel, useSpacePanels, type Panel, type Photo } from './SpaceChrome';
import { SettingSwitch, SpaceWeather } from './SpaceWeather';
import { ShanghaiExploreMap } from './ShanghaiExploreMap';
import { CybercabWorkshop } from './cybercab/CybercabWorkshop';
import MoreToggle from '@/components/MoreToggle';
import { useQueryState, parseAsStringEnum } from 'nuqs';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpFromLine, Bike, Box, CarFront, ChevronRight,
  Compass, Copy, Crosshair, Drone, Expand, Footprints, House, MapPin, Minus, Move, Pause, Play, Plus, Redo2,
  RotateCcw, RotateCw, Ship, Trash2, Undo2, Waves,
} from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { CompactSelect } from '@/components/CompactSelect';
import { ClearButton } from '@/components/ClearButton';
import NumberCommitInput from '@/components/NumberCommitInput';
import { Tooltip } from '@/components/Tooltip';
import { persistItem } from '@/lib/safe-storage';
import { tr, useLang } from '@/i18n/tr';
import { DRONE_MAX_HEIGHT, DRONE_MIN_SPEED, DRONE_MAX_SPEED, DRONE_DEFAULT_SPEED, DRONE_SPEEDS, SpaceScene, type Mode, type Navigation, type View } from './space-scene';
import {
  commitLayout, DESTINATIONS, ENVIRONMENTS, type Environment, INITIAL_LAYOUT, isPuzzleKind, layoutTime, validSceneTime,
  MAX_OBJECTS, MAX_OBJECT_MOVES, MAX_LAYOUT_BYTES, movePosition, parseLayout, PUZZLES, ROOMS, SPACE_KEY, travelHistory,
  type Destination, type History, type PuzzleKind, type RoomStyle, type SpaceObject,
} from './space-state';
import { turnButtons } from './space-turn';
import { saveSpaceFile } from './space-photo';
import { loadOutfit, OUTFIT_KEY, type Outfit } from './space-bund-outfit';
import { loadSound, SOUND_KEY, type SoundSettings } from './space-travel-audio';
import type { FlightPlan } from './space-bund-drone';
import { isTourStart, type TourStart } from './space-bund-trails';
import { CruiseChoices, FlightControls, MouseLookButton, RideControls, RideHelp, TravelChoices, WalkTours, travelModes, walkStarts, type TravelMode } from './ShanghaiTravel';
import type { CruiseView } from './space-shanghai-sailing';
import { stops, type RideInfo } from './space-bund-journey';
import { ShanghaiPoster } from './ShanghaiLoading';
import { useIsMobile, useMediaQuery } from '@/hooks/useIsMobile';
import ShanghaiViews, { BundTour, inTour } from './ShanghaiViews';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import { visitForView, walkEntrance } from './space-shanghai-visits';
import CREDITS from '../credits/credits_data.json';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import type { SpaceAssetProgress } from './space-blender';

const SPACE_CREDITS = CREDITS.filter(credit => 'space' in credit && credit.space);

// Altitude and road distance change while moving. Only a locale change
// should rebuild the long list of attribution links in this panel.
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
type WorkshopProps={workshop:boolean;setWorkshop:(open:boolean)=>void};
export function LinkedSpacePage(props:WorkshopProps) {
  const [camera, setCamera] = useQueryState('shanghai', cityViews);
  const [motion, setMotion] = useQueryState('travel', travelViews);
  return <SpacePage {...props} camera={camera} motion={motion} selectCamera={(key, mode) => {
    void setCamera(key);
    void setMotion(mode ?? null);
  }} />;
}

type SpacePageProps = WorkshopProps & {
  camera?: ShanghaiView | null; motion?: TravelStart | null;
  selectCamera?: (key: ShanghaiView | null, mode?:TravelStart) => void;
};
export default function SpacePage({ camera, motion, selectCamera, workshop, setWorkshop }: SpacePageProps) {
  const host = useRef<HTMLDivElement>(null);
  const landing = useRef(camera);
  const firstView = useRef(true);
  useEffect(() => { landing.current = camera; }, [camera, motion]);
  const { panel, toggle, setPanel, dismiss } = useSpacePanels();
  const [localView, setLocalView] = useState<View | null>(null);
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
  const inspectCab = () => {
    setPanel(null);
    setWorkshop(true);
  };
  useEffect(()=>{
    if (!workshop) return;
    const active=scene.current;
    active?.inspectVehicle(true);
    return ()=>{
      active?.inspectVehicle(false);
      const canvas=host.current?.querySelector('canvas');
      requestAnimationFrame(()=>canvas?.focus({preventScroll:true}));
    };
  },[workshop,ready]);
  const [outfit, setOutfit] = useState(loadOutfit);
  const [sound, setSound] = useState(loadSound);
  const [crossing, setCrossing] = useState(false);
  const [altitude, setAltitude] = useState(0);
  const [visiting, setVisiting] = useState(false);
  const [hiddenControls, setHiddenControls] = useState(false);
  const [photo, setPhoto] = useState<Photo>(null);
  const [ride, setRide] = useState<RideInfo | null>(null);
  const [flightPlan, setFlightPlan] = useState<FlightPlan>(null);
  const [immersive, setImmersive] = useState(false);
  const [customSpeed, setDroneSpeed] = useState<number | null>(null);
  const navigating = navigation !== 'orbit';
  const [zoom, setZoom] = useState(50);
  const [walkState, setWalkState] = useState<'loading' | 'error' | null>(null);
  const [cabState, setCabState] = useState<'loading' | 'error' | null>(null);
  const [cityState, setCityState] = useState<'loading' | 'ready' | 'error' | null>(null);
  const [roomState, setRoomState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [assetProgress, setAssetProgress] = useState<{ room: SpaceAssetProgress | null; city: SpaceAssetProgress | null }>({ room: null, city: null });
  const [cruising, setCruising] = useState(false);
  const [cruiseView, setCruiseView] = useState<CruiseView>('air');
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
  const city = environment === 'shanghai';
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
    setPanel(null);
    if (next !== 'orbit') { pending.current = null; setPlacing(false); setSelected(null); }
    scene.current?.setDroneSpeed(droneSpeed);
    scene.current?.setNavigation(next);
  }
  function walkAt(key:ShanghaiView, guide=false) {
    setPanel(null);
    setLocalView(null);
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
  function toggleImmersive() {
    if (!sceneReady) return;
    setPanel(null);
    setHiddenControls(false);
    setImmersive(current=>!current);
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
  }
  function dress(next: Outfit) {
    setOutfit(next);
    persistItem(OUTFIT_KEY, JSON.stringify(next));
  }
  function changeSound(next: SoundSettings) {
    setSound(next);
    scene.current?.audio.settings(next);
    persistItem(SOUND_KEY, JSON.stringify(next));
  }
  function setSceneTime(timeOfDay: string) {
    if (validSceneTime(timeOfDay)) setHistory(h => commitLayout(h, { ...h.current, timeOfDay }));
  }
  function toggleControls() {
    setPanel(null);
    setHiddenControls(current=>!current);
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
  }
  async function capturePhoto() {
    if (photo==='saving' || !sceneReady || !scene.current || environment!=='shanghai') return;
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
    setPanel(null);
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
    setPanel(null);
    // Choosing a room supersedes the launch camera. Loading that room
    // must not replay a linked city walk or move the user back outdoors.
    const inCity=Object.hasOwn(SHANGHAI_VIEWS,view);
    landing.current=inCity ? view as ShanghaiView : null;
    setLocalView(inCity ? null : view);
    cancel();
    scene.current?.view(view);
  }
  function chooseCityCamera(key: ShanghaiView) {
    landing.current=key;
    setPanel(null);
    setLocalView(null);
    cancel();
    if (!selectCamera || (key === camera && !motion)) scene.current?.view(key);
    else selectCamera(key);
  }
  function resetView() {
    if (city) chooseCityCamera('huangpu');
    else goToView(environment === 'island' ? 'island' : 'home');
  }
  function switchScene(next: Environment) {
    cancel();
    setPanel(null);
    setLocalView(null);
    if (camera) selectCamera?.(null);
    setHistory(h => commitLayout(h, { ...h.current, environment:next }));
  }
  function showEditor(id:string|null) {
    setSelected(id);
    if (id) setPanel('editor');
    else setPanel(p=>p==='editor'?null:p);
  }
  function startCruise() {
    setPanel(null);
    cancel();
    scene.current?.cruise(!cruising);
    if (!cruising) scene.current?.setCruiseView(cruiseView);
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
        select: showEditor,
        change,
        place: (position, level, scale) => {
          const puzzle = pending.current;
          if (!puzzle) return;
          const object: SpaceObject = { id: crypto.randomUUID(), kind: puzzle, position, level, rotation: [0, 0, 0], scale };
          setHistory(h => h.current.objects.length >= MAX_OBJECTS ? h : commitLayout(h, { ...h.current, objects: [...h.current.objects, object] }));
          showEditor(object.id);
          pending.current = null;
          setPlacing(false);
        },
        unavailable: () => setUnavailable(true),
        navigation: next => {
          setNavigation(next);
          if (next==='orbit') setPanel(p=>p==='travel'||p==='walkStart'?null:p);
        },
        ride: setRide,
        visiting: setVisiting,
        flightPlan: setFlightPlan,
        altitude: setAltitude,
        weatherError: () => setMessage('weather'),
        walkState: setWalkState,
        cabState: setCabState,
        landing: () => landing.current,
        cityState: setCityState,
        roomState: setRoomState,
        assetProgress: (asset, progress) => setAssetProgress(current => ({ ...current, [asset]: progress })),
        cruising: setCruising,
        zoom: setZoom,
      });
      scene.current = world;
      world.audio.settings(loadSound());
    } catch { setUnavailable(true); return; }
    return () => { scene.current = null; world.dispose(); };
  }, [ready]);
  useEffect(() => {
    scene.current?.sync(displayLayout, active?.id ?? null, mode, snap, placing);
  }, [displayLayout, active?.id, mode, snap, placing, ready]);
  useEffect(() => { scene.current?.setDroneSpeed(droneSpeed); }, [droneSpeed, ready]);
  useEffect(() => { scene.current?.dress(outfit); }, [outfit, ready]);
  useEffect(() => { if (sceneReady) scene.current?.allowCrossing(crossing); }, [crossing, sceneReady, environment]);
  useEffect(() => {
    if (!sceneReady) { firstView.current = true; return; }
    const instant=firstView.current;
    firstView.current=false;
    if (!camera || !landing.current) return;
    setLocalView(null);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = motion==='visit' && !isTourStart(camera) ? 'regentDoor'
      : motion==='walk' ? walkEntrance(camera) : camera;
    scene.current?.view(still && motion==='visit' && start==='regentDoor' ? 'regentLobby' : start, instant || motion==='walk');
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
        if (panel) return;
        if (immersive && hiddenControls) toggleControls();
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

  const compact = useIsMobile(768);
  const touch = useMediaQuery('(pointer: coarse)');
  const travelPanel = navigation==='walk' ? 'walkStart' : 'travel';
  const label = tr({zh:'前往地点',en:'Places'});
  const current = localView ? null : camera;
  const walkTitle = current && (visitForView(current)?.levels.length ?? 0) > 1
    ? tr({zh:'楼层与起点',en:'Floors and stops'}) : tr({zh:'步行起点',en:'Start walking at'});
  const selectedPlace = localView ? [...destinations,...views].find(v=>v.value===localView)?.label : undefined;
  const freeTitle = navigation==='bike' ? tr({zh:'自由骑行',en:'Free cycling'}) : tr({zh:'自由驾驶',en:'Free driving'});
  const place = ride ? ride.free ? freeTitle : tr(stops[ride.stop]) : current && SHANGHAI_VIEWS[current] ? tr(SHANGHAI_VIEWS[current]) : selectedPlace ?? label;
  const title = {
    space:tr({zh:'切换空间',en:'Change space'}), places:label, map:tr({zh:'地图选点',en:'Pick on map'}),
    walkStart:walkTitle,
    weather:tr({zh:'场景设置',en:'Scene settings'}), more:tr({zh:'更多操作',en:'More options'}),
    editor:tr({zh:'摆放魔方',en:'Edit cubes'}), guide:tr({zh:'导览',en:'Tours'}),
    lens:tr({zh:'视角',en:'View'}), help:tr({zh:'操作与快捷键',en:'Controls and shortcuts'}),
    sources:tr({zh:'建模说明与来源',en:'Modeling notes and credits'}),
    travel:ride ? (navigation==='bike'?tr({zh:'骑车',en:'Bike'}):tr({zh:'乘车',en:'Ride'})) :
      navigation==='walk' ? tr({zh:'步行',en:'Walk'}) : tr({zh:'无人机',en:'Drone'}),
  } satisfies Record<Panel,string>;
  const tour = city && current && inTour(current) && !navigating && !immersive && (
    <BundTour current={current} disabled={!sceneReady} onChange={key=>chooseCityCamera(key)}
      search={compact?undefined:()=>toggle('places')} expanded={compact?undefined:panel==='places'}/>
  );
  const header = <SpaceHeader tour={!compact && tour} panel={panel} toggle={toggle} ready={sceneReady} city={city}
    scene={environment==='original'?tr(ROOMS[room]):tr(ENVIRONMENTS[environment])} place={place}
    time={layoutTime(history.current)} weather={weather} photo={photo} capture={()=>void capturePhoto()}
    immersive={immersive} toggleImmersive={toggleImmersive} hidden={immersive && hiddenControls} toggleControls={toggleControls}/>;
  const saveStatus = <span role="status">{storage === 'saved' ? tr({ zh: '布局已保存在此浏览器', en: 'Layout saved in this browser' }) : storage === 'blocked' ? tr({ zh: '原有存档未覆盖；请导出当前布局保存', en: 'Existing save preserved; export to save this layout' }) : tr({ zh: '自动保存失败，请导出布局', en: 'Autosave failed; export your layout' })}</span>;
  const rooms = <section className="space-group">
    <h3>{tr({zh:'前往房间',en:'Go to a room'})}</h3>
    <div className="space-room-list">{destinations.map(item=><Shortcut key={item.value} label={item.label}
      onClick={()=>goToView(item.value)} disabled={!sceneReady}/>)}</div>
  </section>;
  const shortcuts = <span id="space-instructions">{ride ? <RideHelp bike={navigation==='bike'} /> : navigation === 'drone' ? <>{environment==='shanghai' && tr({zh:'空格开始低空航拍或悬停。',en:'Space starts the flyby or hovers. '})}{tr({ zh: 'WASD 平移，E 上升，Q 下降。拖动或用方向键转镜头，滚轮缩放。V 俯瞰，C 平视，H 返航，Esc 退出。', en: 'WASD moves, E ascends and Q descends. Drag or use arrow keys to look, scroll to zoom. V looks down, C levels the camera, H returns to launch and Esc exits.' })}</> : navigation === 'walk' ? tr({ zh: 'WASD、方向键或按住箭头行走；拖动画面环顾、滚轮缩放，Esc 退出漫游。', en: 'Walk with WASD, arrow keys or hold the arrows. Drag to look, scroll to zoom; Esc exits walking.' }) : mode === 'twist' ? tr({ zh: '拖动魔方表面转层，也可点击转动按钮；拖动空白处环绕，双指或滚轮缩放。', en: 'Drag a puzzle face or use the move buttons to turn a layer. Drag empty space to orbit; pinch or scroll to zoom.' }) : tr({ zh: '选中后拖动魔方；拖动空白处环绕，双指或滚轮缩放。方向键也可移动。', en: 'Select, then drag a cube. Drag empty space to orbit; pinch or scroll to zoom. Arrow keys move the selected cube.' })}</span>;
  const panelContent = () => {
    switch(panel) {
      case 'space':return <>
        <section className="space-group">
          <h3>{tr({zh:'选择环境',en:'Choose environment'})}</h3>
          {(['shanghai','island','original'] as const).map(key=><Shortcut key={key} selected={environment===key}
            label={tr(ENVIRONMENTS[key])} icon={key==='island'?<Waves/>:key==='shanghai'?<MapPin/>:<House/>}
            onClick={()=>switchScene(key)}/>)}
        </section>
        <section className="space-group">
          <h3>{tr({zh:'选择房间风格',en:'Choose room style'})}</h3>
          <div className="space-room-list">{(Object.keys(ROOMS) as RoomStyle[]).map(key=>
            <Shortcut key={key} label={tr(ROOMS[key])} selected={room===key} onClick={()=>{
              goToView(key==='company' ? 'interior' : 'home');
              setHistory(h=>commitLayout(h,{...h.current,timeOfDay:layoutTime(h.current),room:key}));
            }}/>)}</div>
        </section>
        {city && rooms}
      </>;
      case 'map':return <ShanghaiExploreMap scene={scene} mode={navigation} go={(x,z)=>{
        landing.current=null;
        setLocalView('huangpu');
        setPanel(null);
        scene.current?.exploreAt(x,z);
      }}/>;
      case 'walkStart':return <ShanghaiViews current={current} choose={walkAt} starts={walkStarts}/>;
      case 'places':return city ? <ShanghaiViews current={current} choose={key=>chooseCityCamera(key)}/> : <>
        {environment==='island' && <section className="space-group">
          <h3>{tr({zh:'海岛视角',en:'Island views'})}</h3>
          <Shortcut label={tr({zh:'全岛鸟瞰',en:'Island overview'})} icon={<Compass/>} onClick={()=>goToView('island')}/>
          <Shortcut label={tr({zh:'海边观浪',en:'Watch the waves'})} icon={<Waves/>} onClick={()=>goToView('shore')}/>
        </section>}
        {rooms}
      </>;
      case 'weather':return <SpaceWeather layout={displayLayout} outfit={outfit} dress={dress} setTime={setSceneTime}
        sound={sound} changeSound={changeSound} crossing={crossing} setCrossing={setCrossing}
        update={patch=>{
          if(placing) cancel();
          setHistory(h=>commitLayout(h,{...h.current,...patch}));
        }}/>;
      case 'guide':return <>
        <section className="space-group">
          <Shortcut icon={cruising?<Pause/>:<Ship/>} label={cruising ? tr({zh:'暂停巡游',en:'Pause cruise'}) :
            tr({zh:'沿江巡游',en:'Cruise the river'})} onClick={startCruise}/>
          <Shortcut icon={<Box/>} label={tr({zh:'拆解 Cybercab',en:'Explore Cybercab'})} onClick={inspectCab}/>
        </section>
        <WalkTours current={current} select={guidedWalk} disabled={!sceneReady}/>
      </>;
      case 'lens':return <>
        <div className="space-zoom">
          <button className="space-icon" disabled={zoom<=0} aria-label={tr({zh:'缩小',en:'Zoom out'})}
            onClick={()=>scene.current?.setZoom(Math.max(0,zoom-8))}><Minus size={18}/></button>
          <GlassSlider min={0} max={100} step={.1} value={zoom} aria-label={tr({zh:'画面缩放',en:'Scene zoom'})}
            onValueChange={value=>scene.current?.setZoom(value)}/>
          <button className="space-icon" disabled={zoom>=100} aria-label={tr({zh:'放大',en:'Zoom in'})}
            onClick={()=>scene.current?.setZoom(Math.min(100,zoom+8))}><Plus size={18}/></button>
        </div>
        <Shortcut icon={<Expand/>} label={tr({zh:'回到全景',en:'Reset view'})} onClick={resetView}/>
        {current && <Shortcut icon={<Crosshair/>} label={tr({zh:'回到这个机位',en:'Return to this camera'})}
          onClick={()=>chooseCityCamera(current)}/>}
        <section className="space-group">
          <h3>{tr({zh:'房间视角',en:'Room views'})}</h3>
          <div className="space-room-list">{views.map(({value,label})=>
            <Shortcut key={value} label={label} onClick={()=>goToView(value)}/>)}</div>
        </section>
      </>;
      case 'more':return <>
        <MoreTools toggle={toggle} ready={ready} canEdit={sceneReady} city={city} immerse={toggleImmersive} takePhoto={()=>void capturePhoto()}
          undo={history.past.length?()=>travel('undo'):undefined} redo={history.future.length?()=>travel('redo'):undefined}
          save={exportLayout} load={()=>{setPanel(null);file.current?.click();}}/>
        <p className="space-note">{saveStatus}</p>
      </>;
      case 'help':return <div className="space-help">
        <p>{shortcuts}</p>
        {city && <dl>{[
          ['I',tr({zh:'切换沉浸模式',en:'Toggle immersive view'})],
          ['U',tr({zh:'沉浸时隐藏或显示操作',en:'Hide or show immersive controls'})],
          ['P',tr({zh:'保存当前画面',en:'Save the current view'})],
          ['M',tr({zh:'沉浸漫游时用鼠标环顾',en:'Mouse look in immersive travel'})],
        ].map(([key,hint])=><div key={key}><dt>{hint}</dt><dd><kbd>{key}</kbd></dd></div>)}</dl>}
      </div>;
      case 'sources':return <>
        {city && <p className="space-note">{tr({zh:'部分建筑和桥梁已单独重建，尺寸含估算值。其余区域多为简化模型。',en:'Selected buildings and bridges have individual reconstructions with estimated dimensions. Much of the city remains simplified.'})}</p>}
        <SpaceSources/>
      </>;
      case 'editor':return <>
        <div className="space-top-tools">
          <div className="space-row">
            <PuzzlePicker selectedEvent={kind} onSelect={id => { if (isPuzzleKind(id)) setKind(id); }} groups={[{ id: 'space', label: tr({ zh: '选择项目', en: 'Choose a puzzle' }), items: Object.entries(PUZZLES).map(([id, p]) => ({ id, label: tr(p), iconClass: p.icon })) }]} />
            <button className="btn-primary space-add" disabled={!sceneReady || objects.length >= MAX_OBJECTS} onClick={() => { cancel(); setPanel(null); pending.current = kind; setPlacing(true); setSelected(null); setMessage(null); }}><Plus size={16} />{tr({ zh: '放入空间', en: 'Place a cube' })}</button>
          </div>
          <div className="space-row">
            <Tooltip content={tr({ zh: '撤销（⌘ / Ctrl + Z）', en: 'Undo (⌘ / Ctrl + Z)' })}>{tip => <button {...tip} className="space-control" aria-label={tr({ zh: '撤销', en: 'Undo' })} disabled={!history.past.length} onClick={() => travel('undo')}><Undo2 size={18} /></button>}</Tooltip>
            <Tooltip content={tr({ zh: '重做（⌘ / Ctrl + Shift + Z）', en: 'Redo (⌘ / Ctrl + Shift + Z)' })}>{tip => <button {...tip} className="space-control" aria-label={tr({ zh: '重做', en: 'Redo' })} disabled={!history.future.length} onClick={() => travel('redo')}><Redo2 size={18} /></button>}</Tooltip>
          </div>
        </div>
        <aside className="space-inspector" aria-label={tr({ zh: '摆放工具', en: 'Placement tools' })}>
          <CompactSelect label={name || tr({ zh: '选择物件', en: 'Select object' })} ariaLabel={tr({ zh: '空间中的魔方', en: 'Cubes in the space' })} value={active?.id ?? ''} valueText={name || tr({ zh: '选择物件', en: 'Select object' })} disabled={!objects.length} items={objects.map((o, i) => ({ value: o.id, label: `${tr(PUZZLES[o.kind])} ${i + 1}` }))} onChange={id => { cancel(); setSelected(id); }} />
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
            <div className="space-row"><button className="space-control" onClick={duplicate} disabled={objects.length >= MAX_OBJECTS}><Copy size={16} />{tr({ zh: '复制', en: 'Duplicate' })}</button><button className="space-control space-delete" onClick={remove}><Trash2 size={16} />{tr({ zh: '删除', en: 'Delete' })}</button></div>
          </> : null}
          <SettingSwitch value={snap} onChange={setSnap} label={tr({ zh: '网格吸附', en: 'Snap to grid' })} />
        </aside>
      </>;
      case 'travel':return <>
          {navigation==='car' && <Shortcut icon={<Box/>} label={tr({zh:'拆解 Cybercab',en:'Explore Cybercab'})} onClick={inspectCab}/>}
          {ride && <RideControls ride={ride} bike={navigation==='bike'} action={value=>scene.current?.rideAction(value)} dismount={()=>navigate('walk')} />}
          {navigation === 'drone' && <div className="space-flight-settings space-row">
            <FlightControls city={environment==='shanghai'} plan={flightPlan} action={value=>scene.current?.flightAction(value)} />
            <label className="space-altitude">{tr({ zh: '高度', en: 'Height' })}<NumberCommitInput className="space-flight-input" value={altitude} min={scene.current?.droneMinHeight ?? 1} max={DRONE_MAX_HEIGHT} step={1} aria-label={tr({ zh: '无人机高度（米）', en: 'Drone height in metres' })} title={tr({ zh: '相对场景基准面，输入后按回车确认', en: 'Relative to the scene datum. Press Enter to apply.' })} onFocus={() => scene.current?.cancel()} onCommit={height => scene.current?.setDroneHeight(height)} /><span>m</span></label>
            <div className="space-flight-speed">
              <NumberCommitInput className="space-flight-input" value={droneSpeed} min={DRONE_MIN_SPEED} max={DRONE_MAX_SPEED} allowDecimal step="any" inputMode="decimal" aria-label={tr({ zh: '飞行速度（米/秒）', en: 'Flight speed in metres per second' })} title={tr({ zh: `自定义速度 ${DRONE_MIN_SPEED}–${DRONE_MAX_SPEED} m/s，按回车确认`, en: `Custom speed ${DRONE_MIN_SPEED}–${DRONE_MAX_SPEED} m/s. Press Enter to apply.` })} onFocus={() => scene.current?.cancel()} onCommit={changeDroneSpeed} />
              <CompactSelect variant="plain" label="m/s" value={droneSpeed} valueText={`${droneSpeed} m/s`} ariaLabel={tr({ zh: '快捷飞行速度', en: 'Preset flight speed' })} items={DRONE_SPEEDS.map(value => ({ value, label: `${value} m/s` }))} onChange={changeDroneSpeed} />
            </div>
          </div>}
      </>;
    }
  };

  return (
    <main className="cube-space" data-immersive={immersive || undefined} data-hide-controls={immersive && hiddenControls || undefined}
      data-navigating={navigating||undefined} data-open={panel??undefined} data-glisse-refraction="off">
      {workshop && <CybercabWorkshop onClose={()=>setWorkshop(false)}/>}
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>void importLayout(e.target.files?.[0])}/>
      {header}
      <div className="space-feedback">
      {sceneReady && cabState && <div className="space-load-status" role={cabState==='error'?'alert':'status'}>
        {cabState==='loading'?<LoadingIndicator>{tr({zh:'正在加载 Cybercab…',en:'Loading Cybercab…'})}</LoadingIndicator>
          :tr({zh:'车辆加载失败，请重新选择乘车。',en:'Could not load Cybercab. Select Ride to try again.'})}
      </div>}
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

        {storage!=='saved' && panel!=='more' && <div className="space-message" role="alert">{saveStatus}</div>}
        {photo && <div className="space-load-status" role="status">{photo==='saving'?tr({zh:'正在保存…',en:'Saving…'}):
          photo==='ready'?tr({zh:'已拍照',en:'Captured'}):tr({zh:'拍照失败，请重试',en:'Could not save photo. Try again.'})}</div>}
      </div>
      <div className="space-workspace">
        <div ref={host} data-glisse-backdrop="" className="space-canvas" onPointerDownCapture={()=>{
          if (panel!=='editor'||!active) setPanel(null);
        }} role="region" aria-label={tr({zh:'三维魔方空间',en:'3D cube space'})}/>
        {city && !localView && !sceneReady && !assetError && !unavailable && <ShanghaiPoster camera={camera??'northBund'}/>}
        {sceneReady && !placing && <>
          {!immersive && <SpaceCorners panel={panel} toggle={toggle} city={city} disabled={!sceneReady} zoom={zoom}
            setZoom={value=>scene.current?.setZoom(value)} reset={resetView} cruising={cruising} stopCruise={startCruise}/>}
          {city && cruising ? <CruiseChoices view={cruiseView} select={view=>{
            setCruiseView(view);
            scene.current?.setCruiseView(view);
          }}/> : <TravelChoices mode={navigation} city={city} select={navigate}/>}
          {navigating && <div className="space-travel-status">
            {navigation==='car' && <GlassButton icon={<Box/>} size="lg" className="touch-target"
              onClick={inspectCab} aria-haspopup="dialog" title={tr({zh:'拆解 Cybercab',en:'Explore Cybercab'})}>Cybercab</GlassButton>}
            {visiting && <GlassButton icon={<Footprints/>} size="lg" className="touch-target"
              onClick={()=>{scene.current?.takeOver();host.current?.querySelector('canvas')?.focus({preventScroll:true});}}>
              {tr({zh:'自己走',en:'Walk freely'})}
            </GlassButton>}
            {ride && <GlassButton size="lg" className="touch-target" icon={ride.auto||ride.speed>0?<Pause/>:<Play/>}
              onClick={()=>scene.current?.rideAction(ride.auto||ride.speed>0?'pause':'auto')}
              aria-label={ride.auto||ride.speed>0?tr({zh:'停车',en:'Stop'}):tr({zh:'出发',en:'Go'})}/>}
            {(city || navigation==='drone') && <GlassButton size="lg" icon={navigation==='bike'?<Bike/>:ride?<CarFront/>:navigation==='drone'?<Drone/>:<Footprints/>}
              className="touch-target" aria-expanded={panel===travelPanel} onClick={()=>toggle(travelPanel)} data-space-panel={travelPanel}>
              {ride ? ride.speed+' km/h' : navigation==='drone' ? altitude+' m' : walkTitle}
              <ChevronRight/>
            </GlassButton>}
            {immersive && <MouseLookButton host={host}/>}
          </div>}
          {compact && tour}
        </>}
        {navigating && !unavailable && <div className="space-navigation" aria-label={tr({ zh:'镜头操作',en:'Camera navigation'})}>
          <div className="space-direction-pad" data-navigation={navigation}>
            {[
              ...(navigation==='drone' && touch ? [] : DIRECTION_BUTTONS).map(direction => ({
                id: navigation === 'drone' ? direction.look : direction.move,
                icon: direction.icon,
                label: navigation === 'drone' ? direction.lookLabel : ride
                  ? direction.move === 'forward' ? (navigation==='bike' ? {zh:'蹬车',en:'Pedal'} : {zh:'加速',en:'Accelerate'})
                  : direction.move === 'back' ? {zh:'刹车或倒退',en:'Brake or reverse'}
                  : direction.move === 'left' ? {zh:'向左转',en:'Steer left'} : {zh:'向右转',en:'Steer right'}
                  : direction.label,
                shortcut: navigation === 'drone' ? direction.arrow : `${direction.key} / ${direction.arrow}`,
              })),
              ...(navigation === 'drone' ? [
                { id: 'up', icon: ArrowUpFromLine, label: { zh: '上升', en: 'Ascend' }, shortcut: 'R / E' },
                { id: 'down', icon: ArrowDownToLine, label: { zh: '下降', en: 'Descend' }, shortcut: 'F / Q' },
                ...DIRECTION_BUTTONS.map(direction => ({ id: direction.move, icon: touch ? direction.icon : null, label: direction.label, shortcut: direction.key })),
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

      {panel && <SpacePanel key={panel} name={panel} title={title[panel]} close={dismiss}>
        {city && (panel==='places' || panel==='walkStart' || panel==='travel') &&
          <Shortcut icon={<MapPin/>} label={title.map} hint={<ChevronRight/>} disabled={!sceneReady} onClick={()=>toggle('map')}/>}
        {panelContent()}
      </SpacePanel>}
      {panel!=='help' && <div className="sr-only">{shortcuts}</div>}
      {city && <a className="space-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
    </main>
  );
}
