import * as THREE from 'three';
import { onFace, type Face, type Point } from './space-shanghai-block';
import { cell, hall, pair, seq, shift, type Mat, type MuseumKit } from './space-bund-astor-kit';
import { chandelier, sconces } from './space-bund-astor-crystal';

const [dx,dz]=cell, side=dx*1.5, end=dz*1.5;
const spring=8.614, rise=.707;
const span=(t:number)=>rise*(1-t*t);

// A real two-way vaulted roof, with separate glazed fields, carved ribs,
// gilded fillets and suspended lights at the four intermediate junctions.
function canopy(k:MuseumKit) {
  const {m,g,box}=k;
  for(const x of [-1,0,1])for(const z of [-1,0,1]) {
    const f=hall(x*dx,z*dz);
    const roof:Face=(u,y,d=0)=>f(u,spring+y+span(u*2/dx)+span(d*2/dz),d);
    onFace(g,roof,new THREE.PlaneGeometry(dx+.002,dz+.002,14,14).rotateX(Math.PI/2),m.vault);
  }
  for(const long of [false,true])for(const i of [-1.5,-.5,.5,1.5]) for(const j of [-1,0,1]) {
    const f=long?hall(i*dx,j*dz,Math.PI/2):hall(j*dx,i*dz);
    const step=long?dz:dx;
    const arc:Face=(u,y,d)=>f(u,spring+y+span(2*u/step),d);
    box(arc,0,-.062,0,step,.268,.322,m.ivory,20);
    box(arc,0,-.21,0,step,.044,.249,m.cool,20);
    box(arc,0,-.242,0,step,.04,.19,m.ivory,20);
    for(const s of pair)box(arc,0,-.175,s*.169,step,.041,.029,m.gilt,20);
    for(const j of seq(17)) {
      const u=(j-8)*step/18,a=Math.sin(j*.5*Math.PI)*.026;
      g.beam(arc(u-.08,-.265,-.057),arc(u+a,-.268,.031),.017,m.bronze,.013);
      g.beam(arc(u+a,-.268,.031),arc(u+.067,-.263,-.006),.016,m.gilt,.012);
    }
  }
  for(const s of pair)for(const j of pair)chandelier(k,hall(s*dx/2,j*dz/2),spring-.219,4.156,.961);
}

// Classical pilasters on the perimeter. The central dance floor stays
// clear. The section is square with a raised dado and a stepped cap.
function pillar(k:MuseumKit,f:Face) {
  const {box,m,cyl,section}=k;
  box(f,0,4.38,0,.567,8.764,.576,m.marble,3,27,3);
  for(const [level,w,height,mat] of [
    [.062,.751,.124,m.cool],[.171,.698,.103,m.marble],[.936,.658,1.432,m.marble],
    [1.677,.707,.061,m.cool],[1.746,.779,.077,m.ivory],[1.814,.694,.067,m.marble],
    [1.911,.623,.114,m.ivory],[8.096,.667,.088,m.marble],[8.211,.724,.134,m.ivory],
    [8.334,.813,.107,m.marble],[8.413,.889,.081,m.ivory],
  ] as const) box(f,0,level,0,w,height,w,mat);
  for(const s of pair) {
    box(f,s*.204,.983,.344,.031,1.239,.031,m.cool);
    box(f,0,.984+s*.603,.344,.405,.031,.031,m.cool);
    box(f,s*.224,4.961,.297,.044,5.97,.038,m.ivory);
    const scroll:Point[]=[[.24,2.772],[.51,2.951],[.658,3.254],[.623,3.482],[.256,3.519]];
    section(f,scroll.map(([x,y])=>[x*s,y]),-.126,.452,m.cool);
    for(const j of seq(3)) {
      const u=s*(.395+.087*j),t=3.027+.116*j;
      k.disc(f,u,t,.333,.126,.174,.079,m.marble,9);
    }
    cyl(f,s*.248,7.92,.198,.042,.434,m.cool,.102,8);
    box(f,s*.387,3.571,.053,.761,.133,.589,m.marble);
  }
  for(const i of seq(7))box(f,(i-3)*.079,.306,.327,.039,.286,.046,m.cool);
  // Two cast lamps below the balcony line, mounted on a shallow console.
  k.disc(f,0,2.735,.299,.251,.39,.052,m.bronze,14);
  sconces(k,shift(f,0,2.738,.341),false);
  k.disc(f,0,2.231,.291,.124,.131,.025,m.gilt,10);
}

