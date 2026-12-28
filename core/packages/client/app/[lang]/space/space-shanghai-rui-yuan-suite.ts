import { localFace, type Face } from './space-shanghai-block';
import { book, chair, lamp, plant } from './space-shanghai-rui-yuan-fittings';
import { pi, sides, suite as y, type Kit } from './space-shanghai-rui-yuan-kit';
import type { Vec3 } from './space-state';

const clearHeight = 2.69;

// Use the same reveal dimensions as the open bays in the tower. The first
// west sash stacks behind the second, leaving a 1.02 m opening to the loggia.
function windows(k: Kit) {
  const { m,box,pane,beam }=k;
  function bank(f: Face, start:number, end:number, glazing: number[][], turn:number) {
    let left=start;
    for(const [a,b,sill,n] of glazing) {
      const moving = sill === .09;
      const panel=(l:number,r:number,lo:number,hi:number)=>{
        box(m.plaster,...f((l+r)/2,y+(hi+lo)/2,-.208),r-l,hi-lo,.127,0,turn);
      };
      panel(left,a,0,clearHeight);
      panel(a,b,0,sill);
      panel(a,b,2.64,clearHeight);
      for(const h of [sill,2.63]) beam(m.bronze,f(a,y+h,-.169),f(b,y+h,-.169),.054,.047);
      const step=(b-a)/n;
      for (let i=0;i<=n;i++) {
        const u=a+step*i;
        beam(m.bronze,f(u,y+sill,-.164),f(u,y+2.64,-.164),.049,.042);
        if (i && (!moving || i>1)) pane(m.clear,f,u-step,u,y+sill+.012,y+2.619,-.17);
      }
      if (!moving) {
        box(m.marble,...f((a+b)/2,y+sill-.011,-.247),b-a,.033,.344,0,turn);
        for (const s of sides) {
          const centre=s<0?a-.065:b+.065;
          // Two hangs of folded linen, gathered behind the reveal.
          for (let j=-3;j<=3;j++) {
            const u=centre+j*.044;
            const depth=-.395+.04*Math.cos(j*2.73);
            const shade=j%3===0?m.cloth:m.linen;
            beam(shade,f(u,y+.083,depth),f(u,y+2.661,depth+.013),.066,.094);
          }
        }
      } else {
        const u=a+step;
        box(m.bronze,...f(u+.047,y+1.043,-.248),.032,.277,.042,0,turn);
        box(m.aluminium,...f(u+step/2,y+2.46,-.176),step,.037,.029,0,turn);
      }
      left=b;
    }
    box(m.plaster,...f((left+end)/2,y+clearHeight/2,-.208),end-left,clearHeight,.127,0,turn);
  }
  bank(localFace(0,-7.82,pi),16.62,24.642,[[17.08,19.76,.52,2],[20.51,24.26,.27,3]],pi);
  bank(localFace(-24.92,0,pi/2),-7.82,2.07,[[-7.13,-4.99,.09,2],[-3.93,-1.86,.65,2],[.03,1.94,.92,2]],pi/2);
  // The corner section is deeper than the return of the south balconies.
  // The stem is inboard of the handrail, out of the viewing slot.
  plant(k,-25.554,y,-4.957,.897,m.stone);
  k.disc(m.wood,-26.132,y+.613,-5.884,.24,.047);
  k.disc(m.bronze,-26.132,y+.303,-5.884,.029,.588,.056,8);
  k.disc(m.bronze,-26.132,y+.026,-5.884,.163,.049);
}

