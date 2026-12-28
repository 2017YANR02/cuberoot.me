import { both, pi } from './space-bund-regent-interiors-kit';
import type { Joinery } from './space-shanghai-broadway-room-kit';

// A visitor's October 2026 photo shows a dark mirrored back, metal kettle
// and ice pail, two sealed bottles, ivory cups and one inverted demitasse.
function teaService(k:Joinery) {
  const {m,disc,turn,rod,piece,tube,ring,place}=k;
  piece(m.piano,0,.017,0,1.059,.033,.442,.015);
  for(const s of both)piece(m.gold,s*.528,.028,0,.01,.026,.431,.003);
  // Kettle with a tapered body, rolled lip, pouring spout and loop handle.
  place(-.377,.034,-.079,.193,()=>{
    disc(m.piano,0,.021,0,.094,.042);
    turn(m.silver,0,0,0,[[.087,.036],[.094,.056],[.086,.207],[.077,.24],[.069,.245]],1,19);
    disc(m.piano,0,.241,0,.068,.007,.068,1,16);
    disc(m.silver,0,.253,0,.027,.019);
    tube(m.piano,[[-.06,.226,0],[-.114,.233,0],[-.134,.168,0],
      [-.132,.078,0],[-.076,.058,0]],.015,11);
    tube(m.silver,[[.064,.178,0],[.093,.194,0],[.111,.224,0]],.024,6);
  });
  for (const s of both) {
    const x=s*.074;
    turn(m.glass,x,.034,-.106,[[.021,.001],[.034,.014],[.035,.156],[.031,.188],
      [.017,.21],[.016,.232]],1,13);
    disc(m.satin,x,.129,-.106,.035,.062,.035,1,14);
    disc(m.bronze,x,.132,-.106,.0355,.009,.0355,1,14);
    disc(m.satin,x,.27,-.106,.018,.024);
    place(.321*s,.036,.094,.26*s,()=>{
      disc(m.satin,0,.01,0,.079,.019,.079,1,16);
      turn(m.satin,0,.017,0,[[.021,.003],[.025,.001],[.039,.018],[.046,.084],
        [.044,.089],[.041,.088],[.036,.022],[.014,.018]],1,16);
      ring(m.gold,0,.103,0,.044,.002,.044,false,16);
      tube(m.satin,[[s*.039,.09,0],[s*.069,.091,0],[s*.07,.059,0],[s*.041,.043,0]],.005,8);
    });
  }
  disc(m.shell,0,.044,.093,.069,.019,.069,1,13);
  disc(m.satin,0,.079,.093,.043,.054,.043,.67,12);
  rod(m.silver,[.069,.071,.158],[.105,.069,.045],.005);
  place(.351,.035,-.089,0,()=>{
    disc(m.silver,0,.064,0,.078,.122,.078,1.077,18);
    disc(m.bronze,0,.127,0,.088,.009,.088,1,18);
    disc(m.silver,0,.137,0,.087,.01,.087,1,18);
    disc(m.gold,0,.15,0,.018,.021);
    tube(m.bronze,[[-.082,.087,0],[-.087,.16,0],[-.063,.208,0],
      [.069,.208,0],[.087,.155,0],[.084,.087,0]],.004,13);
  });
}

function cabinet(k:Joinery) {
  const {m,piece,place,rect,rod,handle}=k;
  piece(m.walnut,0,.468,0,1.43,.92,.489);
  piece(m.shale,0,.931,.008,1.486,.055,.529,.011);
  for(const s of both) {
    piece(m.maple,s*.343,.479,.248,.669,.831,.039,.014);
    rect(m.walnut,s*.343,.479,.27,.589,.748,.013,.015);
    handle(s*.054,.674,.283,.138);
    piece(m.walnut,s*.703,1.565,-.034,.051,1.259,.416);
    piece(m.maple,s*.347,2.193,-.024,.684,.549,.427);
    handle(s*.049,2.161,.19,.138);
  }
  piece(m.piano,0,1.432,-.203,1.363,.962,.043);
  piece(m.gold,0,1.877,-.051,1.38,.048,.317);
  piece(m.glow,0,1.847,.055,1.253,.016,.032);
  place(0,.961,.011,0,()=>teaService(k));
  piece(m.glass,0,1.519,-.042,1.348,.018,.306);
  // Tins and a fan of tea packets sit on the glass shelf.
  for(let i=0;i<3;i++) {
    const x=.126*i-.538;
    k.disc(i===1?m.aqua:m.ochre,x,1.593,-.064,.047,.131,.047,1,10);
    k.disc(m.gold,x,1.668,-.064,.05,.026,.05,1,10);
  }
  piece(m.maple,.323,1.56,-.03,.277,.062,.117,.008);
  for(let i=0;i<6;i++)piece(i%2===0?m.leaf:m.satin,.224+i*.04,1.608,-.02,.033,.071,.05,0,.16,-.116);
  rod(m.bronze,[.204,1.591,.043],[.445,1.591,.043],.008);
}