function balcony(k:MuseumKit,f:Face,w:number,leaded=false) {
  const {g,m,box,section,disc}=k;
  const outer=w/2;
  const arc=(i:number,r:number,y:number,h:number):Point=>{
    const a=(i/18-.5)*Math.PI;
    return [r*Math.sin(a),y+h*Math.cos(a)];
  };
  const border=(r:number,y:number,h:number,w:number,z:number,d:number,mat:Mat)=>{
    const a=seq(19).map(i=>arc(i,r,y,h));
    const b=seq(19).reverse().map(i=>arc(i,r+w,y,h+w));
    section(f,[...a,...b],z,d,mat);
  };
  // Open beneath the arc, including the approach from the vestibule.
  const clear=outer-.45;
  section(f,[...seq(19).map(i=>arc(i,clear,3.369,1.012)),
    [outer,3.369],[outer,4.69],[-outer,4.69],[-outer,3.369]],-.274,.419,m.ivory);
  border(clear,3.369,1.012,.094,.147,.111,m.wood);
  border(clear+.101,3.369,1.113,.024,.147,.069,m.bronze);
  // Flat return at the top of each opening, with dark ventilation grille.
  const base=3.298;
  section(f,[...seq(19).map(i=>arc(i,clear+.024,3.369,1.038)),
    [clear+.024,base],[-clear-.024,base]],-.296,.424,m.ivory);
  box(f,0,3.316,.106,clear*2,.104,.209,m.wood);
  box(f,0,3.487,.138,w-1.636,.158,.039,m.dark);
  for(const t of [-1,0,1])box(f,0,3.487+.052*t,.162,w-1.666,.012,.022,m.bronze);
  // A crest in relief, repeated in the two corner spandrels.
  for(const [cx,y,scale] of [[0,3.921,.84],[outer-.393,4.149,.53],[-outer+.393,4.149,.53]]) {
    disc(f,cx,y,.171,.144*scale,.217*scale,.084,m.bronze,9);
    for(const s of pair) {
      const shape:Point[]=[[.019,-.077],[.09,.113],[.187,.153],[.16,.052],[.122,.026],[.126,-.017]];
      section(f,shape.map(([x,h])=>[cx+x*s*scale,y+h*scale]),.159,.059,m.gilt);
      const at=(u:number,h:number)=>f(cx+s*u*scale,y+h*scale,.191);
      const scroll=[at(.065,-.027),at(.219,.052),at(.331,.067),at(.386,-.013),
        at(.288,-.048),at(.301,.01)];
      k.tube(scroll,.021*scale,m.gilt,8,3);
      k.tube([at(.353,.033),at(.433,-.011),at(.496,-.069)],.014*scale,m.bronze,3);
    }
    disc(f,cx,y+.163*scale,.171,.087*scale,.166*scale,.104,m.gilt,8);
  }

  const bow=(u:number)=>1-(u/outer)**2;
  const rail:Face=(u,h,d=0)=>f(u,h,.171+d+.871*bow(u));
  // Fan-shaped underside. The back edge stays in the plane of the wall.
  const shell:Face=(u,h,d=0)=>f(u,h,-.238+(d+.5)*(.429+bow(u)*.851));
  box(shell,0,4.7,0,w,.224,1,m.ivory,20,1,3);
  for(const [level,height,d,mat] of [[4.621,.036,.041,m.bronze],[4.694,.116,.07,m.ivory],
    [4.808,.091,.115,m.cool],[4.861,.034,.065,m.gilt],[5.767,.106,.114,m.wood]] as const)
    box(rail,0,level,0,w,height,d,mat,20);
  for(const i of seq(21)) {
    const u=(i-10)*w/21;
    g.beam(f(u*.256,4.587,.084),rail(u,4.581,-.068),.017,m.bronze,.012);
  }
  const shape=[[.039,4.876],[.04,4.961],[.072,5.097],[.037,5.201],
    [.024,5.483],[.047,5.599],[.049,5.728]].map(([x,y])=>new THREE.Vector2(x,y));
  for(const i of seq(17)) {
    const u=(i-8)*w/18;
    g.add(new THREE.LatheGeometry(shape,6),m.wood,rail(u,0));
  }
  for(const s of pair) {
    box(rail,s*(outer-.314),5.313,0,.130,.824,.134,m.wood);
    box(f,s*(outer-.314),6.484,-.113,.106,3.061,.306,m.cool);
  }

  // Raised medallion behind the balustrade with tied, pleated swags.
  box(f,0,6.809,-.52,w,4.605,.171,m.ivory,8,6);
  if(leaded) {
    // The arrival side has four tall lights in each box. Narrow cames
    // and a coloured head divide the opal glass.
    box(f,0,6.494,-.356,3.618,2.854,.144,m.wood);
    for(const j of [-1.5,-.5,.5,1.5]) {
      const u=j*.861;
      box(f,u,6.531,-.253,.667,2.456,.097,m.marble);
      box(f,u,6.533,-.192,.578,2.394,.031,m.card,2,6);
      for(const s of pair)box(f,u+s*.096,6.532,-.168,.013,2.386,.014,m.bronze);
      for(const i of seq(6))box(f,u,5.646+.346*i,-.165,.579,.017,.018,m.bronze);
      disc(f,u,7.484,-.144,.212,.206,.027,m.gilt,12);
      disc(f,u,7.484,-.125,.103,.101,.017,m.drape,8);
    }
    k.spark(f(0,6.589,.306),.492);
  } else {
    box(f,0,6.656,-.372,1.093,1.633,.166,m.wood);
    for(const s of pair) {
      box(f,s*.499,6.656,-.278,.038,1.612,.03,m.gilt);
      box(f,0,6.656+s*.786,-.278,1.037,.035,.03,m.gilt);
    }
    sconces(k,shift(f,0,6.656,-.247));
  }
  for(const s of pair) {
    const curtain:Face=(x,y)=>{
      const q=y+.5,v=Math.abs(q-.254);
      const lift=Math.min(1,1.917*v*v+1.461*v*v*v);
      return f(s*(outer-.275-(.336+lift*(outer-.469))*(x+.5)),4.888+q*3.642,
        -.103+.074*Math.cos(31.416*x+.842*q)+lift*.046);
    };
    onFace(g,curtain,new THREE.PlaneGeometry(1,1,21,8),m.drape);
    box(f,s*(outer-.434),5.814,.007,.466,.126,.179,m.bronze);
    const cord=(t:number,y:number)=>f(s*(outer-t),y,.115);
    k.tube([cord(.303,5.867),cord(.536,5.778),cord(.69,5.676),cord(.62,5.36)],.017,m.gilt,7);
    k.cyl(f,s*(outer-.619),5.271,.115,.068,.219,m.bronze,.028,7);
    k.bead(cord(.619,5.389),.037,.051,m.gilt,6);
  }
  const top:Face=(u,y,d=0)=>f(u,y+8.41+.682*(1-(u/outer)**2),d);
  box(top,0,-.174,-.146,w,.823,.601,m.ivory,24);
  for(const i of seq(7)) {
    const u=(i-3)*(w-.47)/7,swag=(w-.47)/14;
    const pleat:Face=(x,h,d=0)=>top(u+x,h+.232*(x/swag)**2-.688,d);
    box(pleat,0,-.083,.018,swag*2,.431,.162,m.drape,8);
    box(pleat,0,-.289,.105,swag*2,.027,.019,m.gilt,8);
  }
  box(top,0,-.047,.129,w,.162,.186,m.ivory,22);
  box(top,0,.048,.139,w,.028,.164,m.gilt,22);
}

