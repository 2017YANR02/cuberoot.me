import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { pavementBottom } from './space-shanghai-banks31-nanmatou-plan';
import { tianyueGroups, tianyueWay } from './space-shanghai-banks31-nanmatou-tianyue-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// OSM 1456192513. The exclusion on the west side contains a separate brick
// building. The curved tree row stays on the residential side of the fence.
const grounds: Plan = [[-143.3,6258.7],[-128.3,6294.1],[-29.2,6321.6],[123,6364.9],
  [178.9,6157],[181.4,6114.3],[180,6078.7],[171.5,6023.3],[157.5,5980.1],[141.2,5944.6],
  [121.1,5907.8],[96.4,5878],[87.5,5869.3],[76.7,5864.1],[64.4,5864.8],[-47.6,6077.3],
  [-28.7,6085.5],[-18.2,6092.2],[-11.8,6103],[-6.7,6119.6],[-7.5,6137.5],
  [-20.1,6156.7],[-47.4,6167.5],[-77.7,6174.2],[-93.3,6164]];
const homes = tianyueGroups.flatMap(g=>g.homes);

// Reserve the actual entry axis and an offset around the wall for crowns.
function clear(x: number,z: number,r: number) {
  return homes.every(({axis:[a,b],w,d})=>{
    const angle = Math.atan2(b[1]-a[1],b[0]-a[0]), c = Math.cos(angle), s = Math.sin(angle);
    const u = Math.abs((x-a[0])*c+(z-a[1])*s-w*.5);
    const v = Math.abs((z-a[1])*c-(x-a[0])*s-d*.5);
    return u>w*.5+r || v>d*.5+r && (u>4.8+r || v>d*.5+r+7.74);
  });
}
export const tianyueParkSite: ShanghaiSite = {
  key:'nanmatouTianyuePark', ways:[], requires:[tianyueWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,25,6132,'Shibo Tianyue gardens');
    const plants = park(p);
    p.slab('turf',grounds,pavementBottom,-.584);
    const gardenPath = (path: Plan,w: number,y = -.54) => p.line('flags',path,y,w,.083);
    // Pale stone and narrow joints in front of the recessed doors.
    for (const {axis,w,d,low} of homes) {
      const {box} = stations(p,axis);
      for (const s of [-1,1]) {
        const v = s===1 ? d+2.01 : -2.01;
        box('flags',w/2,v,-.546,w+6.11,4.16,.104);
        box('flags',w/2,v+3.22*s,-.541,8.97,3.46,.093);
        for (const u of [w*.217,w*.783]) {
          box('curb',u,v+2.79*s,-.447,w*.309,1.32,.274);
          box('verge',u,v+2.79*s,-.216,w*.287,1.183,.408);
        }
      }
      for (const u of [-1.47,w+1.47]) box('flags',u,d/2,-.554,3.08,d,.097);
      if (!low) box('curb',w/2,d+4.43,-.477,8.63,.144,.077);
    }
    gardenPath([[72.1,5901.39],[116.91,5920.24],[137.09,5950.52],[151.37,5986.74],
      [160.01,6017.3],[169.14,6052.23],[170.77,6118.07],[168.83,6150.44],
      [151.67,6195.19],[129.48,6272.42],[118.45,6296.31]],4.671);
    gardenPath([[29.71,5996.21],[62.49,5980.61],[77.22,5982.87],[95.09,6022],
      [78.2,6057.84],[70.17,6081.13],[91.57,6113.11],[70.41,6141.13],
      [49.84,6184.39],[27.76,6220.45],[18.83,6257.02],[7.54,6272.74]],3.62);
    gardenPath([[-103.7,6201.38],[-78.46,6215.27],[-58.12,6215.88],[-16.18,6200.91],
      [15.76,6209.44],[28.36,6220.53],[48.71,6210.81],[79.46,6213.54],
      [121.63,6195.22],[151.81,6195.15]],3.77);
    gardenPath([[146.73,6009.73],[104.18,6023.27],[96.62,6023.12],
      [79.08,6007.43],[67.01,6003.52],[41.61,5998.31]],2.86);

    const crowns: Point[] = [];
    function trees([x,z]: Point,[a,b]: Point,space: number,tall: number) {
      const count = Math.max(1,Math.round(Math.hypot(a-x,b-z)/space));
      for (let j=0; j<count; j++) {
        const t = (j+.28+.4*p.random())/count;
        const u = x+t*(a-x)+2.5*p.random()-1.25;
        const v = z+t*(b-z)+2.5*p.random()-1.25;
        const h = tall*(.863+.319*p.random()), r = h*(.311+.091*p.random());
        if (!clear(u,v,r+1.43) || crowns.some(([i,l])=>Math.hypot(u-i,v-l)<r*1.63)) continue;
        crowns.push([u,v]);
        avenue(p,plants,[u,v],-.586,h,r,3);
        const [i,l] = [u+1.46,v+1.28];
        plants.tuft(j%4===0 ? leaf.spiraea : leaf.privet,i,-.583,l,2.37,.75+.6*p.random(),3,.14);
      }
    }
    // Trees are grouped along actual edges and around the two sets of
    // gardens. Sightlines at the Xueye Road entrances remain open.
    const rows: [Point,Point,number,number][] = [
      [[-127.33,6261.28],[-90.23,6177.67],7.8,9.67],
      [[-92.77,6289.19],[-12.49,6304.77],9.64,7.83],
      [[-33.86,6071.33],[67.36,5885.77],8.88,9.51],
      [[87.71,5883.54],[133.26,5954.34],9.27,8.74],
      [[137.92,5963.58],[167.11,6053.83],9.01,9.21],
      [[170.53,6063.71],[168.53,6143.48],9.06,9.33],
      [[151.73,6209.23],[113.26,6341.51],9.09,8.94],
      [[-50.18,6180.75],[13.38,6170.09],7.38,8.43],
      [[-1.72,6153.43],[-.83,6090.38],8.04,7.91],
      [[-14.07,6070.16],[31.38,5965.79],10.39,8.28],
      [[43.33,5978.33],[123.49,6008.23],8.73,9.12],
      [[90.06,5984.53],[103.72,6092.01],8.36,7.81],
      [[63.67,6020.43],[59.91,6133.91],8.16,8.38],
      [[97.64,6095.82],[48.92,6171.29],8.83,8.75],
      [[48.77,6194.76],[10.63,6269.67],8.23,8.91],
      [[-36.56,6253.12],[25.41,6201.37],9.03,7.81],
      [[-94.37,6213.92],[.34,6193.24],8.83,7.63],
      [[-16.18,6207.44],[-28.31,6248.12],7.11,8.33],
      [[44.61,6270.83],[119.38,6262.87],8.21,8.43],
    ];
    for (const row of rows) trees(...row);
    plants.flush();
    return p.finish();
  },
};