function envelope(k: Kit) {
  const { box,m,disc }=k;
  const wall=(x:number,z:number,w:number,d:number)=>box(m.plaster,x,y+clearHeight/2,z,w,clearHeight,d);
  // A common floor takes the visitor from the lift to the living room.
  // The vestibule is separated by the front door, with an open return.
  box(m.oak,-19.345,y-.1,-2.85,11.09,.2,9.93);
  box(m.marble,-12.197,y-.088,-.087,3.206,.176,4.388);
  box(m.plaster,-19.337,y+2.774,-2.86,11.172,.168,9.952);
  box(m.plaster,-12.197,y+2.763,-.087,3.206,.146,4.388);
  wall(-19.28,2.044,11.06,.131);
  wall(-12.18,2.025,3.19,.146);
  wall(-10.684,-.1,.143,4.36);
  wall(-12.242,-2.209,3.051,.16);
  wall(-13.824,-4.185,.15,7.21);
  wall(-13.824,1.35,.15,1.302);
  wall(-15.197,-7.673,2.832,.16);
  wall(-16.612,-4.993,.129,5.454);
  wall(-20.16,-4.972,.132,5.366);
  wall(-17.626,-2.314,2.139,.138);
  wall(-14.52,-3.192,1.295,.134);
  for (const [x,z,w,turn] of [[-19.411,-2.314,1.432,0],[-15.833,-3.192,1.344,0],[-13.824,.055,1.29,pi/2]]) {
    const f=localFace(x,z,turn);
    box(m.plaster,...f(0,y+2.467),w,.449,.157,0,turn);
    for (const s of sides) box(m.wood,...f(s*(w/2-.037),y+1.125),.085,2.25,.185,0,turn);
    box(m.wood,...f(0,y+2.25),w,.075,.182,0,turn);
  }
  box(m.wood,-14.427,y+1.105,.606,1.183,2.21,.063);
  box(m.brass,-14.851,y+1.029,.552,.164,.025,.089);
  box(m.wood,-17.993,y+1.1,-2.185,1.296,2.21,.047);
  box(m.brass,-18.47,y+1.048,-2.142,.025,.287,.058);
  box(m.blue,-15.833,y+.011,-4.197,1.1,.023,.676);
  // Dark lift reveal and paired brushed metal leaves.
  box(m.dark,-12.27,y+1.167,-2.108,1.822,2.325,.083);
  for (const s of sides) box(m.aluminium,-12.27+s*.387,y+1.075,-2.051,.765,2.144,.057);
  box(m.brass,-11.18,y+1.261,-2.109,.159,.401,.071);
  box(m.lamp,-11.18,y+1.306,-2.061,.048,.03,.023);
  for (const [x,z] of [[-23.11,-5.71],[-22.41,-3.56],[-22.35,.46],[-19.43,-1.048],
    [-17.99,.783],[-15.703,-5.732],[-15.416,-.113],[-12.123,-.306],[-19.193,-4.986]]) {
    disc(m.bronze,x,y+2.682,z,.101,.022,.101,12);
    disc(m.lamp,x,y+2.662,z,.077,.024,.077,12);
  }
}

function bedroom(k: Kit) {
  const { box,m,batch }=k;
  const z=-5.283;
  box(m.oak,-16.764,y+.66,z,.151,1.32,3.83,.039);
  box(m.lamp,-16.754,y+1.327,z,.059,.026,3.73);
  box(m.wood,-17.841,y+.159,z,2.024,.283,1.888,.072);
  box(m.linen,-17.839,y+.413,z,2.116,.335,1.99,.124);
  // Pinch the quilt at the pillows and turn the lower hem down at each
  // side. The last row falls over the foot of the bed.
  const quilt=(i:number,j:number):Vec3=>{
    const u=i/15, v=j/18;
    const x=-17.317-1.526*u-.089*Math.sin(u*pi/2);
    const fold=.011*Math.sin(v*27+5*Math.sin(u*6))+.017*Math.cos(u*9+v*7);
    const edge=Math.pow(Math.abs(2*v-1),16);
    return [x,y+.687+fold-.297*edge-.286*u**23,z+2.183*(v-.5)+fold*.32];
  };
  for(let i=0;i<15;i++) for(let j=0;j<18;j++) {
    batch(i===2?m.cloth:m.linen).quad(quilt(i,j),quilt(i+1,j),quilt(i+1,j+1),quilt(i,j+1));
  }
  for (const s of sides) {
    box(m.linen,-17.102,y+.666,z+s*.452,.593,.203,.834,.099,0,.038*s);
    box(m.cloth,-17.266,y+.728,z+s*.439,.326,.15,.531,.072,0,-.076*s);
    const t=z+s*1.399;
    box(m.wood,-17.079,y+.228,t,.393,.42,.514);
    box(m.oak,-17.083,y+.479,t,.491,.087,.619,.031);
    box(m.brass,-17.293,y+.334,t,.039,.027,.139);
    lamp(k,-17.067,y+.524,t,.772);
  }
  box(m.oak,-17.797,y+1.244,-2.701,2.192,2.465,.527);
  for(let i=0;i<3;i++) {
    const x=-18.523+.733*i;
    box(m.cloth,x,y+1.259,-2.98,.711,2.39,.031);
    box(m.brass,x+.269,y+1.031,-3.03,.032,.346,.076);
  }
}

