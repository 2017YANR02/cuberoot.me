'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { Bike, Motorbike, Camera, CarFront, ChevronLeft, ChevronRight, Compass, Drone, Footprints, Globe2, Maximize2, Minimize2, Minus, Plus, Ship, Sun, Sunset, Volume2, VolumeX } from '@app-foundation/icons/lucide';
import { Glass, GlassButton } from '@cuberoot/app-ui/appearance';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import PageBackLink from '@/components/PageBackLink';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { Tooltip } from '@/components/Tooltip';
import { trFor, useLang } from '@/i18n/tr';
import { mountGlobe, type AtlasGlobe, type AtlasInset, type AtlasMapState } from './globe';
import pier from './liandao.json';
import { Photos } from './Photos';
import { AtlasRegionLegend, SceneMarker } from './AtlasRegionLegend';
import { useAtlasRegions } from './AtlasData';
import type { AtlasRegion, AtlasRegionId } from './regions';
import type { AtlasMode, VisitScene } from './map-regions';
import { Surf } from './surf';
import './atlas.css';

type Harbour = Awaited<ReturnType<typeof import('./harbour').mountHarbour>>;
type View = Parameters<Harbour['view']>[0];
type MapState = { globe: AtlasGlobe; marker: HTMLElement };

function focusRegion(globe: AtlasGlobe, region: AtlasRegion) {
  if (region.id === 'shanghai') return globe.focusShanghai();
  return globe.focus(region.focus, region.zoom);
}

export function useAtlasMap(inset?: AtlasInset) {
  const lang = useLang();
  const regions = useAtlasRegions();
  const mapHost = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapState | null>(null);
  const [mapState, setMapState] = useState<AtlasMapState | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapAttempt, setMapAttempt] = useState(0);
  useEffect(() => {
    // A pending import may resolve after Strict Mode has remounted the map.
    // Give each renderer its own node so disposal cannot remove its successor.
    const host = document.createElement('div');
    host.className = 'atlas-globe';
    mapHost.current!.append(host);
    const controller = new AbortController();
    let mounted: AtlasGlobe | undefined;
    mountGlobe(host, lang, regions, controller.signal, inset).then(instance => {
      if (controller.signal.aborted) return instance.dispose();
      mounted = instance;
      const marker = document.createElement('div');
      marker.className = 'atlas-pin';
      if (!inset) {
        instance.pin(marker, pier.lon, pier.lat);
        instance.onStateChange(setMapState);
      }
      setMapFailed(false);
      setMap({ globe: instance, marker });
    }).catch(() => {
      if (controller.signal.aborted) return;
      mounted?.dispose();
      setMapFailed(true);
    });
    return () => {
      controller.abort();
      setMap(null);
      setMapState(null);
      mounted?.dispose();
      host.remove();
    };
  }, [lang, regions, mapAttempt, inset]);

  return { mapHost, map, mapState, mapFailed, retry: () => { setMapFailed(false); setMapAttempt(n => n + 1); } };
}

export function AtlasZoom({ home, zoom }: {
  home?: { icon: ReactNode; label: string; action: () => void }; zoom: (delta: number) => void;
}) {
  const t = trFor(useLang());
  const tools = [
    ...(home ? [home] : []),
    { icon: <Plus/>, label: t({ zh: '放大', en: 'Zoom in' }), action: () => zoom(1) },
    { icon: <Minus/>, label: t({ zh: '缩小', en: 'Zoom out' }), action: () => zoom(-1) },
  ];
  return <div className="atlas-zoom">
    {tools.map(tool => <Tooltip key={tool.label} content={tool.label}>
      {tip => <GlassButton {...tip} size="lg" className="touch-target" icon={tool.icon} aria-label={tool.label} onClick={tool.action}/>}
    </Tooltip>)}
  </div>;
}

type AtlasProps = {
  place: 'liandao' | null;
  setPlace: (value: 'liandao' | null, options?: { history: 'replace' }) => void;
  selected: AtlasRegionId | null;
  setSelected: (id: AtlasRegionId | null) => void;
  mode: AtlasMode;
  setMode: (mode: AtlasMode) => void;
  onClose?: () => void;
  visit?: VisitScene;
};

