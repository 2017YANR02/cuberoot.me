import * as THREE from 'three';
import { localFace, onFace, ribbon, type Face } from './space-shanghai-block';
import { ceiling, drumZ, facade, flank, floorY, offset, outerCeiling, rearZ, shoulder, sides, type Arcade } from './space-bund-peace-arcade-kit';
import type { Vec3 } from './space-state';

// White ovals in dark square cells run up the piers and round the fanlight.
export function ovalBand(a: Arcade, f: Face, x: number, y: number, z: number,
  length: number, vertical: boolean, width = .172) {
  const { m,panel,disc } = a;
  const count = Math.max(2,Math.round(length/(1.41*width))), pitch = length/count;
  panel(f,x,y,z,vertical ? width : length,vertical ? length : width,m.biscuit);
  for (let i=0; i<count; ++i) {
    const u = (i+.5)*pitch-length/2;
    const px = x+(vertical ? 0 : u), py = y+(vertical ? u : 0);
    panel(f,px,py,z+.004,vertical ? width*.892 : pitch*.953,vertical ? pitch*.953 : width*.892,m.dark);
    disc(f,px,py,z+.009,vertical ? width*.318 : pitch*.348,vertical ? pitch*.348 : width*.318,m.ivory,10);
  }
}

export function upperWindow(a: Arcade, f: Face, w: number, sill: number, top: number, out = 0) {
  const {m,box,frame,panel} = a;
  const h = top-sill, y = (top+sill)/2;
  panel(f,0,y,out,w,h,m.amber,.48);
  frame(f,0,y,out+.026,w+.035,h+.035,.069,.079,m.iron);
  for (const s of sides) {
    for (const x of [.209,.251,.432]) box(f,s*w*x,y,out+.047,.032,h-.116,.036,m.dark);
    for (const off of [.117,.194]) box(f,0,y+s*h*(.5-off),out+.058,w-.128,.028,.024,m.dark);
    for (const v of [-.21,.21]) box(f,s*w*.35,y+h*v,out+.076,w*.172,.024,.025,m.brass);
  }
  box(f,0,y,out+.051,.051,h-.105,.061,m.iron);
}

// The Nanjing Road entrance has its own tall, amber fanlight, unlike the
// vaulted, red-carpeted east passage on the Bund side of the building.
function fanlight(a: Arcade, f: Face) {
  const {g,m,box,panel,disc,glow} = a;
  const foot = 3.011, spring = 4.814, r = 1.825;
  const line = (inner: number, outer: number, z: number, mat: THREE.Material) => {
    const arc = new THREE.RingGeometry(inner,outer,48,1,0,Math.PI);
    onFace(g,f,arc.translate(0,spring,z),mat);
    for (const s of sides) panel(f,s*(outer+inner)/2,(spring+foot)/2,z,outer-inner,spring-foot,mat);
  };
  const cap = new THREE.CircleGeometry(r,48,0,Math.PI);
  panel(f,0,(spring+foot)/2,.145,2*r,spring-foot,m.amber,.44);
  onFace(g,f,cap.translate(0,spring,.145),m.amber);
  line(1.821,2.042,.16,m.dark);
  line(2.043,2.082,.166,m.biscuit);
  line(1.774,1.823,.177,m.iron);
  line(1.384,1.476,.178,m.iron);
  line(1.296,1.375,.18,m.biscuit);
  line(1.19,1.297,.19,m.iron);
  line(1.209,1.236,.193,m.brass);
  for (const s of sides) {
    ovalBand(a,f,s*1.933,(foot+spring)/2,.171,spring-foot,true,.217);
    for (const x of [.391,1.625]) box(f,x*s,(spring+foot)/2,.201,.038,spring-foot,.038,m.iron);
  }
  const n = 21;
  for (let i=0; i<n; ++i) {
    const t = (i+.5)*Math.PI/n;
    const ellipse = new THREE.CircleGeometry(1,10).scale(.063,.099,1).rotateZ(t);
    onFace(g,f,ellipse.translate(1.929*Math.cos(t),spring+1.929*Math.sin(t),.185),m.ivory);
    if (i>0) {
      const b = i*Math.PI/n;
      g.beam(f(1.827*Math.cos(b),spring+1.827*Math.sin(b),.175),
        f(2.039*Math.cos(b),spring+2.039*Math.sin(b),.175),.016,m.biscuit);
    }
  }
  for (const [y,t] of [[spring,.094],[spring-.848,.037]]) box(f,0,y,.202,3.581,t,.041,m.iron);
  for (let i=1; i<8; ++i) {
    const t = i*Math.PI/8;
    const end = (r: number) => f(Math.cos(t)*r,spring+Math.sin(t)*r,.207);
    if (i%2===0 || i===1 || i===7) g.beam(end(.394),end(1.196),.034,m.iron);
    g.beam(end(1.47),end(1.779),.027,m.brass);
  }
  for (const radius of [.386,.504]) {
    const ring = new THREE.RingGeometry(radius,radius+.034,20,1,0,Math.PI);
    onFace(g,f,ring.translate(0,spring,.211),m.iron);
  }
  disc(f,0,spring,.231,.061,.049,m.brass);
  glow(f(0,4.23,.552),.398);
}

