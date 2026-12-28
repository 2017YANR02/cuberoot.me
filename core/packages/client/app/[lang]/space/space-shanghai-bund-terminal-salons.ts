import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { disc, roundTable } from './space-shanghai-bund-terminal-dining';
import { booths, lastFlight, loft, pair, rect, salons, trackHeight, type Terminal } from './space-shanghai-bund-terminal-kit';
import type { Loggia } from './space-shanghai-bund-terminal-shell';

// Each room follows its own bay. The hallway door is offset from the table
// and the centre slider is open all the way to the outside guard.
function privateRoom(k: Terminal, room: Loggia, i: number) {
  const { x, z, left: a, right: b } = room;
  const { m, slab, g, wall, rod } = k;
  const h = 3.16, high = salons+h, back = z-6.692;
  const mat = i%2 ? m.ocean : m.velvet;
  const lx = a[0], rx = b[0], door = x+1.275;
  const lid: Plan = [[lx,back],[rx,back],b,a];
  slab(lid,high+.06,.064,m.ivory);
  for (const p of [a,b]) {
    const u = p[0], sign = u<x ? 1 : -1;
    wall([u,back],p,salons,h,m.ivory,.128);
    rod([u+sign*.067,high-.164,back],[u+sign*.067,high-.164,p[1]],.051,m.lamp);
    rod([u+sign*.051,salons+.133,back],[u+sign*.051,salons+.133,p[1]],.082,m.gold);
    g.box([.111,2.23,3.227],[u+sign*.078,salons+1.538,back+2.98],mat);
    for (let j=0; j<4; j++)
      g.box([.049,2.224,.018],[u+sign*.135,salons+1.538,back+1.604+j*.903],m.gold);
    for (let j=0; j<4; j++) {
      const px = u+sign*(.127+.108*j);
      const curtain = p[1]+(px-u)*(b[1]-a[1])/(rx-lx);
      rod([px,salons+.041,curtain-.153],[px,high,curtain-.153],.153,mat,6);
    }
  }
  wall([lx+.067,back],[door-.747,back],salons,h,m.walnut);
  wall([door+.747,back],[rx-.067,back],salons,h,m.walnut);
  wall([door-.746,back],[door+.746,back],salons+2.483,h-2.483,m.walnut);
  for (const side of pair)
    g.box([.069,2.493,.221],[door+side*.749,salons+1.2465,back],m.gold);
  g.box([1.525,.066,.22],[door,salons+2.49,back],m.gold);
  // A narrow wall lamp at each threshold, and a brass river motif in
  // the fabric panel. Keep these clear of the offset passage to the view.
  const u = (lx+door-.747)/2, w = door-.747-lx-1.08;
  g.box([w,1.41,.063],[u,salons+1.604,back-.078],mat);
  for (const side of pair) {
    const a = u+side*(w/2+.056);
    g.box([.032,1.55,.036],[a,salons+1.604,back-.073],m.gold);
    const wave = (j: number): Vec3 => [
      u+(w-.153)*(j/6-.5),
      salons+1.604+side*.079+.218*Math.cos(j*.936+i*.56+side*.396),back-.119,
    ];
    for (let j=0; j<6; j++) rod(wave(j),wave(j+1),.018,m.gold);
  }
  g.box([.135,.84,.111],[door-1.017,salons+1.781,back-.102],m.gold);
  g.box([.093,.642,.079],[door-1.017,salons+1.781,back-.187],m.lamp);
  rod([lx+.14,high-.113,back-.114],[rx-.14,high-.113,back-.114],.051,m.lamp);
  const y = high-.635;
  const cx = x-.548, cz = z-3.106;
  rod([cx,y,cz],[cx,high,cz],.043,m.gold);
  k.drum(cx,y-.185,cz,.477,.204,m.lamp,14,.362);
  k.drum(cx,y-.083,cz,.517,.038,m.gold,14);
  roundTable(k,cx,salons,cz,true,i);
}

