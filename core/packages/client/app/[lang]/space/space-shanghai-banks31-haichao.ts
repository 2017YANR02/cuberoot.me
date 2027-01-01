import { guohuoSites } from './space-shanghai-banks31-guohuo';
import { haixiYard } from './space-shanghai-banks31-haichao-yard';
import { haixiSites } from './space-shanghai-banks31-haichao-haixi';
import { haichaoWestSites } from './space-shanghai-banks31-haichao-west';
import { haichaoSouthSites } from './space-shanghai-banks31-haichao-south';
import { haichaoCourtSites } from './space-shanghai-banks31-haichao-court';
import { haichaoExchange } from './space-shanghai-banks31-haichao-corner';
import { haichaoWalk } from './space-shanghai-banks31-haichao-walk';
import { haichaoLandscape } from './space-shanghai-banks31-haichao-garden';
import { counterclockwise, front, sides, type Face } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { eastSlabs, haichaoOutline, type SouthSlab } from './space-shanghai-banks31-haichao-plan';
import { sheet } from './space-shanghai-residential';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const groundStorey=4.52;

// Group the frames vertically. Deep bays face the garden, narrow service
// openings and lightly projecting stair cores face the elevated road.
function bay(k:StreetBlock, f:Face, x:number, width:number, h:number, rows:number,
  style:'stair'|'veranda'|'room'|'vent') {
  const { m }=k, step=(h-groundStorey)/rows;
  const porch=style==='veranda', stair=style==='stair', vent=style==='vent';
  const depth=porch?.61:stair?.32:vent?.141:.185;
  const l=x-width/2, r=x+width/2;
  const material=vent?m.plant:stair?m.bronze:m.glass;
  const offset=vent?1:stair?2:porch?5:3;
  sheet(material,f,groundStorey,h,l,r,depth,0,0,offset,rows);
  for (const a of [l,r]) {
    jamb(stair?m.stone:m.iron,f,a,groundStorey-.11,h,.105,depth+.071,.003);
  }
  for (let j=0;j<rows;j++) {
    const y=groundStorey+j*step;
    if (stair) {
      panel(m.stone,x,y+.32,depth+.016,width,.92,f);
      panel(m.iron,x,y+1.36,depth+.019,width*.72,.86,f);
      panel(m.glass,x,y+1.36,depth+.044,width*.585,.65,f);
      continue;
    }
    if(vent) {
      panel(m.stone,x,y+.12,depth+.04,width,.46,f);
      continue;
    }
    const rise=porch?.74:.98;
    panel(porch?m.iron:m.stone,x,y+rise*.34,depth+.038,width,rise,f);
    if (porch) {
      top(m.trim,l-.058,r+.058,depth-.062,depth+.229,y+.702,f);
      panel(m.bronze,x,y+.61,depth+.217,width+.116,.192,f);
      panel(m.iron,x,y+1.047,depth+.176,width,.068,f);
      if(j<6) {
        for(let b=1;b<7;b++) panel(m.iron,l+b*width/7,y+.855,depth+.167,.04,.36,f);
      }
    } else {
      panel(m.trim,x,y+.899,depth+.079,width+.12,.084,f);
    }
  }
  top(m.roof,l-.083,r+.083,-.01,depth+.11,h+.026,f);
  m.roof.quad(f(l,groundStorey,0),f(r,groundStorey,0),f(r,groundStorey,depth),f(l,groundStorey,depth));
}

