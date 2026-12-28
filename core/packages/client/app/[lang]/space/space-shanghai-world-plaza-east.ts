import { annexLevel as floor, grade, pair, quarter, road, type Frame, type Plaza } from './space-shanghai-world-plaza-kit';
import { guestAxis } from './space-shanghai-world-plaza-podium';
import { elevator, pad, plant, seat } from './space-shanghai-world-plaza-fittings';

const coffee=grade+.031;
const ceiling=floor+2.945;

function barista(k: Plaza, p: Frame) {
  const { m }=k;
  const { box, drum }=p;
  const y=coffee;
  box(m.walnut,0,y+.502,0,6.187,1,.933);
  box(m.ash,0,y+.569,.465,6.063,.716,.093);
  for(let j=-14;j<=14;j++) box(m.walnut,j*.194,y+.571,.519,.057,.718,.038);
  box(m.marble,0,y+1.041,0,6.379,.104,1.087);
  box(m.trim,0,y+.961,.528,6.076,.034,.047);
  for(const s of pair) {
    box(m.ink,s*1.568,y+1.319,.013,.073,.493,.106);
    box(m.ink,s*1.568,y+1.462,.124,.51,.279,.047);
    box(m.crown,s*1.568,y+1.477,.151,.488,.225,.031);
  }
  box(m.metal,-.09,y+1.356,-.095,1.112,.552,.54);
  box(m.dark,-.09,y+1.394,.183,.939,.363,.051);
  box(m.brass,-.09,y+1.481,.212,.522,.041,.022);
  for(let j=0;j<4;j++) drum(m.cream,-.412+.188*j,y+1.707,.036,.065,.169,.076,8);
  box(m.ash,0,y+.542,-2.163,7.97,1.081,.856);
  box(m.marble,0,y+1.108,-2.177,7.995,.076,.884);
  box(m.jade,0,y+2.31,-2.579,8.15,2.89,.14);
  for (const s of pair) {
    for (const z of [-2.239,-.145]) {
      const x=2.554*s;
      box(m.walnut,x,3.915,z,.032,.682,.032);
      drum(m.brass,x,3.399,z,.363,.392,.091,12);
      drum(m.diffuser,x,3.221,z,.323,.044,.318,12);
    }
    const x=s*2.739;
    for(const h of [1.844,2.676]) {
      box(m.ash,x,y+h,-2.211,2.291,.043,.487);
      box(m.trim,x,y+h-.046,-2.009,2.188,.032,.041);
      for (let i=-2;i<=2;i++) drum(i===0?m.walnut:m.cream,x+.369*i,y+h+.163,-2.186,.096,.287,.097,8);
    }
  }
  box(m.ink,0,y+2.103,-2.423,2.821,1.294,.185);
  for (let j=-3;j<=3;j++) for (const s of pair) {
    p.pane(m.cream,s*.62-.494,s*.62-.136+.069*Math.cos(j),y+2.17+j*.119,y+2.189+j*.119,-2.317);
    p.pane(m.brass,s*.62+.33,s*.62+.431,y+2.17+j*.119,y+2.189+j*.119,-2.312);
  }
  p.text(m.brass,'CAFE',0,y+3.109,-2.443,1.265,.255,.041);
}

function cafeSeat(k: Plaza, p: Frame) {
  const { m }=k;
  const { box,bar }=p;
  p.drum(m.walnut,0,coffee+.439,0,.279,.052,.281,10);
  p.drum(m.linen,0,coffee+.497,0,.266,.07,.272,10);
  for(const s of pair) {
    for (const t of pair)
      bar(m.ash,[s*.236,coffee,t*.228],[s*.151,coffee+.419,t*.143],.043);
    bar(m.walnut,[s*.168,coffee+.458,-.191],[s*.214,coffee+.925,-.231],.039);
    bar(m.walnut,[s*.217,coffee+.893,-.245],[s*.279,coffee+.838,-.104],.051);
  }
  box(m.walnut,0,coffee+.895,-.241,.469,.069,.056);
  box(m.jade,0,coffee+.787,-.216,.387,.178,.071);
}

