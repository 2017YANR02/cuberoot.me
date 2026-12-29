import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { YuKit, type P } from './space-shanghai-yu-kit';
import { teahouse } from './space-shanghai-yu-teahouse';
import { bridge } from './space-shanghai-yu-bridge';
import { bazaar } from './space-shanghai-yu-bazaar';
import { entrance } from './space-shanghai-yu-entrance';
import { north } from './space-shanghai-yu-north';
import { east } from './space-shanghai-yu-east';
import { central } from './space-shanghai-yu-central';
import { inner } from './space-shanghai-yu-inner';
import { courts, grove } from './space-shanghai-yu-courts';
import { library, lanes } from './space-shanghai-yu-library';

// One edit group per precinct. Keep the holed ground and old tree seed
// ownership together. The water remains part of the live reflection surface.
function precinct(key:string,name:string,anchor:P,ways:number[],build:(kit:YuKit)=>void):ShanghaiSite {
  return {key,ways,build(lots,material,font,roads,polygons) {
    const kit=new YuKit('Yu Garden | '+name,lots,material,font,anchor,roads,polygons ?? []);
    build(kit);
    return kit.finish();
  }};
}
export const yuSites:ShanghaiSite[] = [
  precinct('yuTea','Huxinting tea house',[-1112,2757],[228035340],teahouse),
  precinct('yuBridge','Nine-turn bridge and lotus basins',[-1113,2747],[],bridge),
  precinct('yuMarket','Nanxiang and Lubolang',[-1130,2763],[428202606,553893872,553893873],bazaar),
  precinct('yuEntrance','Sansui Hall and Yangshan Hall',[-1123,2704],[428179901,428179902],entrance),
  precinct('yuNorth','Grand Rockery and Wanhua Tower',[-1115,2654],[428179909,428179910,428179912,428186469],north),
  precinct('yuEast','Dianchun Hall and dragon walls',[-1050,2665],[428179913,428179914,428179917,428179918,428179921,428179922],east),
  precinct('yuInner','Inner garden and opera stage',[-1034,2800],[165791765,428196072,428196075,428196078,428196079,428196090,428196092,428196106,428196108,428196112],inner),
  precinct('yuCentral','Huijing Tower and Exquisite Jade Rock',[-1062,2721],[228035331,228035335,428179903,428179905,428179920],central),
  precinct('yuLibrary','Deyue Tower and book collection',[-1075,2747],[428179925,428179926,428179906,553893874],library),
  precinct('yuLanes','Old street and west court',[-1120,2772],[228035332,389701812,428202605,428202609],lanes),
  precinct('yuGrove','Old trees and garden rockeries',[-1099,2691],[],grove),
  {...precinct('yuCourt','Garden paths, gates and shores',[-1082,2723],[],courts),
    requires:[228035340,428179901], replanted:['way/40036584','way/428179947'],
    walks:[62072384,165791698,341360159,428179938,428179939,428186447,428186449,428186454,
      428186456,428186461,428186463,760475690,760475691,761403179]},
];