function bathroom(k: Kit) {
  const { m,box,disc,oval,beam }=k;
  box(m.marble,-15.222,y+.012,-5.431,2.603,.026,4.29);
  // The rim surrounds an open well with a visible waste and a raised spout.
  box(m.linen,-15.275,y+.116,-7.02,2.058,.201,.945,.078);
  for (const s of sides) {
    box(m.linen,-15.275,y+.352,-7.02+s*.413,2.081,.528,.142,.046);
    box(m.linen,-15.275+s*.968,y+.354,-7.02,.161,.523,.777,.055);
  }
  disc(m.aluminium,-14.57,y+.223,-7.02,.049,.017);
  beam(m.aluminium,[-14.309,y+.575,-7.02],[-14.309,y+.783,-7.02],.038,.038,6);
  beam(m.aluminium,[-14.309,y+.781,-7.02],[-14.554,y+.781,-7.02],.038,.038,6);
  box(m.oak,-14.192,y+.437,-4.156,.542,.734,1.578);
  box(m.marble,-14.22,y+.832,-4.156,.662,.084,1.676,.026);
  oval(m.linen,-14.284,y+.883,-4.149,.237,.108,.358);
  box(m.aluminium,-14.059,y+1.021,-4.149,.041,.29,.031);
  box(m.aluminium,-14.15,y+1.167,-4.149,.218,.039,.031);
  box(m.dark,-13.942,y+1.689,-4.149,.062,1.088,1.569);
  box(m.aluminium,-13.986,y+1.699,-4.149,.031,1.014,1.498);
  box(m.lamp,-14.046,y+2.277,-4.149,.142,.065,1.519);
  box(m.linen,-14.044,y+.421,-5.75,.201,.693,.442,.06);
  oval(m.linen,-14.326,y+.281,-5.75,.372,.213,.229);
  oval(m.plaster,-14.336,y+.467,-5.75,.354,.051,.226);
}

function sittingRoom(k: Kit) {
  const { m,box,disc,beam }=k;
  // A low TV unit and paired cushions leave the whole north window open.
  box(m.blue,-22.293,y+.012,-3.433,3.841,.024,2.94);
  for (let i=-3;i<=3;i++) box(m.cloth,-22.271,y+.0253,-3.393+i*.39,3.709,.003,.019);
  box(m.wood,-23.911,y+.142,-3.407,.824,.193,2.53,.049);
  box(m.cloth,-24.289,y+.521,-3.407,.212,.78,2.56,.089);
  for(const s of sides) {
    box(m.cloth,-23.893,y+.333,-3.407+s*.531,.753,.212,1.039,.094);
    box(m.cloth,-24.114,y+.622,-3.407+s*.532,.253,.565,1.04,.113);
    box(m.cloth,-23.929,y+.389,-3.407+s*1.165,.951,.505,.191,.079);
    box(s<0?m.blue:m.red,-23.985,y+.644,-3.407+s*.836,.251,.435,.431,.111,0,.21*s);
  }
  box(m.oak,-20.594,y+.275,-4.697,.474,.416,2.612,.042);
  box(m.dark,-20.599,y+.984,-4.697,.082,1.026,1.792,.021);
  box(m.bronze,-20.645,y+.986,-4.697,.014,.965,1.727);
  for(const s of sides) {
    box(m.wood,-20.831,y+.292,-4.697+s*.919,.032,.313,.69);
    box(m.brass,-20.853,y+.345,-4.697+s*.924,.019,.024,.164);
    for(const t of sides) box(m.wood,-22.359+s*.262,y+.218,-3.57+t*.564,.051,.396,.051);
  }
  box(m.oak,-22.359,y+.434,-3.57,.711,.064,1.317,.032);
  book(k,-22.306,y+.466,-3.948,m.blue,.187);
  disc(m.wood,-22.351,y+.483,-3.275,.132,.022);
  disc(m.linen,-22.351,y+.563,-3.275,.072,.139,.058);
  disc(m.dark,-22.351,y+.633,-3.275,.059,.004);
  plant(k,-20.667,y,-7.008,1.287,m.stone);

  // Shelved writing niche seen beside the bedroom in the 98 m² listing.
  box(m.oak,-14.314,y+.754,-1.866,.806,.074,1.911,.028);
  for (const z of [-1.042,-2.678]) box(m.oak,-14.391,y+.372,z,.657,.735,.051);
  for(const h of [1.414,1.838,2.262]) {
    box(m.oak,-14.088,y+h,-1.906,.329,.052,1.939);
    box(m.lamp,-14.192,y+h-.033,-1.906,.046,.017,1.825);
  }
  for (let i=0;i<6;i++) box(i%2?m.wood:m.blue,-14.072,y+1.582,-2.581+i*.062,.216,.282,.052);
  book(k,-14.372,y+.792,-1.952,m.red,.176);
  chair(k,-15.137,y,-1.853,-pi/2,m.cloth);
  disc(m.bronze,-14.247,y+.812,-1.232,.119,.037);
  beam(m.bronze,[-14.247,y+.815,-1.232],[-14.178,y+1.276,-1.222],.028);
  beam(m.bronze,[-14.178,y+1.276,-1.222],[-14.441,y+1.229,-1.402],.049,.021);
}

