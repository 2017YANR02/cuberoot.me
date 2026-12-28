import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { front, panel, type Face } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { deck, rad, radialFront, type Promenade } from './space-shanghai-pearl-walk-kit';
import { attention } from './space-shanghai-pearl-walk-stairs';
import ring from './space-shanghai-ring-plan.json';

// The existing lifts are through-cars. On the deck their doors face the
// ring centre. At street level they open on the opposite side of the shaft.
function liftLanding(site: Promenade, f: Face, level: number, upper: boolean) {
  const {g,skin,font,steel,silver,shell,dark,rubber,glass,print,navy,lamp,led} = site;
  const face: Face = (u,y,d=0) => f(u,level+y,d);
  const plate = (x: number,y: number,d: number,w: number,h: number,t: number,m: THREE.Material) =>
    panel(g,face,[w,h,t],[x,y,d],m);

  // Retain the original closed steel door. The centre reveal, skirting and
  // folded jamb covers sit on its exposed face, clear of the shaft mullions.
  plate(0,1.175,.014,.016,2.35,.034,rubber);
  plate(0,2.528,.05,3.25,.354,.183,shell);
  plate(0,2.334,.074,1.85,.044,.117,dark);
  plate(0,2.306,.087,1.73,.021,.044,lamp);
  plate(0,.016,.056,1.933,.035,.269,steel);
  for (const side of [-1,1]) {
    plate(side*1.316,1.168,.046,.619,2.376,.18,shell);
    plate(side*.963,1.165,.082,.106,2.397,.124,steel);
    plate(side*.89,1.165,.026,.024,2.341,.067,dark);
    plate(side*.449,.151,.043,.848,.207,.096,steel);
    plate(side*.598,1.276,.041,.093,2.075,.058,silver);
    plate(side*.887,.019,.111,.016,.033,.176,dark);
  }

  // Pair of direction / floor indicators and an accessible call button.
  plate(0,2.522,.157,.46,.193,.047,rubber);
  skin.print(led,face,font,upper ? '2F' : '1F',[-.064,2.522,.183],.149,.119);
  const dir = upper ? -1 : 1;
  const arrow = (u: number,v: number) => face(.112+dir*u,2.522+dir*v,.184);
  skin.triangle(lamp,arrow(-.043,-.012),arrow(.043,-.012),arrow(0,.042));
  plate(1.264,1.214,.148,.137,.417,.038,steel);
  plate(1.264,1.289,.169,.097,.169,.014,rubber);
  plate(1.264,1.32,.179,.054,.013,.012,led);
  for (const [r,d,m] of [[.042,.176,dark],[.031,.186,lamp],[.024,.193,steel]] as const) {
    member(g,m,face(1.264,1.11,d),face(1.264,1.11,d+.011),2*r,2*r,true);
  }
  plate(1.264,1.639,.143,.244,.275,.023,navy);
  skin.print(print,face,font,'08:00',[1.264,1.691,.158],.172,.043);
  skin.print(print,face,font,'23:00',[1.264,1.586,.158],.172,.043);
  skin.rectangle(print,face,1.264,1.64,.111,.005,.158);
  // White access pictogram on the other jamb.
  plate(-1.27,1.646,.149,.254,.254,.021,navy);
  const wheel = (t: number, r: number) => face(-1.292+r*Math.cos(t),1.612+r*Math.sin(t),.161);
  for (let i=0;i<11;i++) {
    const a=1.96+i*.38, b=a+.38;
    skin.quad(print,wheel(a,.053),wheel(a,.067),wheel(b,.067),wheel(b,.053));
  }
  member(g,print,face(-1.299,1.723,.157),face(-1.299,1.723,.165),.039,.039,true);
  for (const [x,y,u,v] of [[-1.3,1.694,-1.291,1.636],[-1.291,1.636,-1.237,1.636],
    [-1.237,1.636,-1.212,1.585],[-1.212,1.585,-1.187,1.59]]) {
    member(g,print,face(x,y,.163),face(u,v,.163),.015,.009);
  }

  // Laminated canopy with two tapered arms, four clamp discs and a drip.
  plate(0,2.802,.687,3.331,.033,1.431,glass);
  plate(0,2.787,1.39,3.34,.044,.024,silver);
  plate(0,2.75,.106,3.351,.073,.183,steel);
  for (const side of [-1,1]) {
    const x=side*1.143;
    plate(x,2.649,.158,.155,.29,.128,steel);
    member(g,steel,face(x,2.711,.173),face(x,2.711,1.291),.087,.076);
    member(g,silver,face(x,2.533,.194),face(x,2.687,1.123),.054,.034);
    for (const s of [.404,1.168]) {
      member(g,steel,face(x,2.735,s),face(x,2.832,s),.04,.04,true);
      member(g,silver,face(x,2.82,s),face(x,2.842,s),.082,.082,true);
    }
  }
  if (upper) attention(site,f,level,1.282,1.963);
}

