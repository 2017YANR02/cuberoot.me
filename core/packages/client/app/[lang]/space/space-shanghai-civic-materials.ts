import type { Material } from 'three';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { plantMaterial } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';

type Finish = (name: string, ...options: Parameters<MaterialFactory>) => Material;
type Surface = 'glazing' | 'glass' | 'bed' | 'pavers' | 'sprays' | 'timber' | 'square' | 'room' | 'running' | 'cladding' | 'dash' | 'tile' | 'brick' | 'louvre' | 'pool';
type Recipe = [...Parameters<MaterialFactory>, Surface?];
const palette = new Map<string, { label: string; recipe: Recipe }>();
function series(labels: string, ...recipe: Recipe) {
  const list = labels.split(' ');
  for (const label of list) palette.set(label, { label: list[0], recipe });
}

series('concrete river-stone grey-stone granite granite-grey silver-stone grey-limestone grey-granite grey-pavers honed-paving quay-stone warm-concrete warm-grey light-stone-joint stone brushed-stone silver-granite light-granite',0x9c9b94,.04,.82);
series('light-concrete pale-stone light-stone limestone pale-concrete white-stone ivory-stone washed-stone pale-grey-granite pale-granite',0xccc9bd,.06,.79);
series('cream-limestone buff-limestone buff-stone cream-stone warm-limestone warm-stone warm-granite pale-sandstone light-sandstone sandstone warm-grey-stone',0xd6c6a9,.06,.76);
series('princess-white-granite',0x94847e,.095,.61,.052,'square');
series('pepper-brown-granite',0x816359,.12,.51);
series('pale-pavers park-paving warm-terrazzo fine-grey-pavers natural-pavers pale-river-stone honed-granite pale-quay-stone pale-paving honed-paving pale-granite-pavers honed-stone',0xbeb9ab,.06,.72,.045,'pavers');
series('light-grey-flagstone gravel-stone gangway-deck fine-granite coarse-granite granite-chip quay-grey warm-grey-tiles warm-grey-paving',0xaaa399,.09,.7,.041,'pavers');

series('offwhite-metal cream-enamel warm-white-enamel white-round-column white-steel-girder white-pile-cap aluminium-offwhite off-white-metal ivory-metal ivory-steel pale-grey metal-ivory ivory-aluminium warm-white-metal pearl-metal white-steel satin-white white-parapet cream-aluminium cream-metal',0xe4e2d7,.33,.435);
series('satin-stainless brushed-metal brushed-steel satin-silver stainless-rail aluminium-edge silver-tray steel-rail satin-steel silver-steel',0xaeb5b7,.67,.29);
series('pale-metal light-aluminium pale-steel pearl-grey silver-pickets pale-grey-metal anodised-silver matt-aluminium satin-metal aluminium silver-grey light-grey-aluminium pale-aluminium pale-zinc',0xc8cbcb,.47,.39);
series('silver-grey-metal grey-float muted-steel grey-service-panels weathered-zinc aluminium-fins steel-grey dull-zinc zinc grey-louvres steel grey-metal grey-zinc aluminium-louvres iron-grey iron-metal grey-ribbed-metal steel-edge aluminium-grey grey-service-panel',0x787f80,.48,.46);
series('bronze-edging aged-bronze bronze-metal dark-bronze deep-bronze bronze-coping bronze-service-panels bronze-louvres brown-anodised smoked-bronze anodised-bronze bronze dark-brown-metal bronze-grey-metal',0x705440,.46,.385);
series('charcoal dark-bronze-metal dark-float dark-granite graphite-hull graphite-pile slate-service-core charcoal-metal black-transit-panel graphite-stone dark-panel transit-grey dark-anodised graphite-louvres dark-steel-rail dark-stainless anthracite-metal dark-metal grey-sign deep-grey-metal dark-steel cutout-shadow dark-vent-louvre blackened-steel deep-charcoal dark-zinc black-steel slate-steel charcoal-vent charcoal-iron graphite-metal smoke-steel graphite-steel matte-iron cast-iron black-cable slate-door-frame',0x333737,.41,.42);
series('warm-ash hardwood oiled-oak teak timber',0xac7851,.05,.61);
series('dark-thermowood-ash aged-teak dark-teak dark-timber chocolate-ash dark-oak dark-oak-rail walnut',0x815039,.054,.56,.113,'timber');

