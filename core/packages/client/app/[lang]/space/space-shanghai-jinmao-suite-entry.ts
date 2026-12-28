import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth, mould, orchid, overhead } from './space-shanghai-jinmao-suite-detail';
import type { SuitePlan } from './space-shanghai-jinmao-suite-plan';

function landing(k: Studio, p: SuitePlan) {
  const { m, box, place } = k;
  const { px, pz, depth, doorWidth, doorAngle, height, portal } = p;
  const a = portal(-doorWidth/2,0,.13), b = portal(doorWidth/2,0,.13);
  const w = doorWidth / 2;
  // A splayed vestibule joins the actual 12.79 m ring. The subfloor runs
  // under the old gallery, with the brass sill 8.5 mm above the terrazzo.
  const z0 = depth - .058;
  const plan: [number,number][]=[[a[0],z0],[b[0],z0],[b[0],b[2]],[a[0],a[2]]];
  k.slab(m.wenge,plan,-.112,.108);
  k.deck(m.pearl,plan,.002,true,.34);
  k.deck(m.plaster,plan,2.587,false,.37);
  for(const [x, ,z] of [a,b]){
    const sign=x<px?1:-1, l=z-depth, mid=z-l*.5;
    box(m.walnut,x-.036*sign,1.354,mid,.075,2.708,l+.078);
    box(m.washed,x+.012*sign,1.29,mid,.033,2.383,l-.126);
    for(const y of [.079,2.474])mould(k,m.wenge,x+.038*sign,y,mid,.087,.131,l);
    mould(k,m.gold,x+.079*sign,2.395,mid,.014,.013,l);
    mould(k,m.glow,x+.077*sign,2.53,mid,.021,.015,l);
    for(let i=0;i<6;i++)mould(k,m.walnut,x+.041*sign,1.273,depth+.167+.965*i,.022,2.278,.031);
  }
  place(px,0,pz,doorAngle,()=>{
    mould(k,m.walnut,0,(height+2.256)/2,-.04,doorWidth+.013,height-2.256,.079);
    mould(k,m.bronze,0,2.25,.007,1.266,.059,.043);
    mould(k,m.gold,0,.004,-.021,1.21,.009,.375);
    for (const s of both) {
      const x = s * (.61 + w) / 2;
      mould(k,m.walnut,x,1.141,-.04,w-.61+.019,2.282,.08);
      mould(k,m.wenge,x,1.085,.009,w-.714,1.938,.016);
      mould(k,m.gold,x,1.056,.019,.022,1.781,.009);
      // Retain the two original bronze stiles and gallery lamp. This
      // return closes only the rear of each existing reveal.
      mould(k,m.walnut,s*.608,1.123,-.082,.083,2.246,.11);
    }
  });
  for(const z of [10.132,11.678,13.251,14.444])overhead(k,2.373,2.586,z,.058);
  // Small sideboard and silk panel on the landing draw the eye into the
  // room without encroaching on the 1.31 m clear path beside the table.
  const x = a[0]+.21, z = 12.319;
  mould(k,m.wenge,x-.143,1.602,z,.057,1.201,1.498);
  mould(k,m.gold,x-.111,1.602,z,.011,1.158,1.458);
  mould(k,m.silk,x-.102,1.602,z,.011,1.123,1.419);
  mould(k,m.inkWash,x-.092,1.602,z,.016,.972,1.251);
  for(const s of both) {
    mould(k,m.walnut,x,.401,z+s*.464,.292,.802,.065);
    mould(k,m.gold,x+.131,.402,z+s*.464,.034,.784,.073);
  }
  box(m.walnut,x,.819,z,.343,.103,1.275,.021);
  mould(k,m.shell,x,.881,z,.344,.023,1.279);
  orchid(k,x+.013,.895,z-.329,1.36);
  k.turn(m.gold,x,.894,z+.227,[[.061,0],[.071,.014],[.139,.061],[.15,.091],
    [.142,.093],[.122,.063],[.071,.02],[.011,.015]],1,20);
}

