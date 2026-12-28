import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { ceiling, halfWidth, pair, pi, south, type Frame, type Hall } from './space-shanghai-bund-28-hall-kit';

// In the annual report photograph the hall looks south toward four lights,
// the paired leaves in the middle, and a clock on the inside of the transom.
function clock(k: Hall, f: Frame, font: Font) {
  const {m} = k;
  f.coin(m.dark,0,0,-.198,.408,.266,40);
  f.coin(m.dark,0,0,0,.447,.153,48);
  f.coin(m.metal,0,0,.075,.429,.035,48);
  f.coin(m.porcelain,0,0,.095,.412,.015,48);
  for (let j=0;j<60;j++) {
    const a=j*pi/30, dx=Math.sin(a), dy=Math.cos(a), hour=j%5===0, r=hour?.345:.371;
    f.bar(m.iron,[r*dx,r*dy,.105],[.389*dx,.389*dy,.105],hour?.011:.004,.004);
    if (!hour) continue;
    const caption=String(j===0?12:j/5);
    for (const ch of caption) if (!font.data.glyphs[ch]) throw Error('Missing Glen Line dial numeral '+ch);
    const shape=new THREE.ShapeGeometry(font.generateShapes(caption,1),2);
    shape.computeBoundingBox();
    const size=shape.boundingBox!.getSize(new THREE.Vector3());
    shape.center().scale(.032*caption.length/size.x,.049/size.y,1);
    f.add(m.iron,shape,.306*dx,.306*dy,.106);
  }
  // Same hand angles as the retained street-facing clock.
  f.relief(m.iron,[[-.007,-.025],[.022,.009],[-.107,.193],[-.136,.211],[-.135,.17]],.112,.012);
  f.relief(m.iron,[[.005,.041],[-.017,.002],[.073,-.276],[.09,-.302],[.095,-.263]],.129,.008);
  f.coin(m.gold,0,0,.137,.029,.027,16);
  f.coin(m.iron,0,0,.153,.011,.012,12);
}

function openedLeaf(k: Hall, side: number) {
  const {frame,m}=k;
  // Fixed bronze hinges occupy the old rebate. The leaves fold into the
  // room so neither of them sweeps across the narrow Beijing Road pavement.
  const hinge=frame(side*1.218,0,south+.108,side*.432*pi);
  const leaf=hinge.at(-side*.604,0,0);
  for (const s of pair) {
    leaf.box(m.wood,s*.538,1.206,0,.132,2.383,.096);
    leaf.box(m.metal,s*.591,1.206,0,.021,2.387,.109);
  }
  leaf.box(m.wood,0,.208,0,.947,.383,.101);
  leaf.box(m.wood,0,2.239,0,.947,.313,.101);
  leaf.sheet(m.glass,0,1.248,0,.949,1.706);
  for (const u of [-.29,.29]) leaf.box(m.iron,u,1.242,.003,.018,1.697,.02);
  for (let j=1;j<8;j++) leaf.box(m.iron,0,.399+j*.211,.007,.947,.016,.024);
  for (const s of pair) {
    const f=leaf.at(0,0,0,s<0?pi:0);
    f.rim(m.metal,0,1.244,.053,.977,1.72,.028,.037);
    f.rim(m.gold,0,1.244,.064,.951,1.69,.011,.021);
    f.rim(m.metal,0,.213,.057,.857,.252,.023,.034);
    f.box(m.metal,0,.062,.055,.947,.067,.021);
    for (const t of pair) {
      f.box(m.metal,t*.378,1.245,.021,.011,1.632,.012);
      f.box(m.metal,0,1.245+t*.746,.023,.821,.012,.011);
      for (const v of pair) {
        const u=t*.376, h=1.245+v*.743;
        f.relief(m.gold,[[u,h-.051],[u+.034,h],[u,h+.051],[u-.034,h]],.027,.013);
      }
    }
    const u=-side*s*.522;
    for (const y of [.962,1.403]) {
      f.coin(m.metal,u,y,.068,.044,.032);
      f.coin(m.gold,u,y,.099,.017,.086,8);
    }
    f.cylinder(m.metal,u,1.184,.142,.019,.472,.019,10);
    for (const y of [.946,1.422]) f.cylinder(m.gold,u,y,.142,.022,.017,.022,10);
  }
  for (const y of [.248,1.185,2.167]) {
    hinge.cylinder(m.metal,0,y,0,.036,.166,.036,10);
    for (const t of pair) hinge.cylinder(m.gold,0,y+.079*t,0,.039,.019,.039,10);
  }
}

