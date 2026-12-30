import { localNavigation, localProgressHref } from './atlas/map-regions';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Glass, GlassButton, GlassToolbar } from '@cuberoot/app-ui/appearance';
import {
  ArrowDownToLine, ArrowUpFromLine, Box, Camera, ChartNoAxesColumn, Check, ChevronDown, ChevronRight, CircleHelp, Ellipsis, Expand,
  Eye, EyeOff, Globe2, Info, Maximize2, Minimize2, Minus, PanelTop, Plus, Redo2, Route, Search, Undo2,
} from '@app-foundation/icons/lucide';
import BackHome from '@/components/BackHome';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { useIsMobile, useMediaQuery } from '@/hooks/useIsMobile';
import { tr } from '@/i18n/tr';
import { WEATHER, type Weather } from './space-state';
import { weatherIcon } from './SpaceWeather';

export type Panel = 'space' | 'places' | 'map' | 'walkStart' | 'weather' | 'more' | 'editor' | 'guide' | 'lens' | 'help' | 'sources' | 'travel' | 'pace' | 'pause' | 'garage';
type ChromeState = {
  panel: Panel | null;
  toggle: (key: Panel) => void;
};
export type Photo = 'saving' | 'ready' | 'error' | null;

export function useSpacePanels(getCanvas: () => HTMLCanvasElement | null | undefined) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  function toggle(key: Panel) {
    if (panel === key) { setPanel(null); return; }
    const current = document.activeElement;
    if (current instanceof HTMLElement && !current.closest('.space-popover')) opener.current = current;
    setPanel(key);
  }
  function dismiss() {
    setPanel(null);
    // Travel buttons reappear on the next paint, after the sheet unmounts.
    const button = opener.current;
    requestAnimationFrame(() => {
      // Pausing unmounts the header, including a keyboard-focused More button.
      if (panel === 'pause' && document.activeElement !== document.body) return;
      const target = panel === 'pause' && (!button?.isConnected || button === document.body) ? getCanvas() : button;
      if (target?.isConnected && !target.closest('[inert],[data-open]')) target.focus({ preventScroll: true });
    });
  }
  useEffect(() => {
    if (!panel) return;
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== 'Escape' || event.repeat || event.isComposing ||
          event.keyCode === 229 || event.metaKey || event.ctrlKey || event.altKey) return;
      if (!(event.target instanceof Element) || !event.target.closest('.cube-space') && !(panel==='pause' && event.target===document.body)) return;
      if (document.querySelector('.compact-select-popup, .cube-space [role="menu"], dialog[open]')) return;
      event.preventDefault();
      dismiss();
    }
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [panel]);
  return { panel, toggle, setPanel, dismiss };
}

export function SpacePanel({ name, title, close, children }: {
  name: Panel; title: string; close: () => void; children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const sheet=heading.current?.closest('section');
    const viewport=window.visualViewport;
    if (!sheet || !viewport || !sheet.querySelector('.space-view-search')) return;
    // Safari overlays its keyboard on the layout viewport. Resize only
    // the results sheet, leaving the WebGL canvas and its lens untouched.
    const fit=()=>{
      const reduced=viewport.scale===1 && window.innerHeight-viewport.height>100;
      sheet.toggleAttribute('data-keyboard',reduced);
      if (!reduced) return;
      sheet.style.setProperty('--space-vv-top',viewport.offsetTop+'px');
      sheet.style.setProperty('--space-vv-height',viewport.height+'px');
    };
    fit();
    viewport.addEventListener('resize',fit);
    viewport.addEventListener('scroll',fit);
    return ()=>{
      viewport.removeEventListener('resize',fit);
      viewport.removeEventListener('scroll',fit);
      sheet.removeAttribute('data-keyboard');
      sheet.style.removeProperty('--space-vv-top');
      sheet.style.removeProperty('--space-vv-height');
    };
  },[name]);
  useEffect(() => {
    // A non-modal palette must also work with a keyboard. Don't raise a
    // virtual keyboard when a touch user just wants to browse destinations.
    const search = window.matchMedia('(pointer: fine)').matches
      ? heading.current?.closest('section')?.querySelector<HTMLInputElement>('.space-view-search input') : null;
    (search || heading.current)?.focus({ preventScroll: true });
  }, [name]);
  return <section className="space-popover" data-panel={name} data-site-surface="popover"
    role="dialog" aria-modal={name==='pause' || undefined} aria-labelledby="space-panel-title" id="space-panel">
    <header className="space-panel-heading">
      <h2 ref={heading} id="space-panel-title" tabIndex={-1}>{title}</h2>
      <ClearButton variant="standalone" className="space-icon touch-target" onClick={close}
        ariaLabel={tr({ zh: '关闭面板', en: 'Close panel' })} />
    </header>
    <div className="space-panel-body" key={name}>{children}</div>
  </section>;
}

