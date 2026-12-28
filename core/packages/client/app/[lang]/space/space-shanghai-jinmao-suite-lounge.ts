import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth, mould, pillow } from './space-shanghai-jinmao-suite-detail';
import type { Vec3 } from './space-state';

// The lounge and desk share the river wall with the bedroom, as in
// https://www.uniqhotels.com/grand-hyatt-shanghai/ (Grand Suite Riverview).
function sofa(k: Studio) {
  const { m, place, box } = k;
  place(.577,0,2.728,-pi/2,()=>{
    // A continuous upholstered shell wraps the two low arms around a higher
    // back. Radius and height ease over the shoulder instead of meeting square.
    const shell = (t: number, v: number): Vec3 => {
      const a = (2*t-1) * pi / 2;
      const x = Math.sin(a), z = Math.cos(a);
      const corner = Math.sin(pi*v);
      const top = .626+.186*Math.min(1,z*2.65);
      return [Math.sign(x)*Math.pow(Math.abs(x),.581)*(1.053+.008*corner-.044*Math.pow(v,7)),
        .142+(top-.142)*v,.256-.667*Math.pow(Math.max(0,z),.51)-.024*corner+.008*v];
    };
    cloth(k,m.grey,36,6,(u,v)=>shell(u,v));
    box(m.grey,0,.501,-.313,2.049,.571,.209,.082);
    box(m.wenge,0,.087,.01,1.977,.081,.703,.02);
    box(m.grey,0,.216,.006,2.112,.198,.814,.061);
    for (const s of both) {
      box(m.grey,s*.986,.423,.024,.174,.416,.812,.072,.053);
      box(m.grey,s*.457,.374,.079,.924,.181,.68,.085);
      box(m.grey,s*.455,.646,-.176,.896,.487,.194,.091,-.211);
      pillow(k,s<0?m.ochre:m.inkWash,[s*.623,.636,.003],.467,.398,.188,-.227,s*.15,true);
      for(const i of both) mould(k,m.bronze,s*.882,.046,i*.27,.064,.092,.066);
    }
  });
  // The broad framed silk panel echoes the long horizon.
  mould(k,m.wenge,.133,1.864,2.763,.069,.583,1.708);
  mould(k,m.gold,.171,1.864,2.763,.009,.544,1.669);
  mould(k,m.silk,.18,1.864,2.763,.011,.531,1.651);
  mould(k,m.inkWash,.188,1.864,2.763,.009,.417,1.516);
  for(const z of [1.995,3.532])mould(k,m.bronze,.142,2.247,z,.089,.017,.019);
  mould(k,m.bronze,.19,2.235,2.763,.033,.051,1.574);
  mould(k,m.glow,.197,2.203,2.763,.016,.013,1.49);
}

function tableLamp(k: Studio) {
  const { m, disc, turn, ring } = k;
  k.place(.521,0,1.251,0,()=>{
    mould(k,m.wenge,0,.045,0,.483,.09,.481);
    k.box(m.walnut,0,.253,0,.533,.409,.526,.013);
    mould(k,m.maple,0,.469,0,.548,.031,.54);
    disc(m.bronze,0,.496,0,.12,.022);
    const profile: [number,number][] = [[.077,0],[.083,.019]];
    for(let i=1;i<15;i++)profile.push([.083+.028*Math.sin(.17*i)+.006*(i%2),.019+i*.015]);
    profile.push([.061,.247],[.038,.255],[.036,.297]);
    turn(m.ochre,0,.501,0,profile,1,18);
    disc(m.gold,0,.777,0,.033,.095);
    turn(m.glow,0,.799,0,[[.214,0],[.201,.257],[.197,.257],[.21,0]],1,28);
    for (const y of [.801,1.056]) ring(m.gold,0,y,0,y<1?.214:.201,.003,undefined,false,24);
  });
}

function swivelBase(k: Studio, count: number, castors: boolean) {
  const { m, rod, place, disc } = k;
  disc(m.silver,0,.221,0,.039,.298);
  disc(m.smoke,0,.187,0,.046,.113);
  disc(m.bronze,0,.351,0,.107,.032);
  const y = castors ? .095 : .036;
  for(let j=0;j<count;j++)place(0,0,0,2*pi*j/count,()=>{
    rod(m.silver,[0,.112,0],[.302,y,0],.034,.044,false);
    if (castors) {
      rod(m.smoke,[.292,.093,0],[.292,.045,0],.027);
      k.ball(m.piano,.298,.037,0,.039,.037,.037,7);
    } else mould(k,m.smoke,.292,.012,0,.043,.024,.037);
  });
}