export function peacockHall(k:MuseumKit) {
  const {box,deck,m}=k;
  const floor=hall();
  // Defining the aisle as four strips keeps a single walking face below
  // the parquet and spends the AO samples where shoes meet the cabinets.
  for(const s of pair) {
    deck(floor,8.43*s,0,0,2.67,23.984,m.floor,.267);
    deck(floor,0,0,9.84*s,14.192,4.304,m.floor,.267);
  }
  deck(floor,0,.013,0,14.23,15.389,m.parquet,.224);
  box(floor,0,-.13,0,19.536,.245,23.975,m.dark);
  // Four end panels and a continuous return form the gallery ceilings.
  for(const s of pair) {
    box(floor,s*8.48,3.35,0,2.714,.307,23.991,m.ivory,4,1,19);
    box(floor,0,3.349,s*9.868,14.36,.309,4.356,m.ivory,8,1,4);
    box(floor,s*9.489,5.077,0,.418,10.13,23.88,m.wood,1,11,31);
    box(floor,0,6.623,s*11.758,19.298,6.969,.316,m.cool);
    for(const x of [-dx,0,dx])balcony(k,hall(-s*x,-s*end,s===1?0:Math.PI),dx,s===-1);
    for(const z of [-dz,0,dz])balcony(k,hall(-s*side,s*z,-s*Math.PI/2),dz);
    for(const x of [-.5,.5])pillar(k,hall(dx*x,-s*end,s===1?0:Math.PI));
    for(const z of [-.5,.5])pillar(k,hall(-s*side,dz*z,-s*Math.PI/2));
    for(const j of pair)pillar(k,hall(j*side,s*end,Math.atan2(j*side,-s*end)));
  }
  canopy(k);
}
