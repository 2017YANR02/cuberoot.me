'use client';

import { spaceHidden, watchSpaceWindow } from './space-window';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { GlassButton, GlassSlider } from '@cuberoot/app-ui/appearance';
import { AtlasShortcut, MoreTools, Shortcut, SpaceCorners, SpaceHeader, SpacePanel, useSpacePanels, type Panel, type Photo } from './SpaceChrome';
import { PlaybackSettings, SettingSwitch, SpaceWeather } from './SpaceWeather';
import { ShanghaiExploreMap, ShanghaiMiniMap, type MapPinLocation } from './ShanghaiExploreMap';
import { VesselInspector } from './VesselInspector';
import { ShipHelp, VesselControls } from './VesselControls';
import { vesselSpecs, type VesselKind } from './vessels/specs';
import type { SwimStatus } from './space-swim';
import type { VesselInfo } from './space-vessel-ride';
import { CarWorkshop } from './road-fleet/CarWorkshop';
import { Garage, carNames } from './road-fleet/Garage';
import type { CarModel, FleetModel } from './road-fleet/kit';
import MoreToggle from '@/components/MoreToggle';
import { useSearchParams } from 'next/navigation';
import { createLoader, useQueryStates, parseAsStringEnum } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { SpaceRecoveryBoundary } from './SpaceRecoveryBoundary';
import { createStore } from 'zustand/vanilla';
import { lazy, memo, Suspense, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpFromLine, Bike, Motorbike, Box, CarFront, ChevronRight,
  Compass, Copy, Crosshair, Drone, Expand, Footprints, House, MapPin, Minus, Move, Pause, Play, Plus, Redo2,
  RotateCcw, RotateCw, Ship, Trash2, Undo2, Waves,
} from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { CompactSelect } from '@/components/CompactSelect';
import { ClearButton } from '@/components/ClearButton';
import NumberCommitInput from '@/components/NumberCommitInput';
import { Tooltip } from '@/components/Tooltip';
import { persistItem, readPersistedItem } from '@/lib/safe-storage';
import { tr, useLang } from '@/i18n/tr';
import { checkedControls, defaultControls, hasPerspective, loadControls, nextSpeed, TRAVEL_DIRECTIONS, TRAVEL_KEY, type TravelSettings, type ControlMode } from './space-travel-settings';
import { SpeedControl, TravelSpeed } from './TravelSpeed';
import { DRONE_MAX_HEIGHT, SpaceScene, type Mode, type Navigation, type ShipState, type View, type WalkState } from './space-scene';
import {
  commitLayout, DESTINATIONS, ENVIRONMENTS, type Environment, INITIAL_LAYOUT, isPuzzleKind, layoutTime, validSceneTime,
  MAX_OBJECTS, MAX_OBJECT_MOVES, MAX_LAYOUT_BYTES, movePosition, parseLayout, PUZZLES, ROOMS, SPACE_KEY, travelHistory,
  type Destination, type History, type PuzzleKind, type RoomStyle, type SpaceObject,
} from './space-state';
import { CompanyTourControls } from './CompanyTourControls';
import type { CompanyTour } from './space-company-tour';
import { companyLayout, companyPlaces, companyViews, restoreRoom, type CompanyPlace } from './space-company';
import address from './space-company-address.json';
import { turnButtons } from './space-turn';
import { saveSpaceFile } from './space-photo';
import { loadOutfit, OUTFIT_KEY, type Outfit } from './space-bund-outfit';
import { loadSound, SOUND_KEY, type SoundSettings } from './space-travel-audio';
import {
  SPACE_QUALITY_KEY, flushSpaceSessionSave, loadSpaceQuality, loadSpaceSession, loadSpaceTab, saveSpaceTab, saveSpaceQuality, scheduleSpaceSessionSave,
  clearStaleSessionWeather, loadTabPadBlock, saveTabPadBlock,
  type SpaceEditorMode, type SpaceQuality, type SpacePlayerSnapshot,
} from './space-save';
import type { FlightPlan } from './space-bund-drone';
import { isTourStart, type TourStart } from './space-bund-trails';
import { CruiseChoices, FlightControls, MouseLookButton, PerspectiveChoices, RideControls, RideHelp, TravelChoices, WalkTours, travelModes, walkStarts, type TravelMode } from './ShanghaiTravel';
import type { CruiseView } from './space-shanghai-sailing';
import { rideSpeedDigits, stops, type RideInfo, type Vehicle } from './space-bund-journey';
import { ShanghaiPoster } from './ShanghaiLoading';
import { useIsMobile, useMediaQuery } from '@/hooks/useIsMobile';
import ShanghaiViews, { BundTour, inTour } from './ShanghaiViews';
import { useShanghaiJournal } from './space-shanghai-landmarks-journal';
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

const DIRECTION_LABELS = {
  forward: { glyph: '↑', icon: ArrowUp, label: { zh: '向前', en: 'Move forward' }, lookLabel: { zh: '镜头上仰', en: 'Tilt camera up' } },
  left: { glyph: '←', icon: ArrowLeft, label: { zh: '向左', en: 'Move left' }, lookLabel: { zh: '镜头左转', en: 'Turn camera left' } },
  back: { glyph: '↓', icon: ArrowDown, label: { zh: '向后', en: 'Move backward' }, lookLabel: { zh: '镜头下俯', en: 'Tilt camera down' } },
  right: { glyph: '→', icon: ArrowRight, label: { zh: '向右', en: 'Move right' }, lookLabel: { zh: '镜头右转', en: 'Turn camera right' } },
};
const DIRECTION_BUTTONS = TRAVEL_DIRECTIONS.map(binding => ({ ...binding, ...DIRECTION_LABELS[binding.move] }));

type TravelStart = TravelMode | FleetModel | 'flyby' | 'visit' | 'antonis';
const travelViews = parseAsStringEnum<TravelStart>([...travelModes,'flyby','visit','antonis','u9x','tractor']);
const CityAtlas = lazy(() => import('./atlas/CityAtlas'));
const cityViews = parseAsStringEnum(Object.keys(SHANGHAI_VIEWS) as ShanghaiView[]);
const destination = { shanghai: cityViews, travel: travelViews, company: parseAsStringEnum(companyPlaces) };
const readDestination = createLoader(destination);

// A local review link opens a city camera without replacing the saved room
// or objects. The environment selector still controls the stored layout.
type WorkshopProps={workshop:CarModel|null;setWorkshop:(model:CarModel|null)=>void};
export function LinkedSpacePage(props:WorkshopProps) {
  const [requested, setLink] = useQueryStates(destination);
  const committed = useSearchParams();
  // A shallow Next transition can replay the old search params between an
  // optimistic garage choice and its commit. Only land a camera once the
  // router commits it. Offline, nuqs' React adapter is itself the router.
  // Clearing a link should release the old camera immediately. Otherwise
  // selecting 406 can load company-shanghai before company-original.
  const cleared = requested.shanghai === null && requested.travel === null && requested.company === null;
  const link = process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1' || !committed || cleared
    ? requested : readDestination(committed);
  // A destination switch must clear the old travel mode in the same update.
  return <SpacePage {...props} camera={link.company ? null : link.shanghai}
    motion={link.company ? null : link.travel} companyPlace={link.company}
    selectCamera={(key, mode) => void setLink({ shanghai: key, travel: mode ?? null, company: null })}
    selectCompany={company => void setLink({ company, shanghai: null, travel: null })} />;
}

