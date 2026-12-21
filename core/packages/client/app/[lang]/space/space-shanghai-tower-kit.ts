import { block } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { towerGlass } from './space-shanghai-tower-glass';
import { towerCentre } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';

export function towerKit(material: MaterialFactory) {
  const site = block('Shanghai Tower',towerCentre,new Map(),material);
  const { g, finish } = site;
  const beams = {
    skin: new Members(g, towerGlass(finish('A low iron skin',0xabbec1,.34,.236,.001),true)),
    drum: new Members(g, towerGlass(finish('B occupied glazing',0x779096,.253,.338,.001),false)),
    alloy: new Members(g,finish('anodised pressure caps',0xc1cbc9,.52,.322,.037)),
    steel: new Members(g,finish('suspended ring girders',0x879598,.58,.39,.036)),
    stays: new Members(g,finish('stainless rods',0xd9dedb,.54,.286,.084)),
    truss: new Members(g,finish('outrigger steel',0x556065,.43,.348,.026)),
    blades: new Members(g,finish('vent fins',0x677272,.48,.441,.023)),
    soffit: new Members(g,finish('sill returns',0x454e51,.41,.405,.041)),
    bronze: new Members(g,finish('lobby bronze',0x90714d,.542,.326,.164)),
    cove: new Members(g,finish('linear downlights',0xffe3ac,.176,.293,2.35)),
    accent: new Members(g,finish('silver gold edge',0xe9dfc8,.447,.327,.819)),
  };
  const surfaces = {
    seal: finish('graphite slots',0x1f2a32,.353,.407,.016),
    coat: finish('mega column cladding',0xd1cfbf,.25,.51,.067),
    stone: finish('travertine',0xc8bcaa,.14,.57,.14),
    charcoal: finish('lift core',0x494944,.2,.602,.096),
    deck: finish('composite plates',0x909492,.23,.61,.074),
    oak: finish('oiled oak',0x936744,.071,.47,.12),
    leather: finish('lounge upholstery',0x71432e,.03,.77,.14),
    porcelain: finish('warm terrazzo',0xe3dac4,.126,.42,.183),
    skylight: architecturalGlass(finish('laminated screens',0xabc7c3,.25,.18,.001)),
    beacon: finish('obstruction lights',0xff3726,.16,.34,2.28),
  };
  const build = () => {
    for (const b of Object.values(beams)) b.flush();
    const root = site.group();
    root.userData.reconstruction = {
      height:632, twistDegrees:120, panelsAround:144, verticalCourses:117, skyGardens:21,
      estimated:['stepped sill dimensions', 'top edge interpolation', 'interior layout', 'lighting'],
    };
    return root;
  };
  return { ...site, ...beams, ...surfaces, build };
}

export type TowerKit = ReturnType<typeof towerKit>;
