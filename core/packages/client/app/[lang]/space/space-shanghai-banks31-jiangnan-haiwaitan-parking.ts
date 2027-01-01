import { planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bundAngle,bundOrigin,officeA,officeB } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { aisles,bayCars,garageKey,parkingAxis,parkingFrame,parkingLights,parkPitch } from './space-shanghai-banks31-jiangnan-haiwaitan-square-plan';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';

// The paved area at the Kaiping / Longhua East corner is mostly in
// shadow. Keep its outer tree belt, the breaks to both streets and a
// largely open central aisle. Vehicle distribution is representative.
// https://mt1.google.com/vt/lyrs=s&z=19&x=439044&y=214286
export const binfenParking:ShanghaiSite={
  key:garageKey,ways:[],requires:[officeA,officeB],
  build(lots,material,_font,roads) {
    const k=landscape('Binfen west court',bundOrigin,bundAngle,lots,material,roads);
    const at=(x:number,z:number)=>planPoint(parkingFrame,x,z);
    const {box,paint,steel,light,granite,pad}=k;
    const white=paint('Porcelain',0xd2d3cb,.326,.468,.149);
    const dark=paint('Dark lacquer',0x293539,.472,.233,.094);
    const pitch=paint('Parking aisle',0x5d5d5a,.032,.842,.068,'tarmac');
    pad(pitch,[at(-14.79,-8.717),at(36.24,-8.717),at(36.24,39.92),at(-12.326,39.92),
      at(-12.326,42.019),at(-26.1,42.019),at(-26.1,34.519),at(-14.79,34.519)],-.052);
    k.strip(pitch,[at(35.54,38.684),at(36.116,32.478),at(35.81,-18.757)],3.571,-.041);
    for(const [v,s] of aisles) {
      for(let i=0;i<=17;i++) {
        const u=-11.707+(i-.5)*parkPitch;
        k.strip(white,[at(u,v-2.519),at(u,v+2.52)],.085,-.025);
        if(i===17)continue;
        const z=v-s*2.044;
        const x=u+parkPitch/2;
        box(dark,x,.021,z,1.411,.198,.216,parkingFrame);
        for(const t of [-1,1])box(white,x+t*.377,.111,z,.174,.044,.217,parkingFrame);
      }
      k.strip(white,[at(-13.018,v+s*2.421),at(31.54,v+s*2.421)],.076,-.017);
    }
    parkedCars(k,white,dark,bayCars,parkingAxis);
    for(const {u:x,v:z} of parkingLights) {
      box(granite,x,.166,z,.391,.531,.414,parkingFrame);
      box(steel,x,2.823,z,.176,5.947,.172,parkingFrame);
      const s=x<0?1:-1;
      box(steel,x+.416*s,5.747,z,.973,.159,.362,parkingFrame);
      box(light,x+.616*s,5.641,z,.567,.091,.337,parkingFrame);
    }
    return k.build();
  },
};
