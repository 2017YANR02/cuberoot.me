import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { at } from './space-shanghai-w-hotel-kit';
import { enamelWall, fishScreen, teaCounter } from './space-shanghai-w-dining-installations';
import { kitchenTable } from './space-shanghai-w-dining-kitchen';
import { bar, dining, diningKit, lowerHead, upperHead, type Dining } from './space-shanghai-w-dining-kit';
import { liquid } from './space-shanghai-w-dining-liquid';
import { showKitchen } from './space-shanghai-w-dining-pass';
import { diningShell } from './space-shanghai-w-dining-shell';
import { cafeTable, roundTable } from './space-shanghai-w-dining-tables';

function yen(k: Dining) {
  const { m, box, disc, batch }=k;
  enamelWall(k);
  fishScreen(k,-9.733,12.647);
  fishScreen(k,1.956,12.506);
  teaCounter(k);
  showKitchen(k,at(dining,5.471,3.972),lowerHead-.079);
  for(const [x,v,n] of [[-13.617,10.953,4],[-13.753,16.769,6],[6.322,11.819,4]]) {
    const f=at(dining,x,v,x*.083);
    roundTable(k,f,n===4?.804:1.015,n,m.aqua);
    disc(f(0,lowerHead-.14),.613,.143,m.brass,12,.551);
    for (const u of [-.279,0,.279]) {
      const h=2.254+.417*Math.abs(u);
      batch(m.brass).strut(f(u,h),f(u,lowerHead-.208),.019);
      disc(f(u,h),.067,.18,m.honey,8,.109);
      disc(f(u,h-.181),.111,.231,m.opal,8,.067);
    }
  }
  for(const [x,v,t,n] of [[6.702,16.471,.342,4],[5.862,20.183,-.216,2],[-.765,20.495,.012,4],[-8.711,19.253,.278,2]]) {
    cafeTable(k,at(dining,x,v,t),m.aqua,n,true);
  }
  // Host station and the bronze-faced service screen opposite the lifts.
  box(dining,[2.342,.966,.721],[-10.752,.493,7.644],m.walnut);
  box(dining,[2.482,.091,.815],[-10.752,1.003,7.644],m.brass);
  box(dining,[1.998,.025,.421],[-10.752,1.059,7.644],m.coal);
  for(let i=-5;i<=5;i++)box(dining,[.034,.893,.027],[-10.752+i*.193,.507,7.283],m.honey);
  box(dining,[.415,.263,.053],[-10.483,1.224,7.654],m.coal);
  box(dining,[.391,.226,.018],[-10.483,1.224,7.631],m.blue);
  for(const f of [dining,bar]) {
    const head=f===bar?upperHead:lowerHead-.079;
    box(f,[7.391,head-.33,.126],[-4.837,head/2,3.724],m.walnut);
    for (let j=-10;j<=10;j++) {
      const u=j*.332-4.837,depth=.167+.131*Math.cos(.83*j);
      box(f,[.049,head-.432,depth],[u,head/2,3.768+depth/2],m.brass);
    }
    box(f,[7.297,.035,.093],[-4.837,.189,3.857],m.filament);
  }
}

export function wShanghaiDining(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = diningKit(lots,material,font);
  diningShell(kit);
  yen(kit);
  liquid(kit);
  kitchenTable(kit);
  return kit.complete();
}