function entranceDoors(a: Arcade) {
  const {g,m,cylinder,box,frame,panel,glow,text} = a;
  const f = localFace(0,drumZ,0);
  // Four diagonally parked wings within fixed clear quadrants. The west
  // bypass leaf is parked against its return, leaving a straight route
  // for a pedestrian or trolley without an animated revolving mechanism.
  const r = 1.142;
  cylinder(f(0,2.876),r+.049,.336,m.iron,r+.049,48);
  cylinder(f(0,3.052),r+.078,.043,m.dark,r+.078,48);
  cylinder(f(0,3.074),r+.084,.017,m.brass,r+.084,48);
  cylinder(f(0,2.692),r+.033,.04,m.brass,r+.033,48);
  cylinder(f(0,1.395),.069,2.684,m.iron,.069,16);
  for (const h of [.134,1.096,2.602]) cylinder(f(0,h),.088,.071,m.brass);
  for (const s of sides) {
    const arc = (y: number, radius: number) =>
      Array.from({length:17},(_,i):Vec3=>{
        const angle = (i/16-.5)*1.547;
        return f(s*radius*Math.cos(angle),y,radius*Math.sin(angle));
      });
    ribbon(g,arc(.114,r),arc(2.704,r),m.glass);
    for (const [y,h] of [[.071,.108],[2.604,.083]]) ribbon(g,arc(y,r+.012),arc(y+h,r+.012),m.iron);
    for (const u of [-.7735,.7735]) {
      const x = s*Math.cos(u)*r, z = Math.sin(u)*r;
      cylinder(f(x,1.382,z),.035,2.632,m.iron);
    }
  }
  for (let i=0; i<4; ++i) {
    const wing = offset(f,0,0,Math.PI*(.204+i*.5));
    panel(wing,.569,1.423,0,1.022,2.372,m.glass);
    frame(wing,.571,1.379,0,1.02,2.562,.044,.068,m.iron);
    box(wing,.569,.208,0,.968,.184,.076,m.dark);
    box(wing,.582,1.09,0,.945,.044,.078,m.brass);
    for (const side of sides) box(wing,.632,1.104,side*.093,.756,.035,.036,m.iron);
  }

  box(f,0,5.302,0,6.408,4.699,.221,m.slab);
  for (const side of sides) {
    const wall = offset(f,0,0,side<0 ? Math.PI : 0);
    panel(wall,0,5.288,.12,6.39,4.681,m.slab,.43);
    fanlight(a,wall);
    for (const s of sides) ovalBand(a,wall,s*3.046,5.172,.147,4.338,true,.179);
    ovalBand(a,wall,0,7.423,.147,6.257,false);
  }

  for (const s of sides) {
    box(f,s*2.081,2.832,0,2.225,.308,.354,m.iron);
    box(f,s*2.159,2.988,0,2.059,.036,.394,m.dark);
    for (const x of [1.09,1.868,3.096]) box(f,s*x,1.375,0,.122,2.674,.206,m.iron);
    box(f,s*1.479,1.378,0,.703,2.669,.116,m.dark);
    for (const v of sides) {
      const fixed = offset(f,s*1.479,0,v<0 ? Math.PI : 0);
      panel(fixed,0,1.536,.076,.535,2.113,m.amber);
      frame(fixed,0,1.536,.093,.59,2.188,.046,.045,m.iron);
      for (const dx of [-.102,.102]) box(fixed,dx,1.538,.101,.029,2.124,.037,m.iron);
      box(fixed,0,1.509,.102,.549,.039,.041,m.iron);
    }
    const leaf = s>0 ? offset(f,2.476,0) : offset(f,-2.975,.641,Math.PI/2);
    frame(leaf,0,1.369,0,1.066,2.562,.074,.086,m.iron);
    panel(leaf,0,1.466,0,.949,2.296,m.glass);
    box(leaf,0,.251,0,.942,.249,.093,m.iron);
    box(leaf,0,1.409,0,.933,.161,.014,m.silk);
    for (const sign of sides) {
      box(leaf,.432,1.134,.128*sign,.032,.445,.033,m.brass);
      for (const h of [.94,1.33]) box(leaf,.432,h,.08*sign,.031,.027,.097,m.iron);
    }
    const exit = offset(f,s*2.468,0,Math.PI);
    panel(exit,0,2.839,.183,1.02,.191,m.black);
    text(exit,'安全出口',-.194,2.836,.19,.469,.089,m.jade);
    text(exit,'EXIT',.307,2.836,.19,.269,.091,m.jade);
    frame(exit,.038,2.839,.193,.142,.124,.012,.012,m.jade);
    glow(f(s*1.468,1.749,-.293),.056);
  }
}