export function southDoor(k: Hall, font: Font) {
  const {m,frame}=k;
  const f=frame(0,0,south,pi);
  f.box(m.plaster,0,(ceiling+4.019)/2,-.058,2*halfWidth,ceiling-4.019,.151);
  f.box(m.wood,0,3.982,-.061,5.51,.091,.19);
  f.box(m.wood,0,2.472,-.038,5.568,.211,.23);
  f.box(m.dark,0,2.577,.029,5.607,.047,.163);
  f.box(m.wood,0,2.624,.063,5.674,.055,.195);
  // The exterior grille and both fixed bronze casements stay in glenLine.
  // Set the new glass in those exact sockets, rather than across the doorway.
  f.sheet(m.glass,0,3.263,-.164,5.301,1.345);
  for (const sign of pair) {
    const x=sign*1.982;
    const span=halfWidth-2.81;
    f.box(m.walls,sign*(halfWidth-span/2),2.008,-.119,span,4.024,.237);
    f.box(m.black,sign*(halfWidth-span/2),.105,.005,span,.208,.08);
    f.box(m.dark,sign*2.77,2.009,-.094,.299,4.021,.261);
    f.box(m.wood,sign*2.61,1.196,-.034,.151,2.396,.197);
    f.box(m.wood,sign*1.325,1.206,-.037,.201,2.412,.202);
    f.box(m.dark,sign*1.323,.199,.041,.241,.398,.179);
    f.box(m.wood,sign*1.323,2.389,.048,.248,.154,.192);
    for (const dx of [-.052,.052]) f.box(m.metal,sign*1.325+dx,1.358,.072,.018,1.902,.029);
    f.box(m.wood,x,.188,-.056,1.114,.383,.154);
    f.box(m.wood,x,2.229,-.056,1.114,.289,.154);
    for (const dx of [-.509,.509]) f.box(m.wood,x+dx,1.235,-.046,.112,1.73,.153);
    f.rim(m.dark,x,1.236,.036,.932,1.764,.048,.058);
    f.rim(m.metal,x,1.236,.052,.861,1.682,.016,.023);
    f.rim(m.metal,x,.188,.029,.843,.227,.017,.021);
    f.sheet(m.glass,x,1.236,-.134,.923,1.738);
    // The outward leadwork is one-sided. Its return is visible from the hall.
    for (const t of pair) f.box(m.iron,x+.13633*t,1.24,-.096,.021,1.693,.028);
    for (let j=1;j<8;j++) f.box(m.iron,x,.391+j*1.698/8,-.093,.85,.018,.031);
    f.box(m.dark,1.338*sign,3.233,-.024,.114,1.383,.201);
    openedLeaf(k,sign);
  }
  for (let i=1;i<26;i++) {
    const x=(i/26-.5)*5.301;
    f.box(m.iron,x,3.263,-.188,.029,1.345,.032);
  }
  for (let j=1;j<6;j++) f.box(m.iron,0,2.587+j*1.345/6,-.182,5.301,.029,.028);
  for (const t of [-1,0,1]) {
    f.box(m.dark,t*1.347,2.634,.071,.191,.146,.215);
    f.box(m.wood,t*1.347,2.683,.132,.252,.057,.151);
  }
  clock(k,f.at(0,3.205,-.014),font);
}

// Recessed corridor doors have their own casings and reveals. No inaccessible
// office has been placed behind them. The wall stops at each jamb.
export function corridorDoor(k: Hall, f: Frame) {
  const {m}=k;
  f.box(m.dark,0,1.156,-.112,1.274,2.311,.124);
  for (const s of pair) {
    f.box(m.wood,s*.688,1.171,.013,.183,2.342,.304);
    f.box(m.dark,s*.641,1.173,.167,.055,2.346,.046);
    f.box(m.wood,s*.745,1.173,.166,.044,2.351,.071);
    f.box(m.dark,s*.694,.132,.158,.216,.264,.144);
    f.box(m.wood,s*.693,2.231,.134,.228,.187,.163);
    f.rim(m.wood,s*.297,1.428,-.034,.483,1.467,.038,.058);
    f.rim(m.wood,s*.297,.371,-.035,.483,.461,.038,.056);
    f.sheet(m.milk,s*.297,1.429,-.041,.387,1.379);
    f.box(m.iron,s*.297,1.429,-.025,.022,1.392,.021);
    for (const y of [.981,1.473,1.979]) f.box(m.iron,s*.297,y,-.023,.411,.021,.02);
    f.box(m.metal,s*.061,1.116,.004,.051,.31,.042);
    f.cylinder(m.gold,s*.061,1.118,.052,.016,.256,.016,8);
    for (const y of [1.014,1.222]) f.coin(m.metal,s*.061,y,.022,.021,.069,10);
  }
  f.box(m.wood,0,2.36,.037,1.654,.208,.341);
  f.box(m.dark,0,2.438,.124,1.699,.081,.211);
  f.box(m.wood,0,2.491,.125,1.761,.046,.255);
  for (let j=-9;j<=9;j++) f.box(m.dark,j*.082,2.384,.223,.041,.061,.07);
  f.box(m.dark,0,.019,-.061,1.218,.038,.211);
}
