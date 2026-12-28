import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { arc, axis, both, line, north, series, shift, type Aperture, type Studio } from './space-bund-palace-kit';
import { volute } from './space-bund-palace-elevations';

const door = shift(north,axis);
const portal = { x:0, w:2.288, lo:-.181, hi:3.728, rise:1.144 };
const spring = portal.hi-portal.rise;

// Octagonal stone balusters, the 1906 cartouche and its paired scrolls.
// These sit above the low balcony rather than on the window heads.
function balcony(k: Studio) {
  const { box, m, drum, text, skin, plane, oval }=k;
  const f=door;
  box(f,0,4.936,.472,10.18,.224,1.009,m.carve);
  box(f,0,5.047,.51,10.334,.053,1.087,m.rebate);
  box(f,0,5.107,.525,10.127,.101,.992,m.carve);
  for (const s of both) {
    for (const x of [s*1.68,s*3.879,s*4.83]) {
      box(f,x,5.448,.858,.309,.626,.276,m.carve);
      box(f,x,5.725,.869,.401,.091,.342,m.pale);
      plane(f,x,5.238,5.606,1.003,.147,m.rebate);
    }
    for (const j of series(11)) {
      const x=s*(j<8?2.016+j*.229:4.122+(j-8)*.223);
      box(f,x,5.198,.87,.151,.098,.179,m.carve);
      drum(f,x,.87,5.246,5.451,.047,m.carve,.092,7);
      drum(f,x,.87,5.45,5.654,.097,m.carve,.053,7);
      box(f,x,5.663,.869,.157,.045,.166,m.pale);
    }
    box(f,s*4.529,5.294,.918,.141,.235,.243,m.iron);
    k.g.add(new THREE.IcosahedronGeometry(.095),m.lamp,f(s*4.539,5.386,1.064));
    box(f,s*3.185,5.754,.864,3.405,.102,.317,m.carve);
    box(f,s*4.849,5.492,.372,.201,.652,.744,m.carve);
  }
  // Slate lettering bed, gilt date and splayed limestone shoulders.
  box(f,0,5.465,.807,3.162,.629,.355,m.carve);
  box(f,0,5.689,.947,3.23,.091,.215,m.pale);
  text(f,'THE SWATCH ART PEACE HOTEL',0,5.422,1.016,2.947,.090,m.gold,.022);
  box(f,0,6.132,.803,1.669,.834,.46,m.carve);
  box(f,0,6.121,1.046,1.165,.577,.046,m.rebate);
  box(f,0,6.13,1.074,1.103,.509,.025,m.carve);
  text(f,'1906',.008,6.106,1.089,.791,.266,m.rebate);
  text(f,'1906',0,6.118,1.091,.782,.257,m.gold,.024);
  for (const s of both) {
    box(f,s*1.117,5.846,.833,.769,.176,.378,m.carve);
    skin(f,[[s*.781,5.906],[s*.781,6.456],[s*.988,6.244],[s*1.286,6.176],[s*1.174,5.892]],
      1.024,m.carve,[],.317,true);
    const arch=arc(1.203*s,6.019,.295,.299,16,0,Math.PI*2).slice(0,-1);
    skin(f,arch,1.032,m.rebate,[],.32,true);
    volute(k,f,1.2*s,6.018,1.041,.297,-s,m.pale,1.098);
    oval(f,s*1.201,6.019,1.047,.096,.092,m.carve,10);
    skin(f,[[s*.569,5.716],[s*.748,5.736],[s*.944,6.407],
      [s*.762,6.565],[s*.571,6.468]],1.146,m.carve,[],.306,true);
    oval(f,s*.752,6.406,1.152,.306,.318,m.rebate,14);
    volute(k,f,.751*s,6.406,1.162,.159,s,m.pale);
    for (let i=0;i<3;++i) {
      const u=s*(.724+.017*i);
      k.rod(f,[u,6.238-i*.112,1.167],[u+.061*s,6.16-i*.112,1.188],.031,m.pale);
    }
    box(f,s*.647,5.745,1.109,.274,.091,.242,m.pale);
    box(f,s*.65,5.666,1.094,.188,.085,.187,m.carve);
  }
  box(f,0,6.548,.892,1.861,.069,.521,m.pale);
  skin(f,[[-.426,6.578],[-.192,6.674],[-.102,6.743],[.102,6.743],
    [.192,6.674],[.426,6.578]],1.151,m.carve,[],.273,true);
}

