import * as THREE from 'three';
import { both, oval, pi } from './space-bund-regent-interiors-kit';
import type { Joinery } from './space-shanghai-broadway-room-kit';

function bathtub(k:Joinery) {
  const {m,bowl,piece,disc,rod,tube,place,pane,ball}=k;
  piece(m.shale,0,.036,0,.791,.072,1.73,.032);
  bowl(m.satin,0,0,0,[[.398,.067,.861],[.416,.107,.888],[.419,.503,.889],
    [.444,.524,.898],[.448,.548,.906],[.437,.562,.898],[.373,.562,.836],
    [.348,.548,.806],[.342,.516,.782],[.292,.239,.732],[.26,.176,.664],
    [.226,.154,.607],[.156,.147,.353],[.016,.146,.028]],36,.277);
  disc(m.satin,0,.145,0,.068,.005);
  disc(m.silver,.006,.152,.504,.045,.007);
  disc(m.ink,.006,.156,.504,.032,.003);
  for(let i=-1;i<=1;i++)piece(m.silver,.006+i*.013,.16,.504,.006,.006,.051);

  // A bath and shower combination is documented by the property. The hose,
  // riser and spout all terminate at the same mixer on the short wall.
  piece(m.shell,0,.366,.968,.903,.393,.132);
  piece(m.shell,-.049,.369,-.946,1.008,.39,.091);
  for(const x of [-.154,.209]) {
    rod(m.silver,[x,.903,1.014],[x,.903,.952],.058);
    if (x>0) rod(m.silver,[x,1.998,1.014],[x,1.998,.952],.038);
  }
  rod(m.silver,[.209,.867,.951],[.209,2.166,.951],.023);
  rod(m.silver,[-.207,.906,.94],[.218,.906,.94],.067);
  rod(m.silver,[-.092,.901,.962],[-.092,.901,.746],.033);
  rod(m.silver,[-.092,.904,.749],[-.092,.862,.749],.04);
  tube(m.silver,[[.019,.878,.923],[.021,.702,.837],[.132,.679,.748],
    [.276,.956,.804],[.257,1.631,.816],[.167,1.853,.874]],.009,21);
  rod(m.silver,[.209,1.927,.957],[.159,1.927,.858],.034);
  rod(m.silver,[.174,1.83,.881],[.129,2.045,.819],.033);
  ball(m.silver,.124,2.082,.813,.081,.085,.039,10,.291);
  ball(m.shale,.123,2.071,.79,.071,.069,.03,10,.291);
  for(let i=0;i<10;i++) {
    const angle=i*2.4, r=.016*Math.sqrt(i);
    ball(m.satin,.122+r*Math.cos(angle),2.067+r*Math.sin(angle),.757+.013*Math.sin(angle),.004,.004,.0035,5);
  }
  // Short fixed glass screen, leaving the near half of the tub open.
  place(.438,0,.564,-pi/2,()=>{
    pane(0,1.279,0,.794,1.424);
    for(const x of [-.394,.394])piece(m.silver,x,1.278,0,.013,1.431,.018);
    for(const y of [.573,1.99])piece(m.silver,0,y,0,.797,.014,.022);
    for(const y of [.782,1.848])piece(m.silver,-.407,y,0,.092,.043,.031,.008);
  });
  for(const z of [-.468,-.139])rod(m.silver,[.406,.437,z],[.48,.437,z],.024);
  rod(m.silver,[.48,.437,-.481],[.48,.437,-.119],.021);
  piece(m.duvet,.511,.314,-.295,.048,.311,.273,.016);
  for(const y of [.182,.202])piece(m.linen,.537,y,-.297,.006,.009,.264);
}

function lavatory(k:Joinery) {
  const {m,turn,bowl,disc,piece,rod,cushion}=k;
  piece(m.satin,0,.59,-.222,.444,.674,.179,.039);
  piece(m.satin,0,.933,-.224,.462,.066,.198,.027);
  disc(m.silver,0,.974,-.218,.043,.016);
  disc(m.satin,-.012,.985,-.214,.019,.008);
  turn(m.satin,0,0,.013,[[.13,.004],[.158,.023],[.12,.156],[.18,.298],[.179,.351]],1.356,20);
  bowl(m.satin,0,0,.073,[[.175,.291,.219],[.19,.36,.259],[.178,.384,.233],
    [.149,.384,.194],[.104,.287,.132],[.044,.253,.069]],24,.837);
  cushion(m.satin,0,.416,.072,.39,.064,.539,0,0,.64);
  for(const s of both) rod(m.silver,[s*.122,.392,-.155],[s*.122,.428,-.155],.024);
  piece(m.silver,.385,.597,-.261,.054,.117,.101,.006);
  rod(m.silver,[.337,.612,-.191],[.456,.612,-.191],.012);
  rod(m.duvet,[.346,.596,-.173],[.445,.596,-.173],.103);
  piece(m.duvet,.394,.527,-.119,.097,.16,.003);
}

