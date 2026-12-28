import type * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { swfcYaw } from './space-shanghai-swfc-suite-windows';
import { arenaFloor } from './space-shanghai-swfc-deck-plan';
import { arrival } from './space-shanghai-swfc-transfer-halls';
import { flights } from './space-shanghai-swfc-transfer-flights';
import { tunnel } from './space-shanghai-swfc-transfer-tunnel';
import { transferLobby } from './space-shanghai-swfc-transfer-lobby';
import { gallery } from './space-shanghai-swfc-transfer-bridge';

// SWFC 94F to 97F. Climb the offset escalators, turn behind the 95F light
// wall, then climb the central pair under the white gallery roof.
// https://www.swfc-shanghai.com/space_leasing_ob.php?l=en
// https://news.sina.com.cn/c/2008-08-29/013016191813.shtml
export function swfcTransfer(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('SWFC Observatory Transfer',[371,1871],lots,material);
  site.g.group.position.y+=arenaFloor;
  const k=studio(site), {m}=k;
  m.plaster=regentFinish(site.finish('Pearl beam flanges',0xf1f2ed,.126,.43,.485),'solid');
  m.washed=regentFinish(site.finish('Enamelled steel',0xd5dcdd,.294,.416,.421),'metal');
  m.silver=regentFinish(site.finish('Satin stainless skirts',0xadb5bc,.544,.271,.352),'metal');
  m.grey=regentFinish(site.finish('Pressed aluminium treads',0x686e71,.448,.429,.298),'metal');
  m.smoke=regentFinish(site.finish('Titanium frames',0x434951,.361,.336,.241),'solid');
  m.ink=regentFinish(site.finish('Rubber grooves',0x1a1e22,.15,.554,.16),'solid');
  m.shale=regentFinish(site.finish('Slate landing slabs',0x31313c,.133,.387,.271),'solid');
  m.satin=regentFinish(site.finish('Ivory ceramic',0xe5e3db,.099,.281,.461),'solid');
  m.piano=regentFinish(site.finish('Curved fascia',0x171621,.148,.224,.246),'solid');
  m.aqua=regentFinish(site.finish('Cyan LED',0x55dafa,.17,.265,.76),'shade');
  m.olive=regentFinish(site.finish('Violet light panels',0x957bc0,.05,.346,.52),'shade');
  m.glow=regentFinish(site.finish('Warm diffuser',0xfff1dd,.062,.354,.856),'shade');
  m.ochre=regentFinish(site.finish('Step edge marker',0xe9b53e,.063,.531,.47),'solid');
  m.petal=regentFinish(site.finish('Red indicators',0xeb5d4e,0,.24,.652),'shade');
  m.jade=regentFinish(site.finish('Green indicators',0x4add9a,0,.26,.61),'shade');
  arrival(k,font);
  flights(k);
  tunnel(k);
  transferLobby(k,font);
  gallery(k);
  const g=site.group();
  // Pack the three connected levels in one authoring light volume. Preserve
  // the original metre coordinates in every mesh passed on to the exporter.
  const scale=.669, shift=1.34;
  const meshes=g.children as THREE.Mesh[];
  for (const o of meshes) o.geometry.scale(scale,scale,scale).translate(0,-shift,0);
  bakeInterior(g,k.sources.map(({x,y,z,power})=>({
    x:x*scale, y:y*scale-shift, z:z*scale, power:power*scale*scale,
  })));
  for (const o of meshes)
    o.geometry.translate(0,shift,0).scale(1/scale,1/scale,1/scale).rotateY(swfcYaw);
  return g;
}
