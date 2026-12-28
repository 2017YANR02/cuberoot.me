import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { bar, pavilionCentre, reedLamp, terrace } from './space-shanghai-jhotel-sky-detail';
import { coffeeSet, cup, pair, pavilionSet } from './space-shanghai-jhotel-sky-seating';

function espresso(k: Studio) {
  const { m, box, disc } = k;
  // The spouts line up with the drip tray and two cups.
  box(m.smoke,0,.041,0,.734,.083,.433,.016);
  bar(k,m.silver,0,.086,.097,.672,.008,.203);
  for (let i=-9;i<=9;i++) bar(k,m.mirror,i*.033,.093,.114,.009,.008,.141);
  box(m.silver,0,.233,-.132,.721,.365,.206,.027);
  box(m.smoke,0,.348,.038,.77,.123,.44,.036);
  for (const d of both) {
    const x = d*.157;
    disc(m.silver,x,.283,.112,.069,.053,.069,.863,10);
    k.rod(m.mirror,[x,.275,.116],[x+d*.159,.272,.263],.028);
    disc(m.silver,x,.237,.112,.013,.054,.015,1,8);
    k.place(x,.096,.111,d===1 ? 0 : pi, () => cup(k,0,false));
    for (let n=0;n<3;n++) {
      k.add(m.glow,new THREE.CylinderGeometry(.009,.009,.011,8).rotateX(pi/2),x+(n-1)*.042,.347,.257);
    }
  }
  k.tube(m.silver,[[-.333,.32,.125],[-.361,.273,.145],[-.384,.127,.21]],.008,6);
  for (const d of both) for (let i=0;i<3;i++) {
    disc(m.satin,d*(.067+.094*i),.446,0,.041,.071,.041,.72,9);
  }
  k.place(.641,0,0,0,() => {
    box(m.mirror,0,.121,0,.189,.245,.24,.024);
    disc(m.silver,0,.257,0,.103,.071,.103);
    disc(m.glass,0,.392,0,.094,.215,.094,1.21,12);
    disc(m.walnut,0,.362,0,.084,.142,.084,1.176,12);
    disc(m.smoke,0,.501,0,.117,.022,.117,1,12);
  });
}

function service(k: Studio) {
  const { m, disc, place } = k;
  place(16.477,0,-12.896,0,() => {
    bar(k,m.walnut,0,1.96,0,3.74,3.921,.319,.57);
    bar(k,m.mirror,0,1.996,.163,3.538,3.071,.072,.52);
    for (const s of both) {
      bar(k,m.gold,s*1.795,2.363,.252,.045,2.287,.197);
      bar(k,m.glow,s*1.672,2.357,.216,.026,2.278,.027);
    }
    bar(k,m.washed,0,.536,.259,3.68,1.047,.556,.59);
    bar(k,m.shell,0,1.076,.255,3.769,.047,.635,.52);
    for (let i=0;i<3;i++) {
      const y=1.701+i*.538;
      bar(k,m.gold,0,y,.278,3.525,.036,.305);
      bar(k,m.glow,0,y-.021,.332,3.498,.021,.08);
      for (let j=0;j<7;j++) {
        const x = (j-3)*.418+(i%2)*.064;
        const r = j%2 ? .073 : .097;
        disc(i%2 ? m.smoke : m.tea,x,y+.151,.325,r,.266,r,1.017,10);
        disc(m.gold,x,y+.291,.325,r+.002,.024,r+.002,1,10);
        bar(k,m.shell,x,y+.146,.325+r*.99,.073,.102,.007);
      }
    }
    place(-.41,1.1,.273,0, () => espresso(k));
    for (let i=0;i<4;i++) {
      disc(m.satin,.879,1.11+.026*i,.312,.121,.022,.121,1.071,12);
    }
    disc(m.silver,1.335,1.215,.303,.113,.233,.113,.81,12);
    for (let i=0;i<6;i++) {
      const x=1.327+.077*Math.cos(i*2.39);
      k.rod(m.leaf,[1.334,1.321,.301],[x,1.594+i*.042,.33],.008,.007,false);
      k.ball(i%3 ? m.garnet : m.washed,x,1.597+i*.042,.344,.061,.061,.064,7);
    }
  });
  place(16.471,0,-10.693,0,() => {
    bar(k,m.smoke,0,.061,0,2.783,.121,.588);
    bar(k,m.walnut,0,.552,0,2.951,.887,.643,.416);
    for (let n=0;n<31;n++) bar(k,m.gold,(n-15)*.095,.543,.328,.014,.824,.014);
    bar(k,m.glow,0,.945,.34,2.883,.034,.038);
    bar(k,m.shell,0,1.022,0,3.018,.082,.841,.56);
    place(-.849,1.063,-.06,0,() => cup(k,.277,true));
    bar(k,m.silver,.368,1.093,.003,.62,.056,.321);
    for (let n=0;n<3;n++) {
      const x=.154+.21*n;
      disc(m.ochre,x,1.158,.017,.078,.073,.074,.907,12);
      disc(m.satin,x,1.205,.017,.069,.028,.069,.964,12);
      k.ball(m.garnet,x,1.238,.017,.023,.024,.023,6);
    }
    for (const z of both) k.pane(.366,1.242,z*.161,.643,.31);
    k.pane(.366,1.394,0,.664,.347,true);
    for (const s of both) for (const d of both) {
      bar(k,m.gold,.366+s*.322,1.243,.16*d,.011,.318,.011);
    }
  });
}

export function lobbyLounge(k: Studio) {
  k.place(0,terrace,0,0,() => {
    k.place(pavilionCentre[0],.063,pavilionCentre[1],0, () => pavilionSet(k));
    pair(k,.12,2.843,pi/2-.05,1);
    pair(k,.408,-5.091,pi/2-.346);
    pair(k,.799,-7.436,pi/2-.23,1);
  });
  // Eight four-seat settings plus four pairs and four seats under the
  // arches give the 44 places recorded on the hotel's Lobby Lounge page.
  coffeeSet(k,3.407,-2.43,0,2);
  coffeeSet(k,5.783,-4.941,-pi/2,1);
  coffeeSet(k,3.575,-7.418,pi);
  coffeeSet(k,5.868,-10.777,-pi/2,1);
  for (const x of [9.956,13.196]) {
    coffeeSet(k,x,-7.164,pi);
    coffeeSet(k,x,-11.257,0,x<11 ? 2 : 1);
  }
  pair(k,16.701,-7.186,pi/2);
  reedLamp(k,4.717,-3.411,.882);
  reedLamp(k,4.835,-6.452,1.38);
  reedLamp(k,4.681,-9.167,.913);
  for (const z of [-7.047,-11.224]) reedLamp(k,11.567,z,-.55);
  service(k);
}