function basin(k:Joinery) {
  const {m,piece,bowl,slab,disc,rod,tube,add,rect}=k;
  const h=.847;
  piece(m.wenge,0,.114,0,1.576,.225,.479,.012);
  piece(m.walnut,0,.45,0,1.634,.523,.511);
  for(const side of both) piece(m.walnut,side*.586,.733,0,.462,.074,.509);
  for(const s of both) {
    const x=.393*s;
    piece(m.maple,x,.472,.261,.771,.541,.036,.009);
    rect(m.walnut,x,.473,.286,.687,.449,.019,.017);
    rod(m.gold,[s*.077,.558,.276],[s*.077,.558,.319],.027);
    rod(m.gold,[s*.077,.507,.319],[s*.077,.619,.319],.018);
  }
  slab(m.shale,[[-.86,-.298],[.86,-.298],[.86,.298],[-.86,.298]],.757,.09,[oval(.278,.179,28,0,.043)]);
  piece(m.shale,0,.918,-.267,1.72,.159,.047);
  bowl(m.satin,0,0,.043,[[.278,h-.014,.175],[.296,h+.007,.196],[.295,h+.02,.195],
    [.257,h+.02,.162],[.244,h+.004,.156],[.224,h-.078,.138],[.163,h-.119,.095],
    [.023,h-.131,.017]],28,1);
  disc(m.silver,0,.726,.043,.031,.017);
  tube(m.silver,[[0,.851,-.174],[0,.991,-.174],[0,1.032,-.147],[0,1.021,-.036],[0,1.005,-.029]],.017,13);
  for(const s of both) {
    const x=s*.124;
    disc(m.silver,x,.89,-.173,.024,.088);
    rod(m.silver,[x,.934,-.173],[x+s*.073,.931,-.147],.015);
    disc(m.shell,s*.466,.859,-.116,.062,.023);
    k.turn(m.glass,s*.466,.876,-.116,[[.034,0],[.037,.004],[.039,.103],[.034,.103],[.033,.01]],1,12);
  }
  piece(m.shell,-.553,.866,.133,.44,.035,.163,.009);
  for(let j=0;j<3;j++) {
    const x=-.681+.118*j;
    disc(j===0?m.aqua:m.satin,x,.96,.136,.039,.157,.039,1,12);
    disc(m.linen,x,.967,.136,.041,.07,.041,1,12);
    disc(m.gold,x,1.05,.136,.027,.029);
    piece(m.silver,x,1.072,.141,.018,.016,.063,.004);
  }
  for(let i=0;i<2;i++)piece(m.duvet,.619,.875+.046*i,.115,.306,.049,.234,.021);
  piece(m.linen,.62,.918,.23,.305,.008,.012);
  rect(m.walnut,0,1.603,-.264,1.345,1.104,.061,.086);
  rect(m.gold,0,1.603,-.222,1.224,.984,.021,.015);
  add(m.spa,new THREE.PlaneGeometry(1.186,.947),0,1.603,-.226);
  for(const s of both) {
    piece(m.bronze,s*.759,1.639,-.243,.078,.621,.116);
    piece(m.glow,s*.759,1.644,-.175,.074,.566,.064,.021);
  }
}

function towels(k:Joinery) {
  const {m,piece,rod,place}=k;
  place(3.301,0,1.541,pi/2,()=>{
    for(const s of both) {
      rod(m.silver,[.37*s,1.293,0],[.37*s,1.293,.11],.026);
      rod(m.silver,[.37*s,1.776,0],[.37*s,1.776,.309],.024);
    }
    rod(m.silver,[-.389,1.293,.108],[.389,1.293,.108],.025);
    for(let i=0;i<4;i++) rod(m.silver,[-.389,1.777,.049+.082*i],[.389,1.777,.049+.082*i],.018);
    for(let i=0;i<3;i++) piece(m.duvet,0,1.825+.067*i,.164,.601,.072,.258,.027);
    for (const s of both) {
      const u=.162*s;
      piece(m.duvet,u,1.046,.132,.292,.535,.055,.023);
      piece(m.duvet,u,1.134,.091,.297,.353,.041,.014);
      for(const y of [.813,.842]) piece(m.linen,u,y,.16,.291,.008,.005);
    }
  });
}

export function bathroom(k:Joinery) {
  const {m,place,piece}=k;
  place(.938,0,1.199,0,()=>bathtub(k));
  place(2.571,0,1.89,pi,()=>lavatory(k));
  place(1.755,0,-.596,0,()=>basin(k));
  towels(k);
  // An unraised bath mat extends from the dry area to the side of the tub.
  piece(m.duvet,1.743,.007,.771,.536,.014,.91,.006);
  for(const z of [.366,1.176])piece(m.linen,1.743,.014,z,.512,.002,.019);
}
