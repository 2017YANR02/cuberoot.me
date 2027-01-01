'use client';

import { useCallback, useRef } from 'react';
import type { FeatureCollection } from 'geojson';
import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import { Scan } from '@app-foundation/icons/lucide';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { trFor, useLang } from '@/i18n/tr';
import { AtlasZoom, useAtlasMap } from './AtlasExplorer';
import { useAtlasRegions } from './AtlasData';
import { geographic } from './coordinates';
import type { AtlasInset } from './globe';
import type { AtlasScene } from './regions';
import areas from './progress-areas.json';
import './progress-atlas.css';

const signals = { pass: 'success', ready: 'warning', doing: 'info', fix: 'danger' } as const;
type Stage = keyof typeof signals;
const source = 'review-areas';
const fill = 'review-fill';
const names = 'review-names';
const outline = 'review-outline';
const project = ([x, z]: number[]) => geographic(x, z);
const send = (type: string, id?: string) => window.parent.postMessage({ type, id }, location.origin);

// Review boundaries in Shanghai X/Z metres follow project blocks and roads,
// clipped to the Atlas OSM survey (huangpu.json). Camera bounds are only
// neighbourhood search radii. They overlap and must never be used for paint.
function district(scene: AtlasScene) {
  const { polygons, label } = areas[scene.id];
  const coordinates = polygons.map(polygon => polygon.map(ring => ring.map(project)));
  // Keep the holes for water in the fill, but don't outline every small pond.
  const perimeter = coordinates.map(polygon => polygon[0]);
  return { scene, coordinates, label: project(label), perimeter };
}