function corbel(k: Studio, f: Face, x: number) {
  const { m, box, skin, oval, plane }=k;
  const t=shift(f,x);
  const pit: Plan=[[-.122,2.118],[-.184,3.946],[-.227,4.256],[.227,4.256],[.184,3.946],[.122,2.118]];
  skin(t,pit,.372,m.carve,[],.386,true);
  for (let j=-2;j<=2;++j) {
    skin(t,[[j*.052-.014,2.24],[j*.068-.021,4.113],[j*.068+.021,4.113],
      [j*.052+.014,2.24]],.388,m.pale,[],.023,true);
  }
  box(t,0,4.516,.316,.344,.699,.614,m.carve);
  box(t,0,4.637,.655,.438,.299,.485,m.carve);
  for (const [y,w,d] of [[2.189,.346,.439],[4.195,.47,.72],[4.702,.502,.92],[4.765,.58,1.]]) {
    box(t,0,y,d*.48,w,.079,d,m.pale);
  }
  for (const s of both) {
    volute(k,t,s*.074,4.565,.908,.098,s,m.rebate,1.23);
    for (const y of [4.269,4.371,4.473]) {
      const x=.028*s;
      skin(t,[[x,y],[x,y+.067],[x+s*.094,y+.148],[x+s*.097,y+.103]],.648,m.pale);
    }
  }
  skin(t,[[-.164,2.159],[.164,2.159],[.081,1.881],[0,1.821],[-.081,1.881]],.307,m.carve,[],.322,true);
  for (const s of both) volute(k,t,.073*s,2.082,.335,.087,s,m.rebate);
  oval(t,0,1.96,.369,.118,.127,m.pale);
  plane(t,0,2.418,3.943,.389,.017,m.rebate);
}