// A tall glazed bay with pale curtains occupies each side of the porch.
// The ends follow the actual street wall rather than the foyer's axes.
function windowBay(a: Arcade, side: number) {
  const {g,m,panel,box,frame} = a;
  const end = rearZ(shoulder*side);
  const full = end-drumZ, w = full-.525;
  const f = flank(side,shoulder,(drumZ+end)/2);
  panel(f,0,3.837,0,full,7.62,m.slab,.43);
  box(f,0,.191,.061,full-.063,.304,.141,m.iron);
  panel(f,0,1.983,.033,w,3.216,m.ivory,.334);
  const xs = Array.from({length:87},(_,i) => w*(i/86-.5));
  const folds = (y: number) => xs.map((u,i)=>f(u,y,.068+.021*Math.sin(i*2.491+.22*y)));
  ribbon(g,folds(3.482),folds(.309),m.silk);
  panel(f,0,2.039,.127,w,3.482,m.glass);
  frame(f,0,2.064,.126,w+.032,3.513,.073,.093,m.iron);
  box(f,0,3.133,.152,w,.059,.072,m.iron);
  for (const s of sides) {
    box(f,s*w/6,2.063,.143,.059,3.431,.078,m.iron);
    box(f,s*(w/2+.073),4.226,.099,.172,.712,.068,m.dark);
  }
  frame(f,0,4.224,.067,w-.162,.706,.043,.057,m.dark);
  upperWindow(a,f,w+.022,4.931,7.425,.049);
  ovalBand(a,f,0,7.529,.091,w+.302,false,.131);
  // The glass stops short of both stone returns.
  for (const s of sides) box(f,s*(w/2+.083),1.971,.066,.101,3.271,.15,m.slab);
}

function fig(a: Arcade, side: number) {
  const {g,m,box,text,cylinder} = a;
  const f = localFace(side*2.378,25.99,side*.181);
  const planter = new THREE.CylinderGeometry(.708,.462,1.034,4).rotateY(Math.PI/4);
  onFace(g,f,planter.translate(0,.564,0),m.red);
  box(f,0,1.08,0,.951,.026,.948,m.dark);
  const plaque: Face = (x,y,z=0) => f(x,y,.327+(y-.047)*.168+z);
  text(plaque,'Fairmont',0,.749,.006,.57,.123,m.petal,.34);
  text(plaque,'PEACE HOTEL',0,.593,.006,.604,.066,m.petal);
  text(plaque,'和平饭店',0,.476,.006,.337,.064,m.petal);
  cylinder(f(0,1.54,0),.051,.936,m.dark,.029);
  // Each leaf grows on a short petiole and folds back over its own
  // midrib. Vary the inclination, rather than stamping flat horizontal fans.
  for (let i=0; i<6; ++i) {
    const theta = i*2.39996+side*.743;
    const h = 3.188-i*.191;
    const dx = Math.cos(theta)*(.119+.063*i), dz = Math.sin(theta)*(.119+.058*i);
    const branch = (t: number) => f(dx*t,1.415+(h-1.415)*t,dz*t);
    g.beam(branch(0),branch(1),.029,m.dark);
    for (let j=0; j<10; ++j) {
      const t = .391+.067*j, phi = theta+j*2.741;
      const length = .293+.078*Math.sin(i+1.65*j);
      const angle = .19+.616*Math.cos(phi*3.041)+.049*j;
      const roll = .649*Math.sin(i+j*3.713);
      const row = (u: number, v: number) => {
        const rise = length*Math.sin(angle)*u+.165*u-.215*u*u;
        const advance = length*u*Math.cos(angle);
        return f(dx*t+advance*Math.cos(phi)-v*Math.sin(phi),
          1.415+(h-1.415)*t+rise-Math.abs(v)*.17+v*roll,
          dz*t+advance*Math.sin(phi)+v*Math.cos(phi));
      };
      const leaf = (s: number) => [row(.044,.004*s),row(.21,.074*s),
        row(.481,.093*s),row(.748,.116*s),row(.939,.064*s),row(1,.003*s)];
      ribbon(g,leaf(-1),leaf(0),j===9 ? m.lime : m.leaf);
      ribbon(g,leaf(0),leaf(1),j%4 ? m.leaf : m.lime);
    }
  }
}