function hotelArrival(k: Plaza, p: Frame) {
  const {m}=k;
  const {box}=p;
  box(m.jade,48.507,2.283,12.872,11.94,4.185,.373);
  box(m.ash,42.696,2.239,10.82,.326,4.173,4.073);
  for (const x of [44.154,46.842]) elevator(k,p.sub(x,12.995),coffee,true);
  box(m.dark,48.396,3.529,13.088,11.78,.654,.407);
  p.text(m.white,'JI HOTEL',48.407,3.507,13.306,2.184,.275);
  p.text(m.brass,'3F - 5F',46.211,3.513,13.309,1.206,.196);
  // Hotel check-in sits to one side of the two guest lifts, separated
  // from the coffee bar and the paths through this side of the arcade.
  box(m.ash,49.873,1.761,13.112,3.779,2.997,.19);
  for(let j=-7;j<=7;j++) box(m.walnut,49.889+.239*j,1.709,13.226,.032,2.892,.069);
  box(m.trim,49.895,2.987,13.311,3.736,.041,.075);
  box(m.walnut,49.889,coffee+.523,14.657,3.633,1.037,.859);
  box(m.ash,49.874,coffee+.59,15.061,3.594,.862,.132);
  box(m.marble,49.883,coffee+1.061,14.648,3.751,.094,.962);
  box(m.trim,49.89,coffee+.176,15.131,3.549,.033,.037);
  for (const s of pair) {
    const x=49.877+.997*s;
    box(m.ink,x,coffee+1.289,14.757,.129,.377,.101);
    box(m.ink,x,coffee+1.456,14.824,.526,.358,.047);
    box(m.crown,x,coffee+1.463,14.853,.494,.307,.023);
    box(m.brass,x,coffee+1.521,14.866,.197,.022,.019);
  }
  plant(k,p,49.879,coffee+1.108,14.647,.584);
}

function groundFloor(k: Plaza, p: Frame) {
  const { m }=k;
  const { box }=p;
  // This floor crosses the seam between the east wing and the drum.
  // Avoid a step or a low sill as the covered route turns to the forecourt.
  box(m.marble,41.74,coffee-.041,19.477,26.593,.082,21.863);
  box(m.cream,41.742,4.361,19.453,26.571,.177,22.013);
  box(m.ash,41.673,2.227,8.74,26.594,4.195,.308);
  box(m.cream,54.627,2.238,19.399,.491,4.153,21.35);
  box(m.jade,33.36,2.245,9.776,.261,4.096,2.104);
  hotelArrival(k,p);
  box(m.cream,52.74,2.296,21.648,.35,4.094,16.704);
  box(m.ash,53.399,2.367,29.991,1.883,4.048,.413);
  box(m.ash,52.111,2.34,14.16,1.367,4.194,2.518);
  barista(k,p.sub(49.91,22.13,quarter));
  for(let j=0;j<5;j++) {
    const z=18.087+j*2.2125, u=j%2?37.569:33.693;
    const at=p.sub(u,z,j*.251);
    at.drum(m.walnut,0,coffee+.073,0,.364,.131,.326,10);
    at.drum(m.ash,0,coffee+.434,0,.087,.702,.119,8);
    at.drum(m.marble,0,coffee+.773,0,.616,.071,.618,16);
    plant(k,at,0,coffee+.814,0,.283);
    for(const s of pair) {
      cafeSeat(k,at.sub(s*.91,0,s*quarter));
      if(j%3===1 && s===1) {
        at.box(m.walnut,.284,coffee+.819,.059,.268,.019,.304);
        at.box(m.linen,.297,coffee+.831,.051,.246,.01,.272);
        at.box(m.dark,.282,coffee+.843,.173,.178,.014,.016);
        continue;
      }
      if(j===2) continue;
      at.drum(m.cream,s*.349,coffee+.823,.054,.107,.019,.099,8);
      at.drum(m.cream,s*.349,coffee+.879,.054,.052,.104,.071,8);
      at.drum(m.walnut,s*.349,coffee+.932,.054,.061,.006,.061,8);
    }
    const light=p.sub(u,z);
    light.bar(m.dark,[0,4.318,0],[0,3.041,0],.023);
    light.drum(m.ash,0,3.041,0,.42,.422,.098);
    light.drum(m.diffuser,0,2.842,0,.412,.048,.416);
  }
  for (const z of [19.421,24.79]) {
    const nook=p.sub(29.417,z,-quarter);
    seat(k,nook,coffee,2.527);
    nook.drum(m.walnut,0,coffee+.263,.965,.172,.526,.119);
    nook.drum(m.marble,0,coffee+.56,.965,.418,.072,.417);
    plant(k,nook,0,coffee+.598,.965,.342);
  }
  for (const [x,z] of [[30.285,16.256],[30.433,28.784],[43.973,15.336],[45.919,28.803]]) plant(k,p,x,coffee,z,1.255,true);
  for (const x of [31.823,37.911,41.766,46.098,51.616]) {
    box(m.ash,x,4.221,19.719,.22,.166,20.834);
    for(let i=0;i<4;i++) box(m.diffuser,x,4.12,11.521+4.919*i,.142,.053,1.326);
  }
  // The east wing's central access is on the south-east face at u=41.75.
  box(m.jade,41.753,coffee+.002,29.283,5.443,.015,.159);
  for (const s of pair) box(m.jade,41.753+s*2.731,coffee+.002,22.596,.156,.015,13.531);
}

