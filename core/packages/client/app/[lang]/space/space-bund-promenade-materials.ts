import type { block } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { promenadeFinish } from './space-bund-promenade-finish';

export function promenadeMaterials(finish: ReturnType<typeof block>['finish']) {
  return {
    deck: promenadeFinish(finish('flamed river granite',0xc0bdb5,.045,.77,.048),'walk'),
    band: promenadeFinish(finish('transverse inlay',0x85827d,.042,.70,.039),'walk'),
    plaza: promenadeFinish(finish('street granite',0xadaea9,.043,.8,.045),'plaza'),
    apron: promenadeFinish(finish('wall footing flags',0xadaea9,.043,.8,.045),'apron'),
    wood: heritageFinish(finish('timber rest walk',0x645446,.035,.65,.051),'deck'),
    wall: heritageFinish(finish('retaining courses',0x979287,.024,.815,.061),'ashlar'),
    trim: heritageFinish(finish('stone copings',0xc1bdb1,.055,.71,.081),'granite'),
    stone: heritageFinish(finish('pier granite',0xa9a69f,.035,.737,.063),'granite'),
    rim: promenadeFinish(finish('granite edge blocks',0xaca9a0,.038,.73,.066),'coping'),
    toe: promenadeFinish(finish('foot rail plinth',0x747572,.048,.757,.049),'coping'),
    dark: heritageFinish(finish('kerb and nosing',0x777674,.052,.76,.044),'granite'),
    joint: finish('gaskets and joints',0x363733,.09,.84,.017),
    rail: heritageFinish(finish('gunmetal cap',0x64686b,.56,.316,.104),'bronze'),
    strut: finish('charcoal stanchions',0x343b3e,.48,.405,.076),
    wire: finish('brushed stainless rods',0x7c8184,.52,.359,.086),
    drain: promenadeFinish(finish('slot grating',0x777c7c,.39,.57,.016),'drain'),
    plate: promenadeFinish(finish('floodwall armour',0x59646a,.23,.688,.066),'revetment'),
    glow: finish('concealed handrail strip',0xffd299,.04,.39,.87),
    wash: finish('recessed amber cornice',0xffc372,.05,.45,1.81),
    drive: promenadeFinish(finish('service asphalt',0x414746,.025,.93,.001),'drive'),
    recess: finish('garage recess',0x121518,.019,.88,.018),
    blue: finish('blue enamel plates',0x142757,.08,.51,.209),
    chalk: finish('white parking legends',0xe8e8df,.08,.56,.46),
    caution: finish('clearance bar enamel',0xf1c35c,.14,.61,.207),
    red: finish('reflective red bands',0xbc372e,.09,.51,.245),
    machine: finish('gate readers',0x447f8b,.31,.45,.106),
    screen: finish('backlit blue displays',0x3359ac,.06,.47,1.04),
  };
}

export type PromenadeMaterials = ReturnType<typeof promenadeMaterials>;