function shellChair(k: Studio) {
  const { m, place } = k;
  // Suspended curved leather shell on a four-star base. Two skins meet
  // around a thin welt, and a separate padded roll supports the shoulders.
  place(1.632,0,.868,-.487,()=>{
    swivelBase(k,4,false);
    const seat = (u: number,v: number, thickness: number): Vec3 => {
      const s = 2*u-1;
      const t = Math.max(0,(v-.48)/.52);
      const width = .346 - .111 * t + .009 * Math.sin(2*pi*v);
      const y = .407+.04*Math.cos(v*pi*1.64)+.583*Math.pow(t,1.57)+s*s*(.092-.115*t);
      const z = .326-.653*Math.min(1,v/.595)-.11*t*t+.096*s*s*t;
      return [s*width,y+thickness*(1-t),z+thickness*t];
    };
    cloth(k,m.linen,14,18,(u,v)=>seat(1-u,v,0));
    cloth(k,m.wenge,14,18,(u,v)=>seat(u,v,-.033));
    for(const s of both){
      k.strip(m.gold,19,(u,hi)=>seat(s>0?1:0,s>0?u:1-u,hi?0:-.033));
      k.strip(m.linen,14,(u,hi)=>seat(s>0?1-u:u,s>0?1:0,hi?0:-.033));
    }
    k.box(m.linen,0,.929,-.331,.457,.233,.143,.063,-.189);
  });
}

function screen(k: Studio) {
  const { m, box, disc } = k;
  k.place(2.853,0,.736,.492,()=>{
    disc(m.piano,0,.024,0,.337,.044,.27,1,24);
    disc(m.silver,0,.046,0,.314,.008,.252,1,24);
    disc(m.smoke,0,.061,0,.192,.026,.171);
    mould(k,m.piano,0,.33,0,.279,.556,.127);
    mould(k,m.smoke,0,.643,-.022,.187,.069,.037);
    for(let j=-3;j<=3;j++)mould(k,m.smoke,j*.034,.343,.067,.013,.51,.009);
    mould(k,m.piano,0,.605,.029,.564,.029,.225);
    // The catalogue specifies a 40-inch display. Size the active area
    // separately from the metal bezel and the pedestal.
    const w = 40*.0254*16/Math.hypot(16,9), h = w*9/16;
    box(m.piano,0,.936,0,w+.051,h+.053,.067,.015);
    mould(k,m.silver,0,.939,.034,w+.014,h+.014,.005);
    box(m.smoke,0,.939,.04,w,h,.009);
    k.pane(0,.939,.047,w-.003,h-.002);
    mould(k,m.silver,0,.671,.039,.072,.008,.009);
    mould(k,m.ochre,.418,.671,.037,.012,.005,.008);
  });
}

function apples(k: Studio) {
  const { m, box, ball, rod } = k;
  k.place(1.644,0,2.689,0,()=>{
    // The low waterfall top has two broad returns down to the carpet.
    box(m.maple,0,.324,0,.584,.045,1.141,.014);
    for(const s of both) {
      box(m.maple,0,.155,.546*s,.582,.313,.048,.011);
      mould(k,m.wenge,0,.006,.546*s,.558,.012,.041);
    }
    k.turn(m.glass,0,.349,.045,[[.021,0],[.078,.005],[.126,.041],[.131,.056],
      [.124,.057],[.118,.046],[.076,.011],[.021,.009]],1,18);
    for(const [x,z] of [[-.043,.009],[.041,.022],[-.006,.087]]){
      ball(m.olive,x,.395,z,.041,.039,.041,10);
      rod(m.wenge,[x,.427,z],[x+.004,.44,z],.004);
      ball(m.leaf,x+.014,.436,z,.012,.005,.006,5);
    }
    k.place(-.082,.348,-.189,-.326,()=>{
      box(m.satin,0,.04,0,.12,.081,.003,0,-.231);
      box(m.silk,0,.04,-.019,.12,.081,.003,0,.231);
      mould(k,m.gold,0,.043,.002,.028,.017,.004);
    });
    k.place(-.148,.348,.283,.08,()=>{
      mould(k,m.inkWash,0,.014,0,.193,.027,.239);
      mould(k,m.silk,0,.032,0,.186,.012,.231);
      mould(k,m.walnut,0,.042,0,.193,.009,.239);
      mould(k,m.gold,0,.048,0,.103,.003,.015);
    });
    k.place(.171,.347,.318,-.153,()=>{
      box(m.piano,0,.011,0,.047,.022,.179,.008);
      mould(k,m.smoke,0,.023,0,.043,.005,.163);
      for(const s of both)for(let j=0;j<5;j++)mould(k,m.silver,.011*s,.026,-.056+.017*j,.013,.003,.009);
      k.disc(m.bronze,0,.027,.048,.017,.004);
      k.disc(m.silver,0,.03,.048,.011,.003);
    });
  });
}

