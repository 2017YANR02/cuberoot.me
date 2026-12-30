'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, LocateFixed, MapPin } from '@app-foundation/icons/lucide';
import { Glass, GlassButton } from '@cuberoot/app-ui/appearance';
import AppLink from '@/components/AppLink';
import { Tooltip } from '@/components/Tooltip';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { trFor, useLang } from '@/i18n/tr';
import { useAtlasRegions } from './AtlasData';
import type { AtlasGlobe, AtlasMapState } from './globe';
import type { AtlasRegion, AtlasRegionId } from './regions';
import { localNavigation, localProgressHref, sceneHref, type AtlasMode, type VisitScene } from './map-regions';

export function AtlasRegionLegend({ active, mode, locate, visit }: {
  visit?: VisitScene;
  active?: AtlasRegionId; mode: AtlasMode; locate?: (region: AtlasRegion) => void;
}) {
  const t = trFor(useLang());
  const regions = useAtlasRegions();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  usePopoverDismiss(open, reason => {
    setOpen(false);
    if (reason === 'escape') trigger.current?.focus();
  }, panel, trigger);
  usePanelClamp(open, panel);
  const progress = open && localProgressHref();
  const title = t({ zh: '地图分区', en: 'Map regions' });
  function show(region: AtlasRegion) {
    setOpen(false);
    locate?.(region);
  }

  return <div className="atlas-region-picker">
    <GlassButton ref={trigger} size="lg" className="space-places-trigger touch-target" icon={<MapPin />}
      aria-label={title} aria-expanded={open} aria-controls={open ? panelId : undefined}
      onClick={() => setOpen(!open)}>
      <span className="space-current-place">{title}</span>
    </GlassButton>
    {open && <Glass ref={panel} id={panelId} className="atlas-region-legend" variant="regular" role="region"
      aria-label={title} data-site-surface="popover">
      <div className="atlas-region-scroll">
        {progress && (
          <a className="atlas-region-link" href={progress} target="_blank"
            rel="noreferrer" data-entry-navigation="none">
            <strong>{t({ zh: '上海黄浦江项目进度', en: 'Huangpu River project progress' })}</strong>
            <span aria-hidden="true">↗</span>
          </a>
        )}
        <h2>{t({ zh: '上海可探索区域', en: 'Explore Shanghai' })}</h2>
        <ul>
          {regions.filter(r => r.kind === 'scene').map(region => {
            const name = t(region.label);
            const detail = t(region.detail);
            const zoomLabel = t({ zh: `在地图上定位${name}`, en: `Show ${name} on the map` });
            return <li key={region.id} data-active={region.id === active || undefined}>
              <AppLink href={sceneHref(region, mode)} className="atlas-region-link" data-scene-id={region.sceneId}
                aria-current={region.id === active ? 'location' : undefined} prefetch={false}
                onClick={event => {
                  if (!visit || !localNavigation(event)) return;
                  event.preventDefault();
                  visit(region.sceneId, mode);
                }}>
                <span><strong>{name}</strong>{name !== detail && <small>{detail}</small>}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </AppLink>
              {locate && <Tooltip content={zoomLabel}>{tip => <button {...tip} type="button" className="atlas-region-locate"
                aria-label={zoomLabel} onClick={() => show(region)}>
                <LocateFixed size={18} aria-hidden="true" />
              </button>}</Tooltip>}
            </li>;
          })}
        </ul>
        {locate && <>
          <h2>{t({ zh: '地理层级', en: 'Geographic levels' })}</h2>
          <ul>
            {regions.filter(r => r.kind === 'region').map(region => <li key={region.id} data-active={region.id === active || undefined}>
              <button type="button" className="atlas-region-link" onClick={() => show(region)}>
                <strong>{t(region.label)}</strong><LocateFixed size={18} aria-hidden="true" />
              </button>
            </li>)}
          </ul>
        </>}
      </div>
    </Glass>}
  </div>;
}

// The portal keeps AppLink inside the language and entry-navigation providers.
// MapLibre moves only its host, leaving React in charge of the actual control.
export function SceneMarker({ globe, group, zoom, mode, total, visit }: {
  visit?: VisitScene;
  globe: AtlasGlobe; group: AtlasMapState['groups'][number]; zoom: number; mode: AtlasMode; total: number;
}) {
  const t = trFor(useLang());
  const [host] = useState(() => document.createElement('div'));
  const { focus: [lon, lat], offsetY } = group;
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    const remove = globe.pin(host, lon, lat, offsetY);
    // Changing sides replaces the MapLibre marker, including its focused DOM.
    if (restoreFocus.current && document.activeElement === document.body) {
      host.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true });
    }
    return () => {
      restoreFocus.current = host.contains(document.activeElement);
      remove();
    };
  }, [globe, host, lon, lat, offsetY]);
  const [first] = group.scenes;
  const count = group.scenes.length;
  if (count === 1) return createPortal(
    <AppLink className="atlas-scene-pin" data-site-surface="popover" data-scene-id={first.sceneId}
      href={sceneHref(first, mode)} prefetch={false} onClick={event => {
        event.stopPropagation();
        if (!visit || !localNavigation(event)) return;
        event.preventDefault();
        visit(first.sceneId, mode);
      }}>
      {!!offsetY && <span className="atlas-scene-anchor" aria-hidden="true" data-above={offsetY < 0 || undefined}
        style={{ height: Math.abs(offsetY) }} />}
      <MapPin size={16} aria-hidden="true" /><span className="atlas-scene-name">{t(first.label)}</span>
    </AppLink>, host);
  const city = count === total;
  const name = city ? t({ zh: '上海', en: 'Shanghai' }) : t(first.label);
  const groupLabel = city ? t({ zh: `上海 ${count} 个场景，放大查看`, en: `Zoom in on ${count} Shanghai scenes` })
    : t({ zh: `放大查看${group.scenes.map(s => s.label.zh).join('、')}`,
      en: `Zoom in on ${group.scenes.map(s => s.label.en).join(', ')}` });
  return createPortal(
    <button type="button" className="atlas-scene-cluster" data-site-surface="popover" aria-label={groupLabel}
      onClick={event => {
        event.stopPropagation();
        if (city) void globe.focusShanghai();
        else void globe.focus(group.focus, Math.min(17, Math.max(11.25, zoom + 2)));
      }}>
      <span className="atlas-scene-cluster-count">{count}</span><span>{name}</span>
    </button>, host);
}
