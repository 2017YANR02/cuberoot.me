import { roundedPlan, type Face } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { along } from './space-shanghai-w-great-room-envelope';
import type { Events } from './space-shanghai-w-great-room-kit';
import { great, greatDoors, mega } from './space-shanghai-w-great-room-plan';

function velvetSettee(k: Events,f: Face) {
  const {g,m,disc,turned,batch}=k;
  const y=f(0,0)[1];
  const base=roundedPlan(f,1.492,.408,4,18), seat=roundedPlan(f,1.62,.489,4,24);
  g.extrude({points:base},y,.146,m.brass);
  g.extrude({points:seat},y+.142,.297,m.garnet);
  for(const sign of [-1,1]) {
    const arm=at(f,sign*1.418,0);
    g.extrude({points:roundedPlan(arm,.206,.451,3,12)},y+.432,.234,m.garnet);
    const table=f(2.231*sign,0);
    turned(table,[[.259,.003],[.171,.077],[.073,.242],[.066,.394],[.227,.562],[.344,.591]],m.gold,10);
    disc(f(2.231*sign,.604),.354,.042,m.mirror,12);
    disc(f(2.231*sign,.699),.069,.152,m.brass,7,.091);
    disc(f(2.231*sign,.824),.063,.132,m.pearl,7,.073);
  }
  for(const u of [-.597,0,.597])batch(m.plum).strut(f(u,.438,-.478),f(u,.438,.478),.013);
}

function arrivals(k: Events) {
  const {m,box,batch}=k;
  const f=at(great,-6.186,-23.886,-.209);
  // Closed back-of-house doors on the approach, following the WC and
  // Offstage pockets behind the escalators on the level 2 plan.
  for(const [i,a] of [[0,along(great,[-19.339,-32.97],[-14.924,-36.338])],
    [1,along(great,[-6.817,-36.25],[1.709,-33.134])]] as const) {
    box(a,[2.921,3.474,.172],[0,1.737,.224],m.brass);
    box(a,[2.681,3.133,.154],[0,1.566,.286],m.black);
    for(const s of [-1,1]) {
      box(a,[1.238,3.022,.078],[s*.647,1.543,.357],m.walnut);
      batch(m.mirror).strut(a(s*.164,.764,.491),a(s*.164,1.686,.491),.044);
    }
    k.label(a,i?'OFFSTAGE':'WC',[0,3.287,.326],i?1.521:.414,.151,m.pearl);
  }
  box(f,[4.956,.189,1.09],[0,.095,0],m.black);
  box(f,[5.105,.929,1.129],[0,.578,0],m.brass);
  box(f,[5.222,.091,1.256],[0,1.087,0],m.stone);
  for(let j=-12;j<=12;j++)box(f,[.093,.874,.074],[j*.201,.583,.586],j%3?m.gold:m.mirror);
  box(f,[5.01,.034,.093],[0,1.022,.574],m.amber);
  for(const x of [-1.54,1.54]) {
    box(f,[.316,.047,.292],[x,1.151,.141],m.black);
    box(f,[.162,.206,.086],[x,1.233,.154],m.brass);
    box(f,[.614,.374,.063],[x,1.441,.112],m.black);
    box(f,[.566,.336,.016],[x,1.441,.077],m.mirror);
  }
  for(let i=-2;i<=2;i++)box(f,[.221,.045,.263],[i*.263,1.156,.206],m.china);
}

export function foyer(k: Events) {
  for(const [x,z] of [[.69,-3.216],[14.513,-2.139],[30.853,-.395],[46.062,1.045],[58.842,2.193]]) {
    velvetSettee(k,at(great,x,z,.0982));
  }
  velvetSettee(k,at(mega,5.237,-2.844,.0982));
  velvetSettee(k,at(mega,-4.844,-5.131,.386));
  // Fluted gold screens opposite the window benches, beside the mirror.
  const screen=along(great,[greatDoors[1]+3.925,-8.053],[greatDoors[2]-3.914,-7.606]);
  for(let i=-18;i<=18;i++) {
    const h=4.529+.713*Math.cos(.31*i), x=i*.272;
    k.box(screen,[.119,h,.217],[x,2.99,.249],i%2?k.m.brass:k.m.gold);
  }
  arrivals(k);
}