// The standalone route owns shareable query state. In an open city the map
// only owns transient choices, so cancelling never resets a live journey.
export default function AtlasExplorer({ place, setPlace, selected, setSelected, mode, setMode, onClose, visit }: AtlasProps) {
  const lang = useLang();
  const t = trFor(lang);
  const { mapHost, map, mapState, mapFailed, retry } = useAtlasMap();
  const harbourHost = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLButtonElement>(null);
  const harbourBack = useRef<HTMLButtonElement>(null);
  const audio = useRef<Surf | null>(null);
  const audioRequest = useRef(0);
  const renderer = useRef<Harbour | null>(null);
  const direct = useRef(!!place);
  const returning = useRef(false);
  const [scene, setScene] = useState<'waiting' | 'ready' | 'error'>('waiting');
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>('photo');
  const [dusk, setDusk] = useState(false);
  const [audible, setAudible] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const regions = useAtlasRegions();
  const sceneCount = regions.filter(region => region.kind === 'scene').length;
  const globe = map?.globe;
  const inside = !!place && scene === 'ready';
  const title = t({ zh: '世界地图', en: 'World map' });
  const landmark = t({ zh: '连岛渔港灯塔', en: 'Liandao Harbour Lighthouse' });

  // Only an explicit locator action is shareable. Panning and zooming never
  // write to the URL, including when a local photo supplied the coordinates.
  const locate = useCallback((region: AtlasRegion) => {
    void setSelected(region.id === 'world' ? null : region.id);
    if (region.id === 'world') globe?.home();
    else if (globe && selected === region.id) void focusRegion(globe, region);
  }, [globe, selected, setSelected]);
  useEffect(() => {
    if (place) {
      returning.current = true;
      return;
    }
    if (!globe) return;
    const fromHarbour = returning.current;
    returning.current = false;
    if (fromHarbour) globe.resize();
    const region = regions.find(r => r.id === selected);
    if (region && region.id !== 'world') void focusRegion(globe, region);
    else if (fromHarbour) {
      globe.home();
      pin.current?.focus({ preventScroll: true });
    }
  }, [globe, selected, place, regions]);

  const releaseHarbour = useCallback(() => {
    renderer.current?.dispose();
    renderer.current = null;
  }, []);

  useEffect(() => () => {
    audioRequest.current++;
    audio.current?.dispose();
    audio.current = null;
    releaseHarbour();
  }, [releaseHarbour]);

  const sound = useCallback((on: boolean) => {
    const request = ++audioRequest.current;
    if (!on) {
      audio.current?.stop();
      setAudible(false);
      return;
    }
    const surf = audio.current ??= new Surf();
    void surf.start().catch(() => false).then(ok => {
      if (request === audioRequest.current) setAudible(ok);
    });
  }, []);

  const enter = useCallback(() => {
    // Audio must be unlocked in the original click, before the URL changes.
    direct.current = false;
    sound(true);
    void setPlace('liandao');
  }, [setPlace, sound]);

  const leave = useCallback(() => {
    if (!onClose && !direct.current && window.history.length > 1 && new URLSearchParams(window.location.search).get('place') === 'liandao') {
      window.history.back();
    } else {
      void setPlace(null, { history: 'replace' });
    }
  }, [onClose, setPlace]);

  const toggleImmersive = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
      setImmersive(false);
      return;
    }
    void document.documentElement.requestFullscreen?.().then(() => setImmersive(true)).catch(() => setImmersive(false));
  }, []);

  useEffect(() => {
    const update = () => setImmersive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  useEffect(() => {
    if (!place) return;
    // Entering disables the focused map marker. Keep an exit reachable
    // throughout the flight, including after a failed load is retried.
    harbourBack.current?.focus({ preventScroll: true });
  }, [place, attempt]);

  useEffect(() => {
    if (!place) return;
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.repeat) return;
      event.preventDefault();
      leave();
    }
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [place, leave]);

  useEffect(() => {
    if (place || !globe) return;
    const mapGlobe = globe;
    function mapShortcuts(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || target?.closest('input, textarea, select, [contenteditable="true"], .atlas-region-scroll, .atlas-photo-scroll')) return;
      if (event.key === 'Home') {
        event.preventDefault();
        locate(regions[0]);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        mapGlobe.zoom(1);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        mapGlobe.zoom(-1);
      }
    }
    document.addEventListener('keydown', mapShortcuts);
    return () => document.removeEventListener('keydown', mapShortcuts);
  }, [globe, place, locate, regions]);

  useEffect(() => {
    if (!place) {
      sound(false);
      setScene('waiting');
      return;
    }
    if (!globe && !mapFailed) return;
    releaseHarbour();
    const controller = new AbortController();
    const { signal } = controller;
    const instant = direct.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const flight = globe?.fly(pier.lon, pier.lat, true, instant);
    const host = harbourHost.current!;
    const loading = import('./harbour').then(({ mountHarbour }) => mountHarbour(host, signal)).then(world => {
      if (signal.aborted) world.dispose();
      else renderer.current = world;
      return world;
    });
    Promise.all([loading, flight]).then(([world]) => {
      if (signal.aborted) return;
      world.enter(instant || !globe, globe?.approach());
      setView('photo');
      setScene('ready');
    }).catch(() => {
      if (signal.aborted) return;
      controller.abort();
      releaseHarbour();
      sound(false);
      setScene('error');
    });
    return () => {
      controller.abort();
      const world = renderer.current;
      if (!world) return;
      world.pause();
      // Keep the last frame only for the outgoing opacity transition. A fast
      // revisit or closing the whole atlas releases it immediately instead.
      const fades = host.isConnected && host.inert ? host.getAnimations() : [];
      if (!fades.length) return releaseHarbour();
      void Promise.allSettled(fades.map(fade => fade.finished)).then(() => {
        if (renderer.current === world) releaseHarbour();
      });
    };
  }, [place, globe, mapFailed, attempt, sound, releaseHarbour]);

  useEffect(() => {
    if (inside) renderer.current?.dusk(dusk);
  }, [inside, dusk]);

  const views = [
    { value: 'photo', label: <><Camera size={16}/>{t({ zh: '照片机位', en: 'Photo view' })}</> },
    { value: 'overhead', label: <><Drone size={16}/>{t({ zh: '俯瞰', en: 'Overhead' })}</> },
    { value: 'port', label: <><Ship size={16}/>{t({ zh: '渔港', en: 'Harbour' })}</> },
  ] as const;
  const zoom = (delta: number) => (inside ? renderer.current : globe)?.zoom(delta);
  const travelModes = [
    { id: 'orbit', label: t({ zh: '环绕', en: 'Orbit' }), icon: <Compass /> },
    { id: 'walk', label: t({ zh: '步行', en: 'Walk' }), icon: <Footprints /> },
    { id: 'bike', label: t({ zh: '骑车', en: 'Bike' }), icon: <Bike /> },
    { id: 'motorcycle', label: t({ zh: '摩托车', en: 'Moto' }), icon: <Motorbike /> },
    { id: 'car', label: t({ zh: '乘车', en: 'Drive' }), icon: <CarFront /> },
    { id: 'ship', label: t({ zh: '轮船', en: 'Boat' }), icon: <Ship /> },
    { id: 'drone', label: t({ zh: '无人机', en: 'Drone' }), icon: <Drone /> },
  ] as const;
  const cars = [
    { value: 'car', label: 'Cybercab', short: 'Cybercab' },
    { value: 'u9x', label: t({ zh: '仰望 U9X', en: 'Yangwang U9X' }), short: 'U9X' },
    { value: 'tractor', label: t({ zh: '6R 185 拖拉机', en: '6R 185 tractor' }), short: '6R 185' },
  ] as const;
  const car = cars.find(item => item.value === mode);
  const back = t({ zh: '返回地图', en: 'Back to map' });

  const Surface = onClose ? 'div' : 'main';
  return <Surface className="space-atlas" data-glisse-refraction="off" data-inside={inside || undefined} data-immersive={immersive || undefined}>
    <div className="atlas-map" ref={mapHost} inert={!!place} />
    <div className="atlas-harbour" ref={harbourHost} inert={!inside} role="region" aria-label={landmark} />
    {!map && !mapFailed && <ClientLoadStatus />}
    <header className="atlas-top">
      <div className="atlas-head-start">
        <Glass variant="regular" className="atlas-space-brand" data-corner-shape="native">
          {place ? <button type="button" ref={harbourBack} className="atlas-back" aria-label={back} onClick={leave}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button> : onClose ? <button type="button" className="atlas-back" onClick={onClose}
            aria-label={t({ zh: '返回魔方空间', en: 'Return to Cube Space' })}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button> : <PageBackLink fallback="/space" />}
          <h1 className="atlas-heading">
            <span>{t({ zh: '魔方空间', en: 'Cube space' })}</span>
            <span>{place ? landmark : title}</span>
          </h1>
        </Glass>
        {!place && <AtlasRegionLegend visit={visit} active={mapState?.region.id} locate={globe ? locate : undefined} mode={mode} />}
      </div>
      <div className="atlas-light-sound">
        {map && <div className="atlas-photos" inert={!!place}><Photos globe={map.globe} enter={enter}/></div>}
        {inside && <GlassButton size="lg" className="space-weather-trigger touch-target" icon={dusk ? <Sun/> : <Sunset/>}
          onClick={() => setDusk(value => !value)} aria-label={t({ zh: '场景设置', en: 'Scene settings' })}>
          <span>{dusk ? t({ zh: '白天', en: 'Day' }) : t({ zh: '黄昏', en: 'Dusk' })}</span>
        </GlassButton>}
        {inside && <GlassButton size="lg" className="touch-target" icon={audible ? <Volume2/> : <VolumeX/>} onClick={() => sound(!audible)}
          aria-label={audible ? t({ zh: '静音', en: 'Mute' }) : t({ zh: '声音', en: 'Sound' })}>
          <span>{audible ? t({ zh: '静音', en: 'Mute' }) : t({ zh: '声音', en: 'Sound' })}</span>
        </GlassButton>}
        <GlassButton size="lg" className="touch-target" icon={immersive ? <Minimize2/> : <Maximize2/>} onClick={toggleImmersive}
          aria-label={immersive ? t({ zh: '退出沉浸', en: 'Exit immersive view' }) : t({ zh: '沉浸', en: 'Immersive view' })} />
      </div>
    </header>
    {map && <>
      {!place && mapState?.groups.map(group => <SceneMarker visit={visit} key={group.key} group={group} globe={map.globe}
        zoom={mapState.zoom} mode={mode} total={sceneCount} />)}
      {createPortal(<button type="button" ref={pin} className="atlas-landmark" onClick={enter}
        aria-label={landmark} data-site-surface="popover" disabled={!!place}>
        <Image unoptimized loading="eager" alt="" width={66} height={50} src="/assets/space/atlas/liandao-preview.webp"/>
        <span className="atlas-landmark-name">
          <span>{t({ zh: '连岛', en: 'Liandao' })}</span>
          <strong>{t({ zh: '渔港灯塔', en: 'Harbour Lighthouse' })}</strong>
        </span>
        <ChevronRight size={16} aria-hidden="true"/>
        <span className="atlas-location" aria-hidden="true"/>
      </button>, map.marker)}
    </>}
    {(inside || (!place && globe)) && <AtlasZoom zoom={zoom} home={inside ? undefined : {
      icon: <Globe2/>, label: t({ zh: '中国全景', en: 'View China' }), action: () => locate(regions[0]),
    }} />}
    {!place && mapState && (() => {
      const { region } = mapState;
      return <div className="atlas-map-status" data-site-surface="popover" role="status" aria-live={mapState.moving ? 'off' : 'polite'} aria-atomic="true">
        <strong>{t(region.label)}</strong>
        {t(region.detail) !== t(region.label) && <span>{t(region.detail)}</span>}
        <small>{t({ zh: `缩放 ${mapState.zoom.toFixed(1)}`, en: `Zoom ${mapState.zoom.toFixed(1)}` })}</small>
      </div>;
    })()}
    {inside && <div className="atlas-views">
      <LiquidGlassChips<View> ariaLabel={t({ zh: '灯塔视角', en: 'Lighthouse views' })} items={views} value={view}
        onChange={next => { renderer.current?.view(next); setView(next); }}/>
    </div>}
    {!place && <Glass className="atlas-travel-dock" variant="regular" role="group"
      aria-label={t({ zh: '进入上海的探索模式', en: 'Explore Shanghai by' })}>
      {travelModes.map(item => {
        if (item.id === 'car') {
          if (mapState?.region.source !== 'space') return null;
          return <CompactSelect key={item.id} side="top" align="center" unstyledTrigger keyboardListNavigation showArrow
            triggerClassName="atlas-mode-button" popupClassName="atlas-car-options"
            triggerData={{ 'data-selected': car ? 'true' : undefined }} ariaLabel={item.label} valueText={car?.label}
            label={<>{item.icon}<span>{car?.short ?? item.label}</span></>}
            items={cars} value={car?.value} onChange={setMode} />;
        }
        return <button type="button" key={item.id} className="atlas-mode-button"
          aria-pressed={item.id === mode} aria-label={item.label} onClick={() => void setMode(item.id)}>
          {item.icon}<span>{item.label}</span>
        </button>;
      })}
    </Glass>}
    {place && scene === 'waiting' && (globe || mapFailed) && <div className="atlas-notice" role="status">
      <Glass variant="regular" className="atlas-arrival">{t({ zh: '正在前往连岛渔港', en: 'Flying to Liandao Harbour' })}</Glass>
    </div>}
    {((mapFailed && !place) || (place && scene === 'error')) && <div className="atlas-notice" role="alert">
      <Glass variant="regular" className="atlas-arrival">
        {place ? t({ zh: '灯塔场景加载失败', en: 'Could not load the lighthouse' })
          : t({ zh: '地图加载失败', en: 'Could not load the map' })}
        <button type="button" className="btn-primary" onClick={() => {
          if (!place) retry();
          else { setScene('waiting'); setAttempt(n => n + 1); }
        }}>{t({ zh: '重试', en: 'Retry' })}</button>
      </Glass>
    </div>}
  </Surface>;
}
