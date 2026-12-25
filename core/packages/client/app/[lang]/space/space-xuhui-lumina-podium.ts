import type { Plan } from './space-shanghai-block';
import { Plants } from './space-xuhui-botany';
import { channel, loop, panel, segment } from './space-xuhui-dome-mall-common';
import { gateway, slidingDoors } from './space-xuhui-lumina-gateway';
import { bridge, landing, passage } from './space-xuhui-lumina-link';
import { roofGarden } from './space-xuhui-lumina-roof';
import { forecourt } from './space-xuhui-lumina-square';
import type { Plot } from './space-xuhui-plot';
import { mix, plaza } from './space-xuhui-survey';

// Clockwise exterior in survey coordinates. Edge 7 faces the crossing
// of Long'ai and Yunxiu. Edge 6 carries the skywalk to the next block.
const retail:Plan=[
  [-158.428,301.993],[-174.569,295.326],[-219.928,308.757],[-224.331,310.674],
  [-206.05,355.995],[-221.66,362.322],[-219.087,379.535],[-157.795,379.405],
  [-142.642,363.222],[-144.195,340.8],
];
const terrace:Plan=[
  [-161.3,310.3],[-176.2,304.1],[-215.74,316.82],[-204.1,351.1],
  [-213.05,357.9],[-212.44,377.01],[-176.95,376.94],[-175.71,370.55],
  [-158.17,365.46],[-151.57,356.02],[-151.46,341.94],
];
const firstRoof=18.153,secondRoof=23.243;
const base=plaza,canopy=5.016;
type Span=ReturnType<typeof segment>;

function retailGlass(p:Plot,f:Span,a:number,b:number,low:number,high:number,index:number){
  const w=b-a,x=(a+b)/2;
  const n=Math.max(1,Math.round(w/1.922));
  const tall=high-low>8;
  const h=high-low;
  panel(p,f,'pane',a,b,low,high);
  for(let j=0;j<n;j++){
    const u=mix(a,b,j/n),v=u+w/n;
    if(tall&&Math.floor((j+index)/4)%4===1)panel(p,f,'display',u,v,low+.349,landing-.524,.044);
    if(j%4===0)channel(p,f,'steel',u,(low+high)/2,.067,.087,h,.157);
    else panel(p,f,'graphite',u-.025,u+.025,low,high,.089);
  }
  for(const y of tall?[low+.21,landing,14.133,high-.22]:[low+.18,high-.358]){
    panel(p,f,'graphite',a,b,y-.187,y+.151,.068);
    channel(p,f,'silver',x,y,.144,w,.092,.219);
  }
  if(tall)for(const y of [6.54,10.793,15.671])
    panel(p,f,'steel',a,b,y-.039,y+.039,.075);
  channel(p,f,'panel',x,high-.233,.118,w,.348,.358);
  channel(p,f,'light',x,high-.436,.313,w,.172,.125);
}

function lower(p:Plot,f:Span,a:number,b:number,doors:boolean){
  const width=b-a,u=(a+b)/2;
  const bays=Math.max(1,Math.round(width/1.845));
  const w=width/bays;
  const h=canopy-base,y=base+h/2;
  const opening=doors&&bays>3;
  panel(p,f,'display',a,b,base,canopy,-.434);
  panel(p,f,'rail',a,b,base+.082,canopy-.284,.016);
  channel(p,f,'steel',u,base+.192,-.171,width,.327,.542);
  for(let i=0;i<bays;i++){
    const x=a+w*i;
    if(i%4===0&&i!==0){
      channel(p,f,'panel',x,y,.079,.326,h,.997);
      panel(p,f,'graphite',x-.164,x+.164,base+.519,base+.579,.594);
      panel(p,f,'light',x-.059,x+.059,base+.618,canopy-.346,.595);
    }else channel(p,f,'graphite',x,y,-.169,.08,h,.524);
    if(i%4===2){
      channel(p,f,'steel',x,y+.989,-.32,w*1.793,.283,.396);
      panel(p,f,'light',x-w*.812,x+w*.812,y+.89,y+.983,-.113);
    }
    if(!opening||Math.abs(x+w/2-u)>1.59){
      panel(p,f,'silver',x+.037,x+w-.033,base+1.156,base+1.192,.041);
    }
  }
  if(opening)slidingDoors(p,f,u,base,.168,1.773);
  f.box('panel',u,canopy-.203,.433,width,.377,1.798);
  channel(p,f,'graphite',u,canopy-.138,1.322,width,.429,.119);
  channel(p,f,'light',u,canopy-.192,1.428,width-.132,.164,.059);
  for(let i=0;i<bays;i+=2)f.box('light',a+(i+.53)*w,canopy-.418,.983,.744,.047,.139);
  for(const x of [a,b])channel(p,f,'steel',x,y,-.17,.163,h,.713);
}

