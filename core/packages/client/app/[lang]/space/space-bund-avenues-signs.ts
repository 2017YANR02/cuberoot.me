import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bundFloodlights, bundLampColumns, bundRoadArms } from './space-bund-avenues';
import { bundEastLamps, bundWestLamps } from './space-bund-avenues-sites';
import { pivot, signKit } from './space-bund-avenues-signs-kit';
import { plates } from './space-bund-avenues-signs-plates';
import { restrictions } from './space-bund-avenues-signs-rules';
import { heads } from './space-bund-avenues-signs-signals';
import { bundSignalLamps, bundWalkSignals, type SignalSite } from './space-bund-avenues-signs-sites';
import { flag, stops } from './space-bund-avenues-signs-stops';

// The road surface owns the ten zebras and stop bars. This site contains
// their fixtures, the signs on existing approach poles and the bus flags.
export function bundStreetSigns(lots: Lot, material: MaterialFactory, font: Font) {
  const anchor: Point = [-1238, 1560];
  const { g, finish, group } = block('Bund traffic', anchor, lots, material);
  g.group.position.y = 0;
  const column = bundLampColumns(g, finish, anchor);
  const floods = bundFloodlights(g, finish), arms = bundRoadArms(g, finish);
  const kit = signKit(g, finish, font);
  const { pedestrian, warning, traffic, monitor } = heads(kit);
  const restrict = restrictions(kit);
  const { free, blade, northGuide, oneWay, straight, guide: approach } = plates(kit);

  const at = (x: number, z: number, angle: number, east = false): Face =>
    pivot(localFace(x - anchor[0], z - anchor[1], angle), 0, east ? -.38 : -.44, 0);
  const frame = ({ x, z, slope }: SignalSite, east = false) =>
    at(x, z, Math.atan2(1, slope) + (east ? Math.PI : 0), east);
  const aimed = ([x,z]: Point, [tx,tz]: Point, east = false) =>
    at(x, z, Math.atan2(x - tx, tz - z), east);

  // Aim each head at the opposite kerb, including the oblique crossings
  // by Guangdong Road. Pair by mapped footway, never by array order.
  const signal = (point: SignalSite, east: boolean, walk: number, integrated: boolean) => {
    const other = east ? 'west' : 'east';
    const opposite = bundWalkSignals[other].find(p => p.walk === walk)
      ?? bundSignalLamps[other].find(p => p.walk === walk);
    if (!opposite) throw new Error('Unpaired Bund crossing ' + walk);
    const { x, z } = point;
    const f = aimed([x, z], [opposite.x, opposite.z], east);
    if ([178412509, 226657312, 745201528, 745201535, 745201534].includes(walk)) {
      warning(integrated ? pivot(f, 0, 0, .365) : f);
    } else {
      if (!integrated) column(x, z, point.slope, east, 3.479, false);
      pedestrian(f);
    }
  };

  for (const side of ['west', 'east'] as const) {
    const east = side === 'east';
    for (const station of bundSignalLamps[side]) {
      const { x, z, slope, count, guide, street, walk, restriction } = station;
      const pole = column(x, z, slope, east, 9.65, true);
      arms(pole, 9.65, station.arms === 2);
      if (count) floods(pole, 7.63, count, false, !!guide);
      if (guide === 'Peace') blade(pole, 'Zhongshan', ['19', '19']);
      else if (guide === 'Pedestrian') northGuide(pole);
      else if (guide === 'No5') {
        blade(pole, 'Zhongshan', ['5', '9'], true);
        monitor(pole);
      } else {
        const reach = walk === 178412508 ? 4.81 : restriction ? 3.584 : 4.128;
        const camera = street === 'Zhongshan' || walk === 178412509;
        traffic(pole, reach, restriction === 'Riverside' ? 'array' : camera ? 'camera' : 'plain');
        if (restriction) restrict(pole, restriction);
      }
      if (walk) signal(station, east, walk, true);
      if (street) blade(pole, street, street === 'Zhongshan' ? ['5', '9'] : undefined);
    }
    for (const post of bundWalkSignals[side]) {
      signal(post, east, post.walk, false);
      if (post.walk === 745201536) blade(frame(post), 'Fuzhou');
    }
  }

  oneWay(column(-1295.758, 1354.4, -.110345, false, 3.899, false));
  free(at(-1304.4, 1353.8, Math.PI + .105), 'Dianchi');
  free(at(-1285.963, 1513.5, Math.PI - .286), 'Jiujiang');
  free(at(-1130.131, 2007, Math.PI - .355), 'Yanan');
  free(at(-1111.08, 2006.5, -Math.PI * .5 - .45, true), 'Zhongshan');

  // Across the short side-street walk at No. 3. The mast is on the south
  // footway and its single curved arm sweeps north across Guangdong Road.
  const guangdong = column(-1194.18, 1899.62, -2.67, false, 7.64, true);
  arms(pivot(guangdong, 0, 0, 0, Math.PI), 7.64, false);
  blade(pivot(guangdong, 0, 0, 0, -Math.PI / 2), 'Guangdong', ['17', '59']);
  const south: Point = [-1190.439, 1898.224], north: Point = [-1193.335, 1892.688];
  warning(aimed(south, north), true);
  warning(aimed(north, south), true);

  // These boards share poles with the independent lamp site. Mount only
  // the plates here, so the columns are never exported twice.
  function existing(z: number, east = false) {
    const site = (east ? bundEastLamps : bundWestLamps).find(p => p.z === z);
    if (!site) throw new Error('No Bund lamp column for road sign at z=' + z);
    return frame(site, east);
  }
  straight(existing(1306.3));
  approach(existing(1464), 'Jiujiang');
  approach(existing(1574.3), 'Hankou');
  approach(existing(1807.1, true), 'Fuzhou');
  for (const stop of stops) flag(kit, frame(stop, stop.east), stop);
  return group();
}
