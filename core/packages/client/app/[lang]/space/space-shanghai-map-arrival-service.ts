import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { mapStone } from './space-shanghai-map-stone';
import { at, lobbyFloor as floor, type ArrivalKit } from './space-shanghai-map-arrival-kit';

function stanchions({m,bar,drum}:ArrivalKit,u:number,d:number,v:number,e:number,n:number) {
  const y=floor+.907;
  for (let i=0;i<=n;i++) {
    const x=u+(v-u)*i/n,z=d+(e-d)*i/n;
    drum(m.dark,x,z,floor+.019,.16,.038,.18);
    drum(m.dark,x,z,floor+.477,.022,.897,.025,8);
    drum(m.dark,x,z,y+.009,.038,.111,.038,8);
  }
  bar(m.dark,at(u,d,y),at(v,e,y),.011,.059);
}

// The 1F ticket counter is on the visitor's left when arriving at Door 1.
// The service-side glass is retained, but there is no route to the basement.
function ticketDesk(k:ArrivalKit) {
  const {m,slab,box,drum,pane,label}=k;
  slab(m.shadow,3.169,3.924,12.811,25.652,floor,.261);
  slab(m.white,3.12,3.991,12.762,25.697,.242,1.01);
  slab(m.white,3.121,3.99,14.883,25.698,1.008,1.242);
  slab(m.marble,3.023,4.063,14.892,25.734,1.236,1.283);
  slab(m.marble,3.022,4.063,12.727,14.893,1.006,1.054);
  box(m.warm,3.98,20.33,1.218,.046,10.759,.019);
  box(m.bronze,3.975,19.241,.252,.044,12.922,.044);
  for(let i=1;i<6;i++) box(m.grey,3.996,12.762+i*2.154,.747,.012,.011,.92);
  label('Tickets',3.992,15.986,.811,-Math.PI/2,1.042,.169);
  for (const d of [13.947,17.419,20.838,24.213]) {
    const h=d<15?1.054:1.283;
    // Each terminal has a support, a casement and a recessed display.
    box(m.shadow,3.329,d,h+.019,.278,.357,.037);
    box(m.steel,3.282,d,h+.152,.057,.097,.263);
    box(m.dark,3.403,d,h+.302,.078,.59,.351);
    box(m.blue,3.358,d,h+.302,.019,.541,.296);
    box(m.shadow,3.45,d,h+.32,.029,.234,.154);
    box(m.green,3.466,d+.182,h+.213,.014,.021,.012);
    box(m.dark,3.72,d+.533,h+.049,.194,.165,.096);
    box(m.teal,3.736,d+.533,h+.102,.121,.136,.014);
    box(m.page,3.821,d-.572,h+.031,.19,.238,.061);
    box(m.red,3.834,d-.542,h+.063,.147,.064,.006);
    drum(m.dark,2.399,d,.371,.051,.47,.061,8);
    drum(m.shadow,2.399,d,.163,.24,.052,.267,10);
    drum(m.recess,2.399,d,.615,.249,.102,.226,14);
  }
  // Black-framed screen and the storage fronts below the long slot.
  slab(m.white,1.016,1.507,11.831,26.468,floor,.939);
  pane(1.515,11.871,1.515,26.451,.936,1.983);
  for (let i=0;i<=8;i++) box(m.dark,1.516,11.871+i*1.8225,1.454,.042,.04,1.071);
  box(m.dark,1.516,19.163,1.988,.056,14.641,.045);
  box(m.grey,1.516,19.163,.956,.074,14.621,.05);
  // Self-serve ticket printers before the counter, each with a low tray.
  for(const d of [7.591,8.706,9.821]) {
    slab(m.shadow,.713,1.206,d-.373,d+.373,floor,.252);
    slab(m.white,.682,1.251,d-.409,d+.409,.248,2.179);
    box(m.dark,1.265,d,1.527,.045,.652,.819);
    box(m.blue,1.293,d,1.545,.017,.587,.699);
    box(m.page,1.304,d-.074,1.582,.011,.332,.42);
    box(m.red,1.312,d-.076,1.399,.012,.326,.044);
    box(m.dark,1.253,d,.876,.019,.471,.113);
    box(m.steel,1.342,d,.819,.221,.485,.022);
    box(m.green,1.256,d,.977,.018,.083,.023);
  }
  stanchions(k,5.657,14.901,5.657,22.711,4);
  stanchions(k,10.348,13.882,10.348,25.61,6);
  stanchions(k,12.104,16.029,12.104,27.741,6);
}

