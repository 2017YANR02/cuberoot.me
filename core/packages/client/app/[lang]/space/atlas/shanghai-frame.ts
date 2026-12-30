import type { JumpToOptions } from 'maplibre-gl';
import type { AtlasBounds, AtlasFocus, AtlasScene } from './regions';
import { sceneGroups, type SceneGroup } from './map-regions';

type View = { width: number; height: number; top: number; bottom: number };
type Project = (focus: AtlasFocus) => { x: number; y: number };

// The local chart is north-up and flat at city zoom. Work in Mercator
// coordinates so a reduced-motion jump and a flight land at the same point.
const mercatorY = (lat: number) => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2;

export function shanghaiFrame([lon, lat]: AtlasFocus, scenes: readonly AtlasScene[],
  { width, height, top, bottom }: View, survey?: AtlasBounds): JumpToOptions {
  const cy = mercatorY(lat);
  const midpoint = (top + bottom) / 2;
  const padding = 24;
  // TileJSON describes the surveyed ground. The region bounds only cover
  // destinations and would zoom past the outer stops if used here.
  let zoom = 11.78 + Math.log2(height / 900);
  if (survey && survey[0] < lon && lon < survey[2] && survey[1] < lat && lat < survey[3]) {
    const [w, s, e, n] = survey;
    zoom = Math.log2(Math.max(
      (width / 2 + padding) * 360 / Math.min(lon - w, e - lon),
      (midpoint + padding) / (cy - mercatorY(n)),
      (height - midpoint + padding) / (mercatorY(s) - cy),
    ) / 512);
  }
  zoom = Math.max(10, Math.min(17, zoom));
  // On very wide windows coverage and fitting every button may compete.
  // Reproject after zooming out because two groups can become one.
  function layout(level: number) {
    if (!scenes.length) return { offset: 0, fits: true };
    const scale = 512 * 2 ** level;
    const project = ([x, y]: AtlasFocus) => ({ x: (x - lon) / 360 * scale, y: (mercatorY(y) - cy) * scale });
    const points = sceneGroups(scenes, level, project).map(group => project(group.focus));
    const halfWidth = Math.max(...points.map(p => Math.abs(p.x)));
    const y0 = Math.min(...points.map(p => p.y)), y1 = Math.max(...points.map(p => p.y));
    // 156 × 48 maximum labels, with 12 px clearance from the chrome.
    return {
      offset: midpoint - height / 2 - (y0 + y1) / 2,
      fits: halfWidth * 2 + 180 <= width && y1 - y0 + 72 <= bottom - top,
    };
  }
  let placement = layout(zoom);
  if (!placement.fits) {
    let upper = zoom;
    zoom = 10;
    placement = layout(zoom);
    while (upper - zoom > .01) {
      const level = (upper + zoom) / 2;
      const next = layout(level);
      if (next.fits) { zoom = level; placement = next; }
      else upper = level;
    }
  }
  const y = cy - placement.offset / (512 * 2 ** zoom);
  return { center: [lon, Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI], zoom, bearing: 0, pitch: 0 };
}

export function placeLabels(groups: SceneGroup[], zoom: number, project: Project, view: View) {
  const anchors = groups.map(group => project(group.focus));
  const points = anchors.slice();
  const top = view.top + 24, bottom = view.bottom - 24;
  return groups.map((group, i) => {
    let offsetY = zoom < 3 ? 32 : 0;
    const p = points[i];
    const edge = p.y < top || p.y > bottom;
    if (group.scenes.length === 1 && (zoom >= 14 || edge)) {
      // Reserve unplaced labels at their real coordinates as well. A later
      // label can always stay put if neither side of its pin has room.
      // A neighbouring pin can land under the dock even at cluster zoom.
      // Keep its geographic anchor and move only the label in stable steps.
      const step = p.y > bottom ? -64 : 64;
      const offsets = edge ? [step, 2 * step, 3 * step, 4 * step] : [64, -64];
      for (const offset of offsets) {
        const y = p.y + offset;
        if (y < top || y > bottom) continue;
        if (points.some((q, j) => j !== i && Math.abs(q.x - p.x) < 164 && Math.abs(q.y - y) < 56)) continue;
        // A displaced label still owns the 44 px target at its original pin.
        if (anchors.some((q, j) => j !== i && Math.abs(q.x - p.x) < 100 && Math.abs(q.y - y) < 46)) continue;
        offsetY = offset;
        points[i] = { x: p.x, y };
        break;
      }
    }
    return { ...group, offsetY };
  });
}
