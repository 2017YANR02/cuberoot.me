import type { Face } from './space-shanghai-block';
import { facing, signs, type TeaRoom } from './space-shanghai-guangxue-explore-kit';
import { vessels, type Ware } from './space-shanghai-guangxue-explore-ware';

export function teaBar(room: TeaRoom) {
  const { m, shop: f, box, rect, post, sweep } = room;
  const ware=vessels(room);
  // Back bar in the recessed, flat-ceilinged part of the lounge.
  box(f,15.011,1.327,-6.267,5.497,2.443,.163,m.dark);
  box(f,14.962,.551,-6.057,5.37,.841,.526,m.walnut);
  box(f,15.044,.978,-6.029,5.371,.055,.526,m.dark);
  for (let i=0; i<9; i++) {
    const x=12.654+.581*i;
    rect(f,x-.279,x+.279,.221,.932,-5.787,m.wood);
    box(f,x,.93,-5.766,.117,.015,.034,m.bronze);
  }
  for (let i=0; i<4; i++) {
    const y=1.019+i*.387;
    if (i) box(f,15.085,y,-6.027,5.249,.014,.277,m.bronze);
    box(f,15.049,y+.019,-6.166,5.308,.024,.014,m.cove);
  }
  for (let i=0; i<5; i++) {
    for (const s of signs) post(f,12.728+i*1.157+s*.013,1.989,-5.882,.006,1.227,m.bronze,6);
  }
  // Tins and dark ceremonial ware leave broad stretches of empty shelf.
  ware.pot(f,13.132,1.8,-5.988,.694);
  ware.pot(f,13.418,1.8,-5.989,.689);
  ware.bowl(f,13.909,1.414,-5.966,.981,m.celadon);
  ware.sprig(f,14.657,1.413,-5.979,.885);
  for (const x of [14.022,14.17,15.803,15.909,16.045]) ware.jar(f,x,1.803,-5.985,.101,m.steel);
  for (const x of [15.407,15.676,16.831,17.124]) ware.bowl(f,x,1.413,-5.978,.765,m.ivory);
  ware.pot(f,17.107,1.8,-5.943,.747,m.tin);
  for (let j=0; j<13; j++) {
    const z=-5.232-j*.067;
    box(f,12.541+.031*Math.sin(j*2.407),1.356,z,.057,2.369,.074,j%2 ? m.linen : m.rug);
  }
  // Six timber stools, curved backs, rails and upholstered seats.
  box(f,14.829,.594,-4.814,4.347,.92,.521,m.dark);
  box(f,14.839,.191,-4.787,4.313,.119,.55,m.walnut);
  box(f,14.869,1.071,-4.732,4.658,.062,.789,m.wood);
  box(f,14.878,1.104,-4.74,4.638,.008,.764,m.dark);
  for (let i=0; i<6; i++) {
    const seat=facing(f,13.017+i*.722,-4.112+(i%3)*.017,(i%3-1)*.047);
    chair(room,seat,true);
  }
  ware.setting(f,16.351,1.108,-4.545,m.ledge);
  ware.sprig(f,13.055,1.108,-4.69,.981);
  ware.bowl(f,16.613,1.108,-4.573,.943,m.tin);
  // Service sink with a bronze gooseneck tap behind the bar.
  box(f,15.886,1.009,-5.966,.531,.014,.296,m.steel);
  for (const s of signs) box(f,15.887+s*.27,1.013,-5.965,.009,.019,.315,m.bronze);
  sweep(f,[[15.884,1.011,-6.104],[15.884,1.261,-6.104],[15.931,1.333,-6.073],
    [15.977,1.332,-5.918],[15.978,1.261,-5.914]],.012,m.bronze,14,8);
  boulder(room);
  teaStation(room,ware);
}

