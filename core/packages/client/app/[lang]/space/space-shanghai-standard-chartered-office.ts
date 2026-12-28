import { localFace } from './space-shanghai-block';
import { ceiling, office as floor, pair, pi, type Kit } from './space-shanghai-standard-chartered-kit';
import { lifts, partition } from './space-shanghai-standard-chartered-common';
import { cluster, pot } from './space-shanghai-standard-chartered-garden';
import { chair, lounge, station, tea } from './space-shanghai-standard-chartered-furniture';

// Woods Bagot's 28F visitor area has a pale fluted ceiling. This is
// physical level 26. The light strips run in the troughs, parallel to
// the paired windows facing the park. Narrow services flank the lounge.
function clouds(k: Kit) {
  const {m,box}=k;
  const z=7.831, pitch=.992, y=ceiling-.189;
  for(let i=0;i<10;i++) {
    for(let j=0;j<6;j++) {
      const a=j*pi/6, b=(j+1)*pi/6;
      const v=z+(i+j/6)*pitch, w=v+pitch/6;
      const low=y+.142*Math.sin(a),high=y+.142*Math.sin(b);
      m.paint.quad([-9.987,low,v],[9.987,low,v],[9.987,high,w],[-9.987,high,w],0,0,20,pitch/6);
    }
    box(i===2||i===7?m.satin:m.lamp,0,y-.006,z+i*pitch,19.968,.051,.055);
  }
  for (const s of pair) {
    box(m.satin,s*9.988,ceiling-.11,12.784,.108,.22,10.161);
    box(m.paint,0,ceiling-.092,12.783+s*4.911,19.978,.189,.126);
    for(const x of [9.053,13.123,17.967]) {
      for(let j=-2;j<=2;j++) {
        box(m.lamp,s*x,ceiling-.033,j*5.666,.093,.057,4.773);
      }
    }
    if (s===1) for(let i=0;i<5;i++) box(m.lamp,0,ceiling-.028,-7.992-i*2.046,16.623,.054,.074);
    box(m.vent,s*11.272,ceiling-.033,-9.162,.606,.043,1.617);
    box(m.vent,s*18.238,ceiling-.027,6.222,.184,.047,3.969);
  }
}

function bar(k: Kit) {
  const {m,box,arch,round}=k;
  const z=10.347;
  // A freestanding pale counter with a rolled end at either side and a
  // recessed brass foot rail. Six seats look back towards the display.
  box(m.marble,0,floor+.531,z,5.971,1.062,.874);
  for(const s of pair) {
    round(m.marble,s*2.985,z,floor+.013,floor+1.065,.433,.436,12);
    arch(m.brass,s*2.985,z,floor+.052,.446,.052,.104,s*pi/2-1.562,s*pi/2+1.562,8);
    box(m.brass,0,floor+.052,z+s*.443,5.965,.104,.047);
    box(m.maple,s*2.987,floor+.525,z+.542,.143,1.046,.277);
  }
  box(m.marble,0,floor+1.067,z+.112,6.069,.115,1.153);
  box(m.amber,0,floor+.988,z+.63,5.802,.027,.044);
  box(m.brass,0,floor+.267,z+.578,5.826,.029,.034);
  for(let i=0;i<6;i++) chair(k,(i-2.5)*.868,z+1.039,0,false,true);
  tea(k,-1.608,floor+1.125,z+.149);
  tea(k,1.431,floor+1.125,z+.195);
  pot(k,2.66,floor+1.125,z,.317);

  // Screen offset enough to preserve the clear passage either side of
  // the high lift hall. Its display niches open towards the exterior.
  const back=7.737;
  box(m.marble,0,floor+1.413,back,3.519,2.827,.383);
  for(const s of pair) {
    box(m.lamp,s*1.738,floor+1.404,back+.214,.043,2.806,.043);
    box(m.brass,s*1.782,floor+.062,back+.018,.045,.124,.318);
  }
  for(let i=0;i<3;i++) {
    const y=floor+1.152+i*.516;
    box(m.paint,0,y,back+.339,2.603,.055,.364);
    box(m.lamp,0,y-.044,back+.488,2.497,.039,.042);
    for(let j=-2;j<=2;j++) {
      const r=i===2?.074:.092;
      round(i===1?m.paint:m.walnut,j*.493,back+.368,y+.027,y+.157+.063*i,r*.673,r,7);
    }
  }
}