function officeChair(k: Studio) {
  const { m, box, tube, place } = k;
  place(2.602,0,5.174,-pi+.217,()=>{
    swivelBase(k,5,true);
    box(m.linen,0,.415,0,.508,.088,.485,.037);
    box(m.linen,0,.659,-.223,.491,.45,.058,.023,-.16);
    for(let i=0;i<6;i++)box(m.linen,0,.52+i*.063,-.167-i*.01,.468,.068,.051,.022,-.16);
    for (const s of both) {
      tube(m.silver,[[.249*s,.414,.13],[.278*s,.552,.152],[.276*s,.599,.085],[.275*s,.611,-.109],
        [.25*s,.607,-.221],[.25*s,.55,-.221]],.012,12);
      tube(m.silver,[[.234*s,.437,-.101],[.249*s,.463,-.199],[.249*s,.561,-.244],
        [.249*s,.865,-.282]],.012,8);
    }
  });
}

function writingDesk(k: Studio) {
  const { m, box, tube, disc } = k;
  // Green exposed edge, a glass surface on a padded pedestal and a single
  // metal return into the wood wall. The nearer corner stays clear of entry.
  const x = 2.57, z = 4.528;
  box(m.glass,x,.738,z,1.458,.032,.674,.013);
  for (const s of both) {
    mould(k,m.leaf,x,.734,z+.336*s,1.415,.013,.004);
    mould(k,m.leaf,x+.729*s,.734,z,.004,.013,.626);
  }
  disc(m.bronze,2.028,.061,z,.096,.122,.173);
  disc(m.linen,2.028,.415,z,.095,.591,.172);
  disc(m.gold,2.028,.711,z,.099,.023,.175);
  box(m.maple,3.173,.526,z,.264,.398,.536,.018);
  mould(k,m.bronze,3.173,.192,z,.163,.384,.262);
  mould(k,m.linen,x,.76,z,.827,.009,.574);
  mould(k,m.gold,2.971,.785,z,.012,.034,.554);
  mould(k,m.inkWash,2.468,.771,z,.221,.013,.297);
  mould(k,m.satin,2.468,.779,z,.211,.005,.282);
  k.rod(m.bronze,[2.616,.789,z-.102],[2.654,.789,z+.051],.011);
  k.rod(m.gold,[2.654,.789,z+.051],[2.661,.789,z+.079],.009);
  disc(m.silver,3.096,.779,z-.141,.093,.043,.066);
  tube(m.silver,[[3.096,.8,z-.141],[3.124,1.063,z-.141],[3.058,1.23,z-.141],
    [2.896,1.311,z-.114]],.008,12);
  box(m.silver,2.867,1.302,z-.112,.117,.043,.064,.017,.062,.091);
  mould(k,m.glow,2.867,1.28,z-.112,.095,.008,.046);
  for (let i=0;i<2;i++) {
    mould(k,m.gold,3.221,.802+i*.061,z+.105,.144,.017,.298);
    mould(k,m.bronze,3.281,.826+i*.061,z+.105,.021,.041,.294);
    mould(k,m.silk,3.216,.818+i*.061,z+.099,.094,.015,.257);
  }
  for (const h of [1.312,1.492]) {
    mould(k,m.satin,3.314,h,4.226,.027,.131,.133);
    mould(k,m.smoke,3.293,h+.019,4.226,.016,.067,.106);
    for(const v of both)mould(k,m.gold,3.293,h-.039,4.226+.029*v,.016,.018,.032);
  }
  mould(k,m.bronze,3.319,.947,4.304,.022,.092,.213);
  for (const z of [4.249,4.303,4.357]) {
    mould(k,m.smoke,3.305,.947,z,.009,.051,.042);
    mould(k,m.piano,3.299,.945,z,.006,.023,.026);
  }
  officeChair(k);
}

export function lounge(k: Studio) {
  sofa(k);
  tableLamp(k);
  shellChair(k);
  screen(k);
  apples(k);
  writingDesk(k);
}
