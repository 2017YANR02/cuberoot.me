import { CylinderGeometry } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// Huishan's river-side pontoon. The red run, break around the square
// landing and the roughly 10 m pitch follow the Esri aerial strip.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439105
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439106
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439107
// MYP / ECADI, overall view (12) shows the descending truss, pale guide
// piles and dark fender. Inner pier (22) supplies the cap and cleat detail.
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Align the imagery to the existing OSM 71118583 seawall and the N01
// pontoon, preserving the wall's 1153 kink. Freeboard, pile sections,
// ramp gradients and warm lights are estimates. Water reflects the actual
// lenses above local y=.15 via the existing Huangpu surface.
const at = (x: number, y: number, out: number): Vec3 =>
  [x - 1153, y, (x - 1153) * (x < 1153 ? 6.47 / 234.8 : 9.1 / 310.8) + out];
const guides = [1058.63, 1065.77, 1073.16, 1083.14, 1093.17, 1103.05,
  1112.98, 1122.84, 1132.81, 1142.67, 1152.62, 1162.41];

export const bankAB07: ShanghaiSite = {
  key: 'bankAB07', ways: [], requires: [1322937147, 1370139917, 1370140184],
  build(lots, material) {
    const { g, group, finish } = block('Huishan east outer pontoon', [1153, 244.57], lots, material);
    const teak = new Members(g, finish('red wood', 0xa65c43, .035, .71, .137));
    const grain = new Members(g, finish('cedar planking', 0xb97854, .032, .75, .16));
    const rubber = new Members(g, finish('rubber fenders', 0x283137, .049, .79, .025));
    const iron = new Members(g, finish('galvanised truss', 0x79878a, .484, .431, .148));
    const silver = new Members(g, finish('pale guide sleeves', 0xc2c9ca, .39, .42, .316));
    const stone = new Members(g, finish('pier coping', 0xb6b5ac, .06, .71, .124));
    const warm = new Members(g, finish('pile lanterns', 0xffe3b3, .06, .284, 3.84));
    const honey = new Members(g, finish('amber deck edge', 0xffc47b, .09, .388, 2.54));

    // All dimensions across the deck are offsets out from the existing
    // guard. Only the submerged bracket returns into the bank.
    function slab(m: Members, a: number, b: number, h: number, thick: number, back: number, front: number) {
      spanDeck(g, m.material, [at(a,h,back),at(b,h,back)], [at(a,h,front),at(b,h,front)], thick);
    }
    function drum(m: Members, x: number, d: number, low: number, high: number, r: number, top = r) {
      g.add(new CylinderGeometry(top,r,high-low,10), m.material, at(x,(low+high)/2,d));
    }
    slab(iron, 1040.18,1045.38,.116,.561,.279,3.54);
    slab(stone, 1040.02,1045.57,.724,.649,.743,3.786);
    slab(rubber, 1040.15,1045.44,.357,.329,3.732,3.883);
    slab(honey, 1040.29,1045.30,.594,.146,3.759,3.82);
    for (const x of [1040.33,1045.25]) {
      drum(iron,x,1.032,.704,1.587,.078);
      drum(warm,x,1.032,1.567,1.847,.127);
      drum(silver,x,1.032,1.834,1.925,.144,.081);
    }
    for (const h of [.867,1.226,1.748]) {
      iron.strut(at(1040.33,h,1.032),at(1045.25,h,1.032),.054);
    }
    // The outboard top rail runs level above the square head before
    // turning into the sloping guard on each side.
    iron.strut(at(1042.795,.688,3.528), at(1042.795,1.755,3.528),.067);
    for (const h of [1.269,1.751]) {
      iron.strut(at(1040.005,h,3.528), at(1045.585,h,3.528),.076,4,.056);
    }
    honey.strut(at(1040.005,1.736,3.57),at(1045.585,1.736,3.57),.042,4,.085);
    for (const x of [1040.005,1045.585]) {
      slab(iron,x-.127,x+.127,.737,.054,2.058,3.434);
    }
    // Two slender gangways meet the short fixed landing. The longer
    // eastern one reaches past the first guide onto the wider apron.
    function ramp(a: number, b: number) {
      const h = (x: number) => .724 - .286 * (x-a)/(b-a);
      const pos = (x: number, d: number, rise = 0) => at(x,h(x)+rise,d);
      const end = (d: number) => [pos(Math.min(a,b),d),pos(Math.max(a,b),d)];
      spanDeck(g,teak.material,end(1.906),end(3.591),.167);
      const bays = Math.ceil(Math.abs(b-a)/1.84);
      for (const d of [1.965,3.528]) {
        for (const y of [-.083,.545,1.027]) {
          iron.strut(pos(a,d,y),pos(b,d,y),.076,4,y < 0 ? .221 : .056);
        }
        const lip = d > 3 ? .066 : -.062;
        honey.strut(pos(a,d+lip,-.053),pos(b,d+lip,-.053),.064,4,.138);
        if (d > 3) honey.strut(pos(a,d+.042,1.012),pos(b,d+.042,1.012),.042,4,.085);
        for (let j=0; j<=bays; j++) {
          const x = a+(b-a)*j/bays;
          iron.strut(pos(x,d,-.085),pos(x,d,1.038),.064);
          if (j < bays) {
            const x2 = a+(b-a)*(j+1)/bays;
            // Seat both diagonals inside the post without overlapping faces.
            const inset = .017 * Math.sign(b-a);
            silver.strut(pos(x+inset,d,j%2 ? .06 : .996), pos(x2-inset,d,j%2 ? .996 : .06),.045);
          }
        }
      }
    }
    ramp(1040.005,1030.45);
    ramp(1045.585,1060.46);
    slab(iron,1030.26,1030.655,.448,.072,2.011,3.488);
    slab(iron,1060.25,1060.73,.448,.072,2.011,3.488);

    // Black modular hull with a recessed aluminium lip. Leave the original
    // line of coping lights and tide markers visible in the inner gap.
    const seams = [1057.76,1067.95,1077.68,1087.74,1097.70,1107.79,
      1117.73,1127.79,1137.71,1147.72,1157.74,1164.98];
    for (let j=1; j<seams.length; j++) {
      const a = seams[j-1]+.009, b = seams[j]-.009;
      slab(rubber,a,b,.329,.492,.876,3.88);
      slab(teak,a+.008,b-.008,.42,.131,.801,3.821);
      for (const d of [1.04,1.62,2.034,2.653,3.067,3.642]) {
        grain.strut(at(a+.022,.414,d),at(b-.022,.414,d),.142,4,.024);
      }
      slab(iron,a+.023,b-.023,.413,.113,3.792,3.905);
      slab(honey,a+.31,b-.31,.384,.171,3.877,3.938);
      // Rounded vertical rub blocks sit proud of the deck. The gap
      // between them leaves the warm running edge facing the river.
      const x = a+.17;
      drum(rubber,x,3.857,.036,.409,.213);
      // Centre the splice plate on the joint, bridging both deck ends.
      const seam = seams[j-1];
      if (j>1) slab(silver,seam-.054,seam+.054,.434,.056,.847,3.827);
      for (const u of [a+.782,b-.88]) {
        slab(iron,u-.137,u+.137,.456,.052,3.34,3.561);
        for (const dx of [-.071,.071]) {
          iron.strut(at(u+dx,.432,3.45),at(u+dx,.579,3.45),.062);
        }
        silver.strut(at(u-.251,.588,3.45),at(u+.251,.588,3.45),.076,8);
      }
    }

    // Conical cap, luminous band and separate sliding collar on each pile.
    for (const x of guides) {
      const d = 1.321;
      drum(silver,x,d,-.97,2.514,.257);
      drum(iron,x,d,.374,.887,.354);
      drum(silver,x,d,.845,.957,.397,.361);
      drum(rubber,x,d,2.336,2.552,.284);
      drum(warm,x,d,2.519,2.992,.286);
      drum(silver,x,d,2.969,3.066,.313);
      drum(silver,x,d,3.044,3.391,.306,.025);
      for (const dx of [-.463,.463]) {
        iron.strut(at(x+dx,.399,d),at(x+dx,.72,d),.104);
        iron.strut(at(x+dx,.656,d),at(x+dx*.69,.656,d),.113);
      }
    }
    for (const parts of [teak,grain,rubber,iron,silver,stone,warm,honey]) parts.flush();
    return group();
  },
};
