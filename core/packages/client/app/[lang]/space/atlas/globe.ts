import { spaceHidden, watchSpaceWindow } from '../space-window';
import type { Map as MapLibreMap, ImageSource, ImageSourceSpecification, JumpToOptions, Source, StyleSpecification, VectorTileSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { trFor } from '@/i18n/tr';
import pier from './liandao.json';
import { chartSource, chartState, offlineAtlas } from './offline-map';
import { placeLabels, shanghaiFrame } from './shanghai-frame';

import type { AtlasFocus, AtlasRegion } from './regions';
import { regionAt, sceneGroups } from './map-regions';

export interface AtlasGlobe {
  home(instant?: boolean): void;
  approach(): { height: number; distance: number };
  fly(lon: number, lat: number, near: boolean, instant?: boolean): Promise<void>;
  focus(point: AtlasFocus, zoom: number, instant?: boolean): Promise<void>;
  focusShanghai(instant?: boolean): Promise<void>;
  pin(el: HTMLElement, lon: number, lat: number, offsetY?: number): () => void;
  zoom(delta: number): void;
  state(): AtlasMapState;
  onStateChange(listener: (state: AtlasMapState) => void): () => void;
  resize(): void;
  dispose(): void;
}

export type AtlasMapState = {
  region: AtlasRegion;
  groups: ReturnType<typeof placeLabels>;
  zoom: number;
  moving: boolean;
};

// Web Mercator edges of the local 2048 px Sentinel-2 L2A crop, converted
// to longitude and latitude. The feathered border overlaps the global mosaic.
const portExtent: [number, number, number, number] = [119.316140465, 34.68346448, 119.540719286, 34.867931392];
const coastExtent: [number, number, number, number] = [118.979272234, 34.405992113, 119.877587518, 35.143857285];

function corners([w, s, e, n]: typeof portExtent): ImageSourceSpecification['coordinates'] {
  return [[w, n], [e, n], [e, s], [w, s]];
}

// Match the WCA globe's GIBS tiling scheme and local Natural Earth files.
// Keep the land and sea underneath both raster layers, even during a flight.
function satelliteStyle(): StyleSpecification {
  return {
    version: 8,
    projection: { type: 'globe' },
    sky: {
      'sky-color': '#102239',
      'horizon-color': '#afcfe2',
      'fog-color': '#a4bdce',
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 3, 0.84, 6, 0],
    },
    sources: {
      land: {
        type: 'geojson', data: '/countries-110m.geojson', maxzoom: 5,
        attribution: '<a href="https://www.naturalearthdata.com/" target="_blank">Natural Earth</a>',
      },
      patches: { type: 'geojson', data: '/cn_disputed_patches.geojson', maxzoom: 5 },
      // Serve the 21 coarsest GIBS tiles locally. The first spin and the
      // return from a scene should never expose half-downloaded continents.
      earth: {
        type: 'raster', tileSize: 256, maxzoom: 2,
        tiles: ['/assets/space/atlas/blue-marble/{z}-{y}-{x}.jpg'],
        attribution: '<a href="https://worldview.earthdata.nasa.gov/" target="_blank">NASA Earth Observatory / Blue Marble</a>',
      },
      asia: {
        type: 'image', url: '/assets/space/atlas/east-asia.webp',
        coordinates: [[90, 55.776573], [146.25, 55.776573], [146.25, 11.178402], [90, 11.178402]],
      },
      bay: {
        type: 'image', url: '/assets/space/atlas/haizhou-bay.webp',
        coordinates: [[116.71875, 36.597889], [122.34375, 36.597889],
          [122.34375, 33.137551], [116.71875, 33.137551]],
      },
      marble: {
        type: 'raster', tileSize: 256, minzoom: 3, maxzoom: 8,
        tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'],
        attribution: '<a href="https://worldview.earthdata.nasa.gov/" target="_blank">NASA Earth Observatory / Blue Marble</a>',
      },
      // The unversioned WMTS endpoint is the 2016 mosaic (CC BY 4.0).
      // Later annual editions have different licensing terms.
      sentinel: {
        type: 'raster', tileSize: 256, maxzoom: 14,
        tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
        attribution: '<a href="https://s2maps.eu/" target="_blank">Sentinel-2 cloudless</a> by <a href="https://maps.eox.at/" target="_blank">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank">CC BY 4.0</a>',
      },
      coast: { type: 'image', coordinates: corners(coastExtent) },
      liandao: { type: 'image', coordinates: corners(portExtent) },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': '#0b3049' } },
      { id: 'land', source: 'land', type: 'fill', paint: { 'fill-color': '#556e62' } },
      { id: 'patches', source: 'patches', type: 'fill', paint: { 'fill-color': '#556e62' } },
      { id: 'earth', source: 'earth', type: 'raster', paint: {
        'raster-saturation': -0.12, 'raster-fade-duration': 0,
      } },
      { id: 'marble', source: 'marble', type: 'raster', paint: {
        'raster-saturation': -0.12, 'raster-fade-duration': 180,
      } },
      // Two regional mosaics bridge the zoom levels that go by faster
      // than a round trip to the public WMTS. Fade the coarser one away.
      { id: 'asia', source: 'asia', type: 'raster', minzoom: 2, paint: {
        'raster-saturation': -0.12, 'raster-fade-duration': 0,
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 6.5, 0],
      } },
      { id: 'bay', source: 'bay', type: 'raster', minzoom: 5, paint: {
        'raster-saturation': -0.12, 'raster-fade-duration': 0,
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0, 6, 1],
      } },
      { id: 'sentinel', source: 'sentinel', type: 'raster', minzoom: 6, paint: {
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0, 7.5, 1],
        'raster-fade-duration': 180,
      } },
      { id: 'coast', source: 'coast', type: 'raster', minzoom: 9, paint: {
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0, 10.35, .65, 11.2, 1],
        'raster-fade-duration': 0,
      } },
      { id: 'liandao', source: 'liandao', type: 'raster', minzoom: 11, paint: {
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 11.25, 0, 12.3, .55, 13.05, 1],
        'raster-fade-duration': 0,
      } },
      // These outlines are generalized for a global view. Drop them before
      // the small islands and the actual shoreline are individually visible.
      { id: 'borders', source: 'land', type: 'line', maxzoom: 5, paint: {
        'line-color': '#dfecf3', 'line-width': 0.7,
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0.08, 3, 0.23, 5, 0],
      } },
    ],
  };
}