// Curved back rails are lofted along the chair, including the inside
// face and the thin timber lip. The four legs have a slight rake.
export function chair(room: TeaRoom, f: Face, bar: boolean) {
  const { m, g, box, cushion, quad } = room;
  const seat=bar ? .826 : .513, h=bar ? 1.077 : .841;
  const w=bar ? .198 : .223, d=bar ? .176 : .204;
  const z0=bar ? .215 : .24;
  for (const s of signs) {
    for (const t of signs) {
      const rear=t===1;
      g.beam(f(s*(w+.017),.131,t*(d+.047)),f(s*w,seat,t*d),bar ? .031 : .025,m.wood);
      if (rear) g.beam(f(s*w,seat,t*d),f(s*w,h+.014,z0-.036),.026,m.walnut);
    }
    box(f,s*w,seat-.048,0,.024,.064,2*d+.011,m.walnut);
    box(f,0,seat-.051,s*d,2*w-.014,.065,.026,m.wood);
    if (bar) {
      box(f,s*(w+.011),.346,0,.021,.021,2*d+.07,m.walnut);
      box(f,0,.334,s*(d+.036),2*w+.018,.023,.024,s<0 ? m.bronze : m.wood);
    }
  }
  cushion(f,0,seat+.017,0,2*w+.039,bar ? .074 : .106,2*d+.057,.033,m.linen);
  const at=(i: number, y: number, inset=0) => {
    const u=(i/5-1);
    return f(u*w,y,z0-.038*u*u-inset);
  };
  for (let i=0; i<10; i++) {
    const j=i+1, top=h, bottom=h-(bar ? .117 : .161);
    quad(m.wood,at(i,bottom),at(j,bottom),at(j,top),at(i,top));
    quad(m.wood,at(j,bottom,.019),at(i,bottom,.019),at(i,top,.019),at(j,top,.019));
    quad(m.wood,at(i,top),at(j,top),at(j,top,.019),at(i,top,.019));
    quad(m.walnut,at(j,bottom),at(i,bottom),at(i,bottom,.019),at(j,bottom,.019));
  }
  if (!bar) cushion(f,0,h+.009,z0-.034,2*w+.054,.052,.104,.023,m.linen);
}

function boulder({ m, shop: f, box, quad, post, g }: TeaRoom) {
  // The stone basin sits against the white return. Its underside has a
  // narrower footprint. A thin, bent brass pipe descends from the grille.
  box(f,12.311,1.351,-5.358,.713,2.485,1.537,m.plaster);
  const x=12.282, z=-4.312;
  const radius=[1,.917,1.061,.963,1.049,.87,1.071,.966,.948,1.058,.924,.974,1.011];
  const ring=(i: number, y: number, w: number, depth: number, noise: number, offset=0) => {
    const a=i*2*Math.PI/radius.length, r=1+noise*(radius[i]-1);
    return f(x+offset+r*w*Math.cos(a),y,z+r*depth*Math.sin(a));
  };
  const levels = [
    [ .131,.293,.235,1.2,-.025 ], [ .384,.327,.257,.865,-.013 ],
    [ .804,.365,.258,1.044,.011 ], [ .964,.309,.228,.778,.008 ],
    [ .964,.208,.142,.159,0 ], [ .846,.145,.083,0,0 ],
  ] as const;
  for (let i=0; i<radius.length; i++) {
    const j=(i+1)%radius.length;
    for (let k=0; k<levels.length-1; k++) {
      const [y,w,d,v,u]=levels[k], [Y,W,D,V,U]=levels[k+1];
      const mat=k===4 ? m.walnut : k===3 ? m.basalt : (k*7+i)%9===0 ? m.joint : m.basalt;
      quad(mat,ring(i,y,w,d,v,u),ring(i,Y,W,D,V,U),ring(j,Y,W,D,V,U),ring(j,y,w,d,v,u));
    }
    quad(m.dark,f(x,.846,z),ring(j,.846,.145,.083,0),ring(i,.846,.145,.083,0));
  }
  post(f,x,.848,z,.026,.006,m.bronze);
  g.beam(f(x,2.561,-4.544),f(x,1.196,-4.544),.019,m.bronze,.019,true);
  g.beam(f(x,1.196,-4.544),f(x,1.033,-4.365),.019,m.bronze,.019,true);
  post(f,x+.246,1.004,z-.069,.025,.084,m.bronze);
  box(f,x+.22,1.041,z-.07,.106,.016,.019,m.bronze);
}