series('glass-clear clear-glass frameless-glass curved-glass clear-glass-rail shadow-glass-steel low-iron-entry cool-grey-store-glass',0xc5e2e6,.24,.22,.001,'glass');
series('blue-green-glass blue-gate-glass cool-heritage-glass glass-cool azure-glass cool-clear-glass clear-door steel-blue-glass cool-blue-glass smoke-clear-glass clear-grey-glass blue-clear-glass blue-grey-glass blue-glass',0x6598a2,.38,.23,.001,'glazing');
series('olive-smoke-glass arcade-tinted-glass dark-transit-glass graphite-glass grey-silver-glass cafe-glass muted-glass',0x586d6f,.36,.21,.001,'glazing');
series('bronze-door-glass',0x7e7060,.42,.24,.001,'glazing');
series('opal-glass opal-canopy fritted-glass frosted-glass',0xb5c9c7,.23,.34,.236);
series('warm-linear warm-led amber-light',0xffdc9f,.17,.34,1.91);
series('soft-white-sign opal-white warm-white ivory-letters warm-white-letters white-led bright-white white-letters lit-white-letters',0xfff8e3,.11,.36,2.54);
series('lit-red-letters flame-red-sign white-on-red',0xd32722,.13,.43,1.84);
series('white-on-blue',0x1b548b,.21,.44,.13);
series('white-on-coffee',0x18583c,.19,.51,.13);
series('white-on-charcoal cream-on-charcoal',0x233137,.26,.42,.04);

series('blue lightbox-blue lit-blue',0x2055a3,.21,.49,.351);
series('line-2-green',0x81b849,.14,.46,.51);
series('tactile-yellow',0xcaa346,.04,.86,.146);
series('bark',0x534338,.02,.91);
series('lens-red',0x792024,.29,.23,.061);
series('lens-green',0x15605a,.29,.23,.061);
series('lens-amber',0x805221,.29,.23,.061);
series('signal-button',0xf0c256,.15,.47,.04);
series('garden-water',0x4e7771,.521,.143,.001,'pool');
series('road-white',0xd8d6cf,.05,.81,.067);
series('bamboo-leaves',0xd4ffa3,0,.81,.045,'sprays');
series('willow-leaves',0xf1ffb4,0,.81,.046,'sprays');
series('cedar-leaves',0x9bd1cf,0,.79,.025,'sprays');
series('camphor-leaves',0xb2d2bc,0,.79,.028,'sprays');
series('magnolia-leaves',0xd1e8ba,0,.79,.037,'sprays');
series('ginkgo-leaves',0xfff7a5,0,.83,.04,'sprays');
series('bamboo-culm',0x709446,.07,.66,.042);
series('maple-leaves',0xffeed1,0,.82,.035,'sprays');
series('privet-leaves',0xcde2e2,0,.82,.019,'sprays');
series('tallow-leaves',0xe7ffde,0,.82,.028,'sprays');
series('sprays',0xffffff,0,.83,.02,'sprays');
series('park-grass planted-deck dark-turf sloped-grass',0x638137,.01,.87,.027,'bed');
series('low-shrub deep-green evergreen-wall evergreen green-wall green-scaffold velvet-green',0x2e5a2b,.01,.87,.042,'bed');
series('boxwood low-sedum',0x4c722d,.02,.87,.052,'bed');
series('golden-boxwood yellow-green-leaves',0x97a83d,.02,.85,.08,'bed');
series('bougainvillea-purple',0x8e285d,.02,.78,.16,'bed');
series('rose-impatiens magenta-impatiens flowering-perennials mixed-flowers',0xc23f75,.03,.74,.15,'bed');
series('orange-begonia orange-marigold',0xe78726,.03,.76,.19,'bed');
series('scarlet-begonia red-geranium',0xdf3d31,.04,.75,.23,'bed');
series('pink-begonia pink-impatiens',0xe58194,.02,.79,.19,'bed');
series('carmine-begonia',0xb91742,.02,.75,.25,'bed');

