import { both, ceiling, head, rounded, west, type Wellness } from './space-shanghai-w-wellness-kit';
import { cycle, elliptical, rower, treadmill } from './space-shanghai-w-wellness-cardio';
import { weights } from './space-shanghai-w-wellness-strength';
import { drinkStation, letters, plant } from './space-shanghai-w-wellness-trim';

function threshold(k:Wellness) {
  const {m,bar,place,slab,coin,limit,spot}=k;
  // Enter around the original timber screen. Nothing in this group crosses
  // the W arrival carpet or the restaurant's display cases.
  const far=limit(head)[0]-.078;
  for(const [a,b] of [[west,24.434],[27.606,far]]){
    bar(m.wall,(a+b)*.5,ceiling*.5,head+.078,b-a,ceiling-.004,.152);
    bar(m.gold,(a+b)*.5,.138,head-.017,b-a,.276,.039);
    bar(m.wick,(a+b)*.5,3.685,head-.021,b-a,.051,.043);
  }
  bar(m.wall,26.02,(ceiling+3.287)*.5,head+.081,3.172,ceiling-3.287,.158);
  bar(m.gold,26.02,3.291,head+.079,3.315,.129,.222);
  for(const x of [24.422,27.618])bar(m.gold,x,1.643,head+.069,.121,3.283,.207);
  place(26.021,3.967,head-.026,Math.PI,()=>letters(k,'FIT',0,0,0,.479));
  place(23.027,0,45.32,.073,()=>{
    slab(m.wall,rounded(2.197,.933,.272),.001,1.022);
    slab(m.satin,rounded(2.275,.987,.286),1.023,.071);
    for(const v of [-.338,-.104,.112,.343])coin(m.gold,.797,1.163,v,.037,.143,8);
    bar(m.piano,-.381,1.209,.021,.54,.266,.051,-.2);
    bar(m.silver,-.381,1.104,-.006,.457,.021,.194);
    bar(m.blue,0,.17,-.478,1.577,.037,.026);
    for(let i=0;i<3;i++)bar(m.duvet,.366,1.13+.061*i,.002,.384,.061,.304);
  });
  plant(k,23.852,0,43.884,.92);
  plant(k,32.073,0,44.239,1.1);
  drinkStation(k,30.347,43.721,0);
  // Backlit bottles are a visible landmark at the original FIT counter.
  bar(m.blue,30.347,1.978,43.203,2.662,1.348,.053);
  for(let i=0;i<3;i++) {
    const y=1.391+i*.385;
    bar(m.carbon,30.347,y,43.342,2.681,.039,.265);
    for(let j=0;j<12;j++){
      const x=29.198+j*.207;
      coin(m.glass,x,y+.153,43.357,.059,.258,8);
      coin(m.piano,x,y+.302,43.357,.036,.044,7);
      coin(m.satin,x,y+.156,43.357,.061,.092,8);
    }
  }
  for(let i=0;i<4;i++) {
    const v=45.814+i*4.726;
    const stop=limit(v)[0]-1.271;
    const start=i===3?21.911:12.718;
    const x=(start+stop)*.5;
    bar(m.carbon,x,ceiling-.067,v,stop-start,.131,.242);
    bar(m.wick,x,ceiling-.147,v,stop-start-.153,.032,.137);
  }
  for(const [x,z] of [[23.172,44.945],[25.741,49.503],[25.741,55.023],
    [17.04,55.235],[33.24,50.408],[37.501,59.782]])spot(x,z);
}