export default function ProgressAtlas() {
  const lang = useLang();
  const t = trFor(lang);
  const regions = useAtlasRegions();
  const reset = useRef<() => void>(null);
  const attach = useCallback<AtlasInset>(chart => {
    const translate = trFor(lang);
    const catalogue = regions.filter(r => r.kind === 'scene').map(district);
    const style = getComputedStyle(chart.getContainer());
    const color = (key: string) => style.getPropertyValue('--' + key).trim();
    const paper = color('classic-light-background');
    const ink = color('classic-light-foreground');
    const active: ['boolean', ['feature-state', string], false] = ['boolean', ['feature-state', 'active'], false];
    const canvas = chart.getCanvas();
    let shown = catalogue;
    let selected = '';
    let overview = true;

    chart.addSource(source, { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, promoteId: 'site', tolerance: .2 });
    // Keep the roads and buildings legible through the washes, with a thin
    // separating line even where two neighbours are at the same stage.
    chart.setPaintProperty('avenues', 'line-opacity', ['interpolate', ['linear'], ['zoom'], 9, .12, 13, .45, 16, .85]);
    chart.addLayer({ id: fill, type: 'fill', source, filter: ['==', '$type', 'Polygon'], paint: {
      'fill-color': ['get', 'color'],
      'fill-opacity': ['interpolate', ['linear'], ['zoom'],
        11, ['case', active, .96, .82], 16, ['case', active, .76, .43]],
    } });
    chart.addLayer({ id: outline, type: 'line', source, filter: ['==', '$type', 'LineString'],
      layout: { 'line-join': 'round' }, paint: {
        'line-color': ['case', active, paper, ink],
        'line-opacity': ['case', active, 1, .52],
        'line-width': ['interpolate', ['linear'], ['zoom'], 11, ['case', active, 2.6, 1], 16, ['case', active, 4, 2]],
      } });
    chart.addLayer({ id: names, type: 'symbol', source, filter: ['==', '$type', 'Point'],
      layout: {
        'text-field': ['get', 'name'], 'text-font': ['PingFang SC', 'sans-serif'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 11, 13, 15, 15],
        // Stagger the tightly spaced West Bund names. At street scale the
        // polygons have room for centred labels again.
        'text-anchor': ['step', ['zoom'], ['match', ['get', 'site'],
          ['alibaba', 'xuhuiTanks', 'westBundMediaPort', 'magnolia'], 'right',
          ['xuhuiAirfield', 'westBundDream'], 'left', 'center'], 13, 'center'],
        'text-offset': ['step', ['zoom'], ['match', ['get', 'site'],
          'alibaba', ['literal', [-1, -1.08]], 'xuhuiAirfield', ['literal', [1.1, -.65]],
          'xuhuiTanks', ['literal', [-1, 0]], 'westBundDream', ['literal', [1.1, .7]],
          'westBundMediaPort', ['literal', [-1, 1.08]], 'magnolia', ['literal', [-.8, 0]],
          ['literal', [0, 0]]], 13, ['literal', [0, 0]]],
        'text-padding': 2, 'symbol-sort-key': ['get', 'rank'], 'text-max-width': 15,
      },
      paint: { 'text-color': paper, 'text-halo-color': ink, 'text-halo-width': 1.6 },
    });

    function fit() {
      if (!canvas.clientHeight || !canvas.clientWidth) return;
      const points = (shown.length ? shown : catalogue).flatMap(area => area.perimeter.flat());
      const x = points.map(p => p[0]), y = points.map(p => p[1]);
      const camera = chart.cameraForBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]],
        { padding: { top: 26, bottom: 64, left: 32, right: 32 }, maxZoom: 16.5 });
      if (camera) chart.jumpTo({ ...camera, pitch: 0 });
      overview = true;
    }
    reset.current = fit;

    function highlight(id: string) {
      if (id === selected) return;
      if (selected) chart.setFeatureState({ source, id: selected }, { active: false });
      selected = id;
      if (id) chart.setFeatureState({ source, id }, { active: true });
      send('atlas:highlight', id);
    }
    function hit(e: MapMouseEvent) {
      const feature = chart.queryRenderedFeatures(e.point, { layers: [fill, names] });
      return (feature.find(f => f.layer.id === names) ?? feature[0])?.properties.site ?? '';
    }
    const clear = () => { canvas.style.cursor = ''; highlight(''); };
    const subscriptions = [
      chart.on('mousemove', e => {
        if (chart.isMoving()) return;
        const id = hit(e);
        canvas.style.cursor = id ? 'pointer' : '';
        highlight(id);
      }),
      chart.on('mouseout', clear),
      chart.on('movestart', e => { if (e.originalEvent) overview = false; clear(); }),
      chart.on('zoomstart', () => { overview = false; }),
      chart.on('resize', () => { if (overview) fit(); }),
      chart.on('click', e => {
        const id = hit(e);
        if (id) { clear(); send('atlas:select', id); }
      }),
    ];
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== window.parent) return;
      const message = event.data;
      if (message?.type === 'progress:highlight') {
        highlight(shown.some(a => a.scene.id === message.id) ? message.id : '');
      }
      if (message?.type !== 'progress:filter' || !Array.isArray(message.sites)) return;
      const stages = new Map<string, Stage>();
      for (const site of message.sites) {
        if (site && Object.hasOwn(signals, site.state)) stages.set(site.id, site.state);
      }
      clear();
      const filtered = catalogue.filter(a => stages.has(a.scene.id));
      const refit = overview || shown.length !== filtered.length || filtered.some((area, i) => area !== shown[i]);
      shown = filtered;
      const data: FeatureCollection = { type: 'FeatureCollection', features: [] };
      for (const { scene, coordinates, perimeter, label } of shown) {
        const site = scene.id;
        const stage = stages.get(site)!;
        data.features.push({
          type: 'Feature', properties: { site, color: color('signal-' + signals[stage]) },
          geometry: { type: 'MultiPolygon', coordinates },
        }, {
          type: 'Feature', properties: { site }, geometry: { type: 'MultiLineString', coordinates: perimeter },
        }, {
          type: 'Feature', properties: { site, name: translate(scene.label), rank: scene.zoom },
          geometry: { type: 'Point', coordinates: label },
        });
      }
      chart.getSource<GeoJSONSource>(source)!.setData(data);
      if (refit) fit();
    }
    // Keyboard focus moves into the embedded map after panning or zooming.
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') send('atlas:escape'); };
    window.addEventListener('keydown', escape);
    window.addEventListener('message', receive);
    send('atlas:ready');
    return () => {
      reset.current = null;
      window.removeEventListener('keydown', escape);
      window.removeEventListener('message', receive);
      subscriptions.forEach(s => s.unsubscribe());
    };
  }, [lang, regions]);

  const { mapHost, map, mapFailed, retry } = useAtlasMap(attach);
  return <main className="space-atlas atlas-progress" data-glisse-refraction="off">
    <div className="atlas-map" ref={mapHost}/>
    {!map && !mapFailed && <ClientLoadStatus/>}
    {mapFailed && <div className="atlas-notice" role="alert">
      <button type="button" className="btn-primary" onClick={retry}>{t({ zh: '重新加载地图', en: 'Reload map' })}</button>
    </div>}
    {map && <AtlasZoom zoom={map.globe.zoom} home={{ icon: <Scan/>, label: t({ zh: '查看黄浦江两岸', en: 'Show the Huangpu riverfront' }),
      action: () => reset.current?.() }}/>}
  </main>;
}
