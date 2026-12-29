import type { StyleSpecification } from 'maplibre-gl';

export const chartSource = 'shanghai';
export const chartState = 'shanghai-visible';
const landColor = '#394d61';

// Bundled satellite imagery covers the overview and the Liandao approach.
// At street scale use the same OSM survey as the walkable city. Never request
// the remote WMTS services in the offline player, even for missing tiles.
export function offlineAtlas(base: StyleSpecification): StyleSpecification {
  const style = structuredClone(base);
  delete style.sources.marble;
  delete style.sources.sentinel;
  style.layers = style.layers.filter(layer => layer.id !== 'marble' && layer.id !== 'sentinel');
  const asia = style.layers.find(layer => layer.id === 'asia');
  if (asia?.type === 'raster' && asia.paint) {
    asia.paint['raster-opacity'] = 1;
    asia.paint['raster-saturation'] = ['interpolate', ['linear'], ['zoom'], 6, -.12, 9, -.8];
    asia.paint['raster-brightness-max'] = ['interpolate', ['linear'], ['zoom'], 6, 1, 9, .4];
  }
  // Clipping and simplification happen once at build time. The globe only
  // reads the index until zoom 8, and building footprints start at zoom 12.
  const source = chartSource;
  style.sources[source] = { type: 'vector', url: '/assets/space/atlas/shanghai/map.json' };
  // Use the same Natural Earth coastline on either side of the survey.
  // Leave the bay and local Sentinel mosaics above this transition.
  style.state = { ...style.state, [chartState]: { default: 0 } };
  const bay = style.layers.findIndex(layer => layer.id === 'bay');
  style.layers.splice(bay < 0 ? style.layers.length : bay, 0, {
    id: 'shanghai-context', source: 'land', type: 'fill', minzoom: 8,
    paint: {
      'fill-color': landColor,
      'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0, 10, ['global-state', chartState]],
    },
  });
  style.layers.push(
    {
      id: 'shore', source, 'source-layer': 'terrain', type: 'fill', minzoom: 8, filter: ['in', ['get', 'kind'], ['literal', ['land', 'water', 'green']]],
      paint: {
        'fill-color': ['match', ['get', 'kind'], 'green', '#4d8874', 'water', '#215d85', landColor],
        // Avoid compositing two translucent land fills inside the survey.
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0, 10, ['case', ['==', ['get', 'kind'], 'land'], 0, 1], 11, 1],
        'fill-antialias': true,
      },
    },
    {
      id: 'structures', source, 'source-layer': 'buildings', type: 'fill', minzoom: 12, filter: ['==', ['get', 'kind'], 'building'],
      paint: {
        'fill-color': '#82939f',
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 14, 0.63, 16, 0.95],
      },
    },
    {
      id: 'streets', source, 'source-layer': 'terrain', type: 'line', minzoom: 10, filter: ['==', ['get', 'kind'], 'street'],
      paint: {
        'line-color': '#8daebb',
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0, 12, 0.48, 15, 0.92],
        'line-width': ['interpolate', ['exponential', 2], ['zoom'], 10, 0.38, 16, 4],
      },
    },
    {
      id: 'avenues', source, 'source-layer': 'terrain', type: 'line', minzoom: 9, filter: ['==', ['get', 'kind'], 'avenue'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#ead3ac',
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0, 11, 0.8, 14, 1],
        'line-width': ['interpolate', ['exponential', 2], ['zoom'], 9, 0.5, 16, 10],
      },
    }
  );
  return style;
}