function loungeZone(k: Kit) {
  const {m,box,round}=k;
  box(m.carpet,-.693,floor+.009,15.145,11.131,.018,4.333);
  for(const x of [-3.721,2.642]) {
    box(m.paint,x,floor+.327,16.647,2.826,.484,.886);
    box(m.marble,x,floor+.583,16.965,2.846,.571,.207);
    for(const s of pair) {
      box(m.marble,x+s*.664,floor+.475,16.555,1.279,.147,.78);
      box(m.paint,x+s*1.335,floor+.617,16.597,.17,.416,.872);
      box(m.sill,x+.631*s,floor+.694,16.802,.657,.393,.155);
    }
    round(m.ink,x,15.018,floor+.012,floor+.389,.203,.331,10);
    round(m.marble,x,15.018,floor+.383,floor+.438,.584,.584,14);
    tea(k,x+.215,floor+.437,15.119);
    box(m.navy,x-.187,floor+.456,14.948,.277,.042,.213);
    lounge(k,x-.993,13.938,pi+.416);
    lounge(k,x+.957,13.938,pi-.416);
  }
  for (const x of [-.354,5.728]) {
    box(m.paint,x,floor+.268,16.313,1.718,.537,.769);
    box(m.ink,x,floor+.528,16.314,1.596,.052,.656);
    for(let i=-1;i<=1;i++) cluster(k,x+i*.518,floor+.542,16.3,.352,.394+i*.082,10);
  }
}

function meeting(k: Kit) {
  const {m,box,arch,sweep,round}=k;
  const x=14.361;
  box(m.carpet,x,floor+.007,8.611,9.028,.014,9.668);
  // Curved transparent returns round the inside edges of the seating
  // areas. The opening in the west jamb is 2 m wide.
  partition(k,14.807,3.641,floor,2.748,9.823);
  partition(k,15.074,13.379,floor,2.776,9.436);
  partition(k,9.871,5.651,floor,2.749,4.062,pi/2);
  partition(k,9.871,11.298,floor,2.749,2.891,pi/2);
  sweep(m.clear,10.497,12.753,[[.626,floor+.078],[.626,ceiling-.045]],-pi/2,0,8);
  for (const h of [floor+.073,ceiling-.057])
    arch(m.mullion,10.497,12.753,h,.661,.074,.115,-pi/2,0,8);
  box(m.walnut,x,floor+.747,8.619,1.541,.116,4.317);
  box(m.ink,x,floor+.816,8.638,.138,.024,.661);
  // Recessed console at the head of the table. A narrow rail keeps
  // the return of the video wall clear of the glass divider behind it.
  box(m.maple,x,floor+.277,12.996,3.538,.534,.556);
  box(m.walnut,x,floor+.546,12.969,3.576,.041,.603);
  box(m.maple,x,floor+1.584,13.139,3.33,2.026,.199);
  box(m.ink,x,floor+1.618,13.021,2.751,1.572,.098);
  box(m.navy,x,floor+1.619,12.958,2.684,1.493,.033);
  box(m.ink,x,floor+.739,12.984,1.102,.076,.246);
  box(m.sill,x,floor+.646,13.02,.231,.203,.153);
  box(m.blue,x+.508,floor+1.567,12.926,1.289,.889,.018);
  for(let i=0;i<6;i++) {
    box(i===1?m.lime:m.sill,x-.753+.013*i,floor+1.871-.117*i,12.929,.712+.05*i,.04,.011);
    box(m.sill,x+.086+i*.166,floor+1.311+i*.038,12.909,.118,.272+.076*i,.019);
  }
  for(const s of pair) {
    box(m.brass,x+s*1.609,floor+1.573,13.043,.043,1.978,.059);
    box(m.amber,x+s*1.551,floor+1.573,13.017,.045,1.978,.058);
    box(m.ink,x+s*.809,floor+.281,12.714,.021,.417,.019);
    pot(k,x+s*1.299,floor+.566,12.94,.422);
    box(m.alloy,x+s*.058,floor+.829,8.638,.017,.013,.654);
    box(m.brass,x+s*.733,floor+.694,8.626,.033,.062,4.297);
    box(m.walnut,x,floor+.363,8.619+s*1.428,1.076,.724,.193);
    for(let i=-1;i<=1;i++) {
      const v=8.616+i*1.289,u=x+s*.514;
      chair(k,x+s*1.137,v,-s*pi/2);
      box(m.ink,u,floor+.811,v,.396,.012,.628);
      box(m.paint,u,floor+.823,v-.044,.257,.019,.356);
      m.brass.strut([u-.085,floor+.829,v+.204],[u+.083,floor+.829,v+.204],.011,6);
      if(i!==s) tea(k,x+s*.251,floor+.808,v+.296);
    }
    // Leave the aisle aligned with the opening in the glass return.
    const beds=s===1?[[8.628,6.747,8]]:[[6.345,2.164,3],[10.946,2.173,3]];
    for(const [z,d,count] of beds) {
      const u=x+s*3.587;
      box(m.paint,u,floor+.263,z,.641,.523,d);
      box(m.ink,u,floor+.525,z,.564,.024,d-.09);
      for(let i=0;i<count;i++) {
        const v=z+(i+.5-count/2)*(d-.181)/count;
        cluster(k,u,floor+.534,v,.463,.748+.096*(i%4),9);
      }
    }
  }
  box(m.paint,x,ceiling-.084,8.588,4.553,.161,6.571);
  box(m.lamp,x,ceiling-.178,8.588,4.169,.036,6.177);
  for(const s of pair) round(m.sill,x+s*1.672,11.117,ceiling-.233,ceiling-.18,.074,.079,8);
}

