import { facing, signs, type TeaRoom } from './space-shanghai-guangxue-explore-kit';
import { vessels } from './space-shanghai-guangxue-explore-ware';
import { chair } from './space-shanghai-guangxue-explore-bar';

// The eastern window and sofa area share a wall of framed lacquer
// studies. The illustrative reliefs below do not copy individual works.
export function lounge(room: TeaRoom) {
  const { m, g, shop: f, box, rect, top, quad, post, cushion, lathe } = room;
  const ware=vessels(room);
  const wall=facing(f,18.035,-2.038,Math.PI/2);
  box(f,16.52,.138,-2.033,2.693,.014,2.289,m.rug);
  for (const s of signs) {
    top(f,15.194,17.846,-2.033+s*1.127-.005,-2.033+s*1.127+.005,.146,m.linen);
    top(f,16.52+s*1.329-.005,16.52+s*1.329+.005,-3.167,-.899,.146,m.linen);
    for (const t of signs) box(wall,s*.986,.286,.484+t*.287,.041,.303,.041,m.walnut);
    box(wall,s*1.035,.543,.484,.042,.358,.633,m.walnut);
    box(wall,s*1.035,.742,.487,.154,.033,.754,m.wood);
    box(wall,s*1.064,.429,.807,.028,.586,.031,m.walnut);
    cushion(wall,s*.489,.499,.532,.969,.161,.611,.054,m.linen);
    cushion(wall,s*.489,.749,.249,.972,.474,.197,.059,m.linen);
  }
  box(wall,0,.41,.499,2.069,.061,.617,m.walnut);
  box(wall,0,.714,.142,2.037,.386,.055,m.wood);
  for (let i=0; i<3; i++) {
    const x=(i-1)*.563, h=1.693;
    box(wall,x,h,.023,.426,.446,.052,m.walnut);
    rect(wall,x-.198,x+.198,h-.208,h+.208,.052,m.ledge);
    rect(wall,x-.117,x+.117,h-.118,h+.116,.059,m.ivory);
    const size=.212;
    for (let j=0; j<12; j++) {
      const start=x-size/2+size*j/12, end=start+size/12;
      const high=h+.096-.019*Math.cos(i*1.712+j*3.01);
      const low=h-.093-.015*Math.sin(i*.712+j*1.027);
      const d=.06+.006*Math.cos(j*7.8);
      quad((j+i)%5===0 ? m.ivory : i===1 ? m.bronze : m.warm,
        wall(start,low,.064),wall(end,low+.006,d),wall(end,high,d+.006),wall(start,high-.004,.064));
    }
  }
  // Circular low table with a cruciform base and two lounge seats.
  const table=facing(f,16.427,-2.031,-.117);
  for (const yaw of [0,Math.PI/2]) {
    const edge=facing(table,0,0,yaw);
    box(edge,0,.339,0,.654,.388,.041,m.walnut);
  }
  post(table,0,.545,0,.516,.031,m.ledge,32);
  post(table,0,.561,0,.508,.005,m.linen,32);
  ware.setting(table,-.078,.5635,.037,m.ledge);
  box(table,.232,.588,-.119,.111,.049,.108,m.oak);
  chair(room,facing(f,15.611,-2.648,2.117),false);
  chair(room,facing(f,15.619,-1.357,.923),false);
  // The lamp and branch vase flank the sofa on the bar side.
  post(f,17.684,.141,-3.412,.131,.018,m.bronze,18);
  post(f,17.684,.842,-3.412,.009,1.4,m.bronze);
  lathe(f,17.684,1.435,-3.412,[[.307,0],[.308,.012],[.021,.238],[.014,.244]],m.linen,24);
  post(f,17.684,1.451,-3.412,.264,.019,m.light,20);
  post(f,17.684,1.68,-3.412,.016,.023,m.bronze);
  const x=17.277, z=-3.544;
  lathe(f,x,.131,z,[[.052,0],[.074,.026],[.174,.173],[.17,.263],[.143,.318],
    [.084,.358],[.072,.368],[.068,.341]],m.ledge,14);
  post(f,x,.476,z,.067,.009,m.walnut);
  for (let i=0; i<8; i++) {
    const a=i*2.39996;
    const r=.241+.077*Math.cos(a*1.829), h=.882+.219*Math.cos(i*2.77);
    const u=x+r*Math.cos(a), d=z+.643*r*Math.sin(a);
    const p=f(x,.475,z), q=f((u+x)/2,.643+.079*Math.sin(a),z+.066*Math.cos(a));
    const tip=f(u,h,d);
    g.beam(p,q,.008,m.wood);
    g.beam(q,tip,.006,m.walnut);
    for (const s of signs) {
      const fork=f(u+s*.087,h+.043,d+s*.03);
      g.beam(tip,fork,.004,m.wood);
      g.beam(fork,f(u+s*.123,h+.109+.074*Math.cos(a),d-.04),.003,m.wood);
    }
  }
  // A second, brighter seat along the street, with the pale blinds down
  // over the top of the window. Daylight can still reach under them.
  box(f,15.307,.327,-.637,5.182,.402,.442,m.plaster);
  for (let i=0; i<3; i++) {
    const x=13.551+i*1.765;
    box(f,x,2.927,-.358,1.745,.113,.136,m.walnut);
    box(f,x,2.106,-.362,1.724,1.537,.019,m.linen);
    box(f,x,1.342,-.365,1.728,.029,.023,m.wood);
  }
  box(f,15.718,.697,-.661,1.429,.026,.366,m.wood);
  for (const s of signs) box(f,15.718+s*.693,.615,-.661,.035,.179,.365,m.wood);
  ware.tray(f,15.682,.71,-.648,.424,.242,m.ledge);
  ware.bowl(f,15.61,.732,-.668,.897,m.ivory);
  ware.bowl(f,15.735,.732,-.643,.797,m.celadon);
  ware.sprig(f,17.08,.528,-.674,1.036);
}
