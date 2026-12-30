import type { FleetModel } from '../road-fleet/kit';
import type { Navigation } from '../space-travel-modes';
import type { AtlasBounds, AtlasFocus, AtlasRegion, AtlasScene } from './regions';

function contains([w, s, e, n]: AtlasBounds, lon: number, lat: number) {
  return lon >= w && lon <= e && lat >= s && lat <= n;
}

// Scene extents can overlap. Resolve those by ground distance, while nested
// imagery (East Asia, Yellow Sea, Liandao) still uses the smallest extent.
export function regionAt(regions: readonly AtlasRegion[], lon: number, lat: number, zoom = Infinity) {
  let closest: AtlasScene | undefined;
  let area = regions[0];
  let distance = Infinity;
  let size = Infinity;
  const longitudeScale = Math.cos(lat * Math.PI / 180);
  for (const region of regions) {
    if (!contains(region.bounds, lon, lat)) continue;
    if (region.kind === 'scene') {
      if (zoom < 12) continue;
      const d = ((region.focus[0] - lon) * longitudeScale) ** 2 + (region.focus[1] - lat) ** 2;
      if (d < distance) { closest = region; distance = d; }
    } else {
      if (zoom < region.zoom - 1) continue;
      const [w, s, e, n] = region.bounds;
      const extent = (e - w) * (n - s);
      if (extent < size) { area = region; size = extent; }
    }
  }
  return closest ?? area;
}

// All cars share the same driving controls in 3D. Preserve the chosen model
// until the destination receives the link or the embedded visit callback.
export type AtlasMode = Navigation | FleetModel;
export type VisitScene = (id: AtlasScene['sceneId'], mode: AtlasMode) => void;

// Preserve copy address, keyboard activation and opening a separate tab.
export function localNavigation(event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'defaultPrevented'>) {
  return event.button === 0 && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
export function sceneHref(scene: AtlasScene, mode: AtlasMode) {
  const params = new URLSearchParams({ shanghai: scene.sceneId });
  // Space defaults to orbit. 'visit' only supports guided starts and would
  // silently reroute an ordinary camera to the Regent.
  if (mode !== 'orbit') params.set('travel', mode);
  return '/space?' + params.toString();
}

export type SceneGroup = { key: string; scenes: readonly AtlasScene[]; focus: AtlasFocus };
function group(scenes: readonly AtlasScene[]): SceneGroup {
  const lons = scenes.map(s => s.focus[0]);
  const lats = scenes.map(s => s.focus[1]);
  return {
    key: scenes.map(s => s.id).join('/'), scenes,
    focus: [(Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2],
  };
}

type Point = { x: number; y: number };
// Buttons are at most 156 × 48 CSS px. Reproject the merged midpoint after
// every join so the new cluster cannot cover a previously separate button.
export function sceneGroups(scenes: readonly AtlasScene[], zoom: number, project: (focus: AtlasFocus) => Point) {
  if (!scenes.length) return [];
  if (zoom < 8) return [group(scenes)];
  const groups = scenes.map(scene => group([scene]));
  const points = groups.map(g => project(g.focus));
  for (let i = 0; i < groups.length;) {
    const p = points[i];
    const hit = points.findIndex((other, j) => j > i && Math.abs(p.x - other.x) < 164 && Math.abs(p.y - other.y) < 56);
    if (hit === -1) { i++; continue; }
    groups[i] = group([...groups[i].scenes, ...groups[hit].scenes]);
    points[i] = project(groups[i].focus);
    groups.splice(hit, 1);
    points.splice(hit, 1);
    i = 0;
  }
  return groups;
}

// A local development report. Keep the link out of public pages and the offline Mac build.
export function localProgressHref() {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') return;
  if (['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
    return '/api/local/space-progress/index.html';
  }
}