series('matte-white-stone white-granite',0xe3e3de,.045,.65,.195,'cladding');
series('smoke-stone',0x676260,.132,.58,.072,'cladding');
series('parasol-burgundy dark-burgundy',0x812431,.04,.74,.052);
series('red-canvas deep-red-metal',0xc73d29,.04,.69,.069);
series('parasol-pine-green',0x19583b,.047,.685,.057);
series('parasol-terracotta',0xbd5033,.025,.755,.091);
series('olive-canvas',0x747044,.013,.825,.079);
series('beige-parasol sand-canvas canopy-sand pale-oak',0xdcc99d,.092,.749,.083);
series('navy-parasol dark-navy-metal cream-on-navy blue-iron',0x173157,.095,.68,.109);
series('cafe-amber warm-glass amber-glass warm-teak-glass warm-smoke-glass tea-glass',0x826451,.479,.185,.001,'room');
series('cafe-dark dark-tinted-glass smoky-full-height-glass pine-tinted-glass',0x374d4e,.428,.197,.001,'room');
series('cafe-steel smoke-glass floor-to-ceiling-glass',0x50666f,.416,.178,.001,'room');
series('deck-teak floating-timber teak-deck oiled-teak weathered-oak fumed-teak oiled-timber',0x986445,.041,.69,.105,'timber');
series('black-rubber dark-rubber matte-rubber',0x25282a,.043,.855);
series('brick-red-running-track oxide-red',0xa84c3f,.025,.875,.106,'running');
series('muted-purple-permeable-asphalt',0x655b6c,.017,.961,.103,'running');
series('off-white-paint parking-white',0xe8e5d8,.037,.687,.127);

series('warm-grey-asphalt',0x696461,.021,.922,.096,'running');
series('pale-green-return',0xc8d7ad,.256,.493,.074);
series('silver-aluminium',0xcdd2cf,.308,.425,.084);
series('maple-ivy',0x536322,.043,.847,.06);
series('spring-ivy',0x818d31,.028,.817,.029);
series('shaded-ivy',0x384622,.041,.837,.054);
series('graphite-asphalt charcoal-asphalt',0x414447,.024,.921,.088,'running');
series('lilac-seam',0x99b4ff,.18,.37,4.61);
series('pu-glass',0x706355,.399,.21,.001,'room');
series('ferry-glass',0x214251,.45,.185,.001,'glazing');
series('club-glass',0x375562,.49,.147,.001,'room');
series('teak-trim',0xe8debf,.08,.749,.132);
series('light-brass-letter',0xedc27d,.57,.31,1.26);
series('smoked-window-glass',0x5a5552,.33,.26,.001,'room');
series('brown-granite',0x71584c,.067,.78,.051,'cladding');
series('red-clay-tile',0x964832,.041,.746,.095,'tile');
series('ridge-tile terracotta',0xb54e2a,.052,.66,.105);
series('burnt-red-brick brick-red weathered-red-brick',0x894530,.037,.841,.081,'brick');
series('pebble-dash',0x98958c,.029,.912,.107,'dash');
series('vent-louvre',0x7c8184,.48,.49,.018,'louvre');

series('grey-blue-panorama',0x708790,.39,.23,.001,'room');
series('slate-blue-glass',0x678698,.412,.219,.001,'glazing');
series('navy-gasket',0x1f3444,.41,.384,.081);
series('shadow-grey',0x3f494d,.12,.56,.052);
export function civicFinishes(finish: Finish) {
  const materials = new Map<string, Material>();
  return (role: string) => {
    const entry = palette.get(role);
    if (!entry) throw new Error('Missing Shanghai surface ' + role);
    const { label, recipe: [color,metal,rough,light,surface] } = entry;
    const old = materials.get(label);
    if (old) return old;
    const m = finish(label, color, metal, rough, light);
    if (surface === 'sprays') plantMaterial(m);
    if (surface === 'glazing') curtain(m,'foyer');
    if (surface === 'room') curtain(m, label === 'pu-glass' ? 'dining':'gallery');
    if (surface === 'running') exteriorFinish(m,'tarmac');
    if (surface === 'cladding') exteriorFinish(m,'ashlar');
    if (surface === 'pool') reflectivePool(m);
    if (surface === 'glass') architecturalGlass(m);
    if (surface === 'bed') bedding(m);
    if (surface === 'pavers') exteriorFinish(m, m.name.startsWith('Pearl Ring,') ? 'ring':'promenade');
    if (surface === 'timber' || surface === 'square' || surface === 'tile' || surface === 'dash'
      || surface === 'brick' || surface === 'louvre') exteriorFinish(m,surface);
    materials.set(label,m);
    return m;
  };
}
