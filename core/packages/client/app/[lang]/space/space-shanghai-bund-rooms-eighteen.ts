import { hallKit, tau, type HallKit } from './space-bund-chartered-hall-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Kokaistudios, Bund 18 restoration, view down the two Venetian pendants.
// https://www.kokaistudios.com/upload/2023-04/168198385515733400.jpg
// Estimate the rolled lips, foot beads and blown stem knots relative to
// the existing 198 mm cups. Keep redPendant's axes and angular offsets.
function glassTrim(k: HallKit, z: number) {
  const { turned, m, light } = k;
  const rings = [[16,.794,3.068,.137],[10,.639,3.823,.156],[6,.473,4.576,.128]];
  for (const [level,[count,radius,y,rise]] of rings.entries()) {
    const cy = y+rise;
    for (let i=0; i<count; i++) {
      const a = tau*(i+.41*level)/count;
      const x = radius*Math.sin(a), d = z+radius*Math.cos(a);
      // Both ends of the rolled edge turn back into the octagonal bowl.
      turned(x,cy,d,[
        [.094,.063],[.103,.066],[.101,.076],[.089,.077],[.09,.064],
      ],m.ruby,8);
      turned(x,cy,d,[
        [.013,-.035],[.026,-.05],[.044,-.036],[.032,-.019],
      ],m.ruby,8);
    }
    if (level) {
      turned(0,y,z,[
        [.026,-.483],[.049,-.469],[.063,-.441],[.059,-.411],[.042,-.397],
        [.073,-.378],[.087,-.345],[.081,-.315],[.059,-.291],[.055,-.278],
        [.089,-.261],[.105,-.231],[.109,-.201],[.092,-.177],[.056,-.169],
      ],m.ruby,10);
    }
    // Sample the same candle groups for this mesh's baked illumination.
    for (let i=0; i<4; i++) {
      const a = i*tau/4;
      light(Math.sin(a)*radius*.76,cy+.187,z+Math.cos(a)*radius*.76,.175);
    }
  }
  turned(0,0,z,[
    [.025,5.286],[.048,5.303],[.065,5.336],[.06,5.372],[.044,5.393],
    [.085,5.415],[.103,5.451],[.105,5.484],[.09,5.519],[.067,5.537],[.045,5.549],
  ],m.ruby,10);
}

export const eighteenRooms: ShanghaiSite = {
  key: 'charteredHallGlassTrim',
  ways: [],
  requires: [1196704498],
  build(lots,material,font) {
    const k = hallKit(lots,material,font);
    k.g.group.name = 'Bund 18 Venetian chandelier glass trim';
    k.m.ruby.name = 'Bund 18 Hall Venetian glass beads and rims';
    for (const z of [6.23,8.74]) glassTrim(k,z);
    return k.ready();
  },
};