// Combined power bank and extinguisher station photographed on the same
// Lujiazui walkway. No printed payment codes or live advertising.
function serviceCabinet(site: Promenade, azimuth: number) {
  const {g,skin,font,shell,silver,steel,red,blue,ivory,dark,rubber,glass,green,print} = site;
  const frame = radialFront(azimuth,62.55,false);
  const f: Face = (x,y,z=0) => frame(x,y+deck,z);
  const box = (at: Vec3,size: Vec3,m: THREE.Material) => panel(g,f,size,at,m);
  box([0,.062,0],[.779,.134,.563],silver);
  box([0,.114,.049],[.802,.034,.654],steel);
  box([0,1.207,0],[.688,.964,.453],shell);
  box([0,1.71,0],[.743,.061,.534],silver);
  box([0,1.474,.232],[.529,.318,.024],dark);
  box([0,1.474,.247],[.497,.281,.012],glass);
  box([0,1.252,.236],[.341,.092,.028],blue);
  skin.print(print,f,font,'CHARGE',[0,1.254,.253],.214,.042);
  for (let j=0;j<6;j++) for (let k=0;k<4;k++) {
    const x=(k-1.5)*.129+Math.sign(k-1.5)*.025, y=1.154-j*.048;
    const loaded=(j*5+k*7)%11 < 4;
    box([x,y,.232],[.099,.026,.016],steel);
    box([x,y,.244],[.083,.018,.012],loaded ? ivory : rubber);
    if (loaded) box([x+.035,y,.252],[.007,.009,.006],green);
  }
  box([0,.419,-.204],[.654,.607,.041],dark);
  for (const k of [-1,1]) {
    box([.31*k,.416,0],[.066,.618,.446],shell);
    box([.352*k,.925,0],[.038,1.579,.524],steel);
    const u=k*.119;
    member(g,red,f(u,.153,0),f(u,.529,0),.152,.152,true);
    g.add(new THREE.SphereGeometry(.076,10,5,0,Math.PI*2,0,Math.PI*.5),red,f(u,.528,0));
    member(g,dark,f(u,.583,0),f(u,.651,0),.053,.053,true);
    box([u,.648,0],[.148,.024,.032],red);
    box([u,.414,.077],[.101,.09,.013],ivory);
    member(g,dark,f(u,.622,0),f(u+.092*k,.58,.018),.022,.022,true);
    member(g,rubber,f(u+.092*k,.58,.018),f(u+.101*k,.278,.044),.022,.022,true);
  }
  box([0,.424,.196],[.55,.568,.018],glass);
  box([.239,.53,.222],[.105,.423,.022],red);
  for (let i=0;i<3;i++) skin.rectangle(print,f,.239,.421+i*.108,.067,.061,.236);
  skin.print(blue,f,font,'ENERGY MONSTER',[0,.814,.23],.377,.047);
}