function bed(k: Plaza, p: Frame) {
  const y=floor;
  const { m }=k;
  const { box }=p;
  box(m.ash,0,y+.147,1.071,1.859,.293,2.046);
  pad(k,p,m.cream,0,y+.391,1.067,1.947,.232,2.116,.083);
  pad(k,p,m.cream,0,y+.542,1.344,2.094,.208,1.851,.099);
  pad(k,p,m.cream,0,y+.684,.726,2.062,.102,.401,.047,.104);
  for(const s of pair) {
    pad(k,p,m.cream,s*1.006,y+.423,1.461,.142,.427,1.541,.062,-.02,-s*.066);
    pad(k,p,m.cream,s*.486,y+.826,.203,.896,.583,.229,.098,-.161,s*.035);
    pad(k,p,m.cream,s*.461,y+.695,.444,.882,.321,.224,.11,-.527,-s*.043);
    const x=s*1.271;
    box(m.ash,x,y+.524,.234,.494,.107,.574);
    box(m.dark,x,y+.857,.031,.358,.194,.064);
    box(m.metal,x,y+.866,.076,.253,.084,.032);
    box(m.ink,x,y+.611,.302,.129,.059,.239);
    box(m.brass,x,y+1.184,.017,.156,.163,.101);
    p.bar(m.metal,[x,y+1.184,.055],[x,y+1.315,.197],.035);
    p.drum(m.ink,x,y+1.299,.204,.079,.136,.074,10);
    p.drum(m.diffuser,x,y+1.238,.204,.067,.025,.066,10);
  }
}

function bath(k: Plaza, p: Frame) {
  const y=floor, {m}=k;
  const {box}=p;
  box(m.marble,0,y+.006,0,1.867,.017,2.069);
  box(m.marble,.929,y+1.401,.013,.097,2.81,2.064);
  box(m.cream,.057,y+1.398,.979,1.967,2.814,.134);
  box(m.clear,-.891,y+1.207,-.597,.028,2.414,.957);
  box(m.brass,-.891,y+2.422,0,.057,.052,1.998);
  box(m.ash,.139,y+.426,.644,1.166,.822,.558);
  box(m.marble,.127,y+.869,.636,1.213,.088,.589);
  p.drum(m.cream,.127,y+.905,.606,.231,.138,.26);
  box(m.metal,.51,y+1.051,.658,.038,.285,.042);
  box(m.metal,.413,y+1.19,.658,.213,.041,.052);
  box(m.crown,.122,y+1.671,.907,1.019,1.045,.039);
  box(m.diffuser,.127,y+2.242,.883,1.074,.054,.053);
  box(m.metal,.86,y+1.457,-.572,.041,1.395,.054);
  box(m.metal,.684,y+2.148,-.572,.39,.063,.046);
  p.drum(m.metal,.469,y+2.131,-.572,.167,.061);
}

