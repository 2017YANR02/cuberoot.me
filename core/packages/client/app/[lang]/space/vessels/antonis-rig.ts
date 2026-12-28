import { scanner } from './instruments';
import { ball, box, rod } from './kit';
import { bar, deck, rail, roof, sides, tier, wing, type Fittings } from './antonis-fittings';
import { sternAccess } from './antonis-access';
import { vesselSpecs } from './specs';

function mainmast(f:Fittings) {
  const { kit,white,iron,black,clear,grey } = f;
  const p = kit.part('antonis-mainmast','navigation','主桅与雷达天线','Mainmast and radar scanners',[0,22,1]);
  const z = 77.35, top = vesselSpecs.antonis.airDraft, platform = roof+7.95;
  rod(p,white,[0,roof,z],[0,platform,z],.44,8,.27);
  rod(p,black,[0,platform,z],[0,top,z],.225,7,.048);
  box(p,iron,[0,platform,z],[5.38,.18,2.6]);
  scanner(kit,p,[0,platform+1.66,z-2.13],[3.44,.28,.28],white);
  box(p,iron,[0,platform,z-1.74],[.82,.18,1.32]);
  rod(p,white,[0,platform,z-2.13],[0,platform+1.55,z-2.13],.23);
  box(p,clear,[0,top-2.7,z-.18],[.24,.31,.18]);
  for (const s of sides) {
    bar(p,white,[s*2.67,roof,79.3],[s*.24,platform,z],.22);
    bar(p,white,[0,platform-2,z],[s*2.58,platform,z],.157);
  }
  if (!kit.detail) return;
  for (const s of sides) {
    rail(p,iron,[-2.58,platform,z+s*1.25],[2.58,platform,z+s*1.25]);
    rail(p,iron,[s*2.58,platform,z-1.24],[s*2.58,platform,z+1.24]);
    rail(p,white,[s*5.4,roof,73.06],[s*5.4,roof,80.27]);
    bar(p,iron,[s*5.21,roof,73.61],[0,platform-1.15,z],.028);
    bar(p,iron,[s*9.71,wing,84.7],[0,platform+.27,z],.024);
    rod(p,white,[s*2.29,platform,z],[s*2.29,platform+1.58,z],.089);
    ball(p,white,[s*2.29,platform+1.81,z],[.29,.46,.29],8);
    for (const [v,w] of [[.6,3],[3.65,2.22],[6.16,1.06]]) {
      bar(p,black,[0,platform+v,z],[s*w,platform+v,z],.083);
      bar(p,black,[0,platform+v-.95,z],[s*w*.85,platform+v,z],.042);
      bar(p,black,[s*w,platform+v,z],[s*w,platform+v+.76,z],.061);
    }
    bar(p,grey,[s*.23,roof,z-.54],[s*.23,platform,z-.54],.055);
    rod(p,white,[s*2.82,roof,74.4],[s*2.82,roof+.79,74.4],.095);
    rod(p,white,[s*2.82,roof+.75,74.68],[s*2.82,roof+.75,73.8],.08,10,.246);
    rod(p,black,[s*2.82,roof+.75,73.802],[s*2.82,roof+.75,73.774],.207);
    // Pair of tapered lattice aerial supports abaft the bridge.
    const x = s*7.95;
    for (const a of sides) {
      for (const b of sides) bar(p,grey,[x+.52*a,wing,82.7+.49*b],[x+.1*a,wing+8,82.7+.1*b],.069);
      bar(p,iron,[x,wing+7.87,82.7],[x+a*1.29,wing+7.87,82.7],.09);
    }
    bar(p,iron,[x,wing+8,82.7],[x,wing+9.27,82.7],.047);
    for (let i=1;i<=9;i++) box(p,grey,[x,wing+i*.83,82.7],[1.08-i*.088,.054,.99-i*.08]);
  }
  rail(p,white,[-5.38,roof,73.02],[5.38,roof,73.02]);
  rail(p,white,[-5.38,roof,80.25],[5.38,roof,80.25]);
  for (let i=1;i<24;i++) box(p,grey,[0,roof+i*.33,z-.54],[.5,.045,.053]);
  box(p,iron,[0,platform+3.12,z-.82],[.99,.16,2.29]);
  rod(p,white,[0,platform+3.12,z-1.64],[0,platform+3.66,z-1.64],.15);
  scanner(kit,p,[0,platform+3.74,z-1.64],[2.32,.18,.25],white,.32);
  bar(p,iron,[0,top-2.7,z],[0,top-2.7,z-.24],.097);
}

