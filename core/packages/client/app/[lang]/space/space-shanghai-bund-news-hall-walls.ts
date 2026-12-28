import * as THREE from 'three';
import { type Face } from './space-shanghai-block';
import { atBack, centre, count, east, north, pier, sides, soffit, south, tau,
  wallFace, west, type Hall } from './space-shanghai-bund-news-hall-kit';

// Black marble and gold mosaic below a moulded plaster frieze. The rails
// turn back at the entrance and stop against the stone window jambs.
function lining(k:Hall,f:Face,a:number,b:number,n:number) {
  const {m}=k;
  const {face,slab}=k.frame(f);
  const w=b-a,u=(a+b)/2;
  face(m.nero,u,1.685,0,w,3.37,.392);
  face(m.lime,u,(soffit+3.37)/2,0,w,soffit-3.37,.406);
  for(const [y,h,d,mat] of [
    [.079,.157,.068,m.nero],[.171,.036,.082,m.slate],[.201,.025,.057,m.bronze],
    [.233,.035,.044,m.nero],[.968,.037,.034,m.slate],[1.011,.052,.021,m.leaf],
    [1.054,.032,.03,m.bronze],[1.097,.062,.043,m.nero],
    [3.207,.027,.034,m.bronze],[3.288,.135,.023,m.leaf],[3.369,.027,.047,m.gold],
    [3.412,.06,.069,m.bianco],[3.457,.032,.096,m.lime],
    [3.49,.033,.064,m.shadow],[3.971,.017,.045,m.shadow],[4.014,.062,.073,m.lime],
    [4.071,.046,.115,m.bianco],[4.107,.025,.118,m.shadow],
    [4.168,.092,.157,m.lime],[4.235,.04,.19,m.bianco],[4.28,.042,.22,m.lime],
  ] as const) slab(mat,u,y,d/2-.002,w,h,d);
  if(!n) return;
  for(const i of count(n)){
    const pitch=w/n,t=a+(i+.5)*pitch;
    if(i) {
      slab(m.iron,t-pitch/2,2.17,.004,.008,2.061,.009);
      slab(m.iron,t-pitch/2,.604,.004,.008,.7,.009);
    }
    if(pitch>.574) {
      for(const side of sides) {
        const v=t+side*(pitch/2-.132);
        slab(m.shadow,v,3.727,.017,.023,.314,.034);
        slab(m.shadow,t,3.727+side*.146,.019,pitch-.26,.023,.036);
      }
      // Diamond stops in the gilded frieze interrupt the long run of tiles.
      for(const du of [-.25,.25]) {
        const location=f(t+du*pitch,3.289,.029);
        const turn=Math.atan2(f(0,0,1)[0]-f(0,0)[0],f(0,0,1)[2]-f(0,0)[2]);
        k.g.add(new THREE.BoxGeometry(.061,.061,.012).rotateZ(Math.PI/4).rotateY(turn),m.bronze,location);
      }
    }
  }
}

function pilaster(k:Hall,f:Face,u:number,w:number) {
  const {m}=k,{slab}=k.frame(f);
  slab(m.slate,u,1.923,.031,w,3.848,.078);
  slab(m.nero,u,1.97,.078,w-.051,3.32,.033);
  for(const sign of sides) slab(m.bronze,u+sign*(w/2-.056),1.951,.099,.014,3.092,.021);
  for(const [y,h,d,dw,mat] of [
    [.127,.256,.154,.084,m.nero],[.283,.056,.166,.111,m.bianco],
    [.327,.034,.128,.062,m.slate],[.37,.045,.107,.031,m.bronze],
    [3.553,.038,.126,.038,m.bronze],[3.626,.109,.139,.094,m.bianco],
    [3.719,.078,.116,.054,m.lime],[3.813,.118,.155,.122,m.lime],
    [3.904,.068,.19,.199,m.bianco],[3.96,.053,.155,.148,m.lime],
  ] as const) slab(mat,u,y,d/2-.004,w+dw,h,d);
}

function sconce(k:Hall,f:Face,u:number) {
  const {m,bar,turn,light}=k,{slab}=k.frame(f);
  slab(m.iron,u,2.119,.038,.204,.861,.072,.012);
  slab(m.bronze,u,2.119,.076,.168,.758,.031);
  slab(m.nero,u,2.119,.094,.126,.676,.014);
  for(const s of sides) {
    slab(m.gold,u,2.119+s*.351,.096,.196,.023,.022);
    bar(m.bronze,f(u,2.154+s*.282,.085),f(u,2.154+s*.282,.274),.034,true);
  }
  const [x,,z]=f(u,0,.27);
  turn(m.bronze,x,z,[[.011,1.711],[.031,1.766],[.029,1.83],[.083,1.878],
    [.083,1.932],[.064,1.941]],10);
  turn(m.opal,x,z,[[.061,1.916],[.089,1.964],[.125,2.344],
    [.127,2.389],[.095,2.439],[.025,2.453]],10);
  turn(m.gold,x,z,[[.123,2.368],[.135,2.371],[.135,2.396],[.126,2.402]],10);
  k.drum(m.gold,x,2.446,z,.086,.018,.072,10);
  for(const i of count(5)){
    const a=tau*i/5;
    bar(m.bronze,[x+.074*Math.sin(a),1.922,z+.074*Math.cos(a)],
      [x+.125*Math.sin(a),2.391,z+.125*Math.cos(a)],.01);
  }
  light(x,2.291,z,.358);
}

