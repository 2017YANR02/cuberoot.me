import type { Plan, Point } from './space-shanghai-block';

// World X/Z metres. Reverse the west bank of OSM way/71118583 (358..331)
// so every adjoining site can evaluate its joint at the same south station.
export const bundBank: Plan = [
  [-1155.6,1074.9],[-1177,1142.8],[-1185,1170.7],[-1189.4,1191.9],
  [-1204.7,1254.6],[-1211.5,1301.7],[-1213.6,1316.2],[-1216.8,1354.5],
  [-1219.6,1408.6],[-1221.1,1460],[-1215.9,1552.9],[-1206.5,1632.3],
  [-1189,1705.3],[-1164.6,1774.3],[-1131.5,1851.8],[-1103.6,1910.9],
  [-1050.2,2006.5],[-1014.3,2060.4],
  [-1004.1,2073.8],[-1007.2,2076.5],[-1001.7,2082.7],[-997.5,2087.4],
  [-992.2,2093.5],[-988.7,2097.5],[-987.5,2098.8],[-979.8,2108.4],
  [-973.5,2115.4],[-967.1,2122.5],
];

function interpolate(line: Plan, z: number) {
  if (z <= line[0][1]) return line[0][0];
  for (let i = 1; i < line.length; ++i) {
    const [x1, z1] = line[i];
    if (z > z1) continue;
    const [x0, z0] = line[i - 1];
    return x0 + (x1 - x0) * ((z - z0) / (z1 - z0));
  }
  return line[line.length - 1][0];
}

export const bundEastX = (z: number) => interpolate(bundBank, z);

// The pavement widens over the former way/160033736 extrusion north of
// Chen Yi Square. Retain the service road and the park entrance beside it.
export const bundParkEdge: Plan = [
  [-1166.1,1074.9],[-1187.5,1142.8],[-1195.5,1170.7],[-1206.5,1191.9],
  [-1224.9,1206.3],[-1231.1,1234.7],[-1236.1,1257.7],[-1243.2,1300.5],
  [-1248,1324.3],[bundEastX(1327.1)-18,1327.1],
];
// At the south slip the river edge has a service notch. The walk and its
// guard on the city side stay straight, meeting footway/909084827 at grade.
export const bundLandingZ = 2118;
export const bundEndZ = bundBank[bundBank.length-1][1];
const southEdge: Plan = [[bundEastX(2060.4)-18,2060.4],[bundEastX(bundEndZ)-18,bundEndZ]];
export const bundWestX = (z: number) => z < 1327.1 ? interpolate(bundParkEdge, z)
  : z > 2060.4 ? interpolate(southEdge,z) : bundEastX(z)-18;

export const bundPlazaY = -.38;
const upper = bundPlazaY + 3.5;
// The 3.5 m stair rise is documented at Chen Yi Square. The terminal
// grades are estimates, tied to the existing Memorial stair and south quay.
export const bundDeckY = (z: number) => {
  if (z < 1170.7) return -.566 + (upper + .566) * Math.max(0, (z - 1085) / (1170.7 - 1085));
  if (z > 2060.4) return -.63 + (upper + .63) * Math.max(0, (bundEndZ - z) / (bundEndZ - 2060.4));
  return upper;
};

// Shared slots in the landward parapet. Keep both ends clear for the
// stairs, ramps, stone returns and end posts built by adjoining sites.
export const bundParkSteps: Point = [1184,1191];
export const bundTunnelSteps: Point = [1327.4,1333.6];
export const bundChenSteps: Point = [1445,1460];
export const bundFinanceNorth: Point = [1609.5,1622.5];
export const bundFinanceSouth: Point = [1828,1845];
export const bundOpenings = [
  bundParkSteps, bundTunnelSteps, bundChenSteps, bundFinanceNorth, bundFinanceSouth,
];

// Stone pedestals carry the handrail, the deck joint and the separate
// lantern model. Pitch follows distance along the bank, not projected Z.
const chain: Plan = [[1085,0]];
for (const [x,z] of bundBank.slice(1)) {
  if (z > 2060.4) break;
  const [last,s] = chain[chain.length - 1];
  chain.push([z,s + Math.hypot(z-last,x-bundEastX(last))]);
}
const reach = chain[chain.length - 1][1];
const count = Math.round((reach-6)/19.4);
export const bundPierPitch = (reach-6)/count;
export const bundLampPiers = Array.from({length: count+1}, (_,i) => {
  const z = interpolate(chain, 3+i*bundPierPitch);
  const x = bundEastX(z)-.91;
  const angle = Math.atan2(1, bundEastX(z+.5)-bundEastX(z-.5));
  return { x, z, y: bundDeckY(z)+1.2, angle };
});
const measure: Plan = bundLampPiers.map(({z},i) => [i*bundPierPitch,z]);
export function bundChainage(z: number) {
  const [s,last] = measure[measure.length-1];
  if (z < measure[0][1]) return (z-measure[0][1])*1.048;
  if (z > last) return s+(z-last)*1.25;
  return interpolate(measure,z);
}

// The outermost viewing niches are absent from the simplified river ring.
// Their splays turn back to a short flat nose, halfway between light piers.
export const bundBayHalf: Plan = [[0,.3],[.03,.33],[1.28,.437],[1.34,.457]];
const splay: Plan = [...bundBayHalf,...bundBayHalf.slice().reverse().map(([x,t]):Point=>[x,1-t])];
export const bundBays: Plan = [];
for (let i = 1; i < bundLampPiers.length; ++i) {
  const a = bundLampPiers[i-1].z, b = bundLampPiers[i].z;
  for (const [x,t] of splay) bundBays.push([x, a+(b-a)*t]);
}
export const bundRailX = (z: number) => bundEastX(z) + interpolate(bundBays, z);

// The numbered light and the maintenance hatch are the same photographed
// location, inferred from the bearing to Pudong's towers.
export const bundServicePier = bundLampPiers.reduce((a,b) =>
  Math.abs(a.z-1487) < Math.abs(b.z-1487) ? a : b);

// Vary the width of the dark transverse courses with the pier rhythm. These
// are flush stone panels, not overlapping decals. The broad bands continue
// through the timber walk and out to the projecting nose of each lookout.
export const bundCrossBands = (() => {
  const bands: Point[] = [];
  for (let i=0; i<bundLampPiers.length; ++i) {
    const {z,angle}=bundLampPiers[i];
    const next=bundLampPiers[i+1];
    for (let k=0; k<(next?4:1); ++k) {
      const t=k/4, centre=next ? z+t*(next.z-z) : z;
      const dz=(k===0?.48:k===2?.36:.134)*Math.sin(angle);
      bands.push([centre-dz,centre+dz]);
    }
  }
  return bands;
})();

// Three openwork light canopies replace the timber and seats here.
export const bundCanopyZone: Point = [1674,1711];
