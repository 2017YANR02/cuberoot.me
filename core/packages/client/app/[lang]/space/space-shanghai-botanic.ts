import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { gardenStand, groves } from './space-shanghai-botanic-plan';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const gardenSites: ShanghaiSite[] = groves.map(grove => ({
  key: grove.key, ways: [], requires: [163798693],
  build(_lots, material, font, roads, map) {
    if (!map) throw new Error('Missing garden district');
    const plot = new Plot(material, font, (grove.x0 + grove.x1) / 2, (grove.z0 + grove.z1) / 2, grove.key);
    const plants = new Plants(plot);
    plot.surface('wood','bark',0x574739,.01,.97,.002);
    for (const {x,z,h,r,turn,mix} of gardenStand(grove,map,roads)) {
      const tile = mix < .38 ? leaf.camphor : mix < .82 ? leaf.plane : leaf.lime;
      plot.taper('wood',[x,-.83,z],[x,h*.58,z],.34,.16,4);
      // The distant layer keeps every fourth card. Retain one broad side
      // and an upward facing crown so the same trees read from above.
      for (let i=0; i<4; i++) {
        const a=turn+i*Math.PI/2;
        plants.spray(tile,'tree',x-.27*r*Math.sin(a),h*.24,z+.27*r*Math.cos(a),r*1.9,h*.62,a,.14*r,.08);
      }
      for (let i=0; i<4; i++) {
        const a=turn+.33+i*Math.PI/2;
        plants.spray(tile,'tree',x+r*.73*Math.sin(a),h*.69,z-r*.73*Math.cos(a),r*1.67,h*.21,a,r*1.31,.06,[0,1,0]);
      }
    }
    plants.flush();
    return plot.finish();
  },
}));
