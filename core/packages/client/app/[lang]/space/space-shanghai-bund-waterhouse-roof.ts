import { across, east, fourth, front, pair, pi, southRoof, terrace, type Face, type Hotel } from './space-shanghai-bund-waterhouse-kit';
import { skylight } from './space-shanghai-bund-waterhouse-court';

// The stair is a quarter turn. Its two flights sit in the L-shaped cut in
// the roof, allowing a complete walk from the courtyard to the river view.
function rooftopStair(k:Hotel) {
  const {m,box,beam}=k;
  const rise=(terrace-fourth)/24;
  for(let i=0;i<12;i++) {
    const x=27.26-2.98*(i+.5)/12, z=-7.24+2.82*(i+.5)/12;
    const y=fourth+rise*(i+1);
    box(m.render,x,y-.093,-8.075,2.98/12,.186,1.667);
    box(m.walnut,x+.097,y+.004,-8.075,.039,.016,1.631);
    box(m.soot,23.59,y+12*rise-.093,z,1.379,.186,2.82/12);
    box(m.deck,23.592,y+12*rise+.003,z-.092,1.36,.014,.033);
  }
  box(m.render,23.59,fourth+rise*12-.124,-8.075,1.38,.248,1.67);
  box(m.plaster,23.59,fourth+1.27,-8.773,1.38,2.55,.161);
  box(m.plaster,22.845,fourth+1.39,-8.071,.147,2.78,1.682);
  // The parapet opening is surrounded by a pale L-shaped bar, as seen in
  // the roof photographs. The serving top continues past the stair landing.
  for(const [x,z,w,d] of [[25.053,-9.005,4.599,.195],[22.807,-6.672,.181,4.66],
    [27.341,-8.091,.162,1.867],[25.811,-7.135,3.178,.212],[24.37,-5.766,.178,2.773]]){
    box(m.plaster,x,terrace+.386,z,w,1.267,d);
  }
  box(m.walnut,25.899,terrace+1.041,-7.083,3.397,.086,.315);
  box(m.walnut,24.315,terrace+1.04,-5.657,.293,.086,2.552);
  box(m.lamp,25.935,terrace+.946,-6.996,3.056,.038,.103);
  beam(m.iron,[27.303,fourth+.998,-8.742],[24.364,fourth+2.923,-8.742],.059,6);
  beam(m.iron,[24.103,fourth+3.015,-7.217],[24.103,terrace+.893,-4.454],.054,6);
  for(let j=0;j<4;j++){
    const y=fourth+.233+.51*j;
    const x=27.093-.744*j,z=-7.074+.701*j;
    box(m.iron,x,y+.399,-8.742,.027,.84,.034);
    box(m.iron,24.103,y+2.432,z,.031,.872,.029);
  }
  box(m.lime,24.111,fourth+1.378,-5.824,.155,2.769,2.612);
  box(m.lime,25.717,fourth+1.212,-7.252,2.932,2.424,.115);
  box(m.iron,28.034,fourth+1.19,-8.994,.731,2.38,.119);
  box(m.lamp,28.037,fourth+1.614,-8.911,.59,.053,.054);
}

function wireSeat(k:Hotel,f:Face,swivel:boolean) {
  const {m,beam,drum}=k;
  const b=terrace;
  if(swivel){
    drum(m.plaster,0,b+.181,0,.229,.361,f,.062,9);
    drum(m.nickel,0,b+.401,0,.035,.116,f,.031,7,true);
  }else for(const s of pair) for(const q of pair) {
    beam(m.iron,[.228*s,b,.209*q],[.169*s,b+.444,.151*q],.021,4,f);
  }
  const rim=[[-.246,.483,.189],[.243,.481,.186],[.284,.609,-.111],[.218,.806,-.243],
    [-.177,.843,-.228],[-.267,.618,-.092],[-.232,.441,-.128],[.183,.405,-.139]];
  for(const [a,c] of [[0,1],[0,5],[1,2],[2,3],[3,4],[4,5],[0,6],[6,5],[6,7],
    [1,7],[7,2],[6,1],[3,7],[4,6],[7,4],[5,7],[6,2]]){
    const p=rim[a],q=rim[c];
    beam(m.iron,[p[0],p[1]+b,p[2]],[q[0],q[1]+b,q[2]],.017,4,f);
  }
  k.box(m.iron,0,b+.45,.016,.405,.023,.289,f);
}