function entrance(k: Studio,p: SuitePlan) {
  const { m,box,place,rod } = k;
  const d=p.depth;
  for(const x of [1.722,2.946]) {
    mould(k,m.wenge,x,1.115,d-.058,.096,2.23,.189);
    mould(k,m.gold,x,1.107,d+.034,.029,2.19,.009);
  }
  mould(k,m.wenge,2.334,2.194,d-.049,1.312,.099,.192);
  mould(k,m.bronze,2.334,.005,d-.059,1.213,.011,.206);
  // An open 1.15 m leaf with two independent escutcheons. Keep the latch
  // and pull on the free edge rather than on the original gallery sheet.
  place(2.943,0,d-.134,pi/2-.039,()=>{
    box(m.walnut,-.569,1.076,0,1.142,2.128,.059,.016);
    for(const s of both) {
      mould(k,m.wenge,-.579,1.147,.033*s,.903,1.787,.015);
      mould(k,m.maple,-.579,1.147,.044*s,.864,1.746,.015);
      mould(k,m.bronze,-1.007,1.056,.061*s,.079,.287,.027);
      mould(k,m.piano,-1.007,1.133,.078*s,.066,.091,.017);
      rod(m.silver,[-1.005,1.006,.075*s],[-1.005,1.006,.132*s],.038);
      rod(m.silver,[-1.005,1.006,.132*s],[-.867,1.006,.132*s],.026);
      mould(k,m.gold,-.54,1.531,.061*s,.026,.027,.023);
    }
    for(const y of [.266,1.051,1.877])k.disc(m.gold,0,y,0,.016,.133);
  });
  mould(k,m.gold,1.679,1.291,d+.018,.164,.226,.021);
  mould(k,m.smoke,1.679,1.3,d+.033,.139,.192,.013);
  mould(k,m.glow,1.679,1.351,d+.042,.071,.007,.004);
  // Luggage bench at the shallow return next to the entry.
  for (const s of both) {
    mould(k,m.walnut,1.191+s*.348,.227,9.059,.066,.454,.535);
    mould(k,m.wenge,1.191+s*.348,.012,9.059,.083,.024,.553);
  }
  box(m.linen,1.191,.466,9.059,.813,.091,.581,.022);
  for(let j=0;j<5;j++)mould(k,m.bronze,.887+j*.153,.513,9.062,.043,.008,.558);
  box(m.smoke,1.191,.62,9.059,.646,.214,.419,.059);
  for(let i=0;i<8;i++)box(m.silver,.941+.07*i,.721,9.059,.018,.018,.33,.008);
  mould(k,m.bronze,1.191,.631,8.847,.579,.017,.014);
  k.tube(m.wenge,[[1.079,.617,8.844],[1.107,.617,8.794],[1.275,.617,8.794],
    [1.302,.617,8.844]],.012,7);
  for(const y of [.527,.681]) for(const z of [8.915,9.201])k.ball(m.piano,.873,y,z,.037,.026,.026,6);
}

function bar(k: Studio) {
  const { m, box, place, disc, turn, tube }=k;
  place(.11,0,6.336,-pi/2,()=>{
    box(m.walnut,0,.44,.274,1.464,.872,.549,.011);
    for(const x of [-.364,.364]){
      mould(k,m.wenge,x,.447,.55,.699,.747,.023);
      mould(k,m.maple,x,.456,.566,.655,.706,.014);
      mould(k,m.gold,.22*x,.459,.581,.014,.229,.023);
    }
    mould(k,m.shell,0,.892,.297,1.483,.039,.594);
    mould(k,m.walnut,0,1.413,.038,1.435,1.012,.05);
    mould(k,m.walnut,0,2.265,.195,1.464,.694,.373);
    mould(k,m.glow,0,1.902,.27,1.337,.021,.052);
    mould(k,m.glass,0,1.528,.179,1.304,.017,.249);
    for(const x of [-.34,-.191,.024,.179]) {
      turn(m.glass,x,1.54,.166,[[.029,0],[.033,.024],[.04,.117],[.036,.117],[.03,.016]],1,10);
      k.ring(m.silver,x,1.659,.166,.038,.003,.038,false,12);
    }
    for (const x of [.356,.492]) {
      turn(m.glass,x,1.539,.181,[[.024,0],[.031,.013],[.033,.129],[.031,.149],
        [.014,.168],[.013,.201]],1,12);
      disc(m.silk,x,1.62,.181,.0334,.041);
      disc(m.silver,x,1.744,.181,.014,.018);
    }
    // Coffee maker, drip tray, handle and a small espresso cup.
    box(m.piano,-.475,1.071,.241,.233,.321,.294,.045);
    box(m.silver,-.475,1.155,.383,.227,.156,.158,.032);
    mould(k,m.piano,-.475,.926,.407,.235,.029,.176);
    disc(m.silver,-.475,1.069,.418,.031,.04);
    disc(m.smoke,-.475,1.047,.418,.018,.013);
    for(const x of [-.531,-.475,-.419]) {
      k.rod(m.smoke,[x,1.193,.451],[x,1.193,.465],.032);
      k.rod(m.satin,[x,1.193,.464],[x,1.193,.469],.019);
    }
    for(let i=0;i<7;i++)mould(k,m.silver,-.475,.941,.353+i*.021,.184,.003,.006);
    tube(m.satin,[[-.445,.996,.417],[-.421,1.002,.417],[-.417,.974,.417],[-.445,.963,.417]],.005,6);
    turn(m.satin,-.475,.944,.417,[[.021,0],[.033,.009],[.036,.068],[.031,.068],[.024,.019]],1,12);
    for(const x of [-.536,-.471,-.406])disc(m.gold,x,1.245,.332,.015,.012);
    // Tea tray, porcelain pot, cups and two amber tea tins.
    box(m.walnut,.245,.932,.316,.723,.037,.433,.012);
    mould(k,m.maple,.244,.951,.316,.68,.011,.389);
    turn(m.satin,.249,.961,.245,[[.057,0],[.094,.033],[.099,.095],[.073,.126],
      [.059,.137],[.033,.148],[.014,.151],[.015,.173],[.003,.176]],1,16);
    tube(m.satin,[[.174,1.018,.239],[.127,1.049,.238],[.094,1.096,.237]],.013,6);
    tube(m.satin,[[.314,1.085,.246],[.387,1.082,.246],[.393,1.009,.246],[.322,.991,.246]],.009,8);
    for (const x of [.118,.356]) {
      disc(m.satin,x,.969,.421,.071,.015);
      turn(m.satin,x,.981,.421,[[.021,0],[.041,.017],[.049,.058],[.044,.059],[.036,.015]],1,12);
      disc(m.walnut,x,1.026,.421,.043,.003);
    }
    for(const z of [.207,.36]){
      disc(m.inkWash,.529,1.014,z,.044,.112);
      disc(m.gold,.529,1.074,z,.045,.017);
    }
  });
}

