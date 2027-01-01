import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { reception, type Reception } from './space-shanghai-banks31-jiangnan-jumen-kit';
import { eastColumns, eastHall, eastKey, eastRear, entrancePiers, lantern, plantRoom,
  southColumns } from './space-shanghai-banks31-jiangnan-jumen-plan';
import { curvedSign, signs } from './space-shanghai-banks31-jiangnan-kit';

// The eastern side faces the row of visitor parking spaces. A projecting
// glazed lift divides the tall curtains from the narrower upper ribbons.
// https://www.alayizhan.cn/alayidian/index_files/ABUIABACGAAg5qu9kAYo_PW9qgYw3QI4xgE.jpg.webp
function facade(k:Reception) {
  const {ivory,caps,reveal,light,gold,glass,box,foundation,paint}=k;
  const silk=paint('Folded curtains',0xc0cfce,.178,.544,.231);
  const p=eastHall;
  function panes(f:Face,x:number,w:number,y:number,h:number,n:number,veils=false) {
    sheet(glass,f,y,y+h,x-w/2,x+w/2,.121);
    for(const s of signs)box(caps,x,y+h*(1+s)/2,.144,w+.163,.142,.176,f);
    for(let j=0;j<=n;j++) {
      const a=x+w*(j/n-.5);
      box(caps,a,y+h/2,.147,.096,h,.117,f);
      if(j===n||!veils)continue;
      const span=w/n,top=h+y;
      for(const s of signs) {
        const x0=a+span*(s+1)/2,x1=x0-s*span*.314;
        const t=(u:number,v:number,d:number)=>f(u,v,d);
        const middle=t(x0-s*span*.144,top-.443*h,.252);
        const foot=t(x0-s*span*.037,y+.088,.219);
        if(s>0)silk.triangle(t(x0,top,.17),middle,foot);
        else silk.triangle(t(x0,top,.17),foot,middle);
        if(s>0)silk.triangle(t(x0,top,.17),t(x1,top,.192),middle);
        else silk.triangle(t(x0,top,.17),middle,t(x1,top,.192));
      }
    }
  }
  const corner=localFace(p.r,0,-Math.PI/2);
  panes(corner,69.873,25.949,7.44,5.016,7,true);
  panes(corner,71.715,29.269,15.37,3.182,11);
  panes(corner,98.563,11.013,7.273,4.883,4,true);
  panes(corner,98.695,10.756,15.373,3.177,5);
  panes(corner,111.725,12.413,7.211,4.384,6);
  for(let j=0;j<14;j++) {
    const u=119.484-(j+.5)*4.479;
    if(Math.abs(u-89.301)<2.23)continue;
    if(j===5||j===8)k.door(corner,u,0,3.628,4.535);
    else panes(corner,u,4.048,.316,4.773,3);
  }
  const front=localFace(0,p.s,0);
  for(let i=0;i<8;i++) {
    const x=southColumns[i].x+3.663;
    if(i===3||i===6)k.door(front,x,.04,5.711,4.437);
    else panes(front,x,6.835,.317,4.691,4);
    panes(front,x,6.834,7.433,5.008,2,true);
    panes(front,x,6.842,15.373,3.192,4);
    for(const s of signs) {
      box(ivory,x+s*3.564,12.464,.11,.157,12.879,.293,front);
      box(gold,x+s*3.564,13.334,.199,.085,.494,.186,front);
    }
  }
  // Short bronze bands follow the two continuous awnings around the
  // corner. Keep a clear walk between the shopfronts and their piers.
  for(const [f,x,w] of [[front,p.x+1.162,p.w+3.294],[corner,87.122,67.963]] as const) {
    box(reveal,x,5.524,1.421,w,.433,3.263,f);
    box(gold,x,5.537,3.068,w,.529,.134,f);
    box(light,x,5.302,2.926,w-.066,.091,.173,f);
    box(ivory,x,5.884,1.418,w,.18,3.359,f);
    box(caps,x,6.017,2.871,w-.041,.118,.146,f);
  }
  for(const {x,z,w,d,h} of [...eastColumns,...southColumns,...entrancePiers]) {
    foundation(ivory,x,h,z,w,d);
    box(caps,x,.321,z,w+.074,.829,d+.071);
    box(gold,x,h-.537,z,w+.051,.169,d+.052);
    box(light,x,h-.432,z,w+.066,.04,d+.058);
  }
  for(const f of [front,corner]) {
    const u=f===front?p.r-1.419:54.664+1.297;
    box(ivory,u,10.219,.219,2.519,20.611,.689,f);
    for(const y of [5.642,20.274])box(caps,u,y,.363,2.764,.386,.702,f);
    box(gold,u,10.671,.593,.431,4.868,.122,f);
    box(light,u,10.676,.681,.171,4.466,.082,f);
  }
}