function seating(k:Hotel) {
  const {m,box,drum}=k;
  for(let i=0;i<4;i++) {
    const x=25.276+i*1.196;
    box(m.walnut,x,terrace+.786,-5.976,.861,.054,.729);
    for (const s of pair) {
      box(m.iron,x+.303*s,terrace+.37,-5.974,.036,.75,.541);
      box(m.seam,x,terrace+.742,-5.976+.33*s,.772,.062,.042);
    }
    wireSeat(k,across(x+.11*Math.cos(i*4),-5.204,pi+.171*Math.cos(i*2)),false);
  }
  for(const [x,z,a] of [[34.162,-5.37,.68],[34.18,-13.307,-.68],[33.21,-17.343,1.312]]) {
    drum(m.milk,x,terrace+.228,z,.24,.454,front,.059,10);
    drum(m.nickel,x,terrace+.516,z,.041,.15,front,.053,9);
    drum(m.walnut,x,terrace+.63,z,.352,.075,front,.356,11);
    for(const s of pair) wireSeat(k,across(x+s*.829*Math.cos(a),z+s*.829*Math.sin(a),a+s*pi/2),true);
  }
  // The long skylight projects above the bar. Its five panes admit daylight
  // along the corridor between the guest suite and the recovered stair.
  k.slab(m.render,[[30.056,-15.021],[32.312,-15.021],[32.312,-7.031],[30.056,-7.031]],
    terrace+.801,.806,[skylight]);
  for(let j=0;j<5;j++) {
    const z=-7.884-1.57*j;
    const h=terrace+.82;
    m.clear.quad([30.126,h,z-.785],[30.126,h,z+.785],[32.242,h,z+.785],[32.242,h,z-.785]);
    box(m.iron,31.184,h,z-.784,2.177,.061,.036);
  }
  box(m.iron,31.184,terrace+.82,-7.102,2.177,.061,.044);
  for(const s of pair) box(m.iron,31.184+s*1.077,terrace+.848,-11.028,.05,.078,7.896);
  for(const x of [24.991,29.863]) box(m.lamp,x,terrace+.045,-3.194,.174,.056,.131);
  for(const u of [6.714,11.664]){
    box(m.seam,u,terrace+.907,-.308,.156,.18,.225,east);
    box(m.lamp,u,terrace+.827,-.424,.088,.029,.053,east);
  }
}

function roofGarden(k:Hotel) {
  const {m,box,drum,beam}=k;
  // Planting beds and scuttles are concentrated over the kitchen wing.
  for (const x of [6.972,12.637,18.131,23.839]) {
    box(m.render,x,terrace+.313,-17.91,2.861,.691,3.59);
    box(m.walnut,x,terrace+.683,-17.906,2.721,.075,3.327);
    box(m.iron,x,terrace+.786,-18.377,1.84,.166,1.682);
    box(m.shadow,x,terrace+.874,-18.37,1.731,.055,1.589);
    for(let i=0;i<13;i++) {
      const u=x-1.171+i*.196, z=-16.852+.279*Math.sin(i*1.47);
      beam(m.green,[u,terrace+.69,z],[u+.042,terrace+1.07,z-.047],.014);
      for(let j=0;j<5;j++){
        const a=i+j*2.423;
        m.green.triangle([u,terrace+.764,z],[u+.157*Math.cos(a),terrace+1.032,z+.14*Math.sin(a)],
          [u+.261*Math.cos(a+.52),terrace+1.111,z+.261*Math.sin(a+.52)]);
      }
    }
  }
  box(m.iron,16.632,terrace+.955,-14.317,23.789,.052,.049);
  box(m.iron,16.628,terrace+.644,-14.33,23.763,.021,.032);
  for(let i=0;i<12;i++) box(m.iron,4.824+i*2.147,terrace+.611,-14.327,.038,.739,.049);
  box(m.iron,28.567,terrace+.994,-11.704,.043,.061,5.146);
  box(m.iron,28.568,terrace+.548,-11.705,.033,.035,5.201);
  for(const z of [-14.171,-12.604,-10.918,-9.258]) box(m.iron,28.566,terrace+.481,z,.054,1.042,.062);
  // Low plant and vent screens on the roof above Table No.1.
  for(const x of [1.41,3.64,5.655]){
    box(m.soot,x,southRoof+.542,-4.891,1.808,1.065,1.978);
    box(m.render,x,southRoof+1.088,-4.887,1.894,.065,2.039);
    drum(m.iron,x,southRoof+1.138,-4.891,.671,.059,front,.684,13);
    for(let i=0;i<7;i++) {
      const f=across(x,-4.891,i*2*pi/7);
      box(m.render,.297,southRoof+1.187,0,.576,.036,.093,f);
    }
    for (let i=0;i<6;i++) box(m.iron,x,southRoof+.177+.134*i,-3.883,1.52,.052,.083);
  }
  box(m.deck,14.63,southRoof+.217,-3.465,14.768,.388,6.191);
  for(let i=0;i<5;i++) {
    box(m.timber,10.63+i*2.142,southRoof+.635,-6.195,1.929,.449,.824);
    box(m.linen,10.63+i*2.142,southRoof+.897,-6.181,1.883,.11,.732);
  }
  box(m.seam,7.186,southRoof+.57,-3.498,.115,1.136,6.804);
}

export function roofBar(k:Hotel) {
  rooftopStair(k); seating(k); roofGarden(k);
}