function overview(host: HTMLElement): JumpToOptions {
  const width = host.clientWidth || 400;
  const height = host.clientHeight || 300;
  // Leave the right-hand zoom controls free on a narrow portrait map.
  const center: [number, number] = [width <= 520 ? 116 : 104.5, 34.5];
  // MapLibre's default vertical FOV places the surface 1.5 viewport heights
  // away. Invert the projected radius so the limb stays in view on rotation.
  const radius = Math.min(width * 0.72, height * 0.74);
  const ratio = radius / (1.5 * height);
  const globe = radius * (Math.hypot(1, ratio) + ratio);
  const zoom = Math.log2(globe * 2 * Math.PI * Math.cos(center[1] * Math.PI / 180) / 512);
  return { center, zoom, pitch: 0, bearing: 0 };
}

export type AtlasInset = (map: MapLibreMap) => () => void;

export async function mountGlobe(host: HTMLElement, locale: 'en' | 'zh', regions: readonly AtlasRegion[], signal?: AbortSignal, inset?: AtlasInset): Promise<AtlasGlobe> {
  const { Map, Marker, LngLatBounds, getVersion, setWorkerUrl } = await import('maplibre-gl');
  signal?.throwIfAborted();
  setWorkerUrl(`/maplibre/${getVersion()}/maplibre-gl-worker.mjs`);
  const t = trFor(locale);
  const offline = !!inset || process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1'
    || (process.env.NEXT_PUBLIC_SPACE_OFFLINE !== '0' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname));
  const city = regions.find(r => r.id === 'shanghai');
  const map = new Map({
    container: host,
    style: offline ? offlineAtlas(satelliteStyle()) : satelliteStyle(),
    ...(inset && city ? { center: [...city.focus] as [number, number], zoom: city.zoom, minZoom: 9 } : overview(host)),
    maxZoom: 17,
    pixelRatio: Math.min(window.devicePixelRatio, 2),
    attributionControl: { customAttribution: '<a href="https://maplibre.org/" target="_blank">MapLibre</a>' },
    locale: {
      'Map.Title': t({ zh: '卫星地图', en: 'Satellite map' }),
      'AttributionControl.ToggleAttribution': t({ zh: '地图数据来源', en: 'Map credits' }),
    },
    // Only tile indices leave the browser. Never forward a photo link or
    // page query as a referrer, and never sync a camera to the URL.
    transformRequest: url => ({ url, referrerPolicy: 'no-referrer' }),
  });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = regions.filter(r => r.kind === 'scene');
  const port = new LngLatBounds(coastExtent);
  const pins = new Set<() => void>();
  const stateListeners = new Set<(state: AtlasMapState) => void>();
  // The attribution can grow from one line to several as imagery changes.
  // Keep its links and the travel controls separate even when it expands.
  const atlas = host.closest<HTMLElement>('.space-atlas');
  const credits = host.querySelector('.maplibregl-ctrl-attrib');
  function measure() {
    const { width, height, top } = host.getBoundingClientRect();
    const header = atlas?.querySelector('.atlas-top')?.getBoundingClientRect();
    const status = atlas?.querySelector('.atlas-map-status')?.getBoundingClientRect();
    const dock = atlas?.querySelector('.atlas-travel-dock')?.getBoundingClientRect();
    const footer = status?.height ? status : dock;
    return {
      width: width || host.clientWidth || 400, height: height || host.clientHeight || 300,
      top: header?.height ? header.bottom - top : 0,
      bottom: footer?.height ? footer.top - top : height || host.clientHeight || 300,
    };
  }
  let view = measure();
  let disposed = false;
  const creditSize = new ResizeObserver(([entry]) => {
    if (disposed || !atlas) return;
    const height = entry.target.getBoundingClientRect().height + 'px';
    if (atlas.style.getPropertyValue('--atlas-credits') !== height) atlas.style.setProperty('--atlas-credits', height);
  });
  if (credits) creditSize.observe(credits);
  let framing: 'world' | 'waiting' | 'shanghai' | null = inset ? null : 'world';
  let detachInset: (() => void) | undefined;
  let resumeCity: (() => void) | undefined;
  let survey: VectorTileSource['bounds'] | undefined;
  let chartVisible = false;
  function syncChart() {
    if (!survey || disposed) return;
    const visible = map.getZoom() >= 7 && map.getBounds().intersects(survey);
    if (visible === chartVisible) return;
    chartVisible = visible;
    map.setGlobalStateProperty(chartState, visible ? 1 : 0);
  }
  let finishFlight: (() => void) | undefined;

  let lastState: AtlasMapState | undefined;
  const project = ([lon, lat]: AtlasFocus) => map.project([lon, lat]);
  function inView(point: AtlasFocus, offsetY = 0) {
    const { x, y } = project(point);
    return x >= 0 && x <= host.clientWidth && y + offsetY >= 0 && y + offsetY <= host.clientHeight;
  }
  function readState(): AtlasMapState {
    const center = map.getCenter();
    const zoom = map.getZoom();
    const groups = inset ? [] : placeLabels(sceneGroups(scenes, zoom, project).filter(group => inView(group.focus)), zoom, project, view);
    return {
      // At the globe overview the camera can sit over East Asia while still
      // showing every continent. Keep the status at the world level until the
      // user has zoomed into a meaningful regional view.
      region: regionAt(regions, center.lng, center.lat, zoom),
      groups,
      // One decimal is enough for the UI and prevents a React update on every
      // fractional zoom tick while the native map animation is running.
      zoom: Math.round(zoom * 10) / 10,
      moving: map.isMoving(),
    };
  }
  function emitState(force = false) {
    if (disposed) return;
    const next = readState();
    const previous = lastState;
    if (!force && previous && next.region === previous.region &&
        next.zoom === previous.zoom && next.moving === previous.moving &&
        next.groups.length === previous.groups.length &&
        next.groups.every((g, i) => g.key === previous.groups[i].key && g.offsetY === previous.groups[i].offsetY)) return;
    lastState = next;
    stateListeners.forEach(listener => listener(next));
  }

  // MapLibre's built-in keyboard handler is only active after the canvas has
  // focus. Focus on touch and pointer starts, then provide the familiar +/−
  // shortcuts for users who stay on the keyboard.
  const canvas = map.getCanvas();
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', t({ zh: '可缩放的世界地图', en: 'Zoomable world map' }));
  canvas.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight + - Home');
  const pointerdown = () => canvas.focus({ preventScroll: true });
  canvas.addEventListener('pointerdown', pointerdown, { passive: true });
  function zoom(delta: number) {
    if (disposed) return;
    framing = null;
    finishFlight?.();
    localApproach(false);
    map.zoomTo(map.getZoom() + delta, { duration: reduced.matches ? 0 : 300 });
  }
  const keydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['+', '=', '-', '_'].includes(event.key)) return;
    event.preventDefault();
    // MapLibre also listens on the canvas parent. Apply the shortcut once.
    event.stopPropagation();
    zoom(event.key === '+' || event.key === '=' ? 1 : -1);
  };
  canvas.addEventListener('keydown', keydown);
  emitState(true);

  // Start the local download at takeoff. Manual navigation into the same
  // area also reveals the recent image without loading it for other trips.
  function loadPort() {
    if (disposed) return;
    for (const id of ['coast', 'liandao']) {
      const source = map.getSource<ImageSource & Source>(id);
      if (!source) return;
      if (source.url) continue;
      // Image sources accept attribution at runtime, not in the style JSON.
      source.attribution = '<a href="https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SQD_20261201_0_L2A" target="_blank">2026-12-01</a> Contains modified Copernicus Sentinel data 2026';
      const file = id === 'coast' ? 'liandao-coast' : 'liandao-20261201';
      source.updateImage({ url: '/assets/space/atlas/' + file + '.webp' });
    }
  }

  // On the known route use continuous local charts, so out-of-order tiles
  // from other dates never cut squares into the sea during the descent.
  let useLocalApproach = false;
  function localApproach(on: boolean) {
    if (disposed) return;
    useLocalApproach = on;
    if (offline || !map.getLayer('sentinel')) return;
    const visibility = on ? 'none' : 'visible';
    if ((map.getLayoutProperty('sentinel', 'visibility') ?? 'visible') !== visibility) {
      map.setLayoutProperty('sentinel', 'visibility', visibility);
    }
  }
  function nearPort() {
    return map.getZoom() >= 9 && map.getBounds().intersects(port);
  }
  function reframeCity() {
    if (framing === 'shanghai' && !disposed && city && !finishFlight && host.clientWidth && host.clientHeight)
      map.jumpTo(shanghaiFrame(city.focus, scenes, view, survey));
  }
  const subscriptions = [
    // Direct links can arrive before the style is parsed. Apply only the
    // latest camera choice, even if the user has already flown elsewhere.
    map.on('style.load', () => {
      if (disposed) return;
      if (inset && !detachInset) detachInset = inset(map);
      localApproach(useLocalApproach);
      if (useLocalApproach || nearPort()) loadPort();
    }),
    map.on('sourcedata', event => {
      if (!offline || disposed || event.sourceId !== chartSource || event.sourceDataType !== 'metadata') return;
      survey = map.getSource<VectorTileSource>(chartSource)?.bounds;
      resumeCity?.();
      syncChart();
      reframeCity();
    }),
    map.on('movestart', event => {
      if (event.originalEvent) {
        framing = null;
        localApproach(false);
      }
      emitState();
    }),
    map.on('move', () => { syncChart(); emitState(); }),
    map.on('moveend', () => {
      if (disposed) return;
      if (nearPort()) loadPort();
      view = measure();
      emitState();
    }),
    // MapLibre observes its container. Reframe only an untouched overview.
    map.on('resize', () => {
      if (disposed) return;
      view = measure();
      if (framing === 'world' && !finishFlight && host.clientWidth && host.clientHeight) map.jumpTo(overview(host));
      reframeCity();
      syncChart();
      emitState();
    }),
  ];

  function travel(target: JumpToOptions, duration: number, instant?: boolean): Promise<void> {
    if (disposed) return Promise.resolve();
    finishFlight?.();
    map.stop();
    if (instant || reduced.matches || spaceHidden()) {
      map.jumpTo(target);
      return Promise.resolve();
    }
    // Settle on camera completion, never on 'idle' (which waits for tiles).
    // A background tab can suspend animation frames without firing moveend.
    return new Promise(resolve => {
      function done() {
        if (finishFlight !== done) return;
        clearTimeout(timeout);
        map.off('moveend', done);
        stopWatchingWindow();
        reduced.removeEventListener('change', land);
        finishFlight = undefined;
        resolve();
      }
      function land() {
        if (disposed || finishFlight !== done) return;
        done();
        map.jumpTo(target);
      }
      const timeout = window.setTimeout(land, duration + 400);
      finishFlight = done;
      map.on('moveend', done);
      const stopWatchingWindow = watchSpaceWindow(land);
      reduced.addEventListener('change', land);
      map.flyTo({ ...target, duration, easing: k => k * k * (3 - 2 * k) });
    });
  }

  return {
    home(instant) {
      if (disposed) return;
      framing = 'world';
      void travel(overview(host), 1900, instant).then(() => { if (framing === 'world') localApproach(false); });
    },
    approach() {
      // Match the physical camera on the last Mercator frame. The orbit
      // camera looks along +Y of the Blender file, aligned to the dyke.
      const metres = 40075016.686 * Math.cos(pier.lat * Math.PI / 180) / (512 * 2 ** map.getZoom());
      const radius = 1.5 * host.clientHeight * metres;
      const pitch = map.getPitch() * Math.PI / 180;
      return { height: radius * Math.cos(pitch), distance: radius * Math.sin(pitch) };
    },
    fly(lon, lat, near, instant) {
      framing = null;
      const local = near && port.contains([lon, lat]);
      localApproach(local);
      if (!disposed && local) loadPort();
      return travel({
        center: [lon, lat], zoom: near ? 14.65 : 10,
        bearing: near ? pier.bearing : 0, pitch: near ? 48 : 0,
      }, near ? 2310 : 1850, instant);
    },
    focus([lon, lat], zoom, instant) {
      if (disposed) return Promise.resolve();
      framing = null;
      localApproach(false);
      canvas.focus({ preventScroll: true });
      return travel({ center: [lon, lat], zoom, bearing: 0, pitch: 0 }, 1000, instant);
    },
    async focusShanghai(instant) {
      if (disposed || !city) return;
      // The first embedded opening often precedes MapLibre's local TileJSON
      // by a frame. Wait for that metadata, never for tile downloads or idle.
      // If the source is unavailable the camera still has a usable fallback.
      if (offline && !survey && !map.getSource<VectorTileSource>(chartSource)?.loaded()) {
        framing = 'waiting';
        resumeCity?.();
        await new Promise<void>(resolve => {
          const timeout = window.setTimeout(done, 250);
          function done() {
            clearTimeout(timeout);
            resumeCity = undefined;
            resolve();
          }
          resumeCity = done;
        });
        if (disposed || framing !== 'waiting' || resumeCity) return;
      }
      framing = 'shanghai';
      localApproach(false);
      canvas.focus({ preventScroll: true });
      view = measure();
      const current = view, bounds = survey;
      return travel(shanghaiFrame(city.focus, scenes, view, survey), 1000, instant).then(() => {
        if (current !== view || bounds !== survey) reframeCity();
      });
    },
    pin(el, lon, lat, offsetY = 0) {
      if (disposed) return () => {};
      const marker = new Marker({
        element: el, anchor: 'center', offset: [0, offsetY], subpixelPositioning: true, opacityWhenCovered: 0,
      }).setLngLat([lon, lat]).addTo(map);
      // MapLibre keeps distant markers mounted, including the lighthouse and
      // local photos. Their buttons must not trap Tab outside the viewport.
      const syncFocus = () => {
        if (disposed) return;
        const hidden = !inView([lon, lat], offsetY);
        if (el.inert !== hidden) el.inert = hidden;
      };
      syncFocus();
      map.on('move', syncFocus);
      map.on('resize', syncFocus);
      const remove = () => {
        if (!pins.delete(remove)) return;
        map.off('move', syncFocus);
        map.off('resize', syncFocus);
        marker.remove();
      };
      pins.add(remove);
      return remove;
    },
    zoom,
    state() {
      return lastState ?? readState();
    },
    onStateChange(listener) {
      if (disposed) return () => {};
      stateListeners.add(listener);
      listener(lastState ?? readState());
      return () => stateListeners.delete(listener);
    },
    resize() { if (!disposed) map.resize(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      resumeCity?.();
      canvas.removeEventListener('pointerdown', pointerdown);
      canvas.removeEventListener('keydown', keydown);
      detachInset?.();
      creditSize.disconnect();
      atlas?.style.removeProperty('--atlas-credits');
      stateListeners.clear();
      finishFlight?.();
      subscriptions.forEach(subscription => subscription.unsubscribe());
      pins.forEach(remove => remove());
      map.stop();
      map.remove();
    },
  };
}