function workstations(k: Kit) {
  const { m,box,panel }=k;
  const x=-12.966;
  for (const s of pair) {
    const u=s*12.926;
    box(m.carpet,u,floor+.008,-9.422,12.426,.016,11.557);
    for(let i=0;i<2;i++) {
      const z=-11.944+i*4.489;
      box(m.maple,u,floor+.741,z,4.529,.074,1.512);
      box(m.sill,u,floor+1.004,z,4.278,.452,.058);
      for(const e of pair) {
        box(m.paint,u+e*2.121,floor+.368,z,.119,.736,1.395);
        const f=localFace(u,z+e*.129,e===1?0:pi);
        for (const j of pair) {
          station(k,f,j*.996);
          chair(k,u+j*.996,z+e*1.239,e===1?0:pi,true);
        }
        panel(m.alloy,f,0,floor+.836,.123,.368,.131,.174);
      }
      pot(k,u,floor+.779,z+.42,.378);
    }
    box(m.paint,u,floor+.506,-15.243,5.417,1.016,.771);
    box(m.maple,u,floor+1.061,-15.243,5.496,.095,.825);
    pot(k,u+1.482,floor+1.107,-15.26,.47);
  }
  // An enclosed study on the northwest return faces an operable window.
  partition(k,-10.084,1.259,floor,2.81,3.505,pi/2);
  partition(k,-10.084,8.431,floor,2.81,7.093,pi/2);
  partition(k,-14.966,-.528,floor,2.81,9.793);
  partition(k,-14.963,11.946,floor,2.81,9.794);
  box(m.carpet,-14.912,floor+.006,5.841,9.554,.012,12.115);
  box(m.maple,x-1.404,floor+.742,5.229,1.037,.075,2.771);
  for(const s of pair) {
    box(m.paint,x-1.403,floor+.374,5.229+s*1.196,.927,.741,.113);
    chair(k,x-.217,5.229+s*.602,-pi/2);
  }
  const face=localFace(x-1.463,5.229,pi/2);
  station(k,face,0);
  chair(k,x-2.426,5.229,pi/2,true);
  tea(k,x-1.111,floor+.781,6.189);
  box(m.navy,x-1.147,floor+.797,5.431,.289,.031,.36);
  box(m.paint,x-1.141,floor+.813,5.459,.259,.022,.329);
  pot(k,-17.877,floor+.012,9.817,1.824);
  pot(k,-18.14,floor+.012,.736,1.177);
  for(let i=0;i<5;i++) box(m.paint,-14.873,floor+.417+i*.408,11.656,4.633,.082,.384);
  for(const s of pair) box(m.paint,-14.872+s*2.282,floor+1.001,11.665,.086,2.002,.379);
  for(let i=0;i<4;i++) {
    const y=floor+.457+i*.408;
    const left=i%2===0?-16.621:-14.387;
    for(let j=0;j<8;j++) {
      const h=.252+.018*((j+2*i)%6);
      box(j%3?m.navy:m.walnut,left+j*.131,y+h/2,11.6,.113,h,.189);
      box(m.paint,left+j*.131,y+h-.074,11.502,.089,.037,.011);
    }
    box(m.brass,-14.87,y-.034,11.455,4.512,.026,.027);
  }
  pot(k,-16.231,floor+1.676,11.551,.28);
  pot(k,-13.536,floor+2.09,11.661,.49);
}

export function upperOffice(k: Kit) {
  clouds(k);
  lifts(k,floor,true);
  bar(k);
  loungeZone(k);
  meeting(k);
  workstations(k);
}