function kitchen(k: Kit) {
  const { m,box,disc }=k;
  box(m.wood,-22.704,y+.4,1.624,3.913,.799,.61);
  box(m.marble,-22.693,y+.857,1.605,3.948,.097,.696,.025);
  for(let i=0;i<6;i++) {
    const x=-24.303+i*.638;
    box(m.oak,x,y+.446,1.28,.618,.684,.051);
    box(m.brass,x,y+.683,1.239,.214,.025,.042);
    box(m.oak,x,y+1.949,1.742,.624,.817,.397);
  }
  box(m.lamp,-22.675,y+1.518,1.698,3.758,.029,.044);
  box(m.aluminium,-23.847,y+.903,1.624,.735,.029,.436);
  box(m.bronze,-23.847,y+.921,1.624,.658,.012,.373);
  box(m.aluminium,-23.473,y+1.074,1.769,.036,.349,.036);
  box(m.aluminium,-23.609,y+1.246,1.769,.308,.039,.039);
  box(m.dark,-22.115,y+.914,1.598,.974,.025,.529,.012);
  for (const s of sides) disc(m.bronze,-22.115+s*.219,y+.936,1.598,.163,.021);
  // A small kettle, a wood chopping board and a steel cooker hood.
  box(m.oak,-23.013,y+1.076,1.832,.33,.339,.046,.021,.217,-.073);
  disc(m.bronze,-21.239,y+.931,1.444,.113,.043,.118);
  disc(m.aluminium,-21.239,y+1.04,1.444,.076,.183,.095);
  disc(m.bronze,-21.239,y+1.139,1.444,.087,.027);
  k.beam(m.aluminium,[-21.31,y+1.028,1.444],[-21.397,y+1.103,1.444],.061,.057,8);
  k.batch(m.bronze).chain([[-21.163,y+.987,1.444],[-21.09,y+.99,1.444],[-21.091,y+1.117,1.444],[-21.165,y+1.117,1.444]],.023,6);
  box(m.aluminium,-22.117,y+1.489,1.596,1.042,.067,.579,.018);
  for(let i=0;i<8;i++) box(m.bronze,-22.117,y+1.453,1.406+i*.049,.729,.009,.014);
  box(m.aluminium,-20.281,y+1.029,1.56,.768,2.032,.744,.031);
  box(m.bronze,-20.281,y+.761,1.18,.74,.032,.016);
  box(m.bronze,-20.56,y+1.213,1.16,.033,.58,.039);
  box(m.wood,-17.496,y+1.584,1.88,2.388,1.102,.081);
  box(m.linen,-17.496,y+1.584,1.829,2.276,1.009,.034);
  for(let i=0;i<5;i++) box(i%2?m.wood:m.blue,-18.217+i*.339,y+1.544,1.804,.252,.474+.17*Math.sin(i*2.71),.014);
  disc(m.wood,-18.103,y+.051,.401,.353,.094,.361);
  disc(m.brass,-18.103,y+.387,.401,.072,.658,.111);
  disc(m.oak,-18.103,y+.755,.401,.62,.079,.614,24);
  for (const s of sides) {
    chair(k,-18.103+s*.898,y,.401,s*pi/2,m.cloth);
    disc(m.linen,-18.103+s*.367,y+.803,.401,.15,.018,.121);
    disc(m.clear,-18.103+s*.296,y+.887,.691,.055,.178,.041,10);
  }
  disc(m.brass,-18.103,y+2.42,.401,.012,.55,.012,6);
  disc(m.lamp,-18.103,y+2.094,.401,.096,.233,.241);
}

export function ruiYuanSuite(k: Kit) {
  envelope(k);
  windows(k);
  sittingRoom(k);
  kitchen(k);
  bedroom(k);
  bathroom(k);
}