function teaStation(room: TeaRoom, ware: Ware) {
  const { m, shop, box, quad, post, lathe } = room;
  const f=facing(shop,12.873,-1.931,Math.PI/2);
  // Rounded ends and the shadow lines between narrow timber staves.
  const r=.307, a=.669;
  const edge=(i: number, h: number, offset=0) => {
    const k=(i+96)%96, R=r+offset;
    if (k<28) return f(-a+(a*k)/14,h,R);
    if (k>=48 && k<76) return f(a-a*(k-48)/14,h,-R);
    const theta=k<48 ? (k-28)*Math.PI/20 : (k-76)*Math.PI/20+Math.PI;
    return f((k<48 ? a : -a)+Math.sin(theta)*R,h,Math.cos(theta)*R);
  };
  for (let i=0; i<96; i++) {
    const j=(i+1)%96;
    quad(m.walnut,edge(i,.131,-.051),edge(j,.131,-.051),edge(j,.219,-.051),edge(i,.219,-.051));
    quad(m.walnut,edge(i,.211),edge(i,.211,-.051),edge(j,.211,-.051),edge(j,.211));
    quad(m.wood,edge(i,.211),edge(j,.211),edge(j,1.032),edge(i,1.032));
    quad(m.wood,edge(i,1.023,.006),edge(j,1.023,.006),edge(j,1.062,.006),edge(i,1.062,.006));
    quad(m.wood,edge(i,1.062,.006),edge(j,1.062,.006),f(0,1.062,0));
    quad(m.walnut,edge(i-.032,.214,.002),edge(i+.032,.214,.002),edge(i+.032,1.021,.002),edge(i-.032,1.021,.002));
  }
  ware.pot(f,-.477,1.062,.042,.839);
  ware.tray(f,.381,1.062,.054,.43,.204,m.wood);
  for (const s of signs) ware.bowl(f,.384+s*.098,1.084,.052,.728,m.ivory);

  // Open cupboard doors expose the vessels in the low cabinet behind
  // the counter. The preparation aisle between the two stays clear.
  const back=facing(shop,14.069,-1.942,Math.PI/2);
  box(back,0,.573,-.079,1.104,.883,.419,m.walnut);
  box(back,0,1.448,-.235,1.114,.889,.064,m.wood);
  for (const s of signs) box(back,s*.542,1.447,-.062,.021,.878,.366,m.walnut);
  for (const y of [1.022,1.391,1.647,1.883]) box(back,0,y,-.068,1.103,.024,.378,m.wood);
  for (const s of signs) {
    const leaf=facing(back,s*.537,.139,-s*.313);
    const u=s*.261;
    box(leaf,u,1.457,0,.519,.877,.029,m.walnut);
    for (const h of [1.032,1.882]) box(leaf,u,h,.08,.518,.021,.165,m.wood);
    for (const h of [1.206,1.706]) post(leaf,0,h,.009,.009,.083,m.bronze,7);
    box(leaf,s*.512,1.46,.078,.024,.876,.152,m.wood);
    if (s===1) {
      for (let k=-1; k<=1; k++) {
        const px=u+k*.117;
        post(leaf,px,1.048,.092,.041,.008,m.tin,9);
        post(leaf,px,1.093,.092,.005,.091,m.tin,6);
        lathe(leaf,px,1.134,.092,[[.009,0],[.044,.037],[.037,.119],[.034,.119]],m.glass,10);
      }
    } else {
      ware.pot(leaf,u,1.043,.084,.67,m.steel);
      ware.bowl(leaf,u-.161,1.043,.078,.681,m.tin);
    }
  }
  ware.pot(back,.344,1.403,-.017,.827,m.walnut);
  for (const s of signs) {
    ware.bowl(back,-.305+s*.096,1.404,.013,.842,m.tin);
    ware.bowl(back,.228+s*.13,1.034,-.013,.917,m.steel);
  }
}