function archway(k: Studio) {
  const { box, skin, m, plane, oval }=k;
  const f=door;
  const ring=(dr: number) => arc(0,spring,portal.w*.5+dr,portal.rise+dr,25);
  for (const [a,b,z] of [[0,.135,.163],[.141,.226,.206],[.231,.392,.24],[.397,.474,.325],[.476,.564,.381]]) {
    skin(f,[...ring(a),...ring(b).reverse()],z,m.carve,[],z,true);
    for (const s of both) box(f,s*(portal.w/2+(a+b)/2),(spring-.135)*.5,z*.5,b-a,spring+.135,z,m.carve);
  }
  for (const i of series(21)) {
    const a=(i+.5)*Math.PI/21, r=1.507;
    const x=r*Math.cos(a), y=spring+r*Math.sin(a);
    skin(f,[[x-.033,y-.037],[x-.029,y+.046],[x+.029,y+.046],[x+.033,y-.037]],.293,m.pale,[],.085,true);
  }
  for (const s of both) {
    box(f,1.442*s,spring,.213,.685,.135,.53,m.pale);
    box(f,1.448*s,spring-.117,.179,.539,.098,.465,m.carve);
  }
  skin(f,[[-.142,3.733],[-.269,4.139],[.269,4.139],[.142,3.733]],.479,m.pale,[],.306,true);
  for (const i of [-2,-1,0,1,2]) plane(f,i*.058,3.781,4.031,.494,.019,m.rebate);
  for (const x of [-1.307,0,1.307]) {
    const bracket: Plan=[[-.009,4.198],[.382,4.198],[.476,4.251],[.547,4.439],
      [.687,4.53],[.841,4.531],[.895,4.594],[.895,4.817],[-.009,4.817]];
    for (const s of both) {
      const cheek: Face=(u,y,d=0)=>f(x+s*(.168+d),y,-s*u);
      skin(cheek,bracket.map(([z,y])=>[-s*z,y]),0,m.carve);
      volute(k,cheek,-s*.747,4.659,.008,.107,s,m.rebate);
    }
    for (const [i,[z,y]] of bracket.slice(1).entries()) {
      const [u,v]=bracket[i];
      k.quad(f(x-.168,v,u),f(x+.168,v,u),f(x+.168,y,z),f(x-.168,y,z),m.carve);
    }
    box(f,x,4.733,.614,.418,.076,.611,m.carve);
    box(f,x,4.778,.456,.537,.083,.939,m.pale);
    for (let j=-2;j<=2;++j) plane(f,x+j*.055,4.589,4.691,.901,.025,m.rebate);
    for (const s of both) oval(f,x+s*.129,4.598,.908,.076,.074,m.pale,8);
  }

  // Two layers of glass doors in the deep reveal. The revolving leaf is
  // visible through the darker, semicircular enclosure at street level.
  const recess=shift(f,0,-.831);
  k.rim(recess,line(portal),0,-1.057,m.rebate,true);
  skin(recess,line(portal),-1.053,m.shadow);
  box(f,0,-.047,-.672,2.321,.104,2.32,m.carve);
  box(f,0,.012,-.243,2.057,.014,1.079,m.iron);
  for (const s of both) {
    box(f,s*1.081,1.223,-.445,.123,2.465,.485,m.oak);
    box(f,s*.977,1.206,-.79,.102,2.409,.191,m.brass);
    for (const t of [.178,1.193,2.308]) box(f,s*.997,t,-.545,.211,.044,.812,m.brass);
    const flap=shift(recess,0,-.365);
    const p=(v: number, y: number): Vec3=>flap(Math.cos(v)*.909,y,Math.sin(v)*.91);
    for (const i of series(6)) {
      const a=Math.PI*(i/6-.5*s), b=a+Math.PI/6;
      k.quad(p(a,.028),p(b,.028),p(b,2.231),p(a,2.231),m.clear);
      for (const y of [.081,2.236]) k.g.beam(p(a,y),p(b,y),.038,m.brass);
    }
    const dx=s*.773, dz=s*.461;
    k.quad(flap(0,.055),flap(dx,.055,dz),flap(dx,2.189,dz),flap(0,2.189),m.clear);
    box(flap,dx,1.107,dz,.045,2.189,.047,m.brass);
  }
  k.drum(f,0,-1.196,.033,2.203,.049,m.brass);
  box(f,0,2.30,-.455,2.19,.141,1.24,m.iron);
  k.drum(f,0,-.163,2.378,3.621,.019,m.brass,.021,6);
  for (const [j,n] of [11,16,21].entries()) {
    const r=.214+.134*j;
    const point=(a:number,h:number) => f(Math.cos(a)*r,2.451+j*.116+h,-.163+r*.47*Math.sin(a));
    for (const i of series(n)) {
      const a=(i+.3*j)*Math.PI*2/n, b=a+Math.PI*2/n;
      k.quad(point(b,-.015),point(a,-.015),point(a,.012),point(b,.012),m.brass);
      if (i%4===0) k.g.beam(f(0,3.044,-.163),point(a,0),.011,m.brass);
      k.g.add(new THREE.OctahedronGeometry(.028),m.lamp,point(a,.01+.024*Math.sin(3*a)));
    }
  }
}

// A shallow, glazed fan suspended from two ties. At the springing the
// wrought iron folds down into two curved lattice brackets. Their upper
// rims coincide with the glass rather than piercing the overhang.
function canopy(k: Studio) {
  const { m, quad, g, rod }=k;
  const fan=(u: number,t: number) => {
    const a=u*Math.PI*.5;
    return door(1.962*t*Math.sin(a),3.111-.581*t+.037*Math.sin(Math.PI*t),
      .362+2.463*t*Math.cos(a));
  };
  const spokes=18;
  for (const i of series(spokes)) {
    const a=i*2/spokes-1,b=(i+1)*2/spokes-1;
    for (const j of series(3)) {
      const u=[.012,.398,.716][j], v=[.398,.716,1][j];
      const A=fan(a,u), B=fan(b,u), C=fan(b,v), D=fan(a,v);
      quad(A,B,C,D,m.clear);
      g.beam(A,D,.023,m.iron);
      g.beam(D,C,j===2?.064:.023,m.iron);
      if (i===spokes-1) g.beam(B,C,.03,m.iron);
    }
  }
  for (const s of both) {
    const bracket=(u: number,t: number) => {
      const [x,y,z]=fan(s*(.427+u*.573),1), foot=door(s*1.048,1.176,.384);
      return [foot[0]+(x-foot[0])*t**2,foot[1]+(y-foot[1])*t,foot[2]+(z-foot[2])*t**1.61] as Vec3;
    };
    for (const j of series(7)) {
      for (const i of series(5)) {
        const u=i/5, v=(i+1)/5, a=j/7,b=(j+1)/7;
        const p=bracket(u,a), q=bracket(v,a), r=bracket(v,b), t=bracket(u,b);
        g.beam(p,t,.03,m.iron);
        if(i===4) g.beam(q,r,.034,m.iron);
        if(j>1) g.beam((j+i)%2===0?p:q,(j+i)%2===0?r:t,.021,m.iron);
        if(j>0 && j<6) g.beam(t,r,.021,m.iron);
      }
    }
    const tip=fan(s*.53,1);
    g.beam(door(s*1.874,4.755,.795),tip,.029,m.iron,.029,true);
    rod(door,[s*1.874,4.631,.777],[s*1.874,4.864,.777],.061,m.brass);
    // Lower shoes tie the curved steel lattice to the stone jambs.
    k.box(door,s*1.247,1.19,.176,.156,.281,.091,m.iron);
    rod(door,[s*1.248,1.181,.185],[s*1.046,1.178,.393],.073,m.iron);
    rod(door,[s*1.235,1.312,.199],[s*1.054,1.308,.398],.032,m.iron);
  }
}

