import { gan16ui } from './gan16ui';
import { gan17, gan17Umbra } from './gan17';
import { GES } from './gan16';
import { gan16Core } from './speedCubeGeometry';
import { aolongV6 } from './aolong';
import { weiLong } from './weilong';
import { weiLongVersion, type WeiLongId } from './weiLongVersions';
import { tornado, zephyr } from './tornado';
import { superAolong } from './superAolong';
import { moyuPorts } from './smartCore';
import { mfgCompact, mfgLarge } from './mfg';
import type { HardwareMold } from './hardwareMold';
import type { HardwareModel } from './maglev';

const superMaglev = superAolong(false);
const superSpring = superAolong(true);

export function hardwareFor(model?: HardwareModel, spring = false, version?: WeiLongId, edition?: string): HardwareMold | undefined {
  switch (model) {
    case 'gan16-ui': return gan16ui;
    case 'gan17': return edition === 'umbra' ? gan17Umbra : gan17;
    case 'aolong-v6': return aolongV6;
    case 'weilong-v11': return weiLong(weiLongVersion(version));
    case 'tornado-v4-ai': return edition === 'zephyr' ? zephyr : tornado;
    case 'super-aolong-ai': return spring ? superSpring : superMaglev;
    case 'mfg-large': return mfgLarge;
    case 'mfg-compact': return mfgCompact;
    default:
      if (edition === 'amyth') return {
        core: gan16Core, ganRods: true, ganCenter: true,
        palette: {
          [GES.tension]: [0xfaedf7, 'plastic'], [GES.ramp]: [0xdb87e9, 'plastic'],
          [GES.travel]: [0xfff7fc, 'plastic'], [GES.springSeat]: [0xe392e3, 'plastic'],
          [GES.cornerRod]: [0xc054e4, 'clear'], [GES.edgeRod]: [0x8b34e0, 'clear'],
          [GES.edgeTip]: [0xd8a1f6, 'plastic'], [GES.rodTip]: [0xf3cff4, 'plastic'],
          [GES.tabs]: [0xca85ee, 'plastic'], [GES.pole]: [0xe8dbeb, 'plastic'],
        },
      };
      if (edition === 'aqualis') return {
        core: gan16Core, ganRods: true, ganCenter: true,
        palette: {
          [GES.tension]: [0xf6d728, 'plastic'], [GES.ramp]: [0xee344b, 'plastic'],
          [GES.travel]: [0xfffdf3, 'plastic'], [GES.springSeat]: [0xe85983, 'plastic'],
        },
      };
      return undefined;
  }
}

/** Hole spacing and radius from face-on views. GAN uses the same mould
 * on six faces. On the other smart cubes only the yellow lid is keyed. */
export function chargingPorts(model?: HardwareModel, version?: WeiLongId) {
  switch (model) {
    case 'gan16-ui': return { all: true, offset: 5.82, radius: 1.025 };
    case 'weilong-v11': return weiLongVersion(version).ai ? moyuPorts : undefined;
    case 'super-aolong-ai': return moyuPorts;
    case 'tornado-v4-ai': return { all: false, offset: 5.95, radius: .82 };
  }
}
