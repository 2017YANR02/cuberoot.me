import type { MeshStandardMaterial } from 'three';
import { bankChinaFinish, bankChinaRole } from './space-bund-bank-china-finish';
import { bundWalkFinish, bundWalkRole } from './space-bund-bundwalk-finish';
import { charteredHallFinish, charteredHallRole } from './space-bund-chartered-hall-finish';
import { chenSquareFinish, chenSquareRole } from './space-bund-chen-square-finish';
import { canopyFinish, canopyRole } from './space-bund-esplanade-lights-finish';
import { financeFinish, financeRole } from './space-bund-finance-finish';
import { flowerwallFinish, flowerwallRole } from './space-bund-flowerwall-finish';
import { heritageFinish, heritageRole } from './space-bund-heritage-finish';
import { hsbcFinish, hsbcRole } from './space-bund-hsbc-finish';
import { huangpuParkFinish, huangpuParkRole } from './space-bund-huangpu-park-finish';
import { indochineFinish, indochineRole } from './space-bund-indochine-finish';
import { jardineFinish, jardineRole } from './space-bund-jardine-finish';
import { merchantsFinish, merchantsRole } from './space-bund-merchants-finish';
import { nanjingFinish, nanjingRole } from './space-bund-nanjing-finish';
import { newsFinish, newsRole } from './space-bund-news-finish';
import { palaceFinish, palaceRole } from './space-bund-palace-finish';
import { peaceInteriorFinish, peaceInteriorRole } from './space-bund-peace-arcade-finish';
import { peaceAtriumFinish, peaceAtriumRole } from './space-bund-peace-atrium-finish';
import { peaceJazzFinish, peaceJazzRole } from './space-bund-peace-jazz-finish';
import { peninsulaFinish, peninsulaRole } from './space-bund-peninsula-finish';
import { avenueFinish, avenueRole } from './space-bund-plane-trees-finish';
import { promenadeFinish, promenadeRole } from './space-bund-promenade-finish';
import { roadwayFinish, roadwayRole } from './space-bund-roadway-finish';
import { rockLaneFinish, rockLaneRole } from './space-bund-rock-lane-finish';
import { signalFinish, signalRole } from './space-bund-signal-finish';
import { telegraphFinish, telegraphRole } from './space-bund-telegraph-finish';

// Preserve the relationship between each parser and its own role union.
// A finish is installed on top of the scene's live sun and night uniforms.
type Finish = (material: MeshStandardMaterial) => void;
function match<T extends string>(role: (key: string) => T | undefined,
  apply: (material: MeshStandardMaterial, role: T) => void) {
  return (key: string): Finish | undefined => {
    const found = role(key);
    if (found !== undefined) return m => apply(m, found);
  };
}

const finishes = [
  match(bankChinaRole, bankChinaFinish),
  match(bundWalkRole, bundWalkFinish),
  match(charteredHallRole, charteredHallFinish),
  match(chenSquareRole, chenSquareFinish),
  match(canopyRole, canopyFinish),
  match(financeRole, financeFinish),
  match(flowerwallRole, flowerwallFinish),
  match(heritageRole, heritageFinish),
  match(hsbcRole, hsbcFinish),
  match(huangpuParkRole, huangpuParkFinish),
  match(indochineRole, indochineFinish),
  match(jardineRole, jardineFinish),
  match(merchantsRole, merchantsFinish),
  match(nanjingRole, nanjingFinish),
  match(newsRole, newsFinish),
  match(palaceRole, palaceFinish),
  match(peaceInteriorRole, peaceInteriorFinish),
  match(peaceAtriumRole, peaceAtriumFinish),
  match(peaceJazzRole, peaceJazzFinish),
  match(peninsulaRole, peninsulaFinish),
  match(avenueRole, avenueFinish),
  match(promenadeRole, promenadeFinish),
  match(roadwayRole, roadwayFinish),
  match(rockLaneRole, rockLaneFinish),
  match(signalRole, signalFinish),
  match(telegraphRole, telegraphFinish),
];

const resolved = new Map<string, Finish>();
export function bundHeritageFinish(key: string) {
  if (!key.startsWith('bund-')) return;
  const known = resolved.get(key);
  if (known) return known;
  for (const resolve of finishes) {
    const finish = resolve(key);
    if (finish) {
      resolved.set(key, finish);
      return finish;
    }
  }
}