function spin(k:Wellness) {
  const {m,bar,place}=k;
  bar(m.wall,16.356,.032,47.373,9.439,.056,8.263);
  bar(m.piano,16.347,3.328,47.367,9.441,.17,8.311);
  bar(m.carbon,16.344,1.642,51.535,9.557,3.263,.173);
  bar(m.wall,11.672,1.636,47.373,.175,3.263,8.276);
  bar(m.carbon,12.952,.119,47.499,2.205,.124,3.225);
  bar(m.blue,14.051,.107,47.499,.038,.061,3.168);
  for(const [z1,z2] of [[43.198,46.456],[48.422,51.538]]){
    const z=(z1+z2)*.5;
    bar(m.glass,21.021,1.659,z,.027,3.069,z2-z1);
    for(const v of [z1,z,z2])bar(m.piano,21.021,1.659,v,.074,3.202,.059);
    for(const h of [.104,.765,3.172])bar(m.piano,21.021,h,z,.073,.082,z2-z1);
  }
  bar(m.gold,21.021,3.191,47.44,.091,.106,1.967);
  for(let i=0;i<11;i++){
    const v=43.558+i*.761;
    bar(m.blue,11.778,1.61,v,.047,2.984,.038);
    bar(i%3?m.blue:m.tangerine,16.357,3.213,v,9.201,.058,.043);
  }
  for(let i=0;i<10;i++){
    const x=i<5?15.667:18.384,z=44.431+(i%5)*1.449;
    place(x,.06,z,-Math.PI/2,()=>cycle(k,i));
  }
  place(12.941,.181,47.447,Math.PI/2,()=>cycle(k,11));
}

function lockers(k:Wellness) {
  const {m,bar,coin,place}=k;
  const top=3.216;
  bar(m.tile,32.181,.021,59.963,7.025,.038,6.073);
  bar(m.plaster,32.181,top+.086,59.963,7.076,.172,6.079);
  bar(m.plaster,32.185,top*.5,56.923,7.088,top,.164);
  bar(m.plaster,35.679,top*.5,59.963,.131,top,6.074);
  for(const [v1,v2] of [[56.92,58.294],[60.072,63.03]]){
    bar(m.plaster,28.673,top*.5,(v1+v2)*.5,.145,top,v2-v1);
  }
  for(let i=0;i<11;i++){
    const x=29.024+i*.493;
    bar(m.walnut,x,1.122,57.395,.481,2.151,.59);
    bar(m.gold,x+.151,1.135,57.707,.031,.224,.046);
    bar(m.piano,x+.151,1.226,57.712,.084,.096,.052);
    bar(m.silver,x,1.923,57.705,.114,.041,.019);
  }
  for(const x of [30.254,33.143]) {
    bar(m.walnut,x,.298,59.172,.122,.415,.416);
    bar(m.walnut,x,.136,59.172,.741,.189,.466);
  }
  bar(m.walnut,31.693,.488,59.172,3.849,.127,.557);
  for(let i=0;i<3;i++)bar(m.duvet,33.112,.583+i*.059,59.167,.367,.059,.309);
  place(30.588,.04,62.448,Math.PI,()=>{
    bar(m.walnut,0,.424,.061,3.218,.829,.789);
    bar(m.satin,0,.873,.061,3.316,.076,.822);
    k.panel(m.mirror,0,1.711,-.357,3.112,1.047);
    for(const s of both){
      const x=.733*s;
      coin(m.plaster,x,.972,.117,.246,.167,14,.169);
      coin(m.silver,x,1.143,-.192,.027,.463,8);
      bar(m.silver,x,1.36,-.097,.052,.038,.231);
    }
  });
  for(const x of [33.261,34.838]) {
    bar(m.glass,x+.729,1.298,61.931,.026,2.489,2.101);
    bar(m.gold,x+.729,2.567,61.931,.047,.052,2.111);
    coin(m.silver,x,2.648,62.228,.026,1.127,8);
    coin(m.silver,x,2.098,62.228,.193,.063,12);
    bar(m.gold,x,1.003,62.928,.174,.187,.086);
    bar(m.carbon,x,.049,62.391,.787,.014,.071);
  }
  for(const x of [30.21,33.824])k.spot(x,59.688,top);
}

export function fit(k:Wellness) {
  threshold(k);
  spin(k);
  weights(k);
  lockers(k);
  const {m,place,bar,limit}=k;
  for(let i=0;i<9;i++){
    const v=46.192+i*1.747;
    const x=limit(v)[0]-2.494;
    const slope=limit(v+.4)[0]-limit(v-.4)[0];
    const angle=Math.PI*.5-Math.atan(slope/.8);
    // Tangent tracks the curtain: across a machine follows increasing v.
    place(x,0,v,angle,()=>{
      bar(m.carbon,0,.013,0,1.21,.021,2.46);
      place(0,.024,0,0,()=>i<7?treadmill(k):elliptical(k));
    });
  }
  for(const x of [28.796,30.749])place(x,.003,53.642,2.651,()=>rower(k));
}