export function Shortcut({ icon, label, selected, hint, onClick, disabled }: {
  icon?: ReactNode; label: string; selected?: boolean; hint?: ReactNode; onClick: () => void; disabled?: boolean;
}) {
  return <button type="button" className="space-shortcut" aria-pressed={selected} disabled={disabled} onClick={onClick}>
    {icon}<span>{label}</span>{hint}{selected && <Check size={16} aria-hidden="true"/>}
  </button>;
}

type SceneTools = { city: boolean; company?: boolean };
type HeaderProps = ChromeState & SceneTools & {
  scene: string; place: string; tour?: ReactNode; ready: boolean; weather: Weather; time: string;
  photo: Photo; capture: () => void; immersive: boolean; toggleImmersive: () => void;
  hidden: boolean; toggleControls: () => void;
};
export function SpaceHeader({ panel, toggle, scene, place, tour, city, company = false, ready, weather, time, photo, capture,
  immersive, toggleImmersive, hidden, toggleControls }: HeaderProps) {
  const compact = useIsMobile(670);
  const narrow = useIsMobile(498);
  const touch = useMediaQuery('(pointer: coarse)');
  const progress = city && !immersive && localProgressHref();
  const roomForProgress = useMediaQuery('(min-width: 790px)');
  const WeatherIcon = weatherIcon(weather, time);
  const currentWeather = tr(WEATHER[weather]);
  const location = city ? tr({ zh: '黄浦江沿岸', en: 'Huangpu waterfront' }) : tr({ zh: '前往房间', en: 'Go to a room' });
  const edit = tr({ zh: '摆放魔方', en: 'Edit cubes' });
  const more = tr({ zh: '更多操作', en: 'More options' });
  const takePhoto = tr({ zh: '拍照', en: 'Photo' });
  const controls = hidden ? tr({ zh: '显示操作', en: 'Show controls' }) : tr({ zh: '隐藏操作', en: 'Hide controls' });
  const full = immersive ? tr({ zh: '退出沉浸', en: 'Exit immersive view' }) : tr({ zh: '沉浸', en: 'Immersive view' });
  const sceneSettings = tr({ zh: '场景设置', en: 'Scene settings' });
  const tools = [
    ...(city && !compact && !immersive ? [{label:edit,icon:<Box/>,onSelect:()=>toggle('editor'),pressed:panel==='editor'}] : []),
    ...((city || company) && (!narrow || immersive) ? [
      { label:takePhoto, icon:photo === 'ready' ? <Check/> : <Camera/>, onSelect:capture, disabled:!ready || photo === 'saving' },
      { label:full, icon:immersive ? <Minimize2/> : <Maximize2/>, onSelect:toggleImmersive, disabled:!ready },
    ] : []),
    ...(immersive ? [{label:controls,icon:<EyeOff/>,onSelect:toggleControls}] :
      [{label:more,icon:<Ellipsis/>,onSelect:()=>toggle('more'),pressed:panel==='more'}]),
  ];
  const viewTools = tr({zh:'画面工具',en:'Scene tools'});
  return <header className="space-header">
    {hidden ? <GlassButton size="lg" className="space-show-controls touch-target" icon={<Eye/>}
      onClick={toggleControls} aria-label={controls} aria-keyshortcuts="U" /> : <>
      <div className="space-head-start">
        {!immersive && <Glass className="space-brand" variant="regular" data-corner-shape="native">
          <BackHome/>
          <h1>
            <button type="button" className="space-switch" data-space-panel="space" onClick={() => toggle('space')}
              aria-expanded={panel === 'space'} aria-label={tr({zh:'切换空间',en:'Change space'})}>
              <span>{tr({ zh: '魔方空间', en: 'Cube space' })}</span>
              <span>{city && narrow ? tr({zh:'上海黄浦江',en:'Shanghai'}) : scene}</span><ChevronDown size={14} aria-hidden="true"/>
            </button>
          </h1>
        </Glass>}
        {tour || (!immersive || !narrow) && <GlassButton key={compact ? "icon" : "name"} icon={<Search/>} size="lg" className="space-places-trigger touch-target"
          data-space-panel="places" onClick={() => toggle('places')} aria-expanded={panel === 'places'}
          aria-label={location} disabled={!ready}>
          {(!compact || immersive && !narrow) ? <span className="space-current-place">{place}</span> : null}
        </GlassButton>}
      </div>
      <div className="space-head-end">
        {progress && roomForProgress && <GlassButton type="button" size="lg" className="touch-target"
          icon={<ChartNoAxesColumn/>} onClick={() => window.open(progress, '_blank', 'noopener,noreferrer')}>
          {tr({ zh: '项目进度', en: 'Progress' })}
        </GlassButton>}
        <GlassButton key={narrow ? "sun" : compact ? "clock" : "weather"} size="lg" className="space-weather-trigger touch-target" data-space-panel="weather"
          icon={<WeatherIcon/>} onClick={()=>toggle('weather')} aria-expanded={panel === 'weather'}
          aria-label={sceneSettings} aria-description={currentWeather+' '+time}>
          {narrow ? null : <>{!compact && <span className="space-weather-current">{currentWeather}</span>}<time>{time}</time></>}
        </GlassButton>
        {touch || narrow ? tools.map(item => <GlassButton key={item.label} icon={item.icon} aria-label={item.label}
          aria-pressed={'pressed' in item ? item.pressed : undefined} className="touch-target" size="lg"
          disabled={'disabled' in item && item.disabled} onClick={item.onSelect}/>) :
          <GlassToolbar aria-label={viewTools} items={[tools]}/>}
      </div>
    </>}
  </header>;
}