function doorTower(k:Reception,font:Font) {
  const {ivory,caps,dark,gold,light,glass,box,plinth}=k;
  const t=lantern;
  plinth(glass,t);
  const n=12;
  for(let i=0;i<=n;i++) {
    const y=5.714+(t.h-5.788)*i/n;
    box(i%2?caps:ivory,t.x,y,t.z,t.w+.198,i%2?.078:.146,t.d+.201);
    if(i%4===2)box(light,t.r+.081,y+.116,t.z,.05,.072,t.d);
  }
  for(const s of signs) {
    for(const a of [-.462,0,.462])box(caps,t.x+a*t.w,t.h/2,t.z+s*t.d/2,.127,t.h,.141);
    box(ivory,t.r,t.h/2,t.z+s*t.d*.493,.141,t.h,.157);
    const x=t.x+s*.786;
    caps.strut([x,t.h,t.z],[x,t.h+3.237,t.z],.085,6);
    dark.strut([x,t.h-.12,t.z],[x,t.h+.309,t.z],.152,6);
  }
  box(ivory,t.x,t.h+.093,t.z,t.w+.36,.182,t.d+.336);
  const [a,b]=entrancePiers,c=(a.z+b.z)/2,span=b.z-a.z;
  box(ivory,t.r,5.917,c,6.927,.412,span+1.354);
  box(dark,t.r+3.456,5.991,c,.253,.841,span+1.428);
  box(gold,t.r+3.589,5.959,c,.101,.781,span+1.451);
  box(light,t.r+3.566,5.527,c,.143,.099,span+1.084);
  for(let i=0;i<7;i++)box(light,t.r+.483,5.676,c+(i-3)*1.871,4.837,.054,.076);
  const f=localFace(t.r+3.654,c,-Math.PI/2);
  curvedSign(dark,f,font,'EIFFEL',0,5.958,4.407,.522,.111);
  // Crest on the blank panel beside the glazed bays.
  const wall=localFace(eastHall.r+.072,-84.414,-Math.PI/2);
  for(const s of signs) {
    const p=(x:number,y:number)=>wall(s*x,y,.122);
    const scroll=[p(0,10.124),p(1.021,11.028),p(1.04,11.457),p(.843,11.765),p(.344,11.764),p(0,11.407)];
    gold.chain(scroll,.146,6);
    gold.chain([p(0,10.039),p(1.146,10.167),p(1.532,10.607)],.106,6);
  }
}

function back(k:Reception) {
  const {plinth,box,belt,ivory,stone,caps,glass,light,roof,reveal,dark}=k;
  const a=eastHall,b=eastRear,c=plantRoom;
  for(const p of [a,b,c]) {
    plinth(p===c?reveal:ivory,p);
    belt(caps,p,p.h-.362,.177,.259);
    belt(roof,p,p.h+.067,.164,.061);
    for(const s of signs) {
      box(caps,p.x,p.h+.477,p.z+s*(p.d/2-.088),p.w,.86,.131);
      box(caps,p.x+s*(p.w/2-.048),p.h+.437,p.z,.124,.73,p.d-.331);
    }
    const f=localFace(p.x,p.n,Math.PI);
    const n=Math.floor((p.w-1.512)/4.899);
    for(let j=0;j<n;j++) {
      const w=(p.w-1.512)/n,x=(j-(n-1)/2)*w;
      if(j===1)k.door(f,x,.016,w*.773,4.313);
      else box(dark,x,2.335,.081,w*.814,4.749,.183,f);
      if(p===c)continue;
      sheet(glass,f,6.106,p.h-2.119,x-.453*w,x+.453*w,.027);
      for(let i=-1;i<=1;i++)box(caps,x+w*i*.226,p.h/2+1.956,.098,.092,p.h-8.341,.154,f);
      box(caps,x,10.582,.103,w-.226,.136,.148,f);
      box(light,x,5.182,.113,w-.655,.068,.113,f);
    }
  }
  // Four fan housings and the external cooler bank occupy the roof
  // notch. The adjoining black roof carries lighter parallel strips.
  for(let i=0;i<4;i++) {
    const z=c.n+2.343+4.139*i;
    box(caps,c.x,13.356,z,11.467,13.129,3.881);
    box(stone,c.x,19.996,z,11.808,.433,4.071);
    for(const s of signs) {
      const x=c.x+s*2.717;
      k.post(caps,x,z,20.107,20.437,1.811,1.81,12);
      k.post(dark,x,z,20.422,20.527,1.61,1.607,12);
      for(const j of [-2,-1,0,1,2])box(caps,x+.532*j,20.591,z,.091,.085,j*j===4?2.367:2.948);
    }
  }
  for(const [x,z,w,d,h] of [[18.573,-111.013,16.939,16.614,b.h],[-3.911,-111.086,5.731,16.26,b.h],
    [17.994,-62.25,14.948,13.342,a.h],[-3.857,-62.569,5.969,13.819,a.h],
    [-7.556,-81.192,19.474,8.345,a.h]]) {
    box(stone,x,h+.293,z,w,.31,d);
    box(ivory,x,h+.487,z,w-.317,.135,d-.387);
    for(let i=0;i<8;i++)box(caps,x+.121,h+.569,z+(i-3.5)*d/8,.941*w,.057,.062);
  }
  box(reveal,15.372,a.h+.671,-78.396,21.033,1.217,9.673);
  for(let i=0;i<12;i++) {
    const x=6.534+1.616*i;
    box(caps,x,a.h+1.794,-78.725,1.473,1.093,7.511);
    box(dark,x,a.h+2.367,-78.785,.907,.102,7.226);
  }
}

export const jumenEast:ShanghaiSite={
  key:eastKey,ways:[],requires:[441870728,985832361],
  build(lots,material,font) {
    const k=reception('Jumen River Rooms',eastHall,lots,material);
    back(k);
    facade(k);
    doorTower(k,font);
    return k.build();
  },
};
