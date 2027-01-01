import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

type Office = [way: number, road: 'west' | 'east', officeDepth: number, roof: number];
export const offices: Office[] = [
  [858839013, 'west', 25.8, 59.36],
  [858839014, 'west', 26.7, 59.36],
  [859488827, 'east', 27.48, 57.93],
  [859488828, 'east', 27.68, 57.93],
  [859488831, 'east', 27.48, 57.93],
  [858839018, 'east', 30.937, 57.93],
];
export const officeKey = 'dongjiaduFuxing';
export const southKey = 'dongjiaduFuxingSouth';
// Wangjiamatou Road separates the northern four offices from the
// two on the block leading down to the exchange.
export const officeBlock = ([way]: Office) =>
  way === 859488831 || way === 858839018 ? southKey : officeKey;
export const depotKey = 'dongjiaduDachuzhan';
export const hallKey = 'dongjiaduFuxingHalls';
export const alleyKey = 'dongjiaduFuxingAlleys';

export const dachuzhan = { way: 859488820, top: 18.784, head: 21.164 };
export const northWing = { way: 859488819, top: 10.517, head: 12 };

export type FuxingHall = {
  way: number; end: number; peaks: number; span: number; eave: number; rise: number; lobby: number;
};
// Two long shallow pitches and a narrow equipment strip. The western
// edge of each southern pair is bevelled to turn onto Zhongshan Road.
export const pavilions: FuxingHall[] = [
  { way: 859488822, end: 3, peaks: 2, span: 18.142, eave: 9.932, rise: 1.914, lobby: 3 },
  { way: 859488821, end: 3, peaks: 2, span: 18.668, eave: 9.886, rise: 1.877, lobby: 3 },
  { way: 859488830, end: 4, peaks: 2, span: 16.273, eave: 9.729, rise: 1.797, lobby: 1 },
  { way: 859488829, end: 1, peaks: 1, span: 11.623, eave: 9.672, rise: 1.657, lobby: 2 },
  { way: 859488832, end: 4, peaks: 2, span: 16.873, eave: 9.824, rise: 1.861, lobby: 1 },
];

// The old model assigns some pavilion heights to the adjacent towers.
// Retain the surveyed solids for vehicles and for pedestrians while
// letting the camera look over low roofs and hit the upper office floors.
const roofs = new Map<string, { key: string; h: number }>();
for (const row of offices) roofs.set('way/' + row[0], { key: officeBlock(row), h: row[3] });
for (const { way, head } of [dachuzhan, northWing]) roofs.set('way/' + way, { key: depotKey, h: head });
for (const b of pavilions) roofs.set('way/' + b.way, { key: hallKey, h: b.eave + b.rise });

export function bindFuxing(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  const info = roofs.get(host.id);
  if (!info || !keys.has(info.key)) return;
  terrain.openArcade(host, () => false, [], [{ ...host, height: info.h - .65 }]);
}