function post(k:Hall,x:number,z:number) {
  const {m,box}=k;
  // Square piers follow the four corners of the dome beam. Chamfered
  // bases and recessed marble panels stay clear of the bronze door axis.
  box(m.nero,x,1.983,z,.424,3.416,.424,.024);
  for(const [y,h,w,mat] of [
    [.046,.094,.703,m.nero],[.112,.037,.661,m.slate],[.177,.097,.605,m.nero],
    [.255,.057,.584,m.bianco],[.302,.039,.529,m.slate],[.337,.033,.491,m.bronze],
    [.379,.052,.453,m.nero],[3.492,.049,.46,m.bronze],[3.552,.072,.491,m.nero],
    [3.622,.071,.548,m.bianco],[3.683,.055,.525,m.shadow],
    [3.75,.079,.607,m.lime],[3.822,.062,.664,m.lime],[3.866,.025,.691,m.bronze],
    [3.922,.087,.748,m.bianco],[4.005,.083,.704,m.lime],
  ] as const) box(mat,x,y,z,w,h,w);
  for(const i of count(4)) {
    const f=wallFace(x,z,i*Math.PI/2);
    const {slab}=k.frame(f);
    slab(m.slate,0,1.927,.212,.291,2.919,.009);
    slab(m.nero,0,1.927,.217,.229,2.855,.01);
    for(const side of sides) {
      slab(m.bronze,side*.137,1.929,.219,.011,2.894,.013);
      slab(m.gold,0,1.929+side*1.439,.221,.267,.014,.013);
    }
    for(const q of [-1,0,1]) {
      const [a,y,b]=f(q*.164,3.752,.306);
      k.g.add(new THREE.SphereGeometry(1,7,4).scale(.041,.052,.029).rotateY(-i*Math.PI/2),
        m.bianco,[a,y,b]);
    }
  }
}

// The far threshold closes the interior at the first private-office line.
// It is not an invented circulation route to unverified upper floors.
function innerDoors(k:Hall) {
  const {m,axis,bar}=k,{slab}=k.frame(atBack);
  const u=-axis;
  slab(m.nero,u,1.466,.068,2.315,2.941,.157);
  slab(m.iron,u,1.32,.154,1.991,2.647,.028);
  for(const s of sides) {
    const a=u+s*.486;
    slab(m.walnut,a,1.29,.179,.947,2.58,.049);
    for(const [y,h] of [[.382,.471],[1.586,1.644]]) {
      slab(m.bronze,a,y,.206,.804,h,.014);
      slab(m.walnut,a,y,.215,.759,h-.044,.021);
      slab(m.iron,a,y,.223,.71,h-.109,.013);
      slab(m.walnut,a,y,.235,.677,h-.138,.024);
    }
    slab(m.bronze,a,.057,.222,.951,.114,.027);
    slab(m.bronze,u+s*1.061,1.34,.165,.099,2.695,.043);
    const p=u+s*.108;
    slab(m.bronze,p,1.092,.257,.095,.502,.037);
    bar(m.gold,atBack(p,.919,.339),atBack(p,1.284,.339),.032,true);
    for(const y of [.939,1.264]) bar(m.gold,atBack(p,y,.262),atBack(p,y,.339),.029,true);
  }
  slab(m.bronze,u,2.656,.147,2.271,.091,.098);
  slab(m.bianco,u,2.769,.138,2.391,.141,.162);
  slab(m.gold,u,2.861,.158,2.435,.042,.169);
}

export function marbleHall(k:Hall) {
  const front=wallFace(0,east,0);
  const a=wallFace(north,centre,-Math.PI/2),b=wallFace(south,centre,Math.PI/2);
  const depth=(west-east)/2;
  lining(k,front,north,-2.369/2,3);
  lining(k,front,2.369/2,k.axis-1.056,3);
  lining(k,front,k.axis+1.056,south,0);
  lining(k,a,-depth,depth,8);
  lining(k,b,-depth,depth,8);
  lining(k,atBack,-south,-north,10);
  for(const s of sides){
    for(const f of [a,b]) {
      pilaster(k,f,s*pier,.372);
      sconce(k,f,s*2.192);
    }
    pilaster(k,front,s*pier,.364);
    pilaster(k,atBack,s*pier,.364);
    sconce(k,atBack,s*2.375);
    for(const t of sides)post(k,s*pier,centre+t*pier);
  }
  innerDoors(k);
}