function ramp(p:Plot,f:Span){
  const w=5.624;
  panel(p,f,'graphite',-w,w,base-.027,canopy,.239);
  for(const y of [3.582,4.18]){
    channel(p,f,'steel',0,y,.419,w*2,.236,.382);
    channel(p,f,'light',0,y-.168,.522,w*1.87,.073,.183);
  }
  for(const u of [-w,0,w]){
    channel(p,f,'panel',u,2.161,.392,.354,5.093,.866);
    for(let j=0;j<4;j++)channel(p,f,j%2?'graphite':'ochre',u,.171+j*.227,.843,.362,.228,.03);
  }
  for(const s of [-1,1]){
    const x=s*w/2;
    f.box('graphite',x,base+.791,1.54,4.011,.047,.086);
    f.box('silver',x,base+.811,1.52,4.013,.087,.057);
    for(let j=-3;j<=3;j++)f.box('ochre',x+j*.538,base+.807,1.57,.277,.087,.067);
    f.label('silver','P',x,3.818,.675,.287,.281,.012);
  }
}

function retailFront(p:Plot,index:number){
  const f=segment(p,retail[index],retail[(index+1)%retail.length]);
  const r=f.width/2;
  const gate=index===7||index===0;
  const spans=gate?[[-r,index===7?-8.294:-6.665],[index===7?8.294:6.665,r]]:[[-r,r]];
  if(gate)gateway(p,f,index===7?8.294:6.665,index===7);
  for(const [a,b] of spans){
    if(index===1){
      lower(p,f,a,-5.526,false);
      ramp(p,f);
      lower(p,f,5.526,b,false);
    }else lower(p,f,a,b,index===5||index===9);
    if(index===6){
      // Split the shopfront at the skywalk. The door threshold is the
      // same vertex height as the deck, without a rail through the portal.
      const middle=-168-f.pt(0)[0];
      retailGlass(p,f,a,middle-2.571,canopy,firstRoof,index);
      retailGlass(p,f,middle+2.571,b,canopy,firstRoof,index);
      panel(p,f,'pane',middle-2.575,middle+2.575,canopy,firstRoof);
    }else retailGlass(p,f,a,b,canopy,firstRoof,index);
  }
  const h=firstRoof+.981;
  if(!gate){
    panel(p,f,'rail',-r,r,firstRoof,h,.017);
    f.box('silver',0,h,.021,2*r,.084,.113);
    const n=Math.max(1,Math.round(f.width/1.994));
    for(let j=0;j<n;j++)channel(p,f,'steel',mix(-r,r,j/n),h-.488,.054,.046,1.061,.066);
  }
  channel(p,f,'silver',-r,(firstRoof+base)/2,.017,.236,firstRoof-base,.576);
}

function upper(p:Plot){
  for(let i=0;i<terrace.length;i++){
    const f=segment(p,terrace[i],terrace[(i+1)%terrace.length]);
    const r=f.width/2;
    retailGlass(p,f,-r,r,firstRoof,secondRoof,i);
    if([0,8,10].includes(i)){
      slidingDoors(p,f,0,firstRoof,.174,1.471);
      f.box('basalt',0,firstRoof+.006,2.358,1.687,.053,3.956);
    }
    // Inlaid service covers and a parallel trench drain on the deep
    // setbacks. The southern stair return sits too near the edge for one.
    if(i===0||i===1||i>=7){
      for(const s of [-1,1]){
        const u=s*r*.621;
        f.box('basalt',u,firstRoof+.021,1.573,1.328,.054,2.956);
        for(let n=0;n<7;n++){
          const v=.239+n*.443;
          const at=(x:number,t:number)=>f.at(u+x,firstRoof+.051,t);
          p.quad('steel',at(-.637,v),at(-.637,v+.033),at(.637,v+.033),at(.637,v));
        }
      }
      f.box('steel',0,firstRoof+.02,3.679,f.width-.647,.038,.141);
    }
    const h=secondRoof+.931;
    panel(p,f,'rail',-r,r,secondRoof,h,.036);
    f.box('silver',0,h,.043,2*r+.045,.081,.113);
    for(let j=0;j<Math.round(r);j++)f.box('steel',mix(-r,r,j/Math.round(r)),h-.455,.041,.046,.981,.063);
    channel(p,f,'graphite',-r,secondRoof-2.438,.141,.167,5.219,.313);
  }
  p.slab('panel',terrace,secondRoof-.56,secondRoof-.158);
  p.slab('mulberry',terrace,secondRoof-.159,secondRoof);
  p.line('light',terrace,secondRoof-.197,.142,.126,true);
}

export function luminaPodium(p:Plot){
  p.surface('basalt','pavers',0x979592,.11,.734,.019);
  p.surface('light-grass','verge',0x98ab68,.012,.94,.006);
  p.surface('display','gate',0x354753,.392,.227,.14);
  p.surface('mulberry','pavers',0x8e5b59,.082,.71,.007);
  p.surface('asphalt','road',0x515860,.044,.711,.012);
  p.surface('ochre','road',0xdca048,.046,.661,.021);
  p.paint('opal-wall',0xe9dec8,.185,.377,.827);
  const plants=new Plants(p);
  p.slab('graphite',retail,base-.184,base+.014);
  p.slab('panel',retail,firstRoof-.561,firstRoof-.105);
  p.slab('mulberry',retail,firstRoof-.107,firstRoof);
  p.line('silver',loop(retail),firstRoof-.073,.147);
  for(let i=0;i<retail.length;i++)retailFront(p,i);
  upper(p);
  passage(p,firstRoof);
  bridge(p);
  roofGarden(p,plants,secondRoof);
  forecourt(p,plants);
  plants.flush();
}
