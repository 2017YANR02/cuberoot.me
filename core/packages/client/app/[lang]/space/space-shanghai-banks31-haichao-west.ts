import { counterclockwise, front, sides, type Face } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { westCross } from './space-shanghai-banks31-haichao-plan';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const first = 3.437;
const both = [-1,1];

// The stair window cuts a narrow line through the otherwise bare gable.
// Return walls have drying balconies beside the main bank of windows.
function bay(k:StreetBlock, f:Face, x:number, width:number, roof:number, n:number,
  kind:'room'|'stair'|'balcony', seed:number) {
  const {m}=k;
  const outside=kind==='balcony', stair=kind==='stair';
  const d=outside?.569:.093, u=x-width/2, v=x+width/2;
  const h=(roof-first)/n;
  sheet(m.glass,f,first,roof,u,v,d,0,0,outside?4:stair?2:3,n);
  for(const end of [u,v]) jamb(outside?m.roof:m.iron,f,end,first-.14,roof,.091,d+.033);
  if(!stair) jamb(m.iron,f,x+.118,first,roof,.047,.054,d-.009);
  for(let j=0;j<n;j++){
    const y=first+h*j;
    const r=(seed*23+j*19)%41;
    if (stair) {
      panel(m.stone,x,y+.595,d+.022,width,1.534,f);
      panel(m.roof,x,y+1.299,d+.06,width+.123,.103,f);
      continue;
    }
    if (!outside) {
      panel(m.stone,x,y+.219,d+.025,width,1.329,f);
      panel(m.roof,x,y+.857,d+.042,width+.125,.112,f);
      if(r<17){
        // Stagger condensers and their protective louvers. Leave some
        // bays with bare mounts, as in the east-facing street view.
        const a=x+(r%2?1:-1)*width*.267;
        box(m.roof,a,y+.324,.336,.809,.598,.441,f);
        panel(m.plant,a,y+.324,.566,.617,.445,f);
        if(j<6)top(m.iron,a-.49,a+.49,.036,.676,y+.017,f);
      }
      continue;
    }
    panel(m.iron,x,y+.102,d+.059,width,.416,f);
    top(m.roof,u-.092,v+.092,d-.033,d+.367,y+.177,f);
    panel(m.roof,x,y+.166,d+.365,width+.184,.148,f);
    panel(m.iron,x,y+.991,d+.326,width+.124,.07,f);
    panel(m.iron,x,y+.593,d+.329,.044,.817,f);
    if(j<7 || r<6) {
      for(const end of both)panel(m.iron,x+end*(width/2+.028),y+.593,d+.32,.055,.87,f);
      if(r%3===0) {
        for(let a=-3;a<=3;a++)panel(m.trim,x+a*width/8,y+1.332,d+.311,.038,2.297,f);
        panel(m.trim,x,y+2.49,d+.312,width,.055,f);
      }
    }
  }
  top(m.roof,u-.077,v+.077,-.026,d+.088,roof+.019,f);
  if(outside)box(m.iron,x,first-.118,(d+.392)/2,width+.13,.179,d+.392,f);
}

function porch(k:StreetBlock,f:Face,w:number) {
  const {m}=k;
  const h=Math.min(2.7,w*.33);
  box(m.trim,0,1.443,.129,2*h+.21,3.017,.334,f);
  sheet(m.door,f,.079,2.722,-h+.178,h-.178,.319,0,0,4,1);
  for(const j of [-1,0,1])jamb(m.iron,f,j*h*.521,.056,2.798,.067,.12,.35);
  for(const side of both){
    box(m.trim,side*.119,1.14,.542,.043,.621,.11,f);
    box(m.lamp,side*(h-.124),2.164,.343,.137,.413,.112,f);
  }
  box(m.roof,0,2.926,.814,h*2+.638,.228,1.713,f);
  box(m.iron,0,2.979,1.697,h*2+.681,.178,.074,f);
  box(m.lamp,0,2.814,1.365,h*1.59,.039,.098,f);
}

function wing(k:StreetBlock,f:Face,w:number,i:number,roof:number,rows:number,seed:number){
  const {m}=k;
  box(m.roof,0,-.065,.066,w,.591,.24,f);
  for(let j=2;j<rows;j+=2) {
    panel(m.trim,0,first+(roof-first)*j/rows,.018,w,.134,f);
  }
  panel(m.trim,0,first-.097,.093,w,.21,f);
  box(m.roof,0,roof+.187,.024,w+.049,.383,.223,f);
  if(i===6 || i===16) {
    const detail=seed+i;
    // The broad strip at the south end of this elevation is solid masonry.
    const span=Math.min(15.78,w),step=span*.171;
    for(const side of both) {
      const a=(side+1)/2;
      bay(k,f,w/2-(.76+a*2)*step,step*.77,roof,rows,'room',detail+3*a);
      bay(k,f,w/2-(1.76+a*2)*step,step*.673,roof,rows,'balcony',detail+2*a);
    }
    jamb(m.trim,f,w/2-step*2.236,.113,roof+.098,.114,.206);
    if(i===6)porch(k,f,w);
  } else if(i===4 || i===12) {
    bay(k,f,w*.077,1.047,roof,rows,'stair',seed+i);
    jamb(m.roof,f,-w*.461,.143,roof,.132,.082);
  } else if([0,3,5,7,11,13,17].includes(i)) {
    const wide=i===7 || i===11;
    const rooms=wide?3:2;
    for(let j=0;j<rooms;j++){
      const kind=(wide && j!==1 || i===5 && j===0)?'balcony':'room';
      const x=((j+.5)/rooms-.5)*w;
      bay(k,f,x,Math.min(w/rooms*.781,kind==='room'?2.27:2.656),roof,rows,kind,seed+i+j*3);
      sheet(m.glass,f,.893,2.512,x-1.04,x+1.04,.083,0,0,3,1);
      panel(m.roof,x,.853,.104,2.239,.133,f);
    }
  } else if(i===9) {
    sheet(m.door,f,.064,2.718,-.985,.985,.142,0,0,2,1);
    box(m.trim,0,2.821,.434,2.473,.149,1.057,f);
  }
}

export const haichaoWestSites:ShanghaiSite[]=westCross.map((house,seed)=>({
  key:house.key, ways:[house.way],
  build(lots,material,font){
    const k=streetBlock(house.key,house.at,lots,material,font,[0x977b72,0x997e76,0x927670,0x987c75][seed],'apartment','brick');
    const p=counterclockwise(k.outline(house.way)), roof=house.top-3.24;
    if(p.length!==18)throw Error('Haichao west tower ring changed');
    k.footing(p,roof-.118);
    k.slab(p,roof-.135,.263,k.m.roof);
    sides(p,(a,b,i,w)=>wing(k,front(a,b),w,i,roof,house.rows-1,seed));
    const f=front(p[6],p[7]),m=k.m;
    box(m.stone,0,roof+1.497,-6.581,7.361,2.838,4.519,f);
    box(m.roof,0,roof+3.018,-6.581,7.786,.232,4.94,f);
    for(const side of both){
      panel(m.plant,side*1.681,roof+1.547,-4.296,1.615,1.187,f);
      for(let j=0;j<3;j++)box(m.roof,side*(2.969-j*.521),roof+.347,-2.297,.185,.326,3.85,f);
    }
    return k.complete();
  }
}));