type FootProps = ChromeState & {
  city: boolean; disabled: boolean; zoom: number; setZoom: (next: number) => void;
  reset: () => void; cruising: boolean; stopCruise: () => void;
};
export function SpaceCorners({ panel, toggle, city, disabled, zoom, setZoom, reset, cruising, stopCruise }: FootProps) {
  const compact = useIsMobile(768);
  const coarse = useMediaQuery('(pointer: coarse)');
  const guide = city ? tr({zh:'导览',en:'Tours'}) : tr({zh:'摆放魔方',en:'Edit cubes'});
  const view = tr({zh:'切换视角',en:'Change view'});
  const buttons = [
    {label:tr({zh:'缩小',en:'Zoom out'}), icon:<Minus/>, onSelect:()=>setZoom(Math.max(0, zoom-8)), disabled:disabled||zoom<=0},
    {label:tr({zh:'放大',en:'Zoom in'}), icon:<Plus/>, onSelect:()=>setZoom(Math.min(100, zoom+8)), disabled:disabled||zoom>=100},
    {label:tr({zh:'回到全景',en:'Reset view'}), icon:<Expand/>, onSelect:reset, disabled},
    {label:view, icon:<PanelTop/>, onSelect:()=>toggle('lens'), pressed:panel==='lens',disabled},
  ];
  const target = city ? 'guide' : 'editor';
  return <>
    <div className="space-left">
      <GlassButton key={compact ? "small" : "normal"} data-space-panel={target} size="lg" aria-label={cruising ? tr({zh:'暂停巡游',en:'Pause cruise'}) : guide}
        className="touch-target" aria-expanded={panel===target} disabled={disabled} onClick={cruising ? stopCruise : ()=>toggle(target)}
        icon={city ? <Route/> : <Plus/>}>{cruising ? tr({zh:'暂停',en:'Pause'}) : compact ? null : guide}</GlassButton>
    </div>
    <div className="space-right">
      {compact || coarse ? <GlassButton data-space-panel="lens" size="lg" onClick={()=>toggle('lens')} disabled={disabled}
        className="touch-target" aria-expanded={panel==='lens'} aria-label={view} icon={<Expand/>}/> :
        <GlassToolbar aria-label={tr({zh:'镜头工具',en:'View tools'})} items={[buttons]}/>}
    </div>
  </>;
}

