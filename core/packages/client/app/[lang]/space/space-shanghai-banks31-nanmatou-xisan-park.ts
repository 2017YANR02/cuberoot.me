import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { pavementBottom } from './space-shanghai-banks31-nanmatou-plan';
import { xisanAnchor, xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const xisanPark: ShanghaiSite = {
  key:'nanmatouXisanPark', ways:[], requires:xisanWays,
  build(_lots,material,font) {
    const p = new Plot(material,font,...xisanAnchor,'Xisan street trees');
    const plants = park(p);
    p.surface('lane','road',0x878682,.021,.753,.014);
    const fill = (key: string,plan: Plan,h: number) => p.slab(key,plan,pavementBottom,h);
    fill('lane',[[171.81,5641.44],[186.41,5615.44],[207.22,5585.77],[230.2,5561.12],
      [265.77,5536.89],[280.37,5551.91],[310.67,5589.11],[333.1,5628.4],
      [358.69,5679.81],[381.74,5740.86],[231.64,5806.38],[183.57,5671.25]],-.617);
    fill('flags',[[171.11,5643.13],[190.44,5609.73],[213.14,5576.45],[230.41,5564.19],
      [234.63,5638.34],[245.17,5689.31],[196.53,5702.18],[185.34,5672.31]],-.574);
    fill('flags',[[283.84,5562.38],[315.19,5599.57],[377.37,5738.11],
      [369.28,5742.56],[302.67,5601.53]],-.578);

    function bed(a: Point,b: Point,w: number,n: number,h: number) {
      const {box,point} = stations(p,[a,b]);
      const len = Math.hypot(b[0]-a[0],b[1]-a[1]);
      box('curb',len/2,0,-.516,len,w,.24);
      box('verge',len/2,0,-.451,len-.236,w-.227,.177);
      for (let i=0; i<n; i++) {
        const x = len*(i+.27+p.random()*.46)/n;
        const high = h+.82*p.random();
        const r = high*(.268+p.random()*.107);
        avenue(p,plants,point(x,(p.random()-.5)*w*.44),-.377,high,r,h>9?5:4);
        for (const d of [-1,0,1]) {
          const [xx,zz] = point(x+d*1.41,(p.random()-.5)*w*.618);
          plants.tuft(d===0?leaf.spiraea:leaf.privet,xx,-.374,zz,1.511+p.random(),
            .62+.72*p.random(),3,.199);
        }
      }
    }
    // Plane trees along West Sanliqiao Road. Keep the south entrance and
    // the link between the original blocks and the new forecourt open.
    bed([234.76,5801.37],[255.06,5792.62],3.1,3,10.62);
    bed([261.46,5789.86],[277.45,5783.14],2.92,2,9.37);
    bed([309.48,5769.37],[340.88,5755.16],4.05,4,11.23);
    bed([347.7,5752.96],[377.11,5739.86],3.44,4,10.59);
    bed([362.45,5702.14],[375.86,5733.54],3.98,4,10.13);
    bed([337.94,5650.51],[354.64,5685.41],4.6,5,10.1);
    bed([307.7,5589.13],[325.68,5620.47],3.91,4,9.61);
    bed([292.33,5575.8],[302.37,5589.87],3.44,2,8.87);
    bed([251.83,5559.77],[265.71,5545.21],4.07,2,8.61);
    bed([243.72,5589.66],[250.36,5613.47],4.78,3,10);
    bed([264.77,5598.72],[278.29,5614.44],3.28,3,8.27);
    bed([279.61,5649.77],[298.56,5668.63],3.06,3,8.61);
    bed([293.18,5689.7],[302.49,5738.39],4.4,5,9.43);
    bed([313.81,5696.57],[331.18,5692.44],3.65,2,8.54);
    bed([348.26,5734.71],[355.27,5745.71],3.93,3,9.18);
    for (const [a,b,z] of [[232,257,5699],[232,261,5728],[242,274,5755]]) {
      bed([a,z+4.4],[b,z-2.29],2.61,3,6.37);
    }
    bed([208.14,5718.56],[209.68,5723.61],2.09,1,7.95);
    bed([217.19,5742.12],[220.71,5754.38],2.71,2,8.03);
    bed([224.61,5769.61],[229.89,5784.19],2.73,2,8.22);

    // The modern block has a wider forecourt and a planted triangle to
    // the north. Leave the curved lobby and ramp entrances visible.
    bed([213.71,5585.21],[227.72,5569.82],4.12,3,8.69);
    bed([194.64,5609.04],[201.72,5599.01],3.83,2,8.64);
    bed([180.28,5641.22],[189.44,5624.17],4.13,2,7.17);
    bed([184.66,5648.06],[188.26,5658.76],3.24,2,7.19);
    bed([205.73,5695.21],[226.29,5689.92],3.05,3,5.41);
    bed([233.23,5650.11],[237.95,5679.86],3.26,3,7.11);
    bed([233.58,5618.31],[237.11,5640.2],2.88,3,7.95);
    for (const [x,z] of [[209.11,5583.18],[197.43,5602.1],[184.27,5623.82],[178.41,5651.61],
      [198.79,5701.35],[215.21,5745.96],[231.5,5790.83],[287.41,5772.33],
      [337.39,5752.72],[350.84,5679.77],[329.21,5628.68],[315.11,5602.47]]) {
      p.taper('zinc',[x,-.61,z],[x,6.421,z],.126,.059,5);
      p.taper('ink',[x,6.31,z],[x,6.86,z],.239,.338,6);
      p.taper('shell',[x,6.49,z],[x,6.77,z],.322,.359,6);
    }
    plants.flush();
    return p.finish();
  },
};
