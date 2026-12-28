import { both, pi } from './space-bund-regent-interiors-kit';
import { seat, type Spa } from './space-shanghai-mandarin-spa-kit';
import { bottle, orchid, tea, towels } from './space-shanghai-mandarin-spa-ritual';
import { garden } from './space-shanghai-mandarin-spa-garden';
import { wetRoom } from './space-shanghai-mandarin-spa-bath';
import { treatment } from './space-shanghai-mandarin-spa-treatment';

// Walnut cabinets flank a stone niche. The two candles sit on the ledge
// passing through the bronze circle.
function endWall(k: Spa) {
  const { m,box }=k;
  box(m.smoke,0,1.546,-.042,4.23,3.094,.103);
  box(m.stone,0,1.554,.083,1.652,3.108,.113);
  for(const s of both) {
    box(m.walnut,1.468*s,1.54,.245,1.239,3.08,.475);
    box(m.gilt,.855*s,1.514,.488,.024,3.019,.03);
    for (const t of both) {
      box(m.walnut,s*1.475+t*.292,1.254,.502,.576,2.478,.036);
      box(m.bronze,s*1.475+t*.064,1.048,.557,.023,.273,.038);
      for(const y of [.941,1.148]) box(m.bronze,s*1.475+t*.064,y,.532,.021,.022,.044);
    }
    box(m.glow,s*1.479,2.979,.496,1.099,.025,.024);
    k.candle(.726*s,1.702,.349,.047);
    k.candle(.662*s,.888,.534);
    k.turn(m.dark,.491*s,.888,.551,[[.078,0],[.101,.015],[.149,.071],[.131,.073],[.061,.017]],.739,12);
    k.rod(m.bronze,[.492*s,.922,.5],[.379*s,1.083,.447],.012);
  }
  box(m.glow,0,2.879,.162,1.589,.044,.047);
  for (const s of both) box(m.bronze,0,1.862+s*.679,.19,.029,.022,.125);
  k.ring(m.bronze,0,1.862,.238,.678,.026,.678,true,46);
  box(m.walnut,0,1.684,.344,1.538,.036,.241,.009);
  box(m.walnut,0,.379,.302,1.649,.745,.447);
  box(m.stone,0,.816,.439,1.697,.144,.681,.011);
  box(m.glow,0,.721,.572,1.483,.023,.035);
  towels(k,2,-.034,.888,.512);
  bottle(k,.214,.888,.371,1);
  k.place(-1.512,0,.907,0,()=>orchid(k,0,0,0,1.019));
}

function lounge(k: Spa) {
  const { m, box }=k;
  box(m.walnut,0,1.548,.038,3.794,3.096,.078);
  for(let i=1;i<4;++i) box(m.smoke,0,i*.775,.079,3.792,.008,.009);
  k.place(0,0,.567,0,()=>{
    seat(k,2.212,true);
    box(m.smoke,0,.426,-.324,2.123,.435,.078,.032);
  });
  k.place(1.196,0,.806,0,()=>{
    for (const s of both) box(m.bronze,.202*s,.281,0,.019,.559,.314);
    box(m.walnut,0,.554,0,.497,.043,.431,.013);
    tea(k,0,.576,0);
  });
  k.place(-.526,0,1.003,0,()=>{
    box(m.smoke,0,.107,0,.649,.215,.362,.013);
    towels(k,2,0,.214,0);
  });
  // Mother-of-pearl wings in the butterfly motif shared by the thirteen
  // treatment rooms. Folded halves stand proud of the wood wall.
  for (let i=0;i<45;++i) {
    const a=2.39996*i, f=Math.sqrt((i+1)/45);
    const x=.893*f*Math.sin(a),y=2.071+.557*f*Math.cos(a)+.082*Math.sin(i*4.17);
    const r=.047+.021*Math.cos(i*3.34);
    k.place(x,y,.097,Math.sin(i)*.38,()=>{
      for (const s of both) {
        k.patch(m.pearl,3,2,(u,v)=>{
          const q=.27+.73*Math.sin(pi*v+.056);
          return [s*u*r*(q+.297*v),r*(v-.46)*1.205+r*u*(v-.5)*.65,.005+u*r*.592];
        },s===-1);
      }
      k.rod(m.bronze,[0,-r*.3,-.011],[0,r*.37,.006],.007,.009,false);
    });
  }
  box(m.glow,0,3.031,.108,3.71,.036,.073);
}

export function suite(k: Spa) {
  const { m,box,plane,place }=k;
  // Private suite screen and return, with 1.27 m of clear passage to the
  // dressing room. Fit the curved bay into the existing underground depth.
  plane(m.oak,3.013,9.947,12.103,16.31,0);
  plane(m.plaster,3.013,9.947,12.103,16.31,3.116,false);
  box(m.stone,2.959,1.561,13.163,.113,3.124,6.373);
  box(m.stone,7.537,1.563,16.371,9.174,3.126,.123);
  box(m.stone,12.12,1.564,12.273,.12,3.128,4.694);
  box(m.walnut,12.12,1.56,16.202,.12,3.12,.221);
  place(12.114,0,15.362,pi/2,()=>k.frame(1.296,2.408,3.116));
  garden(k);
  place(12.054,0,12.434,pi/2,()=>endWall(k));
  place(8.478,0,16.308,pi,()=>lounge(k));
  // A continuous recess lines the heated rail and stone bench near the bath.
  box(m.walnut,3.063,1.424,14.483,.098,2.847,2.161);
  box(m.stone,3.312,.26,14.325,.521,.52,1.647);
  towelsOnRail(k);
  treatment(k);
  wetRoom(k);
  const x=8.847,z=13.965;
  box(m.walnut,x,2.866,z,5.091,.132,3.875);
  for(const s of both) {
    box(m.runner,x,3.013,z+s*1.883,5.044,.161,.054);
    box(m.glow,x,3.092,z+s*1.931,5.037,.024,.053);
    box(m.runner,x+s*2.478,3.013,z,.059,.161,3.739);
    box(m.glow,x+s*2.528,3.096,z,.057,.025,3.887);
  }
  box(m.bronze,x,2.905,z-1.94,2.737,.133,.017);
  for(let i=0;i<5;++i) box(m.nickel,x,2.854+i*.024,z-1.951,2.721,.011,.013);
  // Suspend the wood ceiling within the lit reveal.
  box(m.smoke,x,3.017,z,4.847,.19,3.702);
  for (const u of [4.135,5.839,7.541,9.243,10.945]) k.spot(u,3.116,10.913);
  for (const u of [7.727,9.699]) k.spot(u,2.8,12.409,.046);
  for(const v of [12.678,14.139,15.633]) k.spot(4.351,3.116,v);
}

function towelsOnRail(k: Spa) {
  const {m,box}=k;
  for (const s of both) {
    const z=14.334+.385*s;
    k.rod(m.nickel,[3.236,.774,z],[3.236,2.146,z],.027);
    for (const y of [.845,2.027]) box(m.nickel,3.174,y,z,.137,.028,.026);
  }
  for (let i=0;i<10;++i) k.rod(m.nickel,[3.236,.826+.141*i,13.959],[3.236,.826+.141*i,14.709],.019);
  box(m.linen,3.281,1.498,14.283,.072,.944,.548,.031);
  for(const y of [1.116,1.145]) box(m.runner,3.318,y,14.284,.005,.011,.532);
  towels(k,2,3.335,.521,14.708);
}
