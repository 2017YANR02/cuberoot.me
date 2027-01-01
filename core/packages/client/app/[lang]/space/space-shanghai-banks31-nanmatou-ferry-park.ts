import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { nanmatouWalkWay, pavementBottom, shiboCourtWay } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The two public paths diverge near the ferry. Ease the railings from the
// width at the quay to the game's narrower deck, ending where its integral
// beam and balustrade begin. Do not place a second surface over the path.
function deckReturn(p: Plot) {
  const a: Point = [249.43,5380.05], b: Point = [233.2,5404.1];
  const span = Math.hypot(a[0]-b[0],a[1]-b[1]);
  const {point} = stations(p,[a,b]);
  function at(t: number,u: number,h: number): Vec3 {
    const [x,z] = point(span*t,u*(2.25-1.026*t));
    return [x,2.537-.045*span*(1-t)+h,z];
  }
  p.quad('flags',at(0,-1,-.037),at(0,1,-.037),at(1,1,-.037),at(1,-1,-.037));
  p.quad('curb',at(0,1,-.406),at(0,-1,-.406),at(1,-1,-.406),at(1,1,-.406));
  p.paint('deck-light',0xffe3b9,.18,.45,1.52);
  for (const s of [-1,1]) {
    const a = s<0?0:1, b = 1-a;
    p.quad('curb',at(a,s,-.406),at(a,s,-.037),at(b,s,-.037),at(b,s,-.406));
    p.beam('shell',at(0,s*.96,-.04),at(1,s,-.04),.245,4,.351);
    p.beam('shell',at(0,s*.96,1.106),at(1,s,.82),.103);
    p.beam('zinc',at(0,s*.96,.142),at(1,s,.145),.063);
    for (let i=0; i<14; i++) {
      const f = (r: number,h: number) => {
        const t=(i+.5)/14+r/span;
        return at(t,s*(.96+.04*t),1.106-.286*t-h);
      };
      p.beam('zinc',f(-.157,.079),f(.157,.079),.183,4,.102);
      p.beam('deck-light',f(-.113,.141),f(.113,.141),.148,4,.073);
    }
    for (let i=1; i<170; i++) {
      const t = i/170, v = s*(.96+.04*t);
      p.beam('shell',at(t,v,0),at(t,v,1.106-.286*t),i%5?.034:.076);
    }
  }
  for (const t of [.29,.78]) {
    const [x,y,z] = at(t,0,-.38);
    p.taper('curb',[x,pavementBottom,z],[x,y,z],.492,.49,8);
  }
}

export const ferryParkSite: ShanghaiSite = {
  key:'nanmatouFerryPark', ways:[], requires:[nanmatouWalkWay,shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,283,5415,'Nanmatou ferry rain garden');
    const plants = park(p);
    deckReturn(p);
    const grass = (outline: Plan) => {
      p.slab('turf',outline,pavementBottom,-.59);
      p.line('curb',outline,-.602,.192,.134,true);
    };
    grass([[289.01,5426.32],[291.02,5419.92],[324.73,5406.05],[328.65,5407.14],
      [341.15,5436.52],[339.18,5441.49],[301.75,5457.38]]);
    // Return the edging around the existing viaduct supports at
    // (268,5408.9), (270.6,5416.9) and (273.3,5478.3).
    grass([[269.2,5401.56],[288.87,5391.39],[318.96,5379.41],[332.83,5396.07],
      [281.83,5416.31],[280.42,5432.89],[274.88,5425.87],[272.177,5418.654],
      [272.177,5415.303],[269.65,5410.48],[269.65,5407.141]]);
    grass([[310.31,5461.7],[343.34,5447.34],[350.67,5438.32],[356.93,5456.91],
      [318.83,5471.91]]);
    grass([[255.23,5433.19],[269.01,5460.79],[271.66,5476.61],
      [271.66,5479.96],[266.91,5490.19],
      [251.66,5451.08],[251.67,5441.72]]);
    grass([[255.14,5402.77],[262.61,5383.24],[269.91,5362.36],[279.51,5370.04],
      [276.13,5383.69],[265.38,5396.21]]);
    const path: Plan = [[292.12,5425.11],[305.69,5423.03],[320.16,5417.09],[330.13,5419.68],
      [333.87,5434.67],[320.32,5448.16],[305.12,5451.03]];
    p.line('flags',path,-.561,2.148,.088);
    p.line('plank',[[296.11,5436.18],[316.62,5428.3],[330.33,5421.16]],-.516,3.76,.141);
    const {box,point} = stations(p,[[296.11,5436.18],[316.62,5428.3]]);
    for (const u of [4.15,10.55,16.93]) {
      for (const s of [-1,1]) box('ink',u+1.62*s,1.427,-.276,.13,.39,.469);
      for (let i=0; i<4; i++) box('plank',u,1.232+i*.142,.016,3.89,.132,.117);
      for (let i=0;i<4;i++) box('plank',u,1.779,.144+i*.141,3.89,.085,.129);
    }
    for (let i=0; i<59; i++) {
      const [x,z] = point(1.2+p.random()*20,-2.38-p.random()*3.22);
      plants.tuft(i%3?leaf.silver:leaf.privet,x,-.574,z,1.42,.66+p.random()*.51,3,.21);
    }
    function row(a: Point,b: Point,n: number,h: number) {
      for (let j=0; j<n; j++) {
        const t = (j+.246+p.random()*.55)/n;
        const x = a[0]+t*(b[0]-a[0]), z = a[1]+t*(b[1]-a[1]);
        const y = h+p.random()*1.26;
        avenue(p,plants,[x,z],-.584,y,y*.319,5);
        for (let k=0; k<5; k++) {
          const a = 1.2566*k;
          plants.tuft(k===0?leaf.spiraea:leaf.privet,x+1.17*Math.cos(a),-.572,
            z+1.17*Math.sin(a),1.306+p.random()*.79,.62+.633*p.random(),3,.219);
        }
      }
    }
    row([272.17,5402.21],[304.44,5389.61],5,6.21);
    row([310.47,5385.13],[321.72,5399.02],3,8.7);
    row([282.73,5412.61],[313.84,5399.63],5,8.38);
    row([293.62,5425.04],[325.18,5411.03],4,7.36);
    row([298.78,5442.67],[306.63,5452.17],2,7.71);
    row([322.09,5446.76],[335.14,5438.48],3,8.82);
    row([316.69,5466.71],[353.64,5453.66],6,9.14);
    row([256.27,5439.73],[269.47,5471.71],5,5.93);
    row([260.92,5390.37],[270.84,5373.64],3,6.81);
    row([267.88,5390.47],[277.09,5374.72],2,6.32);
    plants.flush();
    return p.finish();
  },
};
