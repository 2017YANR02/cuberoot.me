import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import type { Joinery } from './space-shanghai-broadway-room-kit';

function telephone(k:Joinery) {
  const {m,piece,tube,rod,ball}=k;
  piece(m.boucle,0,.029,0,.214,.058,.184,.019);
  piece(m.satin,.017,.055,-.008,.153,.039,.154,.01,.139);
  piece(m.grey,.02,.076,-.05,.089,.017,.032,.002,.139);
  for(let i=0;i<3;i++) for(let j=0;j<4;j++)
    piece(m.linen,-.014+.032*i,.074-j*.003,.024*j-.014,.022,.009,.016,.002);
  for(const s of both) {
    ball(m.satin,-.078,.087,s*.075,.034,.027,.034,9);
    piece(m.satin,-.078,.067,s*.074,.061,.039,.057,.017);
  }
  tube(m.satin,[[-.078,.089,-.075],[-.078,.096,-.027],[-.078,.096,.031],[-.078,.089,.075]],.019,8);
  // A coiled cord loops around the edge of the lacquered end table.
  tube(m.linen,samples<Vec3>(54,t=>[-.09-.069*Math.sin(pi*t)+.006*Math.cos(19*pi*t),
    .018+.071*(1-t)**5+.006*Math.sin(19*pi*t),.085-.159*t]),.0033,58);
  rod(m.piano,[-.005,.092,-.05],[.052,.092,-.05],.003);
}

function sideTable(k:Joinery, phone:boolean) {
  const {m,disc,strip,drumLamp,place,piece}=k;
  disc(m.walnut,0,.033,0,.235,.063,.235,1,20);
  disc(m.maple,0,.068,0,.253,.038,.253,1,22);
  // Curved side panels leave the circular undershelf open toward the seats.
  for (const s of both) {
    const r=.245;
    const edge=(a:number,y:number,d:number):Vec3=>[s*d*Math.cos(a),y,d*Math.sin(a)];
    strip(m.maple,9,(t,h)=>edge(s*(.95-1.83*t),h?.56:.074,r));
    strip(m.walnut,9,(t,h)=>edge(s*(1.83*t-.88),h?.56:.074,r-.017));
    for(const a of [-.88,.95]) {
      const [x,,z]=edge(a,0,r-.009);
      piece(m.walnut,x,.312,z,.021,.486,.022);
    }
  }
  disc(m.maple,0,.589,0,.267,.082,.267,1,24);
  disc(m.gold,0,.606,0,.269,.007,.269,1,24);
  drumLamp(phone?.067:0,.63,-.07,.625,.16);
  if(phone)place(-.058,.632,.1,-.184,()=>telephone(k));
}

function loveseat(k:Joinery) {
  const {m,piece,cushion,tube,rod,place,rect,picture}=k;
  for (const s of both) for (const t of both)
    piece(m.walnut,s*.664,.072,t*.272,.102,.142,.103,.008);
  piece(m.boucle,0,.23,0,1.493,.285,.755,.052);
  piece(m.boucle,0,.58,-.324,1.479,.802,.181,.067,-.047);
  for (const s of both) {
    const x=s*.702;
    piece(m.boucle,x,.362,.034,.159,.502,.709,.058);
    rod(m.boucle,[x,.594,-.305],[x,.601,.389],.191);
    cushion(m.boucle,s*.312,.431,.096,.619,.185,.628,.042,0,.337);
    cushion(m.boucle,s*.316,.719,-.187,.633,.528,.233,-.145,-.027*s,.379);
    // Narrow sewn piping is visible from the doorway.
    tube(m.linen,[[s*.023,.413,.389],[s*.121,.416,.41],[s*.434,.416,.41],
      [s*.579,.42,.397],[s*.615,.422,.353]],.004,10);
    const arc=samples<Vec3>(14,t=>[x+.078*Math.cos(pi*t),.595+.08*Math.sin(pi*t),.391]);
    tube(m.linen,arc,.004,14);
  }
  place(-1.112,0,-.128,0,()=>sideTable(k,false));
  place(1.112,0,-.128,0,()=>sideTable(k,true));
  place(0,1.71,-.476,0,()=>picture('watercolour',1.221,.731));
  for(const s of both) {
    const x=s*1.301;
    piece(m.satin,x,.302,-.442,.084,.089,.028);
    rect(m.grey,x,.302,-.428,.062,.064,.007,.004);
    for(const t of both)piece(m.wenge,x+t*.009,.311,-.426,.004,.012,.003);
  }
}

function easyChair(k:Joinery) {
  const {m,piece,cushion,rod}=k;
  for(const s of both) {
    rod(m.maple,[s*.311,.001,.293],[s*.304,.618,.294],.049,.049,false);
    rod(m.maple,[s*.305,.001,-.321],[s*.306,.389,-.279],.049,.051,false);
    piece(m.maple,s*.313,.617,.044,.067,.039,.539,.011);
    piece(m.aqua,s*.313,.643,.048,.061,.038,.429,.012);
  }
  piece(m.walnut,0,.282,0,.667,.06,.651,.011);
  cushion(m.aqua,0,.379,.022,.591,.161,.628,-.064,0,.361,14);
  piece(m.maple,0,.684,-.312,.695,.688,.064,.02,-.161);
  cushion(m.aqua,0,.691,-.251,.597,.568,.143,-.16,0,.353,14);
}