type SpacePageProps = WorkshopProps & {
  camera?: ShanghaiView | null; motion?: TravelStart | null;
  companyPlace?: CompanyPlace | null;
  selectCompany?: (key: CompanyPlace) => void;
  selectCamera?: (key: ShanghaiView | null, mode?:TravelStart) => void;
};
export default function SpacePage({ camera, motion, selectCamera, companyPlace, selectCompany, workshop, setWorkshop }: SpacePageProps) {
  const host = useRef<HTMLDivElement>(null);
  const landing = useRef(camera);
  const firstView = useRef(true);
  const garageChoice=useRef<{camera:ShanghaiView;model:CarModel}|null>(null);
  const updatedTrip=useRef<{camera:ShanghaiView;motion:TravelStart}|null>(null);
  useEffect(() => { landing.current = camera; }, [camera, motion]);
  const { panel, toggle, setPanel, dismiss } = useSpacePanels(() => host.current?.querySelector('canvas'));
  const [worldMap, setWorldMap] = useState(false);
  const gamePaused = panel==='pause' || worldMap;
  const [localView, setLocalView] = useState<View | null>(null);
  const scene = useRef<SpaceScene | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const pending = useRef<PuzzleKind | null>(null);
  const restoredSession = useRef<SpacePlayerSnapshot | null>(null);
  const [rendererGeneration, setRendererGeneration]=useState(0);
  const [streamIssue,setStreamIssue]=useState<'detail'|'base'|null>(null);
  const [history, setHistory] = useState<History>({ past: [], current: INITIAL_LAYOUT, future: [] });
  const [selected, setSelected] = useState<string | null>(null);
  const [kind, setKind] = useState<PuzzleKind>('333');
  const [placing, setPlacing] = useState(false);
  const [mode, setMode] = useState<Mode>('translate');
  const [snap, setSnap] = useState(false);
  const [inverse, setInverse] = useState(false);
  const [turnBlocked, setTurnBlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [officeTour, setOfficeTour] = useState<CompanyTour | null>(null);
  const [ride, setRide] = useState<RideInfo | null>(null);
  const [viewRestricted,setViewRestricted]=useState(false);
  // Publish the digits with the instrument textures without forcing a page render.
  const [rideMeter] = useState(()=>createStore<string>(()=>''));
  const speedRef = useCallback((node:HTMLSpanElement|null)=>{
    if (!node) return;
    node.textContent=rideMeter.getState();
    return rideMeter.subscribe(text=>{ node.textContent=text; });
  },[rideMeter]);
  const [navigation, setNavigation] = useState<Navigation>('orbit');
  const [vessel,setVessel] = useState<VesselInfo|null>(null);
  const [shipState,setShipState] = useState<ShipState>(null);
  const [inspectedRide,inspectRide] = useState<VesselKind|'motorcycle'|null>(null);
  const inspecting=!!workshop || inspectedRide!==null;
  const inspectMotorcycle=tr({zh:'拆解摩托车',en:'Explore motorcycle parts'});
  function openRide() {
    setPanel(null);
    if (vessel) inspectRide(vessel.kind);
    else if (navigation==='motorcycle') inspectRide('motorcycle');
  }
  function inspectCab(model:CarModel) {
    // The workshop pushes a history entry. Capture the exact departure
    // pose on the previous entry before it loses its navigation key.
    saveSession(true);
    setPanel(null);
    setWorkshop(model);
  }
  function chooseCar(model:CarModel) {
    setPanel(null);
    pending.current=null;
    setPlacing(false);
    setSelected(null);
    garageChoice.current=camera ? {camera,model} : null;
    scene.current?.chooseCar(model);
  }
  // The garage intercepts steering and braking even before a vehicle is
  // selected. Park the road vehicle for the entire chooser-to-workshop flow.
  const choosingCar=!inspecting && panel==='garage' && !!ride;
  const suspendRide=inspecting || choosingCar;
  const panelOpen=useRef(false);
  useLayoutEffect(()=>{
    // Include dismiss, direct setPanel(null) and toggling the same panel.
    const closed=panelOpen.current && panel===null;
    panelOpen.current=panel!==null;
    if (closed && !suspendRide && !gamePaused) scene.current?.resumeGamepadAfterPanel?.();
  },[panel,suspendRide,gamePaused]);
  useEffect(()=>{
    scene.current?.inspectVehicle(suspendRide,choosingCar);
  },[suspendRide,choosingCar,ready]);
  // Keep the canvas out of the focus order during chooser -> workshop.
  useEffect(()=>{
    if (!suspendRide) return;
    return ()=>{
      const canvas=host.current?.querySelector('canvas');
      requestAnimationFrame(()=>{
        if (canvas?.isConnected && !canvas.closest('[data-open]')) canvas.focus({preventScroll:true});
      });
    };
  },[suspendRide,ready]);
  const [outfit, setOutfit] = useState(loadOutfit);
  const [sound, setSound] = useState(loadSound);
  const [crossing, setCrossing] = useState(false);
  const [altitude, setAltitude] = useState(0);
  const [visiting, setVisiting] = useState(false);
  const [hiddenControls, setHiddenControls] = useState(false);
  const [photo, setPhoto] = useState<Photo>(null);
  const [nearbyVehicle,setNearbyVehicle]=useState<Vehicle | 'ship'>();
  const [streetWalk,setStreetWalk]=useState(false);
  const [waypoint,setWaypoint]=useState<MapPinLocation>();
  const [swim,setSwim]=useState<SwimStatus|null>(null);
  const [walkBlocked,setWalkBlocked]=useState(false);
  const [flightPlan, setFlightPlan] = useState<FlightPlan>(null);
  const [immersive, setImmersive] = useState(false);
  const [controls, setControls] = useState(()=>loadControls());
  const currentControls=useRef(controls);
  const [quality, setQuality] = useState<SpaceQuality>(loadSpaceQuality);
  const navigating = navigation !== 'orbit';
  const [zoom, setZoom] = useState(50);
  const [walkState, setWalkState] = useState<WalkState>(null);
  const [cabState, setCabState] = useState<'loading' | 'error' | 'occupied' | null>(null);
  // Commit the share link only after the garage actually hands us the car.
  // Following our own update as a fresh landing would teleport the player.
  useEffect(()=>{
    const choice=garageChoice.current;
    if (!choice || !camera || !selectCamera || !ride || navigation!=='car' || cabState ||
        camera!==choice.camera || (ride.model??'cybercab')!==choice.model) return;
    garageChoice.current=null;
    const next=choice.model==='cybercab'?'car':choice.model;
    if (motion===next) return;
    updatedTrip.current={camera,motion:next};
    selectCamera(camera,next);
  },[navigation,ride,cabState,camera,motion,selectCamera]);
  const [cityState, setCityState] = useState<'loading' | 'ready' | 'error' | null>(null);
  const [roomState, setRoomState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [assetProgress, setAssetProgress] = useState<{ room: SpaceAssetProgress | null; city: SpaceAssetProgress | null }>({ room: null, city: null });
  const [cruising, setCruising] = useState(false);
  const [cruiseView, setCruiseView] = useState<CruiseView>('air');
  const [storage, setStorage] = useState<'saved' | 'blocked' | 'failed'>('saved');
  const [message, setMessage] = useState<'import' | 'size' | 'time' | 'limit' | 'weather' | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const objects = history.current.objects;
  const previewCity = !!camera && history.current.environment !== 'shanghai';
  const displayLayout = useMemo(() => companyPlace ? companyLayout(history.current)
    : previewCity ? { ...history.current, environment: 'shanghai' as const }
    : history.current, [companyPlace, previewCity, history.current]);
  const room = displayLayout.room ?? 'minimal';
  const environment = displayLayout.environment ?? 'original';
  const weather = history.current.weather ?? 'sunny';
  const city = environment === 'shanghai';
  const company = room === 'company' && environment === 'original';
  const canFilm = city || company;
  const atlasMode=navigation==='car'&&ride?.model&&ride.model!=='cybercab'?ride.model:navigation;
  const droneMode = city ? 'drone' : 'indoorDrone';
  const droneSpeed = (controls[droneMode] ?? defaultControls(droneMode)).speed;
  const controlMode:ControlMode = navigation==='drone' ? droneMode : navigation==='orbit' ? 'cruise' : navigation;
  const settings = controls[controlMode] ?? defaultControls(controlMode);
  const limit = navigation==='drone' && flightPlan ? scene.current?.flightLimit : undefined;
  const speedProps = {mode:controlMode, settings, change:changeSettings, limit};
  const perspective = hasPerspective(controlMode) && (navigation==='drone' || !!ride);
  const following = controls[controlMode]?.chase ?? ride?.chase ?? false;

  // A failed deep link leaves a temporary orbit lens after its load promise
  // settles. Keep both the retry URL and the last usable trip until dismissed.
  const failedLanding = ((motion==='ship' || motion==='antonis') && (shipState==='loadError' || shipState==='boardingError')) ||
    ((motion==='walk' || motion==='visit') && (walkState==='error' || walkState==='guideError'));
  function sessionInput(paused = false) {
    if (companyPlace && displayLayout !== history.current) return null;
    const player = scene.current?.getPlayerSnapshot?.('checkpoint');
    if (!player || scene.current?.saveSuspended || (failedLanding && player.navigation==='orbit')) return null;
    return {
      ...player,
      environment,
      room,
      weather,
      weatherMotion: history.current.weatherMotion,
      timeOfDay: layoutTime(history.current),
      riverColor: history.current.riverColor,
      bridgeLight: history.current.bridgeLight,
      editorMode: mode as SpaceEditorMode,
      controlMode,
      controls,
      sound,
      quality,
      paused: gamePaused || paused,
      discovered: journal.discovered,
    };
  }
  function saveSession(flush = false, paused = false) {
    const input = sessionInput(paused);
    if (!input) return;
    if (camera || motion) saveSpaceTab(input);
    // Failed layout recovery leaves a temporary default room on screen.
    // Preserve its owner's last valid journey as well as their layout.
    if (previewCity || storage==='blocked') return;
    if (flush) flushSpaceSessionSave(input);
    else scheduleSpaceSessionSave(input);
  }
  const active = objects.find(o => o.id === selected);
  const assetError = roomState === 'error' || (environment === 'shanghai' && cityState === 'error');
  const sceneReady = ready && roomState === 'ready' && (environment !== 'shanghai' || cityState === 'ready') && !unavailable;
  const inlineAtlas = city && sceneReady && selectCamera;
  const atlasShortcut = <AtlasShortcut href={inlineAtlas ? '/space/atlas?region=shanghai&view='+atlasMode : '/space/atlas'}
    onOpen={inlineAtlas ? showAtlas : undefined}/>;
  const journal = useShanghaiJournal({ scene, camera, navigation, cityReady: sceneReady && city,
    active: sceneReady && city && !gamePaused && !inspecting && !cruising && !walkState && !cabState && !shipState &&
      (!localView || localView === 'huangpu') });
  const turnLimitReached = (active?.moves?.length ?? 0) >= MAX_OBJECT_MOVES;
  const pendingCity = environment === 'shanghai' && cityState !== 'ready';
  const downloadingCity = pendingCity && assetProgress.city?.phase === 'download';
  const downloading = downloadingCity ? assetProgress.city : roomState !== 'ready' && assetProgress.room?.phase === 'download' ? assetProgress.room : null;
  const preparing = !downloading && (pendingCity && assetProgress.city?.phase === 'prepare' || roomState !== 'ready' && assetProgress.room?.phase === 'prepare');
  const localModel = typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const downloadLabel = downloadingCity
    ? tr(localModel ? { zh: '正在加载本地城市模型', en: 'Loading local city model' } : { zh: '正在下载城市模型', en: 'Downloading city model' })
    : tr(localModel ? { zh: '正在加载本地房间模型', en: 'Loading local room model' } : { zh: '正在下载房间模型', en: 'Downloading room model' });

  // A background tab completing a city load must never rewrite another
  // tab's preference. Persist only on a user action, merging changed fields.
  const rememberControls=useCallback((mode:ControlMode,update:Partial<TravelSettings>)=>{
    const previous=currentControls.current;
    const latest=loadControls(previous);
    // A speed change here must not adopt a camera just chosen in another tab.
    const changed=(base:typeof previous)=>checkedControls(mode,{...(base[mode]??defaultControls(mode)),...update});
    currentControls.current={...previous,[mode]:changed(previous)};
    setControls(currentControls.current);
    persistItem(TRAVEL_KEY,JSON.stringify({...latest,[mode]:changed(latest)}));
  },[]);
  function changeSettings(update:Partial<TravelSettings>) {
    rememberControls(controlMode,update);
  }
  function choosePerspective(follow:boolean) {
    scene.current?.setPerspective(follow);
    if (panel==='travel' || panel==='lens') {
      setPanel(null);
      requestAnimationFrame(()=>host.current?.querySelector('canvas')?.focus({preventScroll:true}));
    }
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
  function openMap() {
    scene.current?.openMap();
    toggle('map');
  }
  function startWalk(guide:boolean) {
    navigate('walk');
    if (guide) scene.current?.startVisit();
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
      startWalk(guide);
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
    if (photo==='saving' || !sceneReady || !scene.current || !canFilm) return;
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
    setPanel(null);
    setPhoto('saving');
    try {
      const createdAt = Date.now();
      const frame = city ? journal.photoFrame() : undefined;
      const image = await scene.current.captureCity();
      saveSpaceFile(image, (company ? 'company-' : 'shanghai-')+new Date(createdAt).toISOString().replace(/[:.]/g,'-')+'.png');
      if (frame) await journal.rememberPhoto(image, createdAt, frame.view);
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
    if (companyPlace) selectCamera?.(null);
    setHistory(h => travelHistory(h, direction));
  }
  function startCompanyTour() {
    if (!company || !sceneReady) return;
    setPanel(null);
    cancel();
    setSelected(null);
    setLocalView(null);
    scene.current?.startCompanyTour();
  }
  function goToView(view: View) {
    setPanel(null);
    // Choosing a room supersedes the launch camera. Loading that room
    // must not replay a linked city walk or move the user back outdoors.
    const inCity=Object.hasOwn(SHANGHAI_VIEWS,view);
    landing.current=inCity ? view as ShanghaiView : null;
    setLocalView(inCity ? null : view);
    cancel();
    if (company && companyPlace && selectCompany) {
      const place = companyPlaces.find(key => companyViews[key] === view);
      if (place && place !== companyPlace) { selectCompany(place); return; }
    }
    scene.current?.view(view, company);
  }
  function chooseRoom(key: RoomStyle) {
    cancel();
    setPanel(null);
    setSelected(null);
    restoredSession.current = null;
    landing.current = null;
    if (camera || motion || companyPlace) selectCamera?.(null);
    const view = key === 'company' ? 'interior' : 'home';
    setLocalView(view);
    // Don't call view() on a deferred Shanghai room we are retiring. The new
    // room chooses its initial camera in sync(), including on a cold start.
    if (key === 'company' && company) {
      if (roomState === 'error') retryAssets();
      else scene.current?.view('interior', true);
    } else if (key !== 'company' && !companyPlace) scene.current?.view(view);
    setHistory(h => {
      const next = { ...h.current, timeOfDay: layoutTime(h.current), room: key };
      return commitLayout(h, key === 'company' ? companyLayout(next) : next);
    });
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
    else goToView(company ? 'interior' : environment === 'island' ? 'island' : 'home');
  }
  function switchScene(next: Environment) {
    cancel();
    setPanel(null);
    setLocalView(null);
    restoredSession.current = null;
    landing.current = null;
    if (camera || motion || companyPlace) selectCamera?.(null);
    setHistory(h => {
      // Returning outside reinstates the previous residence, without touching
      // objects, weather or the stored company tour in undo history.
      const prior = h.past.findLast(item => item.room !== 'company');
      const room = next === 'shanghai' && h.current.room === 'company' ? prior?.room ?? 'minimal' : h.current.room;
      return commitLayout(h, { ...h.current, room, environment: next });
    });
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
  function restartGraphics() {
    setPanel(null);
    setRoomState('loading');
    setCityState(null);
    setStreamIssue(null);
    setAssetProgress({room:null,city:null});
    setNavigation('orbit');
    rideMeter.setState('');
    setRide(null);setVessel(null);setSwim(null);setNearbyVehicle(undefined);
    setShipState(null);setWalkState(null);setCabState(null);
    setWalkBlocked(false);setFlightPlan(null);setVisiting(false);setCruising(false);
    setUnavailable(false);
    firstView.current=true;
    setRendererGeneration(previous=>previous+1);
  }
  function retryAssets() {
    if (sceneReady) restoredSession.current=scene.current?.getPlayerSnapshot('checkpoint') ?? null;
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
      const next = restoreRoom(parseLayout(await upload.text()));
      restoredSession.current = null;
      landing.current = null;
      if (camera || motion || companyPlace) selectCamera?.(null);
      cancel();
      setHistory(h => commitLayout(h, next));
      setSelected(null);
      setMessage(null);
    } catch (error) { setMessage(error instanceof Error && error.message === 'timeOfDay' ? 'time' : error instanceof Error && error.message === 'size' ? 'size' : 'import'); }
    if (file.current) file.current.value = '';
  }

  useEffect(() => {
    const tab = camera && !companyPlace ? loadSpaceTab() : null;
    const session = tab ?? loadSpaceSession();
    restoredSession.current = session;
    journal.restore(session);
    if (session) {
      // Preferences apply to every journey. A linked trip may have newer
      // preferences than the checkpoint of a different, previously saved room.
      currentControls.current=loadControls(session.controls);
      setControls(currentControls.current);
      if (!readPersistedItem(SOUND_KEY)) setSound(session.sound ?? loadSound());
      if (!readPersistedItem(SPACE_QUALITY_KEY)) setQuality(session.quality ?? 'auto');
      if (session.editorMode) setMode(session.editorMode);
    }
    try {
      const saved = localStorage.getItem(SPACE_KEY);
      const current = saved ? restoreRoom(parseLayout(saved)) : INITIAL_LAYOUT;
      // Layout writes are synchronous. A debounced snapshot may still belong
      // to the previous space when the tab was closed mid-transition.
      const sameSpace = !saved || !session || ((!session.room || session.room === (current.room ?? 'minimal'))
        && (!session.environment || session.environment === (current.environment ?? 'original')));
      if ((!sameSpace || camera || motion || companyPlace) && !tab) restoredSession.current = null;
      if (session && sameSpace && !tab) {
        const restored = { ...current };
        if (session.environment) restored.environment = session.environment;
        if (session.room) restored.room = session.room;
        if (session.weather) restored.weather = session.weather;
        if (session.weatherMotion !== undefined) restored.weatherMotion = session.weatherMotion;
        if (session.timeOfDay) restored.timeOfDay = session.timeOfDay;
        if (session.riverColor) restored.riverColor = session.riverColor;
        if (session.bridgeLight) restored.bridgeLight = session.bridgeLight;
        setHistory({ past: [], current: restoreRoom(restored), future: [] });
      } else if (tab?.environment==='shanghai') {
        // Keep the linked visit's sky without moving the user's saved room.
        const {weather,weatherMotion,timeOfDay,riverColor,bridgeLight}=tab;
        setHistory({past:[],current:{...current,weather,weatherMotion,timeOfDay,riverColor,bridgeLight},future:[]});
      } else if (saved) setHistory({ past: [], current, future: [] });
    } catch { setStorage('blocked'); }
    setReady(true);
  }, []);
  type LayoutWrite = { stored: History['current']; shown: History['current'] };
  const previousLayout = useRef<LayoutWrite | null>(null);
  const syncSavedWeather = useEffectEvent((previous: LayoutWrite) => {
    if (displayLayout === history.current) clearStaleSessionWeather(previous.stored, previous.shown, history.current);
  });
  useEffect(() => {
    if (!ready || storage === 'blocked') return;
    const previous = previousLayout.current;
    const saved = persistItem(SPACE_KEY, JSON.stringify(history.current));
    // A failed layout write may still have produced a newer, smaller checkpoint.
    previousLayout.current = { stored: saved || !previous ? history.current : previous.stored, shown: history.current };
    setStorage(saved ? 'saved' : 'failed');
    if (saved && previous) syncSavedWeather(previous);
  }, [history.current, ready, storage]);
  // The scene outlives the current panel. Use the same opener and focus
  // restoration as K, including when the input device changes mid-pause.
  const pauseFromController = useEffectEvent(() => {
    if (worldMap || inspecting || !city || !sceneReady || host.current?.closest('.cube-space[inert]')) return;
    if (panel==='pause') dismiss();
    else if (!panel) toggle('pause');
  });
  const saveOnDeparture = useEffectEvent(() => {
    if (ready && sceneReady) saveSession(true, true);
  });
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
        unavailable: () => {
          if (scene.current!==world) return;
          restoredSession.current=world.getPlayerSnapshot('checkpoint');
          setUnavailable(true);
        },
        contextRestored: () => { if (scene.current===world) restartGraphics(); },
        streamIssue:setStreamIssue,
        pause: () => pauseFromController(),
        navigation: (next,street) => {
          setNavigation(next);
          setStreetWalk(street);
          if (next==='orbit') setPanel(p=>p==='travel'||p==='walkStart'||p==='pace'?null:p);
        },
        ride: value => {
          rideMeter.setState(value ? rideSpeedDigits(value)+' km/h' : '');
          setRide(value);
        },
        vessel:setVessel,
        shipState:setShipState,
        nearbyVehicle:setNearbyVehicle,
        visiting: setVisiting,
        officeTour: setOfficeTour,
        flightPlan: setFlightPlan,
        perspective: (mode,chase) => rememberControls(mode,{chase}),
        viewRestriction: setViewRestricted,
        altitude: setAltitude,
        weatherError: () => setMessage('weather'),
        walkState: setWalkState,
        walkBlocked:setWalkBlocked,
        swimming:setSwim,
        cabState: setCabState,
        landing: () => landing.current,
        cityState: setCityState,
        roomState: setRoomState,
        assetProgress: (asset, progress) => setAssetProgress(current => ({ ...current, [asset]: progress })),
        cruising: setCruising,
        zoom: setZoom,
      });
      scene.current = world;
      if (rendererGeneration===0) world.restoreGamepadBlock?.(loadTabPadBlock());
      world.audio?.settings(sound);
      world.setQuality?.(quality);
    } catch { setUnavailable(true); return; }
    const release=(event:PageTransitionEvent)=>{
      // Chromium can dispatch pagehide to Window in registration order even
      // with capture. Checkpoint and release in one listener, in that order.
      try {
        if (scene.current===world) {
          saveOnDeparture();
          saveTabPadBlock(world.interruptedGamepadMask?.());
        }
      } finally {
        // BFCache keeps this document live. On reload, ignore any subsequent
        // visibilitychange once this world has been disposed.
        if (!event.persisted) {
          if (scene.current===world) scene.current=null;
          world.dispose();
        }
      }
    };
    window.addEventListener('pagehide',release);
    return () => {
      window.removeEventListener('pagehide',release);
      scene.current = null;
      world.dispose();
    };
  }, [ready, rendererGeneration, rideMeter, rememberControls]);
  useEffect(() => {
    scene.current?.sync(displayLayout, active?.id ?? null, mode, snap, placing);
  }, [displayLayout, active?.id, mode, snap, placing, ready, rendererGeneration]);
  // The office is interactive while its GLB loads. Apply a static camera once
  // after sync(), never again on asset readiness over a user's new heading.
  // Walking and drone snapshots still wait for the room's collision data.
  useEffect(() => {
    if (!ready || !company || companyPlace === 'tour') return;
    const session = restoredSession.current;
    if (session?.navigation === 'orbit' && scene.current?.restorePlayerSnapshot?.(session)) {
      restoredSession.current = null;
      return;
    }
    if (companyPlace) scene.current?.view(companyViews[companyPlace], true);
  }, [ready, rendererGeneration, company, companyPlace]);
  useEffect(() => {
    if (!ready) return;
    scene.current?.setTravelControls?.(controls);
    scene.current?.setDroneSpeed(droneSpeed);
  }, [controls, droneSpeed, ready, cityState, rendererGeneration]);
  useEffect(() => {
    if (!ready) return;
    scene.current?.setQuality?.(quality);
    // The quality preference is tiny and safe to write synchronously. Camera
    // and layout saves remain idle-scheduled below.
    saveSpaceQuality(quality);
  }, [quality, ready]);
  useEffect(() => {
    if (gamePaused && (!sceneReady || !city)) { setPanel(null); setWorldMap(false); }
    scene.current?.setPaused?.(gamePaused && sceneReady && city);
  }, [gamePaused, sceneReady, city, setPanel]);
  useEffect(() => { scene.current?.dress(outfit); }, [outfit, ready, rendererGeneration]);
  useEffect(() => { if (sceneReady) scene.current?.allowCrossing?.(crossing); }, [crossing, sceneReady, environment]);
  useEffect(() => {
    if (!sceneReady) { firstView.current = true; return; }
    const instant=firstView.current;
    firstView.current=false;
    // Space can now recover optional travel imports itself. A deep link may
    // start one before the page's startup watchdog has expired.
    if (instant) window.dispatchEvent(new Event('app-boot-stop'));
    const trip=updatedTrip.current;
    updatedTrip.current=null;
    garageChoice.current=null;
    if (!instant && trip && trip.camera===camera && trip.motion===motion) return;
    if (instant && restoredSession.current) {
      const session=restoredSession.current;
      restoredSession.current=null;
      if (scene.current?.restorePlayerSnapshot?.(session)) return;
    }
    if (company && companyPlace) {
      if (companyPlace === 'tour') {
        setLocalView(null);
        scene.current?.startCompanyTour(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        return;
      }
      setLocalView(companyViews[companyPlace]);
      return;
    }
    if (!camera || !landing.current) return;
    setLocalView(null);
    landCamera(camera, motion, instant);
  }, [camera, motion, company, companyPlace, sceneReady]);
  function landCamera(camera: ShanghaiView, motion: TravelStart | null | undefined, instant: boolean) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = motion==='visit' && !isTourStart(camera) ? 'regentDoor'
      : motion==='walk' ? walkEntrance(camera) : camera;
    // Free travel starts from the destination. A 450 ms camera tween would
    // otherwise put a vehicle on the street nearest the *previous* view.
    scene.current?.view(still && motion==='visit' && start==='regentDoor' ? 'regentLobby' : start, instant || !!motion);
    if (motion==='u9x' || motion==='tractor') scene.current?.chooseCar(motion);
    else if (motion==='car') scene.current?.chooseCar('cybercab');
    else if (motion==='ship'||motion==='antonis') {
      scene.current?.chooseVessel(motion==='antonis'?'antonis':'star');
      scene.current?.setNavigation('ship');
    } else if (motion==='flyby') {
      scene.current?.setNavigation('drone');
      if (!still) scene.current?.flightAction('flyby');
    } else if (motion==='visit') {
      scene.current?.setNavigation('walk');
      if (!still) scene.current?.startVisit();
    } else if (motion) scene.current?.setNavigation(motion);
  }
  function showAtlas() {
    setPanel(null);
    setWorldMap(true);
  }
  function closeAtlas() {
    setWorldMap(false);
    requestAnimationFrame(() => {
      const canvas = host.current?.querySelector('canvas');
      if (document.activeElement === document.body && canvas?.isConnected &&
          !canvas.closest('[inert],[data-open]')) canvas.focus({ preventScroll: true });
    });
  }
  function visitCity(key: ShanghaiView, mode: Navigation|FleetModel) {
    const target = mode === 'orbit' ? null : mode;
    closeAtlas();
    setPanel(null);
    setSelected(null);
    setLocalView(null);
    cancel();
    landing.current = key;
    // The query can already point at this destination even if the player
    // has since driven away. In that case no URL effect will be triggered.
    if (key === camera && target === (motion ?? null)) landCamera(key, target, true);
    else selectCamera?.(key, target ?? undefined);
  }
  const continueFromApp = useEffectEvent((event: Event) => {
    // Continue an existing trip without allocating a second city on reload.
    // A preview of Shanghai over a different saved room still needs the base URL.
    if (worldMap) closeAtlas();
    else if (previewCity || storage === 'blocked' || streamIssue === 'base') return;
    else if (panel) dismiss();
    event.preventDefault();
  });
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SPACE_OFFLINE !== '1' || !city || !sceneReady || inspecting || !selectCamera) return;
    // The host loads a document only if no mounted city can accept the link.
    const visit = (event: Event) => {
      const query = (event as CustomEvent<string>).detail;
      if (query === '') { continueFromApp(event); return; }
      if (query === '/atlas') {
        event.preventDefault();
        showAtlas();
        return;
      }
      const params = new URLSearchParams(query);
      const key = cityViews.parse(params.get('shanghai') ?? '');
      const travel = params.get('travel');
      const mode = travel==='u9x'||travel==='tractor' ? travel : travelModes.find(value => value === travel);
      if (!key || (travel !== null && !mode)) return;
      event.preventDefault();
      visitCity(key, mode ?? 'orbit');
    };
    window.addEventListener('space:visit', visit);
    return () => window.removeEventListener('space:visit', visit);
  }, [city, sceneReady, inspecting, selectCamera, camera, motion, setPanel]);
  useEffect(() => {
    if (!ready || !sceneReady) return;
    const onVisibility = () => {
      if (spaceHidden()) saveOnDeparture();
    };
    const stopWatchingWindow = watchSpaceWindow(onVisibility);
    // Coordinates can change without a React state update. A parked
    // camera never writes the same snapshot twice in this interval.
    let last='';
    const checkpoint=()=>{
      if (spaceHidden() || scene.current?.saveSuspended) return;
      const player=scene.current?.getPlayerSnapshot?.('checkpoint');
      if (!player) return;
      const stamp=JSON.stringify(player);
      if (last===stamp) return;
      last=stamp;
      saveSession();
    };
    checkpoint();
    // The Mac app launches without a camera query. A terminated WebContent
    // process cannot send pagehide after the player has orbited the city.
    const macCity = process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1' && environment === 'shanghai';
    const timer=(navigating || cruising || camera || macCity) && !gamePaused ? window.setInterval(checkpoint,3500) : 0;
    return () => {
      window.clearInterval(timer);
      stopWatchingWindow();
    };
  }, [ready, sceneReady, storage, camera, motion, companyPlace, failedLanding, cruising, environment, room, weather, history.current.weatherMotion, history.current.timeOfDay,
    history.current.riverColor, history.current.bridgeLight, controls, sound, quality, mode, navigation, ride?.model, workshop, gamePaused, journal.discovered]);
  useEffect(() => { if (!sceneReady || !canFilm) setImmersive(false); }, [canFilm, sceneReady]);
  useEffect(() => { setTurnBlocked(false); }, [active?.id, mode]);
  function directionKeys(id: string) {
    // Keep keyboard activations separate from pointers so Command can release them.
    const input = (key: string, down: boolean) =>
      scene.current?.navigationInput(id, down, `activation:${id}:${key}`);
    function key(e: ReactKeyboardEvent<HTMLButtonElement>) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') return e.code;
      if (!e.code || e.code === 'Unidentified') return e.key === ' ' ? 'Space' : e.key === 'Enter' ? 'Enter' : undefined;
    }
    return {
      onKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>) {
        const code = key(e);
        if (!code || e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229 ||
            e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        if (!e.repeat) input(code, true);
      },
      onKeyUp(e: ReactKeyboardEvent<HTMLButtonElement>) {
        const code = key(e);
        if (code) input(code, false);
      },
      onBlur() { releaseDirectionKeys(id); },
    };
  }
  function releaseDirectionKeys(id: string) {
    for (const key of ['Enter', 'NumpadEnter', 'Space']) scene.current?.navigationInput(id, false, `activation:${id}:${key}`);
  }
  useEffect(() => {
    if (!swim) {
      scene.current?.navigationInput('run', false, 'button:run');
      releaseDirectionKeys('run');
    }
  }, [swim]);
  useEffect(() => {
    if (worldMap || inspecting) return;
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || !(event.target instanceof HTMLElement)) return;
      const element = event.target;
      if (element!==document.body && !host.current?.closest('.cube-space')?.contains(element)) return;
      if ((event.code==='KeyK' || event.code==='Pause') && sceneReady && city && !inspecting && (!panel || gamePaused) &&
          !event.metaKey && !event.ctrlKey && !event.altKey &&
          !element.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role=menu],[role=listbox]')) {
        event.preventDefault();
        if (!event.repeat) { if (gamePaused) dismiss(); else toggle('pause'); }
        return;
      }
      if (gamePaused) return;
      if ((navigating||cruising) && !inspecting && !panel && !event.metaKey && !event.altKey && !event.ctrlKey &&
          (event.code==='BracketLeft' || event.code==='BracketRight') &&
          !element.closest('input,textarea,select,[contenteditable=true],[role=dialog],[role=slider],[role=menu]')) {
        event.preventDefault();
        const above=event.code==='BracketRight';
        const current=Math.min(settings.speed,limit??Infinity);
        if (!above || current<(limit??Infinity)) changeSettings({speed:nextSpeed(controlMode,current,above?1:-1)});
        return;
      }
      const mapShortcut = event.code==='KeyG' && !event.metaKey && !event.ctrlKey && !event.altKey
        && city && !inspecting && sceneReady && (!panel || panel==='map');
      if (element===document.body && !mapShortcut && !(canFilm && !panel && ['KeyI','KeyU','KeyP'].includes(event.code))
          && (event.key!=='Escape' || inspecting || (!immersive && !scene.current?.navigating && !scene.current?.pendingTravel))) return;
      if (element.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') ||
        (element.closest('[role="dialog"], [role="menu"], [role="listbox"]') && !(mapShortcut && panel==='map'))) return;
      if (event.key === 'Escape') {
        if (event.repeat || event.keyCode === 229 || event.metaKey || event.ctrlKey || event.altKey) return;
        if (document.pointerLockElement && document.pointerLockElement === host.current?.querySelector('canvas')) {
          document.exitPointerLock(); return;
        }
        if (panel) return;
        if (immersive && hiddenControls) toggleControls();
        else if (immersive) toggleImmersive();
        else cancel();
        return;
      }
      if (!event.metaKey && !event.ctrlKey && !event.altKey && canFilm && !event.repeat) {
        if (mapShortcut) {
          event.preventDefault();
          if (panel==='map') dismiss();
          else openMap();
          return;
        }
        if (panel) return;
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
      { value: 'studio407' as const, label: tr({ zh: '办公室 407', en: 'Office 407' }) },
      { value: 'window406' as const, label: tr({ zh: '406 窗景', en: 'View from 406' }) },
      { value: 'corner406' as const, label: tr({ zh: '转角江景', en: 'River view' }) },
      { value: 'workstation' as const, label: tr({ zh: '窗边工位', en: 'Window desk' }) },
      { value: 'study' as const, label: tr({ zh: '公共休息区', en: 'Shared lounge' }) },
      { value: 'courtyard' as const, label: tr({ zh: '电话亭', en: 'Phone booths' }) },
      { value: 'pantry' as const, label: tr({ zh: '茶水间', en: 'Pantry' }) },
      { value: 'salon' as const, label: tr({ zh: '沙发区', en: 'Sofa lounge' }) },
    ]
    : (Object.keys(DESTINATIONS) as Destination[]).map(value => ({ value, label: tr(DESTINATIONS[value]) }));

  const compact = useIsMobile(768);
  const touch = useMediaQuery('(pointer: coarse)');
  const travelPanel = navigation==='walk' ? 'walkStart' : 'travel';
  const label = tr({zh:'前往地点',en:'Places'});
  const current = localView || streetWalk ? null : camera;
  const walkHint = city && !navigating && !cruising && !active && !placing && (!localView || Object.hasOwn(SHANGHAI_VIEWS, localView))
    ? tr({zh:'按 WASD 或推动手柄左摇杆开始步行。',en:'Use WASD or move the left stick to start walking.'}) : undefined;
  const recoveryLabel = swim ? tr({zh:'回到入水处',en:'Return to entry point'})
    : vessel ? tr({zh:'回到航道',en:'Return to channel'}) : tr({zh:'回到路面',en:'Return to road'});
  const jumpLabel=swim ? swim.shore || swim.climbing ? tr({zh:'上岸',en:'Climb out'}) : tr({zh:'冲刺',en:'Sprint'}) : tr({zh:'跳跃',en:'Jump'});
  const walkTitle = swim ? tr({zh:'游泳',en:'Swimming'}) : current && (visitForView(current)?.levels.length ?? 0) > 1
    ? tr({zh:'楼层与起点',en:'Floors and stops'}) : tr({zh:'步行起点',en:'Start walking at'});
  const selectedPlace = localView ? [...destinations,...views].find(v=>v.value===localView)?.label
    : company ? destinations[0].label : undefined;
  const freeTitle = navigation==='motorcycle' ? tr({zh:'摩托车骑行',en:'Motorcycle ride'}) : navigation==='bike' ? tr({zh:'自由骑行',en:'Free cycling'}) : tr({zh:'自由驾驶',en:'Free driving'});
  const place = company && officeTour ? tr({ zh: '实拍路线', en: 'Office tour' }) : swim ? walkTitle : vessel ? tr(vesselSpecs[vessel.kind].name) : ride ? ride.free ? freeTitle : tr(stops[ride.stop]) : streetWalk ? tr({zh:'自由步行',en:'Free walk'}) :
    current && SHANGHAI_VIEWS[current] ? tr(SHANGHAI_VIEWS[current]) : selectedPlace ?? label;
  const title = {
    space:tr({zh:'切换空间',en:'Change space'}), places:label, map:tr({zh:'地图选点',en:'Pick on map'}),
    garage:tr({zh:'车库',en:'Garage'}), walkStart:walkTitle, pause:tr({zh:'已暂停',en:'Paused'}),
    pace:tr({zh:'速度与操控',en:'Speed and controls'}),
    weather:tr({zh:'场景设置',en:'Scene settings'}), more:tr({zh:'更多操作',en:'More options'}),
    editor:tr({zh:'摆放魔方',en:'Edit cubes'}), guide:tr({zh:'导览',en:'Tours'}),
    lens:tr({zh:'视角',en:'View'}), help:tr({zh:'操作与快捷键',en:'Controls and shortcuts'}),
    sources:tr({zh:'建模说明与来源',en:'Modeling notes and credits'}),
    travel:vessel ? tr({zh:'轮船与航行',en:'Vessel and sailing'}) : ride ? (navigation==='motorcycle'?tr({zh:'摩托车',en:'Motorcycle'}):navigation==='bike'?tr({zh:'骑车',en:'Bike'}):tr({zh:'乘车',en:'Ride'})) :
      navigation==='walk' ? tr({zh:'步行',en:'Walk'}) : tr({zh:'无人机',en:'Drone'}),
  } satisfies Record<Panel,string>;
  const tour = city && current && inTour(current) && !navigating && !immersive && (
    <BundTour current={current} disabled={!sceneReady} onChange={key=>chooseCityCamera(key)}
      search={compact?undefined:()=>toggle('places')} expanded={compact?undefined:panel==='places'}/>
  );
  const header = <SpaceHeader company={company} tour={!compact && tour} panel={panel} toggle={toggle} ready={sceneReady} city={city}
    scene={environment==='original'?tr(ROOMS[room]):tr(ENVIRONMENTS[environment])} place={place}
    time={layoutTime(history.current)} weather={weather} photo={photo} capture={()=>void capturePhoto()}
    immersive={immersive} toggleImmersive={toggleImmersive} hidden={immersive && hiddenControls} toggleControls={toggleControls}/>;
  const saveStatus = <span role="status">{storage === 'saved' ? tr({ zh: '布局已保存在此浏览器', en: 'Layout saved in this browser' }) : storage === 'blocked' ? tr({ zh: '原有存档未覆盖；请导出当前布局保存', en: 'Existing save preserved; export to save this layout' }) : tr({ zh: '自动保存失败，请导出布局', en: 'Autosave failed; export your layout' })}</span>;
  const rooms = <section className="space-group">
    <h3>{tr({zh:'前往房间',en:'Go to a room'})}</h3>
    <div className="space-room-list">{destinations.map(item=><Shortcut key={item.value} label={item.label}
      onClick={()=>goToView(item.value)} disabled={!sceneReady}/>)}</div>
    {company && <Shortcut icon={<Play/>} label={tr({zh:'按实拍路线参观',en:'Follow the filmed route'})}
      onClick={startCompanyTour} disabled={!sceneReady}/>}
    {company && <div className="space-company-address">
      <h3>{tr({zh:'办公地址', en:'Office address'})}</h3>
      <address>
        <span>{tr(address.district)} {tr(address.street)}</span>
        <span>{tr(address.campus)} {address.zone}{tr({zh:'区',en:' Zone'})}</span>
        <span>{tr({zh:`${address.building} 栋 ${address.floor} 楼 ${address.office} 室`,
          en:`Building ${address.building}, Floor ${address.floor}, Room ${address.office}`})}</span>
      </address>
      <Shortcut icon={<MapPin/>} label={tr({zh:'在上海场景中查看园区',en:'View campus in Shanghai'})}
        onClick={()=>chooseCityCamera('alibabaX')}/>
    </div>}
  </section>;
  const shortcuts = <span id="space-instructions">{vessel ? <ShipHelp/> : ride ? <RideHelp bike={navigation==='bike'} motorcycle={navigation==='motorcycle'} /> : navigation === 'drone' ? <>
    {city && tr({zh:'空格开始低空航拍或悬停。',en:'Space starts the flyby or hovers. '})}
    {tr({zh:'WASD 平移，E 或 R 上升，Q 或 F 下降。方向键或拖动画面调整视角，双指捏合或张开缩放。按 V 或手柄 Y 切换跟随和第一人称（POV）视角。键盘 B 俯瞰，C 或手柄 RB 平视，H 返航，Esc 退出。',en:'WASD moves, E or R ascends and Q or F descends. Use the arrow keys or drag to look, pinch to zoom. Press V or controller Y to switch between follow and first person (POV). Press B on the keyboard to look down, C or controller RB to level the camera, H to return to launch and Esc to exit.'})}
  </> : navigation === 'walk' ? <>
    {swim ? tr(touch
      ? {zh:'WASD 游动，松开后踩水。按住加速按钮或空格冲刺。面向近岸按空格上岸，R 回到入水处。',en:'Swim with WASD. Release to tread water. Hold Boost or press Space to sprint. Face a nearby bank and press Space to climb out. R returns to your entry point. '}
      : {zh:'WASD 游动，松开后踩水。按住 Shift 加速，空格冲刺。面向近岸按空格上岸，R 回到入水处。',en:'Swim with WASD. Release to tread water. Hold Shift for speed or press Space to sprint. Face a nearby bank and press Space to climb out. R returns to your entry point. '}) :
      tr({zh:'WASD 移动，按住 Shift 快跑。空格跳跃，按住 W 再跳可越过矮栏。走下边缘会自然下落，入水后自动游泳。方向键或拖动画面调整视角，C 恢复平视。',en:'Move with WASD and hold Shift to run. Press Space to jump. Hold W and jump to clear a low railing. Walk off a ledge to drop or enter the water to swim. Use the arrow keys or drag to look around. C levels the camera. '})}
    {city && !swim && tr({zh:'靠近车辆或船只时按 E 上车或登船，按 R 回到路面。',en:'Press E near a parked vehicle or moored ship to board. R returns to the road. '})}
    {tr({zh:'双指捏合或张开缩放，Esc 退出漫游。',en:'Pinch to zoom. Esc exits free roam.'})}
  </> : <>
    {city && !active ? walkHint && <>{walkHint}{' '}</> : mode === 'twist'
      ? tr({zh:'拖动魔方表面转层，也可点击转动按钮。',en:'Drag a puzzle face or use the move buttons to turn a layer. '})
      : tr({zh:'选中后可拖动魔方。',en:'Select a cube and drag to move it. '})}
    {active ? tr({zh:'方向键移动选中的魔方，鼠标拖动空白处环绕。',en:'Arrow keys move the selected cube. Drag empty space with the mouse to orbit. '})
      : company ? tr({zh:'方向键原地环视，WASD 步行，鼠标拖动空白处环绕。',en:'Use the arrow keys to look around, WASD to walk and drag empty space to orbit. '})
      : tr({zh:'方向键原地环视，鼠标拖动空白处环绕。',en:'Use the arrow keys to look around in place. Drag empty space to orbit. '})}
    {tr({zh:'滑动平移，双指捏合或张开缩放。',en:'Swipe to pan and pinch to zoom.'})}
  </>}</span>;
  const panelContent = () => {
    switch(panel) {
      case 'space':return <>
        {atlasShortcut}
        <section className="space-group">
          <h3>{tr({zh:'选择环境',en:'Choose environment'})}</h3>
          {(['shanghai','island','original'] as const).map(key=><Shortcut key={key} selected={environment===key}
            label={tr(ENVIRONMENTS[key])} icon={key==='island'?<Waves/>:key==='shanghai'?<MapPin/>:<House/>}
            onClick={()=>switchScene(key)}/>)}
        </section>
        <section className="space-group">
          <h3>{tr({zh:'选择房间风格',en:'Choose room style'})}</h3>
          <div className="space-room-list">{(Object.keys(ROOMS) as RoomStyle[]).map(key=>
            <Shortcut key={key} label={tr(ROOMS[key])} selected={room===key && !(city && key==='company')}
              onClick={()=>chooseRoom(key)}/>)}</div>
        </section>
        {(city || company) && rooms}
      </>;
      case 'map':return <ShanghaiExploreMap scene={scene} mode={navigation} pin={waypoint} mark={p=>{
        setWaypoint(p);
        setPanel(null);
        host.current?.querySelector('canvas')?.focus({preventScroll:true});
      }} go={(x,z)=>{
        landing.current=null;
        setLocalView('huangpu');
        setPanel(null);
        scene.current?.exploreAt(x,z);
      }}/>;
      case 'walkStart':return <>
        <Shortcut icon={<RotateCcw/>} label={recoveryLabel} hint={<kbd>R</kbd>}
          onClick={()=>{setPanel(null);scene.current?.recoverTravel();}}/>
        {swim && <p>{tr({zh:'松开移动键或让左摇杆回中即可踩水。朝岸边游，看到“上岸”时点按或按空格。',en:'Release the movement keys or centre the left stick to tread water. Swim toward the bank. Tap Climb out or press Space when in reach.'})}</p>}
        <ShanghaiViews current={current} choose={walkAt} starts={walkStarts}/>
      </>;
      case 'places':return city ? <ShanghaiViews current={current} choose={chooseCityCamera} journal={{
        data: journal, starts: walkStarts, walk: walkAt, guide: guidedWalk, capture: () => void capturePhoto(),
        mark: navigating ? (x,z) => {
          setWaypoint({x,z});
          setPanel(null);
          host.current?.querySelector('canvas')?.focus({preventScroll:true});
        } : undefined,
      }}/> : <>
        {environment==='island' && <section className="space-group">
          <h3>{tr({zh:'海岛视角',en:'Island views'})}</h3>
          <Shortcut label={tr({zh:'全岛鸟瞰',en:'Island overview'})} icon={<Compass/>} onClick={()=>goToView('island')}/>
          <Shortcut label={tr({zh:'海边观浪',en:'Watch the waves'})} icon={<Waves/>} onClick={()=>goToView('shore')}/>
        </section>}
        {rooms}
      </>;
      case 'weather':return <SpaceWeather layout={displayLayout} outfit={outfit} dress={dress} setTime={setSceneTime}
        sound={sound} changeSound={changeSound} quality={quality} changeQuality={setQuality} crossing={crossing} setCrossing={setCrossing}
        update={patch=>{
          if(placing) cancel();
          setHistory(h=>commitLayout(h,{...h.current,...patch}));
        }}/>;
      case 'garage':return <Garage current={navigation==='car' ? ride?.model??'cybercab' : undefined}
        choose={chooseCar} inspect={inspectCab}/>;
      case 'guide':return <>
        <section className="space-group">
          <Shortcut icon={cruising?<Pause/>:<Ship/>} label={cruising ? tr({zh:'暂停巡游',en:'Pause cruise'}) :
            tr({zh:'沿江巡游',en:'Cruise the river'})} onClick={startCruise}/>
          <Shortcut icon={<CarFront/>} label={tr({zh:'车库',en:'Garage'})} onClick={()=>setPanel('garage')}/>
        </section>
        <WalkTours current={current} select={guidedWalk} disabled={!sceneReady}/>
      </>;
      case 'lens':return <>
        {perspective && <PerspectiveChoices expanded follow={following} select={choosePerspective}/>}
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
          <div className="space-room-list">{(company ? destinations : views).map(({value,label})=>
            <Shortcut key={value} label={label} onClick={()=>goToView(value)}/>)}</div>
        </section>
      </>;
      case 'pause':return <>
        <button type="button" className="btn-primary space-resume" aria-keyshortcuts="K" onClick={dismiss}>
          <Play size={16}/>{tr({zh:'继续探索',en:'Resume'})}
        </button>
        <PlaybackSettings sound={sound} changeSound={changeSound} quality={quality} changeQuality={setQuality}/>
        <details className="space-pause-controls">
          <MoreToggle as="summary">{title.pace}</MoreToggle>
          <TravelSpeed {...speedProps} done={dismiss} resetLens={()=>scene.current?.resetLens()}
            zoom={zoom} setZoom={value=>scene.current?.setZoom(value)}/>
        </details>
        {navigating && navigation!=='drone' &&
          <Shortcut icon={<RotateCcw/>} label={recoveryLabel} onClick={()=>{scene.current?.recoverTravel();dismiss();}}/>}
        <p className="space-note">{tr({zh:'按 K 或手柄菜单键继续。',en:'Press K or the controller menu button to resume.'})}</p>
      </>;
      case 'more':return <>
        {city && <Shortcut icon={<Pause/>} label={tr({zh:'暂停探索',en:'Pause exploration'})}
          hint={<kbd>K</kbd>} disabled={!sceneReady} onClick={()=>toggle('pause')}/>}

        <MoreTools atlasShortcut={atlasShortcut} company={company} toggle={toggle} ready={ready} canEdit={sceneReady} city={city} immerse={toggleImmersive} takePhoto={()=>void capturePhoto()}
          undo={history.past.length?()=>travel('undo'):undefined} redo={history.future.length?()=>travel('redo'):undefined}
          save={exportLayout} load={()=>{setPanel(null);file.current?.click();}}/>
        <p className="space-note">{saveStatus}</p>
      </>;
      case 'help':return <div className="space-help">
        <p>{shortcuts}</p>
        {city && <p>
          {tr({zh:'手柄左摇杆移动，右摇杆或十字键环顾。菜单键暂停或继续。',en:'Move with the left stick and look around with the right stick or D-pad. Press Menu to pause or resume. '})}
          {navigation==='walk' && tr(swim
            ? {zh:'按住 LB 加速游泳。按 A 冲刺，靠岸时按 A 上岸。B 退出漫游。',en:'Hold LB to swim faster. Press A to sprint or climb out near shore. B exits free roam.'}
            : {zh:'按住 LB 快跑，A 跳跃，X 上车或登船，B 退出步行。',en:'Hold LB to run. A jumps, X boards a nearby vehicle or ship and B exits walking.'})}
          {navigation==='drone' && tr({zh:'A 上升，B 下降，X 切换到步行。',en:'A ascends, B descends and X switches to walking.'})}
        </p>}
        {canFilm && <dl>{[
          ['I',tr({zh:'切换沉浸模式',en:'Toggle immersive view'})],
          ['U',tr({zh:'沉浸时隐藏或显示操作',en:'Hide or show immersive controls'})],
          ['P',tr({zh:'保存当前画面',en:'Save the current view'})],
          ['K',tr({zh:'暂停或继续探索',en:'Pause or resume'})],
          ['G',tr({zh:'打开或关闭地图',en:'Open or close the map'})],
          ['M',tr({zh:'沉浸漫游时用鼠标环顾',en:'Mouse look in immersive travel'})],
        ].filter(([key])=>city || key!=='G' && key!=='M' && key!=='K').map(([key,hint])=><div key={key}><dt>{hint}</dt><dd><kbd>{key}</kbd></dd></div>)}</dl>}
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
      case 'pace':return <TravelSpeed {...speedProps} done={()=>{
        setPanel(null);
        host.current?.querySelector('canvas')?.focus({preventScroll:true});
      }} resetLens={()=>scene.current?.resetLens()} zoom={zoom} setZoom={value=>scene.current?.setZoom(value)}/>;
      case 'travel':return <>
          {perspective && <PerspectiveChoices expanded follow={following} select={choosePerspective}/>}
          <Shortcut icon={<Move/>} label={title.pace} onClick={()=>setPanel('pace')}/>
          {vessel && <VesselControls vessel={vessel} select={kind=>scene.current?.chooseVessel(kind)}
            action={action=>{
              scene.current?.vesselAction(action);
              if (action==='recover') setPanel(null);
            }} inspect={openRide} land={()=>navigate('walk')}/>}
          {navigation==='motorcycle' && <Shortcut icon={<Box/>} label={inspectMotorcycle} onClick={openRide}/>}
          {navigation==='car' && <Shortcut icon={<CarFront/>} label={tr({zh:'车库',en:'Garage'})} onClick={()=>setPanel('garage')}/>}
          {navigation==='car' && ride?.model==='tractor' && <Shortcut icon={ride.lift?<ArrowDown/>:<ArrowUp/>}
            label={ride.lift?tr({zh:'放下后悬挂 H',en:'Lower rear hitch H'}):tr({zh:'升起后悬挂 H',en:'Raise rear hitch H'})}
            onClick={()=>{setPanel(null);scene.current?.rideAction('lift');}}/>}
          {ride && <RideControls ride={ride} speedRef={speedRef} bike={navigation==='bike'} motorcycle={navigation==='motorcycle'} action={value=>{
            if (value==='recover' || value==='camera') setPanel(null);
            scene.current?.rideAction(value);
          }} dismount={()=>navigate('walk')}/>}
          {navigation === 'drone' && <div className="space-flight-settings space-row">
            <FlightControls city={environment==='shanghai'} plan={flightPlan} action={value=>scene.current?.flightAction(value)} />
            <label className="space-altitude">{tr({ zh: '高度', en: 'Height' })}<NumberCommitInput className="space-flight-input" value={altitude} min={scene.current?.droneMinHeight ?? 1} max={DRONE_MAX_HEIGHT} step={1} aria-label={tr({ zh: '无人机高度（米）', en: 'Drone height in metres' })} title={tr({ zh: '相对场景基准面，输入后按回车确认', en: 'Relative to the scene datum. Press Enter to apply.' })} onFocus={() => scene.current?.cancel()} onCommit={height => scene.current?.setDroneHeight(height)} /><span>m</span></label>
          </div>}
      </>;
    }
  };

  return (
    <>
    <main inert={worldMap} className="cube-space" data-immersive={immersive || undefined} data-hide-controls={immersive && hiddenControls || undefined}
      data-cockpit={city && navigation==='car' && ride && !ride.chase ? (ride.model??'cybercab') : undefined}
      data-navigating={navigating||undefined} data-open={panel??undefined} data-glisse-refraction="off">
      {inspectedRide==='motorcycle' ? <CarWorkshop model="motorcycle" onClose={()=>inspectRide(null)}/>
        : inspectedRide && <VesselInspector kind={inspectedRide} onKindChange={inspectRide} onClose={()=>inspectRide(null)}/>}
      {workshop && <CarWorkshop model={workshop} initialSound={sound} onSound={changeSound} onClose={()=>setWorkshop(null)}/>}
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>void importLayout(e.target.files?.[0])}/>
      {!gamePaused && header}
      <div className="space-feedback" inert={gamePaused}>
      {sceneReady && city && streamIssue && !shipState && !walkState && !cabState && !panel && !photo && !journal.arrival &&
        <div className="space-load-status" role="status">
          <span>{streamIssue==='base' ? tr({zh:'暂时显示简化城市',en:'Showing the simplified city'})
            : tr({zh:'部分建筑细节暂未加载',en:'Some building details are unavailable'})}</span>
          <button type="button" className="space-control" onClick={()=>streamIssue==='base'?retryAssets():scene.current?.retryDetails()}>
            <RotateCw size={16}/>{tr({zh:'重新加载',en:'Retry'})}</button>
          <ClearButton variant="standalone" onClick={()=>setStreamIssue(null)} ariaLabel={tr({zh:'关闭提示',en:'Dismiss message'})}/>
        </div>}
      {sceneReady && shipState && <div className="space-load-status" role={shipState==='loading'?'status':'alert'}>
        {shipState==='loading'?<LoadingIndicator>{tr({zh:'正在准备轮船…',en:'Preparing vessel…'})}</LoadingIndicator>
          :shipState==='loadError'?tr({zh:'轮船加载失败',en:'Could not load vessel'})
          :shipState==='noShore'?<>{tr({zh:'附近没有可停靠的岸线。',en:'No safe berth nearby.'})}
            <button className="space-control" onClick={()=>{scene.current?.vesselAction('recover'); setShipState(null);}}><RotateCcw size={16}/>{tr({zh:'回到航道',en:'Return to channel'})}</button></>
          :shipState==='stopping'?tr({zh:'正在减速，停稳后自动上岸。',en:'Slowing down. You’ll go ashore once the boat stops.'})
          :shipState==='obstructed'?tr({zh:'岸边没有安全落脚处，请沿岸开一段再上岸。',en:'No clear landing here. Sail along the bank and try again.'})
          :tr({zh:'无法在此处登船，请换个位置再试。',en:'Unable to board. Try another location.'})}
        {(shipState==='loadError' || shipState==='boardingError') && <button type="button" className="space-control" onClick={()=>navigate('ship')}>
          <RotateCw size={16}/>{tr({zh:'重试登船',en:'Retry boarding'})}</button>}
        <ClearButton variant="standalone" onClick={()=>shipState==='loading'?navigate(navigation):shipState==='stopping'?scene.current?.cancelLanding():setShipState(null)}
          ariaLabel={tr({zh:'取消登船提示',en:'Dismiss boarding request'})}/>
      </div>}
      {sceneReady && cabState && <div className="space-load-status" role={cabState==='error'?'alert':'status'}>
        {cabState==='loading'?<LoadingIndicator>{tr({zh:'正在加载车辆…',en:'Loading vehicle…'})}</LoadingIndicator>
          :cabState==='occupied'?<span>{tr({zh:'附近有车经过，请等车道空出来再试。',en:'Traffic is passing. Try again when the lane is clear.'})}</span>
          :<><span>{tr({zh:'车辆加载失败',en:'Could not load vehicle'})}</span>
            <button type="button" className="space-control" onClick={()=>scene.current?.retryCar()}>
              <RotateCw size={16}/>{tr({zh:'重试乘车',en:'Retry ride'})}</button></>}
        <ClearButton variant="standalone" onClick={()=>{ garageChoice.current=null;scene.current?.cancelCar(); }}
          ariaLabel={tr({zh:'取消乘车提示',en:'Dismiss ride request'})}/>
      </div>}
      {sceneReady && walkState && <div className="space-load-status" role={walkState === 'loading' ? 'status' : 'alert'}>
        {walkState === 'loading' ? <LoadingIndicator>{tr({zh:'正在加载步行区域…',en:'Loading the walking area…'})}</LoadingIndicator>
          : <><span>{tr({zh:'步行区域加载失败',en:'Walking area unavailable'})}</span>
            <button type="button" className="space-control" onClick={()=>startWalk(walkState==='guideError')}>
              <RotateCw size={16}/>{tr({zh:'重试步行',en:'Retry walk'})}</button></>}
        <ClearButton variant="standalone" onClick={()=>walkState==='loading'?navigate(navigation):setWalkState(null)}
          ariaLabel={tr({zh:'取消步行提示',en:'Dismiss walking request'})}/>
      </div>}
      {!unavailable && !sceneReady && <div className="space-load-status" role={assetError ? 'alert' : 'status'}>
        {assetError ? <>
          <span>{tr({ zh: '场景加载失败，布局已保留。', en: 'The scene failed to load. Your layout is preserved.' })}</span>
          <button className="space-control" onClick={retryAssets}><RotateCw size={16} />{tr({ zh: '重试加载', en: 'Retry loading' })}</button>
        </> : <LoadingIndicator>{downloading ? `${downloadLabel} ${Math.floor(downloading.loaded / downloading.total * 100)}% ${(downloading.loaded / 1_000_000).toFixed(1)} / ${(downloading.total / 1_000_000).toFixed(1)} MB` : preparing ? tr({ zh: '正在准备场景…', en: 'Preparing the scene…' }) : environment === 'shanghai' ? tr({ zh: '正在载入黄浦江两岸…', en: 'Loading both banks of the Huangpu…' }) : tr({ zh: '正在载入房间模型…', en: 'Loading the room model…' })}</LoadingIndicator>}
      </div>}
      {message && <p className="space-message" role="alert">{message === 'weather' ? tr({ zh: '天气加载失败，请刷新重试。已保存的空间布局仍然保留。', en: 'Weather failed to load. Refresh to retry. Your saved layout is preserved.' }) : message === 'time' ? tr({ zh: '无法导入：时间必须为 00:00 至 23:59，格式为 HH:mm。当前布局未更改。', en: 'Import failed. Time must be HH:mm from 00:00 to 23:59. Your layout has not changed.' }) : message === 'size' ? tr({ zh: `文件超过 ${MAX_LAYOUT_BYTES / 1_000_000} MB，当前布局未更改。`, en: `The file exceeds ${MAX_LAYOUT_BYTES / 1_000_000} MB. Your layout has not changed.` }) : message === 'import' ? tr({ zh: '无法导入：请使用有效的魔方空间 JSON，最多 64 个物件。当前布局未更改。', en: 'Import failed. Use a valid Cube space JSON with up to 64 objects. Your layout has not changed.' }) : tr({ zh: '空间最多容纳 64 个魔方。', en: 'The space holds up to 64 cubes.' })}<ClearButton variant="standalone" onClick={() => setMessage(null)} ariaLabel={tr({ zh: '关闭提示', en: 'Dismiss message' })} /></p>}

        {storage!=='saved' && panel!=='more' && <div className="space-message" role="alert">{saveStatus}</div>}
        {!photo && !panel && !immersive && !ride?.blocked && !walkBlocked && !vessel?.blocked &&
          (perspective && following && viewRestricted ?
          <div className="space-load-status space-message space-arrival" role="status">
            {tr({zh:'跟随镜头正在避障，离开后自动恢复',en:'Camera obstructed. Follow view will return when clear.'})}
          </div> : journal.arrival &&
          <div className="space-load-status space-message space-arrival" role="status">
          <Footprints size={16} aria-hidden="true"/>
          <span>{tr({ zh: '已发现', en: 'Discovered' })}</span><span>{tr(journal.arrival.label)}</span>
        </div>)}
        {photo && <div className="space-load-status" role="status">{photo==='saving'?tr({zh:'正在保存…',en:'Saving…'}):
          photo==='ready' && city && journal.previewBlocked ? tr({zh:'已下载原图，无法保存相册预览',en:'Original downloaded. Could not save a preview.'}):
          photo==='ready'?tr({zh:'已拍照',en:'Captured'}):tr({zh:'拍照失败，请重试',en:'Could not save photo. Try again.'})}</div>}
      </div>
      <div className="space-workspace" inert={gamePaused}>
        <div ref={host} data-glisse-backdrop="" className="space-canvas" onPointerDownCapture={()=>{
          if (panel!=='editor'||!active) setPanel(null);
        }} role="region" aria-label={tr({zh:'三维魔方空间',en:'3D cube space'})}/>
        {city && !localView && !sceneReady && !assetError && !unavailable && <ShanghaiPoster camera={camera??'northBund'}/>}
        {sceneReady && !placing && <>
          {!immersive && !officeTour && <SpaceCorners panel={panel} toggle={toggle} city={city} disabled={!sceneReady} zoom={zoom}
            setZoom={value=>scene.current?.setZoom(value)} reset={resetView} cruising={cruising} stopCruise={startCruise}/>}
          {company && officeTour ? <CompanyTourControls tour={officeTour} sound={sound} changeSound={changeSound} exit={walk => {
            navigate(walk ? 'walk' : 'orbit');
            host.current?.querySelector('canvas')?.focus({preventScroll:true});
          }}/> : city && cruising ? <CruiseChoices view={cruiseView} select={view=>{
            setCruiseView(view);
            scene.current?.setCruiseView(view);
          }}/> : <TravelChoices mode={navigation} city={city} select={navigate} host={host}
            walkHint={!compact && !touch ? walkHint : undefined} tour={company ? startCompanyTour : undefined}/>}
          {city && navigating && sceneReady && !panel && !inspecting && (!ride || navigation!=='car' || (ride.model && ride.model!=='cybercab') || ride.chase || waypoint) &&
            <ShanghaiMiniMap scene={scene} mode={navigation} pin={waypoint} open={openMap}/>}
          {navigating && city && (ride?.blocked || walkBlocked || vessel?.blocked) && <div className="space-road-notice">
            <span role="status">{vessel?.blocked ? tr({zh:'前方水域受限，减速转舵或倒航',en:'Limited clearance. Turn or go astern.'}) : walkBlocked ? tr({zh:'前方受阻，遇到矮栏可向前跳',en:'Path blocked. Jump forward to clear low rails.'}) :
              ride?.blocked==='exit' ? tr({zh:'请在空旷处停稳后再下车',en:'Stop in a clear spot before getting off.'}) :
              ride?.blocked==='rear' ? touch
                ? tr({zh:'后方受阻。先松手，再按住 ↑ 前进',en:'Blocked behind. Let go, then hold ↑ to move forward.'})
                : tr({zh:'后方受阻。松开 S 和制动键，前进请按住',en:'Blocked behind. Release S and the brake. To move forward, hold '}) :
              touch ? tr({zh:'前方受阻。先松手，再按住 ↓ 倒车',en:'Blocked ahead. Let go, then hold ↓ to reverse.'})
                : tr({zh:'前方受阻。松开 W 和制动键，倒车请按住',en:'Blocked ahead. Release W and the brake. To reverse, hold '})}
              {!touch && (ride?.blocked==='rear' || ride?.blocked==='front') && <kbd>{ride.blocked==='rear'?'W':'S'}</kbd>}</span>
            <button type="button" className="btn-primary" aria-keyshortcuts="R" onClick={()=>scene.current?.recoverTravel()}>
              {recoveryLabel} {!touch && <kbd>R</kbd>}
            </button>
          </div>}
          {(navigating || cruising) && <div className="space-travel-status" data-mode={navigation}>
            <SpeedControl {...speedProps} open={()=>toggle('pace')} expanded={panel==='pace'}/>
            {perspective && <PerspectiveChoices follow={following} select={choosePerspective}/>}
            {navigation==='walk' && nearbyVehicle && <GlassButton icon={nearbyVehicle==='ship'?<Ship/>:nearbyVehicle==='car'?<CarFront/>:nearbyVehicle==='motorcycle'?<Motorbike/>:<Bike/>}
              size="lg" className="touch-target" aria-keyshortcuts="E" onClick={()=>navigate(nearbyVehicle)}>
              {nearbyVehicle==='ship'?tr({zh:'登船',en:'Board'}):nearbyVehicle==='motorcycle'?tr({zh:'骑上摩托车',en:'Mount motorcycle'}):nearbyVehicle==='car'?tr({zh:'上车',en:'Get in'}):tr({zh:'骑上车',en:'Get on'})} {!touch && <kbd>E</kbd>}
            </GlassButton>}
            {navigation==='car' && <GlassButton icon={<CarFront/>} size="lg" className="touch-target"
              onClick={()=>toggle('garage')} aria-expanded={panel==='garage'} title={tr({zh:'换车或拆解',en:'Switch or inspect car'})}>
              {carNames[ride?.model??'cybercab']} <ChevronRight size={15}/>
            </GlassButton>}
            {visiting && <GlassButton icon={<Footprints/>} size="lg" className="touch-target"
              onClick={()=>{scene.current?.takeOver();host.current?.querySelector('canvas')?.focus({preventScroll:true});}}>
              {tr({zh:'自己走',en:'Walk freely'})}
            </GlassButton>}
            {(vessel || navigation==='motorcycle') && <GlassButton size="lg" icon={<Box/>}
              className="touch-target space-vessel-parts" onClick={openRide}
              aria-haspopup="dialog" aria-label={vessel?tr({zh:'拆解轮船',en:'Explore ship parts'}):inspectMotorcycle}>
              <span className="space-parts-text">{tr({zh:'拆解',en:'Parts'})}</span>
            </GlassButton>}
            {vessel && <GlassButton size="lg" className="touch-target" icon={vessel.order?<Pause/>:<Play/>}
                aria-label={vessel.order?tr({zh:'停车',en:'Stop'}):tr({zh:'启航',en:'Set sail'})}
                onClick={()=>scene.current?.vesselAction(vessel.order?'stop':'ahead')}/>}
            {ride && <GlassButton size="lg" className="touch-target" icon={ride.auto||ride.speed>0?<Pause/>:<Play/>}
              onClick={()=>scene.current?.rideAction(ride.auto||ride.speed>0?'pause':'auto')}
              aria-label={ride.auto||ride.speed>0?tr({zh:'停车',en:'Stop'}):tr({zh:'出发',en:'Go'})}/>}
            {navigating && (city || navigation==='drone') && <GlassButton size="lg" icon={swim?<Waves/>:vessel?<Ship/>:navigation==='bike'?<Bike/>:navigation==='motorcycle'?<Motorbike/>:ride?<CarFront/>:navigation==='drone'?<Drone/>:<Footprints/>}
              className="touch-target" aria-expanded={panel===travelPanel} onClick={()=>toggle(travelPanel)} data-space-panel={travelPanel}>
              {swim ? <span className="space-swim-speed">{swim.speed.toFixed(1)} m/s
                <span role="meter" aria-label={tr({zh:'体力',en:'Stamina'})} aria-valuenow={swim.stamina} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{width:swim.stamina+'%'}}/>
                </span>
              </span> : vessel ? <><span className="space-ship-name">{tr(vesselSpecs[vessel.kind].name)}</span>{vessel.knots.toFixed(1)+' '+tr({zh:'节',en:'kn'})}</> : ride ? <span ref={speedRef}/> : navigation==='drone' ? altitude+' m' : walkTitle}
              <ChevronRight/>
            </GlassButton>}
            {immersive && <MouseLookButton host={host}/>}
          </div>}
          {compact && tour}
        </>}
        {navigating && !unavailable && <div className="space-navigation" aria-label={tr({ zh:'移动与视角',en:'Movement and camera'})}>
          {vessel && !touch && !vessel.order && !vessel.knots && !vessel.blocked &&
            <div className="space-drive-keys">
              <span>W S {tr({zh:'调速',en:'Throttle'})}</span>
              <span>A D {tr({zh:'转舵',en:'Steer'})}</span>
              <span>V {tr({zh:'换视角',en:'Camera'})}</span>
            </div>}
          {ride?.free && !ride.blocked && !ride.speed && !ride.metres && !touch &&
            <div className="space-drive-keys">
              <span>{tr({zh:'按住 W 前进',en:'Hold W to drive'})}</span><span>{tr({zh:'按住 S 刹车或倒车',en:'Hold S to brake or reverse'})}</span>
              <span>A D {tr({zh:'转向',en:'Steer'})}</span><span>E {tr({zh:'下车',en:'Dismount'})}</span>
              {perspective && <span>V {tr({zh:'换视角',en:'Camera'})}</span>}
              {navigation==='car' && <span>V {ride.chase ? tr({zh:'座舱',en:'Cabin'}) : tr({zh:'跟车',en:'Chase'})}</span>}
            </div>}
          <div className="space-direction-pad" data-navigation={navigation}>
            {swim && touch && <button type="button" className="space-control space-direction space-swim-boost" data-direction="run"
              aria-label={tr({zh:'加速游泳',en:'Boost swimming speed'})}
              onPointerDown={e=>{e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); scene.current?.navigationInput('run',true,'button:run');}}
              onPointerUp={()=>scene.current?.navigationInput('run',false,'button:run')}
              onPointerCancel={()=>scene.current?.navigationInput('run',false,'button:run')}
              onLostPointerCapture={()=>scene.current?.navigationInput('run',false,'button:run')}
              {...directionKeys('run')}
            >{tr({zh:'加速',en:'Boost'})}</button>}
            {navigation==='walk' && <button type="button" className="space-control space-direction space-jump" data-direction="jump"
              data-shore={swim?.shore || undefined}
              aria-keyshortcuts="Space" aria-label={jumpLabel} disabled={!!swim && (swim.climbing || (!swim.shore && swim.stamina<20))}
              title={swim ? tr({zh:'空格冲刺，靠岸时按空格上岸',en:'Press Space to sprint or climb out near shore.'}) : tr({zh:'空格跳跃，按住 W 向前跳',en:'Press Space to jump. Hold W to jump forward.'})}
              onPointerDown={e=>{if (e.button===0) { e.preventDefault(); scene.current?.jump(); }}}
              onClick={e=>{if (e.detail===0) scene.current?.jump();}}>
              {jumpLabel}{!touch && <kbd>{tr({zh:'空格',en:'Space'})}</kbd>}
            </button>}
            {[
              ...DIRECTION_BUTTONS.map(direction => ({
                id: direction.move,
                icon: touch ? direction.icon : null,
                label: swim ?
                  direction.move==='forward' ? {zh:'向前游',en:'Swim forward'} :
                  direction.move==='back' ? {zh:'向后游',en:'Swim backward'} :
                  direction.move==='left' ? {zh:'向左游',en:'Swim left'} : {zh:'向右游',en:'Swim right'}
                  : vessel ?
                  direction.move==='forward' ? {zh:'加车',en:'Increase thrust'} :
                  direction.move==='back' ? {zh:'减车或倒航',en:'Reduce thrust or reverse'} :
                  direction.move==='left' ? {zh:'左舵',en:'Port'} : {zh:'右舵',en:'Starboard'}
                  : ride
                  ? direction.move === 'forward' ? (navigation==='motorcycle' ? {zh:'加油',en:'Throttle'} : navigation==='bike' ? {zh:'蹬车',en:'Pedal'} : {zh:'按住加速',en:'Hold to accelerate'})
                  : direction.move === 'back' ? {zh:'按住刹车，停稳后继续按住可倒车',en:'Hold to brake. Keep holding after stopping to reverse.'}
                  : direction.move === 'left' ? {zh:'向左转',en:'Steer left'} : {zh:'向右转',en:'Steer right'}
                  : direction.label,
                shortcut: direction.key, binding: direction.key,
              })),
              ...(ride ? [{ id:'brake', icon:null, label:{zh:'制动',en:'Brake'}, shortcut:tr({zh:'空格',en:'Space'}), binding:'Space' }] : []),
              ...(navigation === 'drone' ? [
                { id: 'up', icon: ArrowUpFromLine, label: { zh: '上升', en: 'Ascend' }, shortcut: 'R / E', binding: 'R E' },
                { id: 'down', icon: ArrowDownToLine, label: { zh: '下降', en: 'Descend' }, shortcut: 'F / Q', binding: 'F Q' },
              ] : []),
              ...(!touch ? DIRECTION_BUTTONS.map(direction => ({
                id: direction.look, icon: direction.icon, label: direction.lookLabel, shortcut: direction.glyph, binding: direction.arrow,
              })) : []),
            ].map(({ id, icon: Icon, label, shortcut, binding }) => <button className={id==='brake'?'space-control space-direction space-jump':'space-control space-direction'} data-direction={id} key={id} aria-label={tr(label)} aria-keyshortcuts={binding} title={`${tr(label)} (${shortcut})`}
              onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); scene.current?.navigationInput(id, true, `pointer:${e.pointerId}`); }}
              onPointerUp={e => scene.current?.navigationInput(id, false, `pointer:${e.pointerId}`)}
              onPointerCancel={e => scene.current?.navigationInput(id, false, `pointer:${e.pointerId}`)}
              onLostPointerCapture={e => scene.current?.navigationInput(id, false, `pointer:${e.pointerId}`)}
              {...directionKeys(id)}
            >{id==='brake'?<>{tr(label)}{!touch&&<kbd>{shortcut}</kbd>}</>:Icon ? <Icon size={18} /> : shortcut}{(id === 'up' || id === 'down') && <span>{tr(label)}</span>}</button>)}
          </div>
        </div>}
        {placing && <div className="space-placement" role="status"><span>{tr({ zh: '点击地面、展台或桌面；桌上自动使用手持大小', en: 'Click a floor, plinth or tabletop. Tables use a handheld cube size.' })}</span><ClearButton variant="standalone" onClick={cancel} ariaLabel={tr({ zh: '取消摆放', en: 'Cancel placement' })} /></div>}
        {unavailable && <div className="space-unavailable" role="alert">
          <p>{tr({ zh: '3D 画面暂时不可用，布局已保留。', en: 'The 3D view is unavailable. Your layout is preserved.' })}</p>
          <button className="space-control" onClick={restartGraphics}><RotateCcw size={16}/>{tr({zh:'恢复画面',en:'Restore view'})}</button>
          <button className="space-control" onClick={exportLayout}><ArrowDownToLine size={16} />{tr({ zh: '导出布局', en: 'Export layout' })}</button>
          <button className="space-control" onClick={() => window.location.reload()}><RotateCw size={16} />{tr({ zh: '刷新页面', en: 'Reload page' })}</button>
        </div>}
      </div>

      {panel && <SpacePanel key={panel} name={panel} title={title[panel]} close={dismiss}>
        {city && (panel==='places' || panel==='walkStart' || panel==='travel') &&
          <Shortcut icon={<MapPin/>} label={title.map} hint={<kbd>G</kbd>} disabled={!sceneReady} onClick={openMap}/>}
        {panelContent()}
      </SpacePanel>}
      {panel!=='help' && <div className="sr-only">{shortcuts}</div>}
      {city && <a className="space-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
    </main>
    {worldMap && <SpaceRecoveryBoundary onError={closeAtlas}>
      <Suspense fallback={<ClientLoadStatus/>}>
        <CityAtlas initialMode={atlasMode} onClose={closeAtlas} visit={visitCity} />
      </Suspense>
    </SpaceRecoveryBoundary>}
    </>
  );
}