function closet(k:Joinery) {
  const {m,piece,rod,tube,place,disc,cushion}=k;
  for(const s of both)piece(m.walnut,s*.603,1.222,0,.059,2.446,.521);
  piece(m.wenge,0,1.201,-.228,1.18,2.383,.059);
  piece(m.maple,0,2.401,0,1.236,.126,.533);
  piece(m.maple,0,.121,0,1.146,.23,.518);
  piece(m.walnut,0,1.984,0,1.148,.045,.507);
  piece(m.glow,0,1.953,.158,1.031,.018,.021);
  rod(m.gold,[-.582,1.824,.003],[.582,1.824,.003],.032);
  for(let j=0;j<3;j++)place(j*.203-.37,0,0,-.452,()=>{
    tube(m.gold,[[.006,1.731,0],[.006,1.775,0],[-.032,1.803,0],[-.011,1.853,0],
      [.029,1.847,0],[.038,1.808,0]],.004,11);
    for(const s of both)rod(m.maple,[0,1.736,0],[s*.223,1.654,0],.026,.021,false);
    rod(m.maple,[-.223,1.654,0],[.223,1.654,0],.012);
  });
  // Soft terry robe on the right-hand hanger, sash and empty sleeves.
  place(.241,0,.018,.134,()=>{
    rod(m.gold,[0,1.721,0],[0,1.825,0],.011);
    cushion(m.duvet,0,1.177,0,.428,1.113,.204,0,-.015,.39,14);
    for(const s of both) {
      piece(m.duvet,.217*s,1.39,.042,.121,.644,.162,.048,.13,.127*s);
      piece(m.linen,s*.062,1.469,.111,.062,.574,.033,.015,0,-s*.211);
    }
    piece(m.duvet,0,1.155,.099,.461,.085,.092,.033);
    tube(m.duvet,[[-.054,1.117,.123],[.02,1.161,.165],[.043,1.112,.183],[.084,.916,.172]],.021,8);
  });
  piece(m.piano,-.305,.401,.008,.468,.336,.38,.026);
  piece(m.ink,-.305,.415,.207,.402,.257,.015);
  for(let i=0;i<3;i++) for(let j=0;j<3;j++)
    piece(m.grey,-.269+i*.034,.383+j*.034,.224,.028,.024,.009);
  disc(m.gold,-.431,.562,.088,.024,.015);
  for(let j=0;j<2;j++)cushion(m.duvet,0,2.071+.139*j,.013,.907,.155,.362,0,0,.4,14);
}

function luggageRack(k:Joinery) {
  const {m,rod,piece,rect,picture,place}=k;
  for(const s of both) {
    rod(m.walnut,[.308*s,.008,.082],[.308*s,.481,.463],.034,.029,false);
    rod(m.walnut,[.308*s,.008,.46],[.308*s,.481,.083],.034,.029,false);
    rod(m.walnut,[-.32,.474,.273+.187*s],[.32,.474,.273+.187*s],.034,.029,false);
    rod(m.maple,[-.32,.066,.273+.143*s],[.32,.066,.273+.143*s],.021,.023,false);
  }
  for(let i=0;i<5;i++)piece(m.wenge,-.235+.1175*i,.486,.278,.069,.019,.388);
  piece(m.maple,0,.672,.052,.726,.027,.081);
  for (const s of both) piece(m.maple,s*.318,.583,.05,.031,.179,.031);
  place(0,1.523,0,0,()=>picture('tree',.754,.942));
  piece(m.satin,-.593,1.129,.019,.213,.095,.03);
  rect(m.gold,-.593,1.129,.039,.204,.088,.005,.011);
  for(let i=0;i<3;i++)piece(m.plaster,-.651+i*.059,1.124,.042,.052,.059,.014);
}

export function foyer(k:Joinery) {
  k.place(1.112,0,-2.257,0,()=>closet(k));
  k.place(2.535,0,-2.257,0,()=>cabinet(k));
  k.place(5.081,0,1.053,pi/2,()=>luggageRack(k));
}
