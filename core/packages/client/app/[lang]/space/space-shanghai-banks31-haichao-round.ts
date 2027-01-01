import { type Plan, front, length } from './space-shanghai-block';
import type { StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { zhongfuArc, zhongfuBays } from './space-shanghai-banks31-haichao-plan';
import { box } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The room bays fan out while the horizontal courses and mouldings
// continue around the corner.
export function roundedShop(k:StreetBlock, ring:Plan, base:number, top:number, rows:number) {
  const {m}=k, {point}=zhongfuArc(ring[1],ring[2]);
  const deck=top-3.183, step=(deck-base)/rows;
  for(let j=0;j<zhongfuBays;j++){
    const a=point(1-2*j/zhongfuBays), b=point(1-2*(j+1)/zhongfuBays);
    const span=length(a,b)/2, face=front(a,b);
    sheet(m.trim,face,base,deck,-span,span,.019);
    for(let h=0;h<rows;h++){
      const y=base+h*step;
      const vent=j===1||j===7, w=span*(vent?.27:.76);
      sheet(vent?m.plant:m.glass,face,y+.851,y+2.412,-w,w,.075,0,0,vent?1:2,1);
      sheet(m.roof,face,y+.602,y+.808,-w-.03,w+.03,.099);
      if(!vent && (h+2*j)%5===1)box(m.plant,.2,y+.461,.267,.749,.517,.608,face);
      if(j===5||j===4) {
        box(m.trim,0,y+.813,.249,span*2+.06,.103,.63,face);
        sheet(m.iron,face,y+1.562,y+1.636,-span-.029,span+.029,.483);
      }
    }
    for(const [y,depth] of [[base+.03,.753],[deck,.924],[deck+.773,.617]]){
      box(m.trim,0,y,.174,span*2+.097,.217,depth,face);
      sheet(m.iron,face,y-.073,y-.027,-span-.065,span+.065,.183+depth/2);
    }
    for(const y of [6.274,10.319]){
      if((j===4||j===5) && y<7)continue;
      sheet(m.glass,face,y,y+1.727,-.814,.814,.086,0,0,3,1);
      box(m.trim,0,y+.034,.117,1.701,.102,.24,face);
      if(j%3===1)box(m.plant,-.338,y-.394,.232,.928,.642,.591,face);
    }
    box(m.roof,0,13.423,.187,2*span+.078,1.94,.569,face);
    for(const y of [12.456,14.384])box(m.copper,0,y,.283,span*2+.097,.151,.839,face);
    if(j===4||j===5)continue;
    box(m.stone,0,4.241,.209,span*2+.077,.912,.571,face);
    sheet(m.door,face,.031,3.803,-span,span,.105,0,0,2,1);
    box(m.iron,-span,1.791,.122,.123,4.022,.366,face);
    if(j%2===1)box(m.stone,span,6.03,.114,.277,12.447,.309,face);
  }
  const f=front(point(.2),point(-.2));
  box(m.trim,0,4.334,.381,5.069,8.946,1.013,f);
  box(m.door,0,2.434,.905,4.47,4.839,.132,f);
  box(m.letter,0,6.419,.996,4.462,2.911,.273,f);
  box(m.letter,0,4.126,1.413,4.483,1.537,1.312,f);
  for(const d of [-1,1])box(m.iron,d*.976,1.693,1.026,.115,3.39,.204,f);
}
