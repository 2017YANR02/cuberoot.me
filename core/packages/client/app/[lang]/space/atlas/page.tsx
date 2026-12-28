'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { Bike, Camera, CarFront, ChevronDown, ChevronRight, Compass, Drone, Footprints, Globe2, Maximize2, Minimize2, Minus, Plus, Search, Ship, Sun, Sunset, Volume2, VolumeX } from '@app-foundation/icons/lucide';
import { Glass, GlassButton } from '@cuberoot/app-ui/appearance';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import BackHome from '@/components/BackHome';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { Tooltip } from '@/components/Tooltip';
import { trFor, useLang } from '@/i18n/tr';
import { mountGlobe, type AtlasGlobe, type AtlasMapState } from './globe';
import pier from './liandao.json';
import { Photos } from './Photos';
import { AtlasRegionLegend } from './AtlasRegionLegend';
import { atlasRegion, atlasRegions } from './regions';
import { Surf } from './surf';
import './atlas.css';

type Harbour = Awaited<ReturnType<typeof import('./harbour').mountHarbour>>;
type View = Parameters<Harbour['view']>[0];
type MapState = { globe: AtlasGlobe; marker: HTMLElement };

function Atlas() {
  const lang = useLang();
  const t = trFor(lang);
  const [place, setPlace] = useQueryState('place', parseAsStringEnum(['liandao']).withOptions({ history: 'push' }));
  const mapHost = useRef<HTMLDivElement>(null);
  const harbourHost = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLButtonElement>(null);
  const audio = useRef<Surf | null>(null);
  const audioRequest = useRef(0);
  const renderer = useRef<Harbour | null>(null);
  const pending = useRef<Promise<Harbour> | null>(null);
  const direct = useRef(!!place);
  const returning = useRef(false);
  const [map, setMap] = useState<MapState | null>(null);
  const [mapState, setMapState] = useState<AtlasMapState | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [scene, setScene] = useState<'waiting' | 'ready' | 'error'>('waiting');
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>('photo');
  const [dusk, setDusk] = useState(false);
  const [audible, setAudible] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [activeSceneId, setActiveSceneId] = useState('tankMeadow');
  const globe = map?.globe;
  const inside = !!place && scene === 'ready';
  const title = t({ zh: '世界地图', en: 'World map' });
  const landmark = t({ zh: '连岛渔港灯塔', en: 'Liandao Harbour Lighthouse' });

  useEffect(() => {
    // A pending import may resolve after Strict Mode has remounted the map.
    // Give each renderer its own node so disposal cannot remove its successor.
    const host = document.createElement('div');
    host.className = 'atlas-globe';
    mapHost.current!.append(host);
    let active = true;
    let mounted: AtlasGlobe | undefined;
    const scenePins: Array<() => void> = [];
    const sceneMarkers: HTMLButtonElement[] = [];
    let clusterMarker: HTMLButtonElement | undefined;
    let removeStateListener: (() => void) | undefined;
    mountGlobe(host, lang).then(instance => {
      if (!active) return instance.dispose();
      mounted = instance;
      const marker = document.createElement('div');
      marker.className = 'atlas-pin';
      scenePins.push(instance.pin(marker, pier.lon, pier.lat));
      const sceneOffsets: ReadonlyArray<readonly [number, number]> = [
        [-100, -44], [-100, 44], [0, -92], [0, 0], [0, 92], [100, -44], [100, 44],
      ];
      let sceneIndex = 0;
      for (const region of atlasRegions.filter(item => item.kind === 'scene' && item.sceneId)) {
        const sceneMarker = document.createElement('button');
        sceneMarker.type = 'button';
        sceneMarker.className = 'atlas-scene-pin';
        sceneMarker.dataset.sceneId = region.sceneId!;
        const availability = region.status === 'complete'
          ? (lang === 'zh' ? '已接入' : 'connected')
          : region.status === 'inProgress'
            ? (lang === 'zh' ? '进行中' : 'in progress')
            : (lang === 'zh' ? '待复核' : 'review');
        sceneMarker.setAttribute('aria-label', `${region.label[lang]} ${availability}`);
        sceneMarker.innerHTML = `<span class="atlas-scene-pin-dot"></span><span class="atlas-scene-pin-label">${region.label[lang]}</span>`;
        sceneMarker.addEventListener('click', () => {
          setActiveSceneId(region.sceneId!);
          const prefix = window.location.pathname.split('/').filter(Boolean)[0] || lang;
          // These Atlas cameras are photo/orbit views. `visit` falls back to
          // Regent for any camera that is not a guided tour start, so leave
          // travel unset and let SpacePage land on the selected camera.
          window.location.assign(`/${prefix}/space?shanghai=${region.sceneId}`);
        });
        sceneMarkers.push(sceneMarker);
        scenePins.push(instance.pin(sceneMarker, region.focus[0], region.focus[1], {
          overviewOffset: sceneOffsets[sceneIndex++] ?? [0, 0],
        }));
      }
      // Keep one large touch target for all Shanghai scenes at regional zoom.
      // Individual pins become useful only after the riverfront is visible.
      clusterMarker = document.createElement('button');
      clusterMarker.type = 'button';
      clusterMarker.className = 'atlas-scene-cluster';
      clusterMarker.setAttribute('aria-label', lang === 'zh'
        ? `上海场景 ${sceneMarkers.length} 个，放大查看`
        : `${sceneMarkers.length} Shanghai scenes, zoom in to view`);
      clusterMarker.innerHTML = `<span class="atlas-scene-cluster-count">${sceneMarkers.length}</span><span class="atlas-scene-cluster-label">${lang === 'zh' ? '上海场景' : 'Shanghai scenes'}</span>`;
      clusterMarker.addEventListener('click', () => {
        void instance.fly(121.493, 31.253, false).then(() => instance.zoom(1));
      });
      scenePins.push(instance.pin(clusterMarker, 121.493, 31.253));
      const syncSceneCluster = (state: AtlasMapState) => {
        const clustered = state.zoom < 10.5;
        if (clusterMarker) {
          clusterMarker.hidden = !clustered;
          clusterMarker.tabIndex = clustered ? 0 : -1;
        }
        sceneMarkers.forEach(marker => {
          marker.hidden = clustered;
          marker.tabIndex = clustered ? -1 : 0;
        });
      };
      removeStateListener = instance.onStateChange(state => {
        setMapState(state);
        syncSceneCluster(state);
      });
      setMap({ globe: instance, marker });
    }).catch(() => { if (active) setMapFailed(true); });
    return () => {
      active = false;
      removeStateListener?.();
      setMapState(null);
      scenePins.splice(0).forEach(remove => remove());
      mounted?.dispose();
      host.remove();
    };
  }, [lang]);

  useEffect(() => () => {
    audioRequest.current++;
    audio.current?.dispose();
    audio.current = null;
    pending.current = null;
    renderer.current?.dispose();
    renderer.current = null;
  }, []);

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
    if (!direct.current && window.history.length > 1 && new URLSearchParams(window.location.search).get('place') === 'liandao') {
      window.history.back();
    } else {
      void setPlace(null, { history: 'replace' });
    }
  }, [setPlace]);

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
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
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
      if (event.defaultPrevented || event.isComposing) return;
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'Home') {
        event.preventDefault();
        mapGlobe.home();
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
  }, [globe, place]);

  useEffect(() => {
    if (!place) {
      if (!returning.current) return;
      returning.current = false;
      renderer.current?.pause();
      sound(false);
      setScene('waiting');
      globe?.resize();
      globe?.home();
      pin.current?.focus({ preventScroll: true });
      return;
    }
    returning.current = true;
    if (!globe && !mapFailed) return;
    let active = true;
    const instant = direct.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const flight = globe?.fly(pier.lon, pier.lat, true, instant);
    const host = harbourHost.current!;
    if (!pending.current) {
      const loading = import('./harbour').then(({ mountHarbour }) => {
        if (harbourHost.current !== host) throw new DOMException('Scene unmounted', 'AbortError');
        return mountHarbour(host);
      });
      pending.current = loading;
      loading.then(world => {
        if (pending.current !== loading) return world.dispose();
        renderer.current = world;
        world.pause();
      }, () => { if (pending.current === loading) pending.current = null; });
    }
    // The same pending scene survives a return to the map. Only the latest
    // visit may reveal it, after both the flight and first frame are ready.
    Promise.all([pending.current, flight]).then(([world]) => {
      if (!active) return;
      world.enter(instant || !globe, globe?.approach());
      setView('photo');
      setScene('ready');
    }).catch(() => {
      if (!active) return;
      sound(false);
      setScene('error');
    });
    return () => { active = false; };
  }, [place, globe, mapFailed, attempt, sound]);

  const views = [
    { value: 'photo', label: <><Camera size={16}/>{t({ zh: '照片机位', en: 'Photo view' })}</> },
    { value: 'overhead', label: <><Drone size={16}/>{t({ zh: '俯瞰', en: 'Overhead' })}</> },
    { value: 'port', label: <><Ship size={16}/>{t({ zh: '渔港', en: 'Harbour' })}</> },
  ] as const;
  const zoom = (delta: number) => (inside ? renderer.current : globe)?.zoom(delta);
  const tools = [
    ...(!inside ? [{ icon: <Globe2/>, label: t({ zh: '中国全景', en: 'View China' }), action: () => globe?.home() }] : []),
    { icon: <Plus/>, label: t({ zh: '放大', en: 'Zoom in' }), action: () => zoom(1) },
    { icon: <Minus/>, label: t({ zh: '缩小', en: 'Zoom out' }), action: () => zoom(-1) },
  ];
  const travelModes = [
    { id: 'orbit', label: t({ zh: '环绕', en: 'Orbit' }), icon: <Compass /> },
    { id: 'walk', label: t({ zh: '步行', en: 'Walk' }), icon: <Footprints /> },
    { id: 'bike', label: t({ zh: '骑车', en: 'Bike' }), icon: <Bike /> },
    { id: 'car', label: t({ zh: '乘车', en: 'Drive' }), icon: <CarFront /> },
    { id: 'boat', label: t({ zh: '轮船', en: 'Boat' }), icon: <Ship /> },
    { id: 'drone', label: t({ zh: '无人机', en: 'Drone' }), icon: <Drone /> },
  ] as const;
  const travel = (mode: typeof travelModes[number]['id']) => {
    if (mode === 'orbit') { globe?.home(); return; }
    const prefix = window.location.pathname.split('/').filter(Boolean)[0] || lang;
    window.location.assign(`/${prefix}/space?shanghai=${activeSceneId}&travel=${mode}`);
  };

  return <main className="space-atlas" data-glisse-refraction="off" data-inside={inside || undefined} data-immersive={immersive || undefined}>
    <div className="atlas-map" ref={mapHost} inert={!!place} />
    <div className="atlas-harbour" ref={harbourHost} inert={!inside} role="region" aria-label={landmark} />
    {!map && !mapFailed && <ClientLoadStatus />}
    <header className="atlas-top space-header">
      <div className="space-head-start">
        <Glass variant="regular" className="space-brand atlas-space-brand" data-corner-shape="native">
          <BackHome />
          <h1>
            <button type="button" className="space-switch" aria-label={t({ zh: '切换空间', en: 'Change space' })}>
              <span>{t({ zh: '魔方空间', en: 'Cube space' })}</span>
              <span>{inside ? landmark : title}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
          </h1>
        </Glass>
        <GlassButton size="lg" className="space-places-trigger touch-target" icon={<Search />}
          onClick={inside ? leave : () => globe?.home()} aria-label={inside ? t({ zh: '返回地图', en: 'Back to map' }) : t({ zh: '地图全景', en: 'Map overview' })}>
          <span className="space-current-place">{inside ? t({ zh: '世界地图', en: 'World map' }) : t({ zh: '全球地图', en: 'World atlas' })}</span>
        </GlassButton>
      </div>
      <div className="space-head-end atlas-light-sound">
        <GlassButton size="lg" className="space-weather-trigger touch-target" icon={dusk ? <Sun/> : <Sunset/>}
          onClick={() => { renderer.current?.dusk(!dusk); setDusk(!dusk); }} aria-label={t({ zh: '场景设置', en: 'Scene settings' })}>
          <span>{dusk ? t({ zh: '白天', en: 'Day' }) : t({ zh: '黄昏', en: 'Dusk' })}</span>
        </GlassButton>
        <GlassButton size="lg" className="touch-target" icon={audible ? <Volume2/> : <VolumeX/>} onClick={() => sound(!audible)}>
          {audible ? t({ zh: '静音', en: 'Mute' }) : t({ zh: '声音', en: 'Sound' })}
        </GlassButton>
        <GlassButton size="lg" className="touch-target" icon={immersive ? <Minimize2/> : <Maximize2/>} onClick={toggleImmersive}
          aria-label={immersive ? t({ zh: '退出沉浸', en: 'Exit immersive view' }) : t({ zh: '沉浸', en: 'Immersive view' })} />
      </div>
    </header>
    {map && <>
      {!place && <AtlasRegionLegend active={mapState?.regionId} />}
      <div className="atlas-photos" inert={!!place}><Photos globe={map.globe} enter={enter}/></div>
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
    {(inside || (!place && globe)) && <div className="atlas-zoom">
      {tools.map(tool => <Tooltip key={tool.label} content={tool.label}>
        {tip => <GlassButton {...tip} size="lg" className="touch-target" icon={tool.icon} aria-label={tool.label} onClick={tool.action}/>}
      </Tooltip>)}
    </div>}
    {!place && mapState && (() => {
      const region = atlasRegion(mapState.regionId);
      return <div className="atlas-map-status" role="status" aria-live="polite" aria-atomic="true">
        <strong>{t(region.label)}</strong>
        <span>{t(region.detail)}</span>
        <small>{t({ zh: `缩放 ${mapState.zoom.toFixed(1)}`, en: `Zoom ${mapState.zoom.toFixed(1)}` })}</small>
      </div>;
    })()}
    {inside && <div className="atlas-views">
      <LiquidGlassChips<View> ariaLabel={t({ zh: '灯塔视角', en: 'Lighthouse views' })} items={views} value={view}
        onChange={next => { renderer.current?.view(next); setView(next); }}/>
    </div>}
    <Glass className="atlas-travel-dock" variant="regular" role="toolbar" aria-label={t({ zh: '探索模式', en: 'Explore modes' })}>
      {travelModes.map(mode => <button type="button" key={mode.id} className="atlas-mode-button"
        aria-current={mode.id === 'orbit' && !place ? 'page' : undefined} onClick={() => travel(mode.id)}>
        {mode.icon}<span>{mode.label}</span>
      </button>)}
    </Glass>
    {place && scene === 'waiting' && (globe || mapFailed) && <div className="atlas-notice" role="status">
      <Glass variant="regular" className="atlas-arrival">{t({ zh: '正在前往连岛渔港', en: 'Flying to Liandao Harbour' })}</Glass>
    </div>}
    {((mapFailed && !place) || (place && scene === 'error')) && <div className="atlas-notice" role="alert">
      <Glass variant="regular" className="atlas-arrival">
        {place ? t({ zh: '灯塔场景加载失败', en: 'Could not load the lighthouse' })
          : t({ zh: '地图加载失败', en: 'Could not load the map' })}
        <button type="button" className="btn-primary" onClick={() => {
          if (!place) window.location.reload();
          else { setScene('waiting'); setAttempt(n => n + 1); }
        }}>{t({ zh: '重试', en: 'Retry' })}</button>
      </Glass>
    </div>}
  </main>;
}

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus/>}><Atlas/></Suspense>;
}