function dressing(k: Studio) {
  const { m, box, rod, place, tube }=k;
  place(.095,0,8.253,-pi/2,()=>{
    for(const s of both)mould(k,m.walnut,s*.957,1.347,.284,.081,2.696,.593);
    mould(k,m.walnut,0,.18,.289,1.889,.349,.586);
    mould(k,m.maple,0,.356,.299,1.887,.037,.603);
    mould(k,m.walnut,0,2.369,.291,1.889,.562,.576);
    rod(m.silver,[-.943,1.939,.284],[.941,1.939,.284],.027);
    mould(k,m.glow,0,2.074,.452,1.794,.016,.021);
    // Steel room safe let into the bottom drawer stack.
    mould(k,m.smoke,.507,.191,.587,.438,.233,.036);
    mould(k,m.piano,.507,.19,.609,.41,.209,.019);
    mould(k,m.silver,.414,.189,.62,.138,.098,.011);
    for (let j=0;j<4;j++) for (let i=0;i<3;i++)
      mould(k,m.smoke,.37+.028*j,.163+.026*i,.627,.016,.015,.005);
    rod(m.silver,[.627,.183,.614],[.627,.183,.641],.064);
    for(const x of [-.246,-.111,.024,.159,.294]) {
      tube(m.bronze,[[x-.047,1.911,.286],[x,1.967,.286],[x+.027,1.925,.286],
        [x,1.866,.286]],.006,6);
      for(const s of both)rod(m.maple,[x,1.866,.286],[x,1.75,.286+s*.219],.035);
      rod(m.maple,[x,1.748,.073],[x,1.748,.499],.015);
    }
    place(.61,0,.296,.166,()=>{
      tube(m.silver,[[-.021,1.893,0],[0,1.971,0],[.026,1.944,0],[.01,1.842,0]],.007,7);
      for (const s of both) rod(m.maple,[.01,1.846,0],[.178*s,1.75,0],.022);
      // Gathered terry robe with bell sleeves, crossed lapels and tied sash.
      cloth(k,m.duvet,20,8,(u,v)=>{
        const a=2*pi*u;
        return [(.119+.054*v+.008*Math.cos(a*6))*Math.sin(a),
          1.814-1.245*v-.014*Math.cos(5*a),(.084+.011*v+.012*Math.sin(5*a))*Math.cos(a)];
      });
      for (const s of both) {
        box(m.duvet,.128*s,1.736,0,.182,.121,.151,.047,0,-s*.333);
        box(m.duvet,.171*s,1.475,0,.113,.566,.147,.049,.078,s*.069);
        box(m.silk,.192*s,1.223,-.014,.114,.063,.151,.018,.078,s*.069);
        box(m.silk,.034*s,1.572,.086-.006*s,.048,.475,.028,.012,-.023,-s*.298);
        box(m.silk,.042*s,1.062,.121,.036,.412,.024,.009,.019,s*.161);
      }
      k.disc(m.silk,0,1.282,0,.159,.078,.109);
      k.ball(m.duvet,0,1.265,.127,.047,.05,.04,7);
    });
    box(m.maple,-.662,1.29,.599,.522,2.386,.055,.018);
    mould(k,m.gold,-.473,1.202,.632,.017,.271,.019);
    for(const s of both){
      box(m.silk,.031+.099*s,.417,.424,.093,.062,.249,.026);
      box(m.silk,.031+.099*s,.449,.486,.104,.049,.096,.021);
    }
  });
}

export function arrival(k: Studio, p: SuitePlan) {
  landing(k,p);
  entrance(k,p);
  bar(k);
  dressing(k);
  mould(k,k.m.plaster,1.727,2.608,7.486,3.312,.214,3.937);
  for (const z of [6.172,7.521,8.747]) overhead(k,1.998,2.501,z,.046);
}