function entrance(k:StreetBlock, f:Face) {
  const {m}=k;
  sheet(m.door,f,.09,3.45,-2.45,2.45,.164,0,0,4,1);
  for(const d of [-1,1]) {
    jamb(m.bronze,f,2.591*d,0,3.65,.289,.299,.01);
    box(m.iron,1.007*d,1.59,.219,.084,3,.091,f);
    box(m.bronze,.176*d,1.16,.292,.041,.574,.056,f);
    box(m.lamp,2.589*d,1.94,.322,.11,.628,.067,f);
  }
  box(m.iron,0,3.211,.18,4.891,.094,.084,f);
  box(m.bronze,0,3.515,.998,6.862,.283,2.07,f);
  box(m.trim,0,3.662,1.03,6.99,.071,2.195,f);
  for (const d of [-1,0,1]) box(m.lamp,1.797*d,3.365,1.41,.55,.039,.12,f);
}

function face(k:StreetBlock, f:Face, width:number, h:number, rows:number, door:boolean) {
  const {m}=k;
  // A floor continues around the returns but avoids the inner re-entrant
  // corner of the dog-legged end bays.
  const garden=f(0,0,1)[2]>f(0,0,0)[2]+.13;
  const short=width<22;
  const bays=short?Math.max(1,Math.floor(width/6)):Math.round(width/(garden?4.28:3.57));
  const cell=(width-1.82)/bays;
  for(let j=0;j<bays;j++) {
    const u=(j+.5-bays/2)*cell;
    const key=Math.min(j,bays-1-j);
    const style=short?'room':garden ? (key%4===2?'room':'veranda') :
      key%5===2?'stair':key%5===4?'vent':'room';
    const w=cell*(short?.242:style==='veranda'?.879:style==='room'?.692:style==='vent'?.47:.803);
    bay(k,f,u,w,h,rows,style);
    if(Math.abs(u)>3.71+w/2 || !door) {
      sheet(m.glass,f,.713,3.15,u-w*.414,u+w*.414,.095,1,0,3,1);
      box(m.iron,u,3.17,.121,w*.867,.099,.29,f);
      panel(m.plant,u,.595,.107,w*.836,.157,f);
    }
    if(style==='stair') {
      box(m.stone,u,h+.622,.147,w+.28,1.374,.584,f);
      box(m.roof,u,h+1.337,.187,w+.356,.111,.642,f);
    }
  }
  box(m.roof,0,4.207,.113,width-.23,.464,.282,f);
  box(m.bronze,0,h+.113,.064,width-.035,.287,.227,f);
  if (door) entrance(k,f);
}

function serviceRoof(k:StreetBlock, f:Face, w:number, h:number) {
  const {m}=k;
  for(const d of [-1,1]) {
    const x=.219*w*d;
    box(m.stone,x,h+1.304,-7.32,8.91,2.77,6.41,f);
    box(m.roof,x,h+2.724,-7.32,9.26,.17,6.72,f);
    for(const s of [-1,1]){
      panel(m.plant,x+s*1.99,h+1.491,-4.09,2.789,1.518,f);
      box(m.plant,x+s*1.95,h+2.973,-7.73,2.994,.429,2.403,f);
    }
  }
  for (let j=-2;j<=2;j++) box(m.iron,j*.37,h+.186,-7.51,.188,.175,w*.16,f);
}

export const haichaoSites: ShanghaiSite[]=[haixiYard, haichaoWalk, haichaoLandscape, haichaoExchange, ...haichaoCourtSites, ...haichaoSouthSites, ...haichaoWestSites, ...haixiSites, ...guohuoSites, ...eastSlabs.map((house:SouthSlab):ShanghaiSite=>({
  key:house.key, ways:[house.way],
  build(lots,material,font) {
    const k=streetBlock(house.key,house.at,lots,material,font,house.brick,'apartment','brick');
    const footprint=counterclockwise(haichaoOutline(k.outline(house.way),house));
    const h=house.top-3.2;
    k.footing(footprint,h-.119);
    k.slab(footprint,h-.12,.258,k.m.roof);
    sides(footprint,(a,b,i,w)=>{
      const f=front(a,b);
      face(k,f,w,h,house.storeys-1,i===house.entry);
      if(i===house.roofEdge)serviceRoof(k,f,w,h);
    });
    return k.complete();
  },
}))];
