import * as T from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Spa } from './space-shanghai-mandarin-spa-kit';
import { bottle, orchid, tea, towels } from './space-shanghai-mandarin-spa-ritual';

function bath(k: Spa) {
  // The rim sits in a low stone plinth. Separate inward-facing liners leave
  // the well open, with the rolled end bolster above a recessed waterline.
  const { m, box, patch }=k;
  box(m.stone,0,.117,0,2.411,.234,1.865);
  box(m.smoke,0,.026,0,2.414,.052,1.871);
  for (const s of both) {
    box(m.stone,0,.472,s*.811,2.412,.492,.259);
    box(m.stone,s*1.078,.472,0,.259,.492,1.36);
    box(m.mosaic,s*.947,.459,0,.028,.507,1.357);
    box(m.mosaic,0,.461,s*.675,1.895,.512,.027);
    box(m.stone,0,.724,s*.824,2.459,.055,.302,.013);
    box(m.stone,s*1.074,.724,0,.311,.055,1.345,.014);
    for (const t of both) {
      k.candle(s*1.054,.7515,t*.811,.05);
      k.disc(m.nickel,s*.51,.755,t*.793,.036,.016);
    }
    k.tube(m.nickel,[[-.482,.75,s*.793],[-.48,.804,s*.791],[-.399,.824,s*.791],
      [.399,.824,s*.791],[.48,.804,s*.791],[.482,.75,s*.793]],.018,12);
  }
  k.plane(m.mosaic,-.94,-.662,.94,.662,.239,true,.24);
  const roll=new T.CylinderGeometry(.112,.112,1.291,20).rotateX(pi/2);
  k.add(m.mosaic,roll,.897,.728,0);
  box(m.nickel,-.089,.767,-.75,.602,.034,.25,.012);
  for (const s of both) {
    const x=-.089+s*.151;
    box(m.dark,x,.75,-.618,.204,.016,.036);
    // Two broad ribbons narrow as the water falls to the surface.
    patch(m.water,6,4,(u,v)=>[
      x+.171*(u-.5)*(1-.21*v),.755-.149*v*v+.004*Math.sin(u*17+v*5),-.629+.195*v,
    ],true);
    patch(m.glass,9,6,(u,v)=>[
      x+.193*(u-.5)*(1-.17*v),.755-.149*v*v+.004*Math.sin(u*40+v*6),-.628+.204*v,
    ],true);
    for (let i=0; i<3; ++i) {
      const r=.067+i*.04;
      k.ring(m.glass,x,.614,-.42,r,.0036,r*.52,false,20);
    }
  }
  patch(m.water,15,10,(u,v)=>[(u-.5)*1.876,.608+.003*Math.cos(34*u)*Math.sin(31*v),(v-.5)*1.342],true);
  k.pane(0,.6145,0,1.862,1.319,true);
  k.disc(m.nickel,.671,.762,.792,.054,.024);
  k.disc(m.nickel,.671,.798,.792,.034,.054);
  k.rod(m.nickel,[.674,.82,.792],[.713,.852,.792],.017);
  k.disc(m.nickel,-.665,.761,.826,.054,.021);
  k.rod(m.nickel,[-.665,.772,.826],[-.725,.961,.826],.034);
  k.rod(m.nickel,[-.725,.949,.826],[-.736,1.022,.81],.062,.024,false);
  tea(k,.595,.7515,-.819);
  orchid(k,-.921,.7515,-.809,.661);
}