function booth(k: Terminal, x: number, z: number, i: number) {
  const { m, g, rod, drum } = k;
  const seat = i%2 ? m.ocean : m.velvet;
  for (const side of pair) {
    const u = x+side*1.014;
    g.box([.696,.347,1.856],[u,loft+.1735,z],m.walnut);
    g.box([.729,.164,1.906],[u,loft+.424,z],seat);
    g.box([.175,.747,1.914],[u+side*.282,loft+.73,z],seat);
    rod([u+side*.28,loft+1.104,z-.936],[u+side*.28,loft+1.104,z+.936],.045,m.gold);
    for (const offset of pair) {
      g.box([.289,.009,.428],[x+side*.257,loft+.788,z+offset*.41],m.linen);
      drum(x+side*.233,loft+.793,z+offset*.41,.124,.022,m.ivory,10,.142);
    }
  }
  g.box([.956,.094,1.758],[x,loft+.734,z],m.walnut);
  for (const d of pair) g.box([.49,.697,.171],[x,loft+.348,z+d*.564],m.gold);
  drum(x,loft+.781,z,.069,.27,m.gold,8,.048);
  drum(x,loft+1.051,z,.11,.138,m.lamp,12,.072);
  const y = loft+2.093;
  rod([x,y,z],[x,trackHeight,z],.028,m.gold);
  drum(x,y-.094,z,.233,.174,m.gold,12,.11);
  drum(x,y-.108,z,.212,.022,m.lamp,12);
}

function cellar(k: Terminal) {
  const { m, g, rod, pane, drum } = k;
  // Glass-fronted wine shelves on the city side of the loft.
  g.box([9.718,2.856,.146],[-1.28,loft+1.428,-8.901],m.dark);
  for (let row=0; row<=5; row++) {
    const y = loft+.346+.451*row;
    g.box([9.711,.046,.691],[-1.28,y,-8.546],m.walnut);
    rod([-6.062,y-.029,-8.474],[3.503,y-.029,-8.474],.032,m.lamp);
    if (!row) continue;
    for (let j=0; j<18; j++) {
      const x = -5.688+j*.517;
      const glass = (j+2*row)%4 ? m.ocean : m.velvet;
      const at = (dy: number): Vec3 => [x,y+dy,-8.483];
      rod(at(-.43),at(-.202),.111,glass,6);
      rod(at(-.2),at(-.109),.046,m.gold,6);
      if ((j*row)%3) g.box([.093,.086,.027],[x,y-.31,-8.429],m.ivory);
    }
  }
  for (let i=0; i<=6; i++) {
    const x=-6.08+1.6*i;
    rod([x,loft,-8.123],[x,loft+2.792,-8.123],.058,m.gold);
    if (i) pane([x-1.599,-8.123],[x,-8.123],loft,2.792);
  }
  g.box([8.72,1.06,.72],[-1.28,loft+.533,-6.266],m.ocean);
  g.box([8.9,.077,.881],[-1.28,loft+1.102,-6.266],m.marble);
  rod([-5.74,loft+.918,-5.895],[3.173,loft+.918,-5.895],.043,m.gold);
  for (let i=0;i<5;i++) {
    const x = -4.65+i*1.665;
    drum(x,loft,-5.173,.235,.083,m.dark,10,.178);
    rod([x,loft+.066,-5.173],[x,loft+.749,-5.173],.073,m.gold,8);
    drum(x,loft+.705,-5.173,.258,.11,m.velvet,10,.24);
    const y=loft+1.142, z=-6.112;
    disc(k,x,y,z,.103,m.gold,10);
    rod([x,y,z],[x,y+.087,z],.013,m.silver);
    drum(x,y+.086,z,.042,.126,m.clear,8,.063);
  }
}

export function upperDining(k: Terminal, openings: Loggia[]) {
  openings.forEach((b,i)=>privateRoom(k,b,i));
  const { x, z, run } = lastFlight;
  const deck: Plan = [
    [-30.39,-4.1],[-28.16,-6.83],[-22.93,-8.421],[-3.12,-9.681],
    [9.34,-9.706],[13.45,-8.671],[15.516,-6.202],[15.191,-2.44],
    [11.687,2.23],[6.419,4.817],[.531,6.754],[-13.2,8.464],
    [-22.2,8.051],[-28.405,5.987],[-30.74,2.233],
  ];
  k.slab(deck,loft,.291,k.m.wood,[rect(x-.05,x+run+.004,z-1.31,z+1.31)]);
  deck.forEach(([u,v],i)=>{
    const [p,q]=deck[(i+1)%deck.length];
    k.rail([u,loft,v],[p,loft,q],k.m.gold);
    k.rod([u,loft-.207,v],[p,loft-.207,q],.065,k.m.lamp);
  });
  for (const [i,[u,v]] of booths.entries()) booth(k,u,v,i);
  cellar(k);
}