function recycling(site: Promenade, angle: number) {
  const {g,skin,shell,steel,dark,blue,print,rubber} = site;
  const face = radialFront(angle,54.987,true);
  const f: Face = (x,y,d=0) => face(x,y+deck,d);
  const panelAt=(m: THREE.Material,x: number,y: number,z: number,w: number,h: number,d: number) =>
    panel(g,f,[w,h,d],[x,y,z],m);
  panelAt(dark,0,.05,0,.858,.106,.414);
  panelAt(steel,0,.956,0,1.004,.061,.46);
  panelAt(rubber,0,.775,-.167,.927,.337,.059);
  for (const x of [-.475,0,.475]) panelAt(steel,x,.501,0,.035,.865,.409);
  for (const side of [-1,1]) {
    const u=side*.236;
    const ink=side<0 ? blue : dark;
    panelAt(shell,u,.359,0,.433,.544,.393);
    panelAt(ink,u,.545,.201,.42,.149,.019);
    panelAt(rubber,u,.641,-.003,.436,.019,.397);
    panelAt(ink,u,.848,-.048,.423,.149,.029);
    if (side===-1) {
      // Pair of round bottle apertures and a paper slot on the recycling side.
      for (const x of [-.094,.094]) {
        member(g,rubber,f(u+x,.845,-.035),f(u+x,.845,-.029),.115,.115,true);
      }
      skin.rectangle(print,f,u,.552,.068,.067,.214);
      skin.rectangle(print,f,u,.594,.033,.019,.215);
      skin.rectangle(ink,f,u,.552,.044,.041,.216);
    } else {
      skin.rectangle(rubber,f,u,.842,.288,.076,-.03);
      skin.rectangle(print,f,u,.539,.062,.062,.214);
      skin.rectangle(print,f,u,.584,.083,.009,.214);
      for (const dx of [-.015,.015]) skin.rectangle(ink,f,u+dx,.54,.009,.046,.216);
    }
  }
}

// Keep the original seven posts and short emitting arms. Each head gets a
// backing pan, a pivot, cooling fins and two small warm-white work faces.
function lantern(site: Promenade, angle: number) {
  const {g,skin,silver,steel,dark,lamp} = site;
  const f=radialFront(angle,54.64,true);
  for (const [start,height,width] of [[-.003,.021,.344],[.019,.057,.232],[.055,.283,.148]]) {
    member(g,silver,f(0,deck+start),f(0,deck+height),width,width,true);
  }
  for (const side of [-1,1]) {
    const head=radialFront(angle,55.242,true);
    const centre=head(.201*side,deck+3.55);
    const tilt=side*.174, normal=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),tilt);
    const unit: Face = (x,y,z=0) => {
      const p = new THREE.Vector3(x,y,z).applyQuaternion(normal).applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2-angle*rad);
      return [centre[0]+p.x,centre[1]+p.y,centre[2]+p.z];
    };
    member(g,steel,f(0,deck+3.547,.61),unit(0,0),.069,.069,true);
    panel(g,unit,[.253,.084,.436],[0,.009,0],dark);
    panel(g,unit,[.222,.021,.381],[0,-.035,0],lamp);
    for (let i=-2;i<=2;i++) panel(g,unit,[.013,.03,.403],[i*.043,.06,0],silver);
    for (let i=-2;i<=2;i++) {
      const loc=(u: number,d: number) => unit(u,-.047,d);
      const v=i*.063;
      skin.quad(silver,loc(-.111,v-.003),loc(.111,v-.003),loc(.111,v+.003),loc(-.111,v+.003));
    }
  }
}

export function liftDetails(site: Promenade) {
  for (let i=0;i<4;i++) for (const upper of [true,false]) {
    const [,x,z,r,s,y] = ring.facades[6*i+(upper ? 4 : 5)] as [string,number,number,number,number,number,...number[]];
    const f = upper ? front([r,s],[x,z]) : front([x,z],[r,s]);
    liftLanding(site,f,y,upper);
  }
  for (const a of [39.8,237.1]) serviceCabinet(site,a);
  for (const a of [14,62,119,160,212,264,313]) recycling(site,a);
  for (const a of [4,51,96,150,200,250,304]) lantern(site,a);
}
