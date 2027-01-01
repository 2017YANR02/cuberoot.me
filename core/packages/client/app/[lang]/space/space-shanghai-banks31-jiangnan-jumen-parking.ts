import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { axis } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';
import { bayPitch, eastCars, easternRows, northCars, parkingAxis, parkingKey,
  parkingRows } from './space-shanghai-banks31-jiangnan-jumen-court-plan';
import { quayAngle, quayOrigin } from './space-shanghai-banks31-jiangnan-quay-plan';

const lots:Plan[]=[
  [[-248.722,-127.786],[-248.297,-93.671],[-230.767,-78.264],[-208.617,-78.83],[-208.719,-128.204]],
  [[-193.817,-128.295],[-181.219,-93.472],[-99.802,-92.617],[-99.41,-127.399]],
  [[62.792,-133.011],[61.742,-50.712],[104.178,-66.44],[109.113,-74.981],
    [117.247,-73.816],[119.389,-150.653],[94.861,-153.818],[74.911,-136.771]],
];
export const jumenParking:ShanghaiSite={
  key:parkingKey,ways:[],requires:[441870728,985832361],
  build(floors,material,_font,roads) {
    const k=landscape('Jumen Road Parking',quayOrigin,quayAngle,floors,material,roads,true);
    const {paint,strip,pad,granite,paving}=k;
    const asphalt=paint('Vehicle bays',0x575963,.019,.83,.071,'tarmac');
    const tyre=paint('Wheels',0x24272e,.273,.443,.081);
    const white=paint('White enamel',0xe4e5e3,.271,.414,.126);
    pad(granite,[[-174.614,-94.272],[-166.748,-81.277],[-153.884,-72.039],[-141.267,-65.56],
      [-103.957,-61.771],[-100.573,-66.983],[-100.537,-96.041]],-.076);
    for(const p of lots) {
      pad(asphalt,p,-.056);
      strip(granite,[...p,p[0]],.282,-.041);
    }
    for(const [x,z,n,s] of parkingRows) {
      const a=x-bayPitch/2,v=z-2.494*s;
      strip(paving,[[a,v],[a+n*bayPitch,v]],.103,-.021);
      for(let j=0;j<=n;j++) {
        const u=a+bayPitch*j;
        strip(paving,[[u,v],[u,v+5.036*s]],.089,-.018);
      }
    }
    for(const [x,z,n,s] of easternRows) {
      const a=z-bayPitch/2,v=x+2.538*s;
      strip(paving,[[v,a],[v,a+n*bayPitch]],.097,-.023);
      for(let j=0;j<=n;j++) {
        const u=a+bayPitch*j;
        strip(paving,[[v,u],[v-5.081*s,u]],.091,-.019);
      }
    }
    parkedCars(k,white,tyre,northCars,parkingAxis);
    parkedCars(k,white,tyre,eastCars,axis);
    return k.build();
  },
};