function planter(k: Studio, f: Face, x: number) {
  const { m, box, plane }=k;
  box(f,x,.122,.343,.834,.402,.558,m.iron);
  box(f,x,.327,.343,.886,.068,.594,m.iron);
  box(f,x,.111,.629,.714,.271,.031,m.shadow);
  plane(f,x,.014,.21,.649,.639,m.iron);
  for (const s of both) {
    const p=f(x+s*.203,.409,.344);
    k.g.add(new THREE.DodecahedronGeometry(1,0).scale(.242,.232,.256),m.green,p);
  }
}

export function mainEntrance(k: Studio): Aperture[] {
  const { m, box, plane, text, skin }=k;
  const f=door;
  const holes: Aperture[]=[portal];
  for (const s of both) {
    const u=s*3.374;
    const l={x:u,w:.684,lo:.836,hi:3.037,rise:.342};
    holes.push(l);
    skin(f,line(l),-.411,m.glass[0]);
    skin(f,line(l,.127),.084,m.carve,[line(l)],.084,true);
    for (const x of [u-.274,u+.274]) box(f,x,1.814,-.39,.051,1.92,.067,m.oak);
    box(f,u,.809,-.123,.862,.138,.432,m.oak);
    box(f,u,.721,.025,1.104,.093,.235,m.pale);
    for (const x of [u-.395,u+.395]) box(f,x,.546,.034,.189,.347,.171,m.carve);
    for (const x of [2.199,4.684]) corbel(k,f,x*s);
    for (const x of [2.722,4.18]) {
      k.drum(f,x*s,.182,3.547,3.886,.097,m.iron);
      box(f,x*s,3.793,.069,.079,.087,.193,m.iron);
      box(f,x*s,3.568,.191,.176,.027,.112,m.lamp);
    }
    for (const x of [2.032,2.925]) planter(k,f,s*x);
  }
  archway(k);
  balcony(k);
  canopy(k);
  box(f,-4.509,1.799,.044,.489,.193,.102,m.brass);
  text(f,'23',-4.509,1.822,.102,.201,.078,m.shadow);
  text(f,'南京东路',-4.509,1.749,.102,.269,.037,m.shadow);
  for (const [x,y,w,h,mat] of [[-2.26,1.519,.675,.429,m.pale],[-2.26,1,.656,.379,m.carve],
    [2.255,1.517,.708,.469,m.iron],[2.255,1.004,.654,.308,m.brass]] as const) {
    box(f,x,y,.071,w,h,.102,mat);
    if (y>1.3) {
      for(let i=0;i<4;++i) plane(f,x,y+.071-i*.061,y+.077-i*.061,.128,w*(i===0?.48:.69),x<0?m.rebate:m.brass);
    }
  }
  text(f,'OMEGA',-2.26,1.045,.129,.351,.073,m.shadow);
  text(f,'BUND 19',-2.26,.911,.129,.273,.045,m.rebate);
  text(f,'斯沃琪和平饭店艺术中心',2.255,1.029,.131,.579,.045,m.shadow);
  return holes.map(l=>({...l,x:l.x+axis}));
}