function guestroom(k: Plaza, wing: Frame) {
  const {m}=k;
  const p=wing.sub(guestAxis,0);
  const { box }=p;
  const y=floor;
  box(m.ash,0,y-.091,25.677,4.137,.182,9.45);
  box(m.cream,0,ceiling+.069,25.716,4.109,.142,9.467);
  for (const s of pair) {
    box(m.cream,s*2.028,y+1.489,25.697,.167,2.998,9.552);
    box(m.ash,s*1.939,y+.063,25.63,.036,.127,9.342);
    box(m.cream,s*1.746,ceiling-.068,25.52,.477,.138,8.949);
    box(m.diffuser,s*1.521,ceiling-.134,25.517,.072,.027,8.884);
    box(m.ash,s*1.883,y+1.519,27.036,.081,.335,5.801);
    for (let j=0;j<6;j++) {
      const x=s*(1.368+j*.11);
      box(m.linen,x,y+1.493,30.113+.046*(j%2),.143,2.833,.133);
      box(m.carpet,x+s*.041,y+1.486,30.043+.055*(j%2),.042,2.819,.057);
    }
  }
  box(m.linen,1.89,y+.749,26.945,.106,1.244,5.984);
  for(let j=0;j<4;j++) box(m.ink,1.823,y+.888,24.068+j*1.762,.028,1.523,.022);
  box(m.metal,0,y+.672,30.284,3.967,.061,.23);
  box(m.cream,0,y+.331,30.36,3.977,.673,.142);
  box(m.cream,0,ceiling-.183,30.215,4.083,.386,.362);
  box(m.band,0,ceiling+.631,30.289,4.117,1.313,.182);
  box(m.cream,-1.881,y+1.644,27.085,.121,1.604,3.736);
  box(m.ink,-1.803,y+1.723,27.651,.086,.911,1.621);
  box(m.crown,-1.755,y+1.736,27.651,.019,.854,1.554);
  box(m.ash,-1.738,y+.821,27.153,.466,.081,4.733);
  box(m.trim,-1.846,y+.882,27.153,.092,.073,4.716);
  box(m.walnut,-1.651,y+.893,25.638,.26,.059,.734);
  for(const z of [25.477,25.773]) {
    p.drum(m.cream,-1.658,y+1.059,z,.063,.281,.059,8);
    p.drum(m.linen,-1.658,y+1.057,z,.066,.083,.066,8);
    p.drum(m.ink,-1.658,y+1.224,z,.041,.051,.039,8);
  }
  for(let j=0;j<3;j++) box(m.diffuser,0,ceiling-.014,21.989+2.477*j,.114,.051,.119);
  box(m.roof,0,ceiling-.118,23.966,3.917,.205,.368);
  const head=p.sub(1.743,28.257,quarter);
  bed(k,head);
  seat(k,p.sub(1.434,25.426,quarter),y,1.831);
  p.drum(m.ash,.449,y+.313,25.518,.227,.626,.136,12);
  p.drum(m.marble,.449,y+.645,25.518,.467,.066,.467,24);
  for(const s of pair) {
    p.drum(m.cream,.449+s*.184,y+.696,25.518,.09,.022,.083,12);
    p.drum(m.cream,.449+s*.184,y+.747,25.518,.047,.095,.064,12);
    p.drum(m.ink,.449+s*.184,y+.797,25.518,.055,.003,.055,12);
  }
  bath(k,p.sub(.988,22.091));
  box(m.cream,-1.766,y+1.472,21.072,.465,2.973,.134);
  box(m.cream,.871,y+1.472,21.072,2.216,2.978,.136);
  box(m.walnut,-.854,y+2.649,21.057,1.374,.614,.146);
  box(m.ash,-.267,y+1.186,21.711,.092,2.374,1.241);
  box(m.metal,-.347,y+1.084,22.231,.213,.062,.054);
  for(const s of pair) box(m.walnut,-.897+s*.61,y+1.179,21.083,.076,2.368,.156);
  // One real corridor behind the room, with an open door and a carpet
  // threshold. Other doors remain closed and do not duplicate the suite.
  box(m.carpet,4.17,y-.051,19.87,13.886,.112,2.399);
  box(m.cream,4.174,y+2.728,19.849,13.88,.141,2.462);
  box(m.ash,4.183,y+1.29,18.713,13.896,2.768,.138);
  box(m.cream,6.651,y+1.333,21.076,9.262,2.791,.164);
  box(m.cream,-2.39,y+1.335,21.079,.734,2.795,.166);
  for(const x of [-2.696,11.022]) box(m.walnut,x,y+1.322,19.937,.164,2.763,2.39);
  for (let j=0;j<4;j++) {
    const x=.077+3.233*j;
    box(m.diffuser,x,y+2.664,19.723,1.035,.044,.104);
    box(m.walnut,x,y+1.123,18.802,1.188,2.244,.076);
    box(m.brass,x+.433,y+.996,18.872,.104,.284,.061);
  }
}

export function eastWing(k: Plaza) {
  const wing=k.at(0,0,road);
  groundFloor(k,wing);
  guestroom(k,wing);
}