function steam(k: Spa) {
  const { m, box }=k;
  k.plane(m.grey,15.88,12.877,18.209,16.31,.018);
  k.plane(m.plaster,15.88,12.877,18.209,16.31,2.728,false);
  box(m.mosaic,18.256,1.371,14.588,.113,2.746,3.517);
  box(m.mosaic,17.059,1.371,12.823,2.407,2.746,.121);
  box(m.stone,17.052,1.371,16.369,2.408,2.746,.122);
  box(m.stone,17.941,.261,14.681,.531,.491,2.988);
  box(m.mosaic,17.908,.529,14.687,.551,.071,3.002,.03);
  box(m.glow,17.677,.352,14.699,.038,.031,2.816);
  k.spot(16.549,2.728,15.826);
  k.disc(m.nickel,17.074,2.602,14.224,.029,.262);
  k.disc(m.nickel,17.074,2.446,14.224,.261,.063,.261,1,24);
  for (let i=0;i<16;++i) {
    const a=i*.392699;
    k.disc(m.dark,17.074+.186*Math.sin(a),2.411,14.224+.186*Math.cos(a),.007,.009,.007,1,6);
  }
  box(m.nickel,17.071,1.245,12.904,.382,.241,.054,.011);
  for (const s of both) k.rod(m.nickel,[17.078+.107*s,1.232,12.924],[17.078+.107*s,1.232,12.993],.082);
  k.rod(m.nickel,[17.642,1.135,12.962],[17.642,2.116,12.962],.022);
  for (const y of [1.137,2.092]) box(m.nickel,17.642,y,12.917,.047,.069,.098);
  k.tube(m.nickel,[[17.211,1.222,12.98],[17.283,.831,13.059],[17.521,.93,13.112],[17.611,1.698,13.009]],.011,17);
  k.rod(m.nickel,[17.61,1.68,13.009],[17.65,1.89,13.071],.036);
  k.ball(m.nickel,17.665,1.91,13.084,.058,.082,.031,10,-.18);
  for (let i=0;i<3;++i) bottle(k,17.909,.5645,15.382+i*.148,i);
  box(m.bronze,16.323,.024,14.113,.116,.011,1.816);
  for (let j=0;j<15;++j) box(m.dark,16.323,.031,13.272+j*.12,.085,.006,.038);
  // Only the fixed portion of the partition is glazed. Keep 1.04 m clear
  // beside the open sliding door, including a continuous stone threshold.
  for (const z of [12.885,14.596,15.661]) box(m.bronze,15.911,1.357,z,.048,2.714,.04);
  k.place(15.914,0,13.742,pi/2,() => k.pane(0,1.377,0,1.672,2.686));
  box(m.frost,15.913,1.362,15.989,.034,2.721,.619);
  box(m.nickel,15.915,2.681,14.583,.086,.089,3.453);
  k.rod(m.gilt,[15.832,.849,14.486],[15.832,1.49,14.486],.024);
  for(const y of [.87,1.47]) box(m.gilt,15.866,y,14.486,.085,.016,.025);
}

function bathrobe(k: Spa) {
  const { m }=k;
  // Overlapping lapels, two loose sleeves and a tied sash on a wall hook.
  k.rod(m.gilt,[0,2.006,0],[0,2.006,.116],.036);
  k.tube(m.smoke,[[-.26,1.869,.112],[0,1.991,.11],[.26,1.869,.112]],.014,6);
  k.patch(m.linen,22,8,(u,v)=>{
    const a=2*pi*u, f=.217+.082*(1-v)**3+.014*Math.sin(9*a);
    return [f*Math.cos(a),.689+1.269*v-.101*Math.abs(Math.cos(a))*v**7,.173+.103*Math.sin(a)];
  },true);
  for(const s of both) {
    k.box(m.linen,s*.252,1.539,.156,.15,.703,.179,.065,0,s*.121);
    k.box(m.plaster,s*.086,1.705,.276,.047,.576,.046,.012,.021,s*.304);
  }
  k.box(m.plaster,0,1.348,.289,.449,.076,.051,.019);
  k.rod(m.linen,[0,1.356,.32],[-.096,1.047,.336],.058,.025,false);
  k.rod(m.plaster,[0,1.356,.328],[.081,1.095,.371],.048,.024,false);
}

export function wetRoom(k: Spa) {
  const {m,box,place}=k;
  place(5.477,0,11.443,0,()=>bath(k));
  // En-suite changing gallery, reached through the door behind the boutique.
  k.plane(m.oak,12.103,7.78,15.925,16.31,0);
  k.plane(m.plaster,12.103,7.78,15.925,16.31,2.73,false);
  box(m.walnut,12.139,1.367,8.953,.116,2.734,2.353);
  box(m.walnut,15.902,1.364,10.302,.115,2.732,5.057);
  box(m.walnut,14.009,1.361,16.368,3.844,2.74,.118);
  box(m.stone,14.409,.221,16.027,1.691,.433,.514,.019);
  box(m.linen,14.409,.485,16.016,1.687,.109,.503,.039);
  for (let i=0; i<2; ++i) {
    place(15.819,0,9.989+1.042*i,pi/2,()=>bathrobe(k));
    const u=12.542+.351*i;
    box(m.smoke,u,1.361,9.196,.262,2.722,.082);
    box(m.gilt,u+.086,1.362,9.146,.017,.562,.03);
  }
  // Turn into the changing aisle behind a short return that shields it
  // from the public door. Travel is to the east of this return.
  box(m.walnut,13.216,1.366,9.302,2.074,2.732,.124);
  box(m.stone,13.249,.418,10.066,1.349,.836,.558);
  box(m.grey,13.227,.842,10.052,1.461,.071,.621);
  towels(k,4,13.034,.8775,10.012);
  bottle(k,13.62,.8775,10.141,2);
  for (const z of [8.68,10.711,12.807,15.361]) k.spot(14.563,2.73,z);
  box(m.glow,12.241,2.575,12.17,.022,.041,4.283);
  steam(k);
}
