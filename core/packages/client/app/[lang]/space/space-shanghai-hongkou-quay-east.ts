import { between, block, front, length, offsetPoint, panel } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// C&D plaza, Yangshupu Road at Qinhuangdao Road. The two restaurants on
// levels 1 and 2 locate the retail wing, not the adjoining office tower.
// https://www.openstreetmap.org/way/1318770896 (nodes 12640352672/3 nearby)
// https://gs.ctrip.com/html5/you/foods/fooddetail/2/17589345.html
// https://www.trip.com/restaurant/china/shanghai/detail/restaurant-57277705/
// https://www.quanhuaoffice.com/images/ypq/jianfa06.jpg (corner)
// https://www.quanhuaoffice.com/images/ypq/jianfa03.jpg (blade profile)
// Estimate the shop height and blade spacing from the chamfered corner
// elevation, scaling to the existing 12 m envelope. Bay widths inferred.
export const eastQuay: ShanghaiSite = {
  key: 'yangshupuPuyuehuiCorner',
  ways: [],
  requires: [1318770896],
  build(lots, material) {
    const { g, finish, outline, group } = block('Puyuehui west retail corner', [1230,4], lots, material);
    const faceLine = outline(1318770896).slice(1,5);
    const glass = finish('blue grey upper lights', 0x607989, .4, .25);
    const display = finish('shop glazing', 0x394c54, .32, .19);
    const steel = finish('anthracite frames', 0x2f383f, .53, .38);
    const alloy = finish('aluminium nosing', 0x9ba9b2, .62, .32);
    const stone = finish('sill and piers', 0x858783, .08, .72);

    // The strips follow the two mitres continuously. Stagger their ends
    // slightly so the exposed end caps do not share a plane.
    function band(y: number, height: number, back: number, tip: number, m: typeof glass) {
      const line = (d: number) => faceLine.map((_,i) => {
        const p = offsetPoint(faceLine,i,d);
        if (i!==0 && i!==faceLine.length-1) return p;
        const next = offsetPoint(faceLine,i===0 ? 1 : i-1,d);
        return between(p,next,.12*tip/length(p,next));
      });
      g.extrude({points: [...line(tip), ...line(back).reverse()]}, y, height, m);
    }
    band(-.37, .091, -.04, .17, stone);
    band(3.65, .45, -.023, .39, steel);
    band(3.71, .051, .33, .411, alloy);
    band(4.08, 6.53, -.035, .156, glass);
    band(10.58, .22, -.024, .235, steel);
    band(10.78, 1.17, -.018, .082, glass);
    band(11.928, .066, -.027, .145, alloy);
    for (let i=0; i<11; i++) {
      const y = 4.13+i*.623;
      band(y, .108, .135, .366, steel);
      band(y+.076, .036, .349, .377, alloy);
    }

    for (let edge=0; edge<3; edge++) {
      const a = faceLine[edge], b = faceLine[edge+1];
      const face = front(b,a), width = length(a,b);
      const count = Math.round(width/1.55), pitch = width/count;
      const entry = edge===0 ? 11 : edge===2 ? 6 : -2;
      const box = (x: number, y: number, d: number, w: number, h: number, t: number, m: typeof glass) =>
        panel(g,face,[w,h,t],[x,y,d],m);
      for (let j=0; j<count; j++) {
        const x = (j+.5)*pitch-width/2, left = x-pitch/2;
        const door = j===entry || j===entry+1;
        box(x,1.69,.02,pitch-.012,3.955,.092,display);
        box(x,2.626,.091,pitch-.008,.065,.098,steel);
        if (!door) {
          box(x,-.13,.065,pitch-.014,.31,.186,stone);
          box(x,.026,.112,pitch-.019,.046,.136,alloy);
        } else {
          box(x,-.22,.078,pitch-.016,.13,.113,steel);
          const pull = x+(j===entry ? 1 : -1)*(pitch/2-.165);
          for (const y of [.58,1.36]) box(pull,y,.114,.032,.032,.139,alloy);
          box(pull,.97,.18,.036,.86,.035,alloy);
        }
        if (j>0) {
          box(left,1.688,.069,.062,3.958,.142,steel);
          box(left,7.354,.156,.027,6.537,.035,steel);
          box(left,11.368,.081,.055,1.148,.04,steel);
        }
        if (edge!==1 && j>0 && j%5===0 && Math.abs(j-entry-1)>1) {
          box(left,1.694,.102,.49,3.961,.267,stone);
          for (let row=0; row<6; row++)
            box(left,.193+row*.601,.235,.492,.016,.013,steel);
        }
      }
      for (const side of [-1,1])
        box(side*(width/2-.013),1.69,.012,.09,3.951,.186,steel);
    }
    return group();
  },
};
