import type { FactoryHardware } from '../turnFeel';
import { capAxis, centerPose, factoryCenter } from './factoryThreeCenter';
import { betaRibs } from './factoryThreeYJ';
import { classicThree } from './factoryThreeClassic';
import { F, factoryHub, InsertMold } from './factoryThreeCore';
import { factoryCorner, factoryEdge, factoryPad, shoePose } from './factoryThreeFeet';
import { factoryPaint } from './factoryThreeMaterials';
import { aolong, gan16Variant, i4, linkedMoYu } from './factoryThreeVariants';
import type { HardwareMold } from './hardwareMold';
import { contactSeats, moyuPorts } from './smartCore';
import { chargingPorts } from './speedHardware';

// ZhanChi V5 manual p. 2. The lavender carrier is fitted at the factory.
const bracketColors = [0xf3f3e9, 0x80ce88, 0xd9bce7, 0xf6a238];
const bracketIndex = (cap = 3) => ((Math.round(cap) - 1) % 4 + 4) % 4;

function assembly(hw: FactoryHardware): HardwareMold {
  const center = centerPose(hw), shoes = shoePose(hw);
  return {
    palette: factoryPaint(hw), bodySurface: F.shell, padSurface: F.shell,
    padGrooves: ['333-tg-v2', '333-tornado-v5'].includes(hw.id)
      ? { surface: F.shell, seat: 23.18 } : undefined,
    preform: hw.id === '333-mgc3-beta' && hw.surface?.faceClear ? betaRibs : undefined,
    pad: factoryPad(hw), cornerRelief: 24.12, edgeRelief: 22.05,
    core(m) { factoryHub(m, hw); },
    center(m) {
      // The clear chassis seen below a VIN centre cap is separate from
      // the ivory corner and edge plastic.
      factoryCenter(hw.id === '333-vin3' ? new InsertMold(m, id => id === F.shell ? F.lens : id) : m, hw);
    },
    cornerFoot(m) { factoryCorner(m, hw); },
    edgeFoot(m) { factoryEdge(m, hw); },
    chargingSeat(m) { contactSeats(m, 5.95, F.sleeve, F.contact); },
    pose(kind, settings, spread, gap, move, moveCoil) {
      if (kind === 'center') center(kind, settings, spread, gap, move, moveCoil);
      else shoes(kind, settings, spread, gap, move, moveCoil);
    },
    capMagnets: capAxis(hw) ? {
      lid: F.capInk, carrier: F.rotor, empty: s => bracketIndex(s.cap) === 0,
    } : undefined,
    paints: capAxis(hw) ? s => ({
      [F.cap]: bracketColors[bracketIndex(s.cap)], [F.capInk]: 0xc8c4ce,
    }) : undefined,
  };
}

/** Additional factory editions. Dedicated moulds in speedHardware keep
 * their own controls, including all legacy WeiLong and smart versions. */
export function factoryThree(hw: FactoryHardware): HardwareMold | undefined {
  if (hw.id.startsWith('333-alpha-') || hw.id === '333-diansheng-type-e') return classicThree(hw);
  switch (hw.id) {
    case '333-gan16': return gan16Variant(hw);
    case '333-gan-i4': return i4(hw);
    case '333-aolong-v6': return hw.edition.startsWith('20m') ? undefined : aolong(hw);
    case '333-aolong-v5-ai': return aolong(hw);
    case '333-pb-wr':
    case '333-super-aolong':
    case '333-super-aolong-ai':
    case '333-super-weilong-v2':
    case '333-super-weilong-v2-ai': return linkedMoYu(hw);
    case '333-tg-v2':
    case '333-tornado-v5':
    case '333-m-pro-v3':
    case '333-m-pro-v3-ai':
    case '333-stellar':
    case '333-meta3':
    case '333-mgc3-beta':
    case '333-guhong-pro-plus':
    case '333-zhanchi-v5':
    case '333-ms3r':
    case '333-longlin':
    case '333-waverider-v2':
    case '333-vin3':
    case '333-huanglong-v2':
    case '333-tianma-x3-plus-v4': return assembly(hw);
  }
}

export function factoryPorts(hw: FactoryHardware): ReturnType<typeof chargingPorts> {
  if (!hw.smart) return;
  if (hw.id === '333-gan-i4') return { all: false, offset: 5.82, radius: .93 };
  if (hw.id === '333-gan16-ui') return chargingPorts('gan16-ui');
  if (hw.brand === 'MoYu') return moyuPorts;
  if (hw.id === '333-m-pro-v3-ai' || hw.id === '333-tornado-v4-ai') return chargingPorts('tornado-v4-ai');
}