function orchid(k:Joinery) {
  const {m,turn,ball,rod}=k;
  turn(m.shale,0,0,0,[[.039,.002],[.061,.017],[.076,.108],[.069,.116],[.058,.1]],1,14);
  k.disc(m.leaf,0,.107,0,.062,.012);
  for(let i=0;i<5;i++) {
    const a=i*2.399, x=.072*Math.cos(a), z=.068*Math.sin(a);
    const y=.164+.055*(i%2);
    rod(m.leaf,[x*.4,.108,z*.4],[x,y,z],.004);
    ball(m.leaf,x,.137,z,.015,.061,.022,7,.62*Math.cos(a),-.8*Math.sin(a));
    for(let j=0;j<4;j++) {
      const b=pi*j/2;
      ball(m.petal,x+.021*Math.cos(b),y+.023*Math.sin(b),z,.023,.022,.01,6,.55*b,b);
    }
    ball(m.gold,x,y,z+.012,.011,.01,.009,6);
  }
  for(const s of both) {
    rod(m.leaf,[s*.021,.1,0],[s*.067,.317,-.046],.005);
    for(let j=0;j<3;j++)
      ball(m.ochre,s*(.067+.018*j),.354-.011*j,-.04,.012,.045,.008,7,.21,-s*(.23+.26*j));
  }
}

function coffeeTable(k:Joinery) {
  const {m,place,piece}=k;
  piece(m.walnut,0,.029,0,.546,.058,.438,.011);
  piece(m.maple,0,.077,0,.475,.05,.377,.011);
  // A flared rectangular pedestal, a framed marble inset and a narrow
  // reveal under the lip match the profile in the lounge photograph.
  k.bowl(m.maple,0,0,0,[[.192,.098,.142],[.157,.172,.126],[.209,.295,.168],
    [.276,.358,.204],[.281,.398,.208]],16,.21);
  piece(m.walnut,0,.408,0,.987,.041,.592,.009);
  piece(m.maple,0,.444,0,1.038,.046,.643,.012);
  piece(m.shell,0,.467,0,.969,.026,.576,.009);
  place(.013,.48,.011,.175,()=>orchid(k));
}

function lantern(k:Joinery) {
  const {m,piece,rod,tube,disc}=k;
  // Black pierced guard around a square opal glass ceiling lantern.
  piece(m.wenge,0,2.896,0,.612,.048,.58,.017);
  piece(m.glow,0,2.779,0,.557,.204,.525,.074);
  piece(m.bronze,0,2.665,0,.481,.029,.435,.011);
  piece(m.glow,0,2.651,0,.443,.013,.397,.006);
  for (const s of both) for (const t of both) {
    tube(m.wenge,[[s*.284,2.887,t*.171],[s*.286,2.761,t*.171],[s*.225,2.652,t*.171],
      [s*.156,2.643,t*.171],[0,2.643,t*.171]],.01,8);
    tube(m.wenge,[[s*.176,2.886,t*.274],[s*.176,2.764,t*.274],[s*.176,2.647,t*.196],
      [s*.176,2.634,t*.134],[s*.176,2.634,0]],.011,8);
    rod(m.bronze,[s*.264,2.88,t*.254],[s*.213,2.679,t*.202],.036,.034,false);
  }
  disc(m.gold,0,2.631,0,.043,.013);
}

function bureau(k:Joinery) {
  const { m,rect,piece,rod,disc,place }=k;
  // The dark screen shares a desk with a pull-out keyboard tray.
  for(const s of both) {
    for(const t of both) {
      piece(m.walnut,.757*s,.358,.231*t,.068,.717,.068);
      piece(m.gold,.757*s,.043,.231*t,.073,.077,.072);
    }
    piece(m.walnut,s*.568,.56,0,.393,.282,.499);
    for(const y of [.487,.627]) {
      piece(m.maple,s*.568,y,.251,.37,.123,.026);
      rect(m.walnut,s*.568,y,.269,.33,.086,.008,.015);
      rod(m.gold,[s*.568,y,.266],[s*.568,y,.292],.025);
    }
  }
  piece(m.walnut,0,.707,0,1.639,.068,.591,.012);
  piece(m.maple,0,.744,0,1.691,.044,.615,.008);
  piece(m.wenge,0,.706,.184,.726,.055,.331,.008);
  piece(m.ink,0,.786,.171,.386,.026,.137,.006);
  for(let i=0;i<4;i++)piece(m.grey,0,.802,.131+i*.026,.343,.008,.014);
  piece(m.piano,0,1.132,-.13,.982,.579,.06,.012);
  piece(m.ink,0,1.134,-.091,.931,.529,.018);
  disc(m.silver,0,.853,-.13,.042,.147);
  piece(m.piano,0,.782,-.123,.356,.028,.174,.013);
  place(-.621,.774,.077,-.171,()=>{
    piece(m.walnut,0,.012,0,.217,.023,.249,.008);
    piece(m.satin,0,.026,0,.194,.006,.22);
    rod(m.gold,[-.064,.033,.083],[.05,.033,-.072],.008);
  });
  // Upholstered stool tucked under the front rail.
  piece(m.aqua,0,.414,.428,.441,.102,.366,.045);
  for (const s of both) for (const t of both)
    piece(m.walnut,.173*s,.191,.428+.134*t,.042,.372,.044);
}

export function salon(k:Joinery) {
  k.place(2.078,0,2.838,0,()=>loveseat(k));
  k.place(.987,0,4.274,-1.355,()=>easyChair(k));
  k.place(2.095,0,3.983,0,()=>coffeeTable(k));
  k.place(2.115,0,3.85,0,()=>lantern(k));
  k.place(4.734,0,4.191,pi/2,()=>bureau(k));
}