function foremast(f:Fittings) {
  const { kit,white,iron,grey,black,clear } = f;
  const p = kit.part('antonis-foremast','equipment','前桅与桅灯','Foremast and masthead light',[0,8,-8]);
  const z = -98.4, platform = deck+9.45;
  box(p,white,[0,deck+1.38,z+.88],[3.6,2.76,2.3]);
  rod(p,white,[0,deck,z-.4],[0,platform+2.91,z-.4],.81,9,.38);
  box(p,white,[0,platform,z-.4],[3.12,.16,2.58]);
  rod(p,iron,[0,platform+2.9,z-.4],[0,platform+5.02,z-.4],.11,6,.056);
  box(p,clear,[0,platform+3.7,z-.64],[.28,.32,.32]);
  if (!kit.detail) return;
  box(p,grey,[0,deck+2.82,z+.88],[3.76,.12,2.43]);
  box(p,grey,[0,deck+1.04,z+2.07],[.94,2.02,.08]);
  box(p,black,[0,deck+1.46,z+2.13],[.49,.51,.04]);
  box(p,iron,[0,platform+3.42,z-.4],[2.33,.105,.19]);
  for (const s of sides) {
    bar(p,iron,[s*5.1,deck,-106.6],[0,platform-.5,z-.4],.04);
    bar(p,white,[s*1.41,platform,z-.4],[0,platform-1.93,z-.4],.133);
    rail(p,grey,[s*1.5,platform,z-1.59],[s*1.5,platform,z+.8]);
    rail(p,grey,[-1.5,platform,z-.4+s*1.19],[1.5,platform,z-.4+s*1.19]);
    box(p,iron,[s*1.22,platform+.37,z-.4],[.53,.52,.61],[.26,0,0]);
    box(p,white,[s*1.22,platform+.46,z-.73],[.43,.37,.085],[.26,0,0]);
    bar(p,grey,[s*.24,deck+2.82,z+.42],[s*.24,platform,z+.42],.051);
  }
  for (let i=1;i<20;i++) box(p,grey,[0,deck+2.82+i*.33,z+.42],[.52,.035,.052]);
}

function casing(f:Fittings) {
  const { kit,white,black,rim,grey,iron,deckPaint } = f;
  const p = kit.part('antonis-stack','decks','机舱棚与排烟筒','Engine casing and funnel',[0,7,19]);
  const z = 90.55, base = deck+2*tier, top = roof+5.95;
  box(p,white,[0,deck+tier,91.5],[13.06,tier*2,12.49]);
  box(p,deckPaint,[0,base,91.5],[13.2,.137,12.68]);
  box(p,white,[0,(top+base)/2-.59,z],[4.36,top-base-1.18,5.39]);
  box(p,rim,[0,top-1.03,z],[4.43,.32,5.43]);
  box(p,black,[0,top-.43,z],[4.51,.86,5.56]);
  rod(p,black,[0,top,z+.86],[0,top+1.19,z+.86],.82,10);
  if (!kit.detail) return;
  for (const s of sides) {
    rail(p,white,[6.48*s,base,85.53],[6.48*s,base,97.71]);
    for (const x of [1.24,.54]) {
      rod(p,iron,[s*x,top,z-1.26],[s*x,top+.94,z-1.26],.284);
      rod(p,black,[s*x,top+.94,z-1.26],[s*x,top+.97,z-1.26],.225);
    }
    rod(p,grey,[s*2.37,base,z-1.89],[s*2.37,top+.34,z-1.89],.19);
    for (const a of [base+1.42,base+4.53,base+7.64,base+10.75]) {
      box(p,iron,[s*2.27,a,z-1.89],[.66,.105,.54]);
    }
    for (const end of [88.18,93.92]) {
      box(p,black,[s*6.55,base-1.14,end],[.088,1.67,3.53]);
      for (let i=0;i<8;i++) box(p,grey,[s*6.63,base-.41-i*.205,end],[.25,.085,3.6],[0,0,-s*.36]);
    }
    box(p,grey,[s*4.95,base+1.24,87.28],[1.8,2.43,1.79]);
    box(p,white,[s*4.95,base+2.48,87.28],[2.14,.21,2.14]);
    for (let i=0;i<4;i++) box(p,black,[s*4.95,base+2.2-i*.24,88.2],[1.56,.105,.074]);
    bar(p,iron,[s*.28,base,z+2.89],[s*.28,top,z+2.89],.061);
  }
  for (let i=1;i<44;i++) box(p,grey,[0,base+i*.33,z+2.89],[.6,.046,.051]);
  sternAccess(p,f);
  for (const [a,b] of [[-6.47,-2.42],[-1.64,1.64],[2.42,6.47]]) rail(p,white,[a,base,97.7],[b,base,97.7]);
  box(p,grey,[0,base+.21,95.53],[3.75,.31,2.23]);
  for (const x of [-1.32,-.44,.44,1.32]) box(p,iron,[x,base+.41,95.53],[.77,.14,1.92]);
}

export function buildRig(f:Fittings) {
  mainmast(f);
  foremast(f);
  casing(f);
}