function directory(a: Arcade) {
  const { g,m,box,frame,panel,text } = a;
  const f = localFace(2.376,24.347,.274);
  for (const side of sides) g.beam(f(.314*side,.056,.003),f(.211*side,1.586,-.116),.033,m.iron);
  g.beam(f(0,.056,-.419),f(0,1.586,-.056),.038,m.iron);
  box(f,0,1.041,0,.824,1.132,.058,m.dark);
  box(f,0,.464,0,.859,.037,.147,m.oxide);
  frame(f,0,1.041,.045,.834,1.141,.041,.045,m.brass);
  frame(f,0,1.041,.061,.733,1.039,.017,.021,m.biscuit);
  panel(f,0,1.041,.035,.693,.982,m.silk);
  // The temporary poster is represented by an original miniature of
  // this lobby. No external image or unverified promotion is embedded.
  panel(f,0,1.237,.042,.611,.432,m.wood);
  panel(f,0,1.248,.045,.358,.309,m.biscuit);
  panel(f,0,1.389,.048,.587,.076,m.ivory);
  for (let i=-2;i<=2;++i) box(f,i*.094,1.389,.054,.019,.086,.011,m.brass);
  for (const s of sides) {
    panel(f,.221*s,1.217,.051,.039,.277,m.ivory);
    panel(f,.103*s,1.164,.056,.159,.081,m.nero);
  }
  panel(f,0,.939,.051,.618,.153,m.dark);
  text(f,'Fairmont',0,.963,.057,.353,.064,m.petal,.27);
  text(f,'PEACE HOTEL',0,.896,.057,.345,.031,m.petal);
  text(f,'和平饭店',0,.743,.044,.26,.049,m.dark);
}

export function porch(a: Arcade) {
  const {m,box,panel,deck,glow,pendant} = a;
  const lintelY = (outerCeiling+ceiling)/2, rise = outerCeiling-ceiling;
  entranceDoors(a);
  for (const s of sides) {
    windowBay(a,s);
    fig(a,s);
    // Sloping jamb extensions tie the sides of the opening back to the
    // edge of the existing wall, clear of the coloured outer fanlight.
    const outer = (s*shoulder-.00256+.32*.20173756)/.97943961;
    const d = Math.abs(outer)-2.6;
    box(facade,s*(2.6+d/2),4.049,-.372,d,8.128,.104,m.slab);
    box(facade,s*(2.634),4.051,-.438,.075,8.122,.137,m.iron);
    const length = (rearZ(s*shoulder)-drumZ)/2;
    panel(flank(s,shoulder,drumZ+1.5*length),0,lintelY,0,length,rise,m.slab,.43);
  }
  const trapezoid: Face = (u,y,v=0) => [u,y,drumZ+v*(rearZ(u)-drumZ)];
  deck(trapezoid,0,floorY,.5,6.4,1,m.tan,.218);
  deck(trapezoid,0,ceiling,.25,6.4,.5,m.ivory,.382,false);
  deck(trapezoid,0,outerCeiling,.75,6.4,.5,m.ivory,.382,false);
  panel(trapezoid,0,lintelY,.5,6.4,rise,m.ivory,.414);
  for (const [r,R,mat] of [[.001,1.946,m.tan],[1.946,2.026,m.line],[2.026,2.287,m.floor],
    [2.287,2.443,m.tan],[2.443,2.515,m.line]] as const) {
    const ring = new THREE.RingGeometry(r,R,80,1).rotateX(-Math.PI/2);
    a.g.add(ring,mat,[0,floorY+.004,24.809]);
  }
  deck(facade,0,floorY+.008,-.589,5.184,.416,m.line);
  deck(facade,0,floorY+.013,-.522,5.162,.126,m.floor);
  deck(facade,0,floorY+.013,-.72,5.162,.065,m.tan);
  pendant([0,ceiling-.2,24.767],1.035,2.172);
  glow([0,4.872,26.873],.71);
  directory(a);
}