export function AtlasShortcut({href, onOpen}: {href: string; onOpen?: () => void}) {
  return <AppLink className="space-shortcut" href={href} prefetch={false}
    onClick={event => {
      if (!onOpen || !localNavigation(event)) return;
      event.preventDefault();
      onOpen();
    }}><Globe2/><span>{tr({zh:'世界地图',en:'World map'})}</span><ChevronRight/></AppLink>;
}

export function MoreTools({atlasShortcut, toggle, ready, undo, redo, load, save, takePhoto, immerse, canEdit, city, company = false}: SceneTools & {
  atlasShortcut: ReactNode; toggle: ChromeState['toggle']; ready: boolean; undo?: () => void; redo?: () => void; load: () => void;
  save: () => void; takePhoto: () => void; immerse: () => void; canEdit: boolean;
}) {
  const compact = useIsMobile(670);
  const narrow = useIsMobile(498);
  const progress = city && localProgressHref();
  const showEditor = city && compact;
  const showCamera = (city || company) && narrow;
  return <>
    {(showEditor || showCamera) && <div className="space-group">
      {showEditor && <Shortcut icon={<Box/>} label={tr({zh:'摆放魔方',en:'Edit cubes'})} onClick={()=>toggle('editor')}/>}
      {showCamera && <><Shortcut icon={<Camera/>} label={tr({zh:'拍照',en:'Photo'})} disabled={!canEdit} onClick={takePhoto}/>
        <Shortcut icon={<Maximize2/>} label={tr({zh:'沉浸',en:'Immersive view'})} disabled={!canEdit} onClick={immerse}/></>}
    </div>}
    <div className="space-group">
      <Shortcut icon={<Undo2/>} label={tr({ zh:'撤销',en:'Undo' })} disabled={!undo} onClick={()=>undo?.()}/>
      <Shortcut icon={<Redo2/>} label={tr({ zh:'重做',en:'Redo' })} disabled={!redo} onClick={()=>redo?.()}/>
      <Shortcut icon={<ArrowUpFromLine/>} label={tr({zh:'导入布局',en:'Import layout'})} disabled={!ready} onClick={load}/>
      <Shortcut icon={<ArrowDownToLine/>} label={tr({zh:'导出布局',en:'Export layout'})} disabled={!ready} onClick={save}/>
    </div>
    <div className="space-group">
      {progress && <a className="space-shortcut" href={progress} target="_blank" rel="noreferrer" data-entry-navigation="none">
        <ChartNoAxesColumn/><span>{tr({ zh: '项目进度', en: 'Project progress' })}</span><ChevronRight/>
      </a>}
      {atlasShortcut}
      <AppLink className="space-shortcut" href="/sim" prefetch={false}><Box/><span>{tr({zh:'模拟器',en:'Simulator'})}</span><ChevronRight/></AppLink>
      <Shortcut icon={<CircleHelp/>} label={tr({zh:'操作与快捷键',en:'Controls and shortcuts'})} onClick={()=>toggle('help')} hint={<ChevronRight/>}/>
      <Shortcut icon={<Info/>} label={tr({zh:'建模说明与来源',en:'Modeling notes and credits'})} onClick={()=>toggle('sources')}
        hint={<ChevronRight/>}/>
    </div>
  </>;
}
