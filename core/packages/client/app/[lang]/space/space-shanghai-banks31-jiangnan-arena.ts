import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { arenaCut, arenaDepth, arenaEave, arenaFootprint, arenaFront, arenaKey, arenaOrigin, arenaStep } from './space-shanghai-banks31-jiangnan-arena-plan';
import { arenaKit, arenaScreen, doors, type ArenaKit } from './space-shanghai-banks31-jiangnan-arena-kit';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

// Two large screens and a dark ribbed skin. The eastern screen has a
// full-height entrance and a shallow folded-metal canopy below it.
// https://j.021east.com/p/1739452102041416
// https://obj.shine.cn/files/2025/02/14/d3639cf5-4467-470f-9bdc-6e59b28e6af5_0.jpg
function entrance(k:ArenaKit,f:Face,main:boolean) {
  const {box,ribs,iron,glass,light,trim}=k;
  const count=main?6:3,pitch=2.619,w=count*pitch;
  sheet(glass,f,.151,3.117,-w/2,w/2,.161);
  doors(k,f,count,pitch);
  for(let j=0;j<count;j++) {
    const x=pitch*(j-(count-1)/2);
    sheet(glass,f,3.184,4.617,x-pitch/2+.025,x+pitch/2-.025,.176);
    box(iron,x-pitch/2,3.867,.183,.071,1.519,.159,f);
  }
  box(iron,0,4.782,1.484,w+2.931,.243,3.176,f);
  box(ribs,0,4.869,3.076,w+3.048,.19,.159,f);
  box(trim,0,4.69,3.041,w+2.954,.116,.169,f);
  for(let j=0;j<=count;j++) {
    const u=j*pitch-w/2;
    box(trim,u,4.516,1.61,.134,.292,2.926,f);
    box(light,u,4.359,1.936,.098,.047,.883,f);
  }
  for(const s of signs) {
    const u=s*(w/2+.175);
    box(iron,u,2.319,.242,.266,4.657,.331,f);
    box(trim,u,2.328,.419,.245,4.624,.061,f);
    box(ribs,u,4.938,1.593,.096,.119,3.068,f);
    ribs.strut(f(u,4.979,2.785),f(u,6.617,.07),.051,6);
    for(const d of [.438,1.367,2.365])
      box(light,u,4.606,d,.198,.091,.185,f);
  }
}

function frontages(k:ArenaKit,f:Face,span:number,side:number,font:Font) {
  const {box,iron,trim,face,glass,ribs,white}=k;
  const main=side===0,screen=main||side===1,service=side===2;
  const pitch=span/46,h=arenaEave;
  const split=main?7:side===1?4:0;
  // Keep the exposed returns at the two sides of each blade. A slightly
  // darker outer edge preserves the narrow shadow in direct sunlight.
  for(let i=0;i<=46;i++) {
    const j=i-23,u=j*pitch,abs=Math.abs(j);
    const lip=i===0||i===46;
    const lo=abs<split?4.914:.256;
    const width=lip ? .239 : .139;
    if(!service||i%2===0) {
      box(trim,u,(h+lo)/2,.134,width,h-lo,.286,f);
      box(ribs,u,(h+lo)/2,.314,width-.013,h-lo+.076,.118,f);
      box(iron,u+.059,(h+lo)/2,.372,.027,h-lo-.039,.019,f);
    }
    if(i%2===1) {
      box(iron,u,h+.073,.103,.143,.214,.167,f);
      box(white,u,h+.234,.151,.153,.13,.176,f);
    }
    if(i===46)continue;
    const a=u+.071,b=u+pitch-.075;
    const pane=Math.abs(j+.5);
    if(!service && (pane===12.5 || pane===13.5 || pane===14.5)) {
      const low=main?7.19:10.031;
      sheet(glass,f,low,low+2.578,a,b,.081);
      box(iron,(a+b)/2,low+1.39,.139,pitch,.097,.143,f);
      for (const y of [low,low+2.591])box(trim,(a+b)/2,y,.14,pitch,.105,.264,f);
    }
    if(main&&pane>=7) {
      sheet(glass,f,.281,3.711,a,b,.071);
      box(trim,(a+b)/2,3.731,.147,pitch,.082,.214,f);
    }
  }
  box(iron,0,.177,.071,span+.127,.36,.174,f);
  box(trim,0,h-.036,.053,span+.457,.203,.331,f);
  if(main||side===1)entrance(k,f,main);
  if(screen)arenaScreen(k,f,font,main);
  if(!main)for(const s of signs) {
    const u=17.431*s;
    box(iron,u,1.716,.384,3.678,3.502,.219,f);
    for(const t of signs) {
      box(face,u+t*.862,1.736,.487,1.683,3.376,.108,f);
      box(trim,u+t*.148,1.437,.604,.088,.541,.127,f);
      box(iron,u+t*.879,2.557,.573,1.293,.619,.096,f);
      sheet(glass,f,2.328,2.799,u+t*.879-.592,u+t*.879+.592,.643);
    }
    box(iron,u,3.719,.676,4.376,.272,1.458,f);
    box(trim,u,3.824,1.415,4.372,.159,.113,f);
    box(k.light,u,3.561,1.169,2.531,.064,.067,f);
  }
}

// The small return in the north-west corner keeps the soffit clear
// of the paired row of tents on the curved elevated walk.
function roof(k:ArenaKit) {
  const h=arenaEave;
  const {g,box,paving,trim,ribs,white,iron,paint}=k;
  const vents=paint('Air grilles',0x596167,.489,.517,.074,'louvre');
  const cap=paint('Standing seam roof',0xc3c4bd,.247,.653,.118,'terrace');
  const points=arenaFootprint;
  g.extrude({points},h-.457,.317,cap.material);
  for(let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length];
    const f=front(a,b),w=length(a,b);
    box(trim,0,h-.059,-.143,w,.276,.279,f);
    box(ribs,0,h+.081,-.168,w+.062,.047,.433,f);
  }
  for(let i=1;i<24;i++) {
    const z=i*arenaDepth/24, a=z>arenaCut ? arenaStep : 0;
    box(white,(a+arenaFront)/2,h-.125,z,arenaFront-a-.362,.051,.065);
  }
  for(const x of [7.541,arenaFront-6.334]) {
    for(const z of [6.216,arenaDepth-7.032]) {
      box(paving,x,h-.055,z,2.818,.246,2.94);
      box(trim,x,h+.427,z,2.434,.851,2.375);
      for(const a of signs) {
        box(vents,x,h+.414,z+a*1.188,2.203,.617,.057);
        box(vents,x+a*1.214,h+.414,z,.051,.616,2.187);
      }
      k.post(iron,x,z,h+.839,h+.977,.937,.937,12);
      for(let i=-5;i<=5;i++)
        box(ribs,x+i*.176,h+.984,z,.047,.026,2*Math.sqrt(.937**2-(i*.176)**2));
    }
  }
}

export const dockArena:ShanghaiSite={
  key:arenaKey,ways:[],requires:[307448822,441878356],
  build(lots,material,font) {
    const k=arenaKit(yard('Shanghai KPL Arena',arenaOrigin,lots,material));
    const {g,face,build}=k;
    const points=arenaFootprint;
    g.extrude({points},footing,arenaEave-.437-footing,face.material);
    for(let j=0;j<points.length;j++) {
      const p=points[j],q=points[(j+1)%points.length];
      if(length(p,q)<18) continue;
      frontages(k,front(p,q),length(p,q),j,font);
    }
    roof(k);
    return build();
  },
};