function controlPoint(k:ArrivalKit) {
  const {m,box,drum,slab,pane}=k;
  // Four lanes, with the wider last lane left free for pushchairs.
  for (const d of [30.489,34.549,38.609,42.669,47.472]) {
    stanchions(k,8.046,d,13.325,d,3);
    box(m.shadow,17.799,d,.222,1.463,.362,.152);
    box(m.steel,17.799,d,.779,1.425,.322,.985);
    box(m.dark,17.799,d,1.274,1.435,.319,.079);
    box(m.green,17.147,d,1.315,.132,.215,.017);
    box(m.dark,17.256,d,1.396,.219,.207,.143);
    box(m.teal,17.141,d,1.396,.021,.154,.098);
    pane(17.573,d+.008,18.657,d+.008,.28,1.555);
    box(m.steel,18.625,d,.899,.055,.048,1.349);
  }
  for (const d of [32.519,36.579,40.639]) {
    for (const side of [-1,1]) {
      const e=d+side*.739;
      box(m.recess,14.827,e,1.282,.543,.119,2.289);
      box(m.shadow,14.827,e+side*.044,.173,.709,.272,.075);
      box(m.steel,14.827,e+side*.061,1.323,.439,.042,2.163);
      box(m.green,14.55,e,2.187,.015,.042,.162);
    }
    box(m.recess,14.827,d,2.524,.532,1.596,.206);
    box(m.green,14.555,d,2.516,.016,.171,.032);
    // Conveyor and tray return sit between the lanes.
    const e=d+1.294;
    slab(m.steel,13.735,16.924,e-.39,e+.39,.801,.915);
    slab(m.dark,13.739,16.911,e-.331,e+.331,.908,.941);
    for (const x of [13.884,16.805]) for(const s of [-1,1])
      box(m.shadow,x,e+s*.316,.475,.061,.078,.68);
    for (const s of [-1,1]) box(m.grey,15.364,e+s*.349,1.283,1.408,.082,.753);
    box(m.grey,15.364,e,1.685,1.408,.779,.084);
    for(let j=-4;j<=4;j++) box(m.dark,14.699,e+j*.069,1.318,.048,.063,.647);
    for (let j=0;j<5;j++) {
      const x=13.861+j*.15;
      k.g.add(new THREE.CylinderGeometry(.038,.038,.65,8,1,true).rotateX(Math.PI/2),m.steel,at(x,e,.941));
    }
  }
  // Freestanding directory at the cross aisle, facing arriving visitors.
  box(m.white,6.262,37.281,.225,2.629,.528,.178);
  box(m.white,6.262,37.328,.572,2.512,.314,.624);
  k.label('in',5.494,37.155,.645,0,.472,.431);
  mapStone(k.g,localFace(6.673,-37.1,0),1.612,.303,1.407,m.white,m.dark,'banner');
  for (const d of [30.347,46.99]) {
    const u=8.12;
    drum(m.dark,u,d,.178,.237,.074,.277);
    box(m.steel,u,d,.633,.047,.047,.852);
    box(m.dark,u,d,1.43,.561,.052,.767);
    box(m.page,u,d-.028,1.43,.514,.017,.723);
    box(m.red,u,d-.04,1.689,.417,.012,.072);
    for(let j=0;j<4;j++) box(m.shadow,u-.043,d-.041,1.502-j*.072,.32-.026*j,.012,.012);
  }
}

export function ticketHall(kit:ArrivalKit) {
  ticketDesk(kit);
  controlPoint(kit);
}
