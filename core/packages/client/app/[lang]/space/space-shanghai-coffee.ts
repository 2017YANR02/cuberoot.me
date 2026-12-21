import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { front, onFace, panel, planPoint, wall, wordmark, type Point } from './space-shanghai-block';
import { type CivicWorks } from './space-shanghai-civic';
import { member, spanDeck } from './space-shanghai-walkway';
import names from './space-shanghai-inscriptions.json';

// The 32.18 m river frontage is made of two square bays. The café occupies
// the north-west bay. Keep the second glazed unit free of a guessed sign.
const f=front([33.8,20.7],[11.6,-2.6]);
const centre=-8.045;

function roof({g,surface}: CivicWorks) {
  const glass=surface('glass-clear'),steel=surface('satin-metal'), seal=surface('deep-grey-metal');
  const inner=surface('smoke-clear-glass');
  for(const x of [centre,-centre]){
    const l=x<0?-16.595:.036,r=x<0?-.036:16.595;
    const outline:Point[]=[[l,-16.475],[r,-16.475],[r,.556],[l,.556]];
    const ridge:Point[]=[[x-.674,-8.72],[x+.674,-8.72],[x+.674,-7.208],[x-.674,-7.208]];
    const height=(t:number)=>5.794+t*1.938;
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      const at=(index:number,t:number)=>new THREE.Vector3(...f(outline[index][0],height(0),outline[index][1]))
        .lerp(new THREE.Vector3(...f(ridge[index][0],height(1),ridge[index][1])),t);
      const p=(t:number,u:number,h=0):Vec3=>at(i,t).lerp(at(j,t),u).add(new THREE.Vector3(0,h,0)).toArray();
      const ab=(u:number,h:number)=>[p(0,u,h),p(1,u,h)];
      spanDeck(g,inner,ab(1,-.055),ab(0,-.055),.093);
      spanDeck(g,glass,ab(1,0),ab(0,0),.027);
      for(let j=0;j<=6;j++){
        const t=j/6;
        member(g,j===0?seal:steel,p(t,0,.016),p(t,1,.016),j===0?.196:.049,j===0?.24:.04);
      }
      for(let j=0;j<12;j++){
        const part=j/12;
        member(g,seal,p(0,part,.037),p(1,part,.037),j===0?.119:.039,j===0?.147:.042);
      }
      member(g,steel,p(0,0,-.111),p(0,1,-.111),.245,.106);
      if(x===centre)member(g,surface('warm-linear'),p(.036,.031,-.256),p(.036,.969,-.256),.054);
    }
    panel(g,f,[1.431,.188,1.574],[x,7.765,-7.964],steel);
    panel(g,f,[1.185,.097,1.365],[x,7.888,-7.964],seal);
  }
  panel(g,f,[.155,.24,16.961],[0,5.756,-7.958],steel);
}

// A shallow round channel sign in front of the corner glazing. Luminous
// bands, crown, hair and tail fins stand proud of the green enamel.
function roundSign({g,finish}: CivicWorks, u: number) {
  const enamel=finish('enamel disc',0x00754a,.147,.385,.76);
  const white=finish('white enamel',0xfffcf5,.167,.36,1.04);
  const y=4.495,r=.668;
  onFace(g,f,new THREE.CylinderGeometry(r,r,.098,60).rotateX(Math.PI/2).translate(u,y,.19),enamel);
  function mark(points: Point[], sign=1, ink=white, depth=.251) {
    const path=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(u+sign*x*r,y+z*r)));
    onFace(g,f,new THREE.ShapeGeometry(path).translate(0,0,depth),ink);
  }
  function ellipse(x:number,v:number,w:number,h:number,ink=white,depth=.251) {
    const geo=new THREE.CircleGeometry(1,24).scale(w*r,h*r,1).translate(u+x*r,y+v*r,depth);
    onFace(g,f,geo,ink);
  }
  mark([[0,.998],[.081,.793],[.298,.79],[.136,.659],[.198,.458],[0,.565],
    [-.198,.458],[-.136,.659],[-.298,.79],[-.081,.793]]);
  mark([[0,.437],[.157,.389],[.211,.273],[.17,.055],[.116,-.019],[0,-.083],
    [-.116,-.019],[-.17,.055],[-.211,.273],[-.157,.389]]);
  for(const s of [-1,1]){
    mark([[.226,.605],[.439,.788],[.392,.542],[.628,.674],[.435,.291],[.331,.383]],s);
    mark([[.443,.248],[.613,.342],[.636,.528],[.77,.361],[.862,.411],[.909,.256],
      [.791,.117],[.698,.223],[.617,.186],[.587,.076],[.445,.102]],s);
    mark([[.134,-.081],[.124,.033],[.258,.25],[.271,.391],[.361,.26],[.366,.07],
      [.482,-.217],[.481,-.419],[.626,-.69],[.463,-.797],[.441,-.62],[.327,-.389],[.341,-.229],[.268,-.068],
      [.252,-.347],[.357,-.589],[.386,-.87],[.303,-.909],[.259,-.724],[.148,-.474],[.117,-.302]],s);
    for(let k=0;k<5;k++){
      const v=.027-k*.157;
      const start=.477+k*.033,end=Math.sqrt(1-(v-.076)**2)*.969;
      mark([[start,v],[start+.108,v+.045],[end-.124,v-.012],[end,v+.043],[end-.016,v-.039],
        [end-.128,v-.102],[start+.101,v-.047],[start+.015,v-.084]],s);
    }
    ellipse(.099*s,.232,.069,.024,enamel,.258);
  }
  mark([[-.121,-.119],[0,-.154],[.121,-.119],[.089,-.328],[.146,-.607],[.244,-.94],[0,-.981],
    [-.244,-.94],[-.146,-.607],[-.089,-.328]]);
  ellipse(0,.047,.071,.019,enamel,.258);
}

function cafe({g,surface,finish,font}: CivicWorks) {
  const steel=surface('satin-metal'),clear=surface('glass-clear'),dark=surface('charcoal');
  const wood=surface('pale-oak'),teak=surface('teak'),cocoa=surface('bronze-edging');
  const glow=surface('warm-led'), ivory=surface('cream-metal');
  const paper=finish('lit plaster',0xe7ccaa,.018,.754,.283);
  const hours=finish('warm recess',0xf5b069,.057,.645,.72);
  // The left side and river-facing glazing are see-through. Interior
  // columns, high stools and layered wall panels remain visible at dusk.
  wall(g,[planPoint(f,0,0),planPoint(f,-16.093,0),planPoint(f,-16.093,-15.935)],1.284,5.689,clear,undefined,false);
  wall(g,[planPoint(f,16.093,0),planPoint(f,.013,0)],1.305,5.689,surface('pine-tinted-glass'),undefined,false);
  for(let i=0;i<=12;i++){
    const x=(i-6)*2.6823;
    if(i<6)panel(g,f,[.156,4.348,.192],[x,3.48,-.045],steel);
    panel(g,f,[.153,4.28,.179],[-16.073,3.448,-i*1.321],steel);
    if(i%2===0 && i<6)panel(g,f,[.375,4.345,.392],[x+.18,3.467,-.453],paper);
  }
  panel(g,f,[32.29,.158,.127],[0,5.544,.046],dark);
  panel(g,f,[32.152,.209,.19],[0,1.393,.024],steel);
  panel(g,f,[.331,4.374,15.905],[-.048,3.479,-7.937],paper);
  panel(g,f,[16.117,.216,15.826],[centre,5.521,-7.943],paper);
  panel(g,f,[15.946,4.214,.276],[centre,3.414,-11.78],paper);
  for(const u of [-9.409,-8.234]){
    panel(g,f,[1.188,2.832,.086],[u,2.718,.104],clear);
    for(const s of [-1,1]){
      panel(g,f,[.067,2.846,.084],[u+s*.555,2.718,.12],dark);
      panel(g,f,[1.156,.077,.093],[u,2.718+s*1.399,.12],dark);
    }
    panel(g,f,[.071,.934,.111],[u+(u< -8.811?.445:-.445),2.488,.195],teak);
  }
  wordmark(g,f,font,names.coffeePavilion,[centre,5.033,.211],10.509,.655,
    finish('illuminated name',0xfffee9,.189,.298,1.213),{weight:.021,depth:.113,spacing:.033});
  for(let i=1;i<=5;i++)panel(g,f,[.053,.416,.065],[-14.005+i*1.847,5.414,.231],steel);
  panel(g,f,[10.831,.061,.061],[centre,5.195,.196],steel);
  panel(g,f,[13.296,.153,.742],[centre,2.378,-9.49],teak);
  panel(g,f,[13.06,1.07,.624],[centre,1.825,-9.51],wood);
  for(let k=0;k<63;k++)panel(g,f,[.046,.996,.085],[-14.34+.203*k,1.832,-9.201],teak);
  for(let i=0;i<4;i++){
    const x=-13.574+3.14*i;
    panel(g,f,[2.733,1.227,.171],[x,3.814,-11.547],dark);
    for(let j=0;j<6;j++)panel(g,f,[j===0?1.392:2.05,.033,.026],[x-.174,4.181-.143*j,-11.445],j===0?glow:ivory);
    panel(g,f,[.821,.672,.574],[x+.21,2.729,-9.561],steel);
    panel(g,f,[.665,.275,.095],[x+.21,2.801,-9.288],dark);
  }
  // Round tables and bent backs in the row between the window ledge and
  // the service counter leave the passage from the door unobstructed.
  for(const x of [-14.325,-11.974,-6.285,-4.109,-1.973]){
    const d=-5.981+.491*Math.sin(x);
    g.add(new THREE.CylinderGeometry(.526,.521,.07,24),teak,f(x,2.047,d));
    g.add(new THREE.CylinderGeometry(.057,.105,.71,9),dark,f(x,1.677,d));
    g.add(new THREE.CylinderGeometry(.252,.265,.062,12),dark,f(x,1.321,d));
    for(const sign of [-1,1]){
      const z=d+sign*.763;
      g.add(new THREE.CylinderGeometry(.233,.215,.077,14),wood,f(x,1.762,z));
      for(const side of [-1,1]){
        for(const a of [-1,1])member(g,cocoa,f(x+.189*side,1.293,z+.21*a),f(x+.136*side,1.764,z+.125*a),.046);
        member(g,cocoa,f(x+.168*side,1.737,z+.119*sign),f(x+.178*side,2.198,z+.242*sign),.042);
      }
      panel(g,f,[.459,.168,.076],[x,2.178,z+.212*sign],teak);
    }
  }
  // Curved relief along the side of the room and wall washers above it.
  for(let i=0;i<=6;i++){
    const d=-1.77-i*1.418;
    panel(g,f,[.16,3.771,1.409],[-.306,3.218,d],i%3===0?wood:paper);
    for(let j=0;j<10;j++){
      const a=(i*10+j)*.149;
      const at=(angle:number,t:number)=>f(-.437,2.736+.956*Math.sin(angle*.842),d+.708-t*.142);
      member(g,teak,at(a,j),at(a+.149,j+1),.093,.099);
    }
  }
  for(const d of [-.976,-3.944,-8.572])for(let k=0;k<7;k++){
    const x=-14.953+k*2.28;
    g.add(new THREE.CylinderGeometry(.128,.126,.048,10),glow,f(x,5.388,d));
    if(d===-.976)panel(g,f,[1.576,.077,.49],[x,5.367,d+.159],hours);
  }
  panel(g,f,[15.98,.041,11.57],[centre,1.288,-5.925],surface('honed-stone'));
  for(const u of [-13.864,-11.382,-6.471,-3.973,-1.478]){
    panel(g,f,[2.46,.089,.492],[u,2.362,-.617],teak);
    panel(g,f,[2.24,.943,.144],[u,1.815,-.452],wood);
    for(const x of [u-.633,u+.572]){
      g.add(new THREE.CylinderGeometry(.22,.207,.083,14),teak,f(x,2.097,-1.254));
      for(const s of [-1,1])for(const t of [-1,1])
        member(g,cocoa,f(x+s*.168,1.288,-1.254+t*.166),f(x+s*.111,2.086,-1.254+t*.106),.049);
      panel(g,f,[.351,.036,.063],[x,1.551,-1.088],cocoa);
    }
  }
}

function terrace({g,surface,finish}: CivicWorks) {
  const metal=surface('satin-metal'), red=surface('parasol-burgundy'), oak=surface('warm-ash');
  const green=surface('boxwood'),dark=surface('charcoal');
  for(const u of [-5.58,-1.97,1.65])for(const d of [7.32,10.23]){
    panel(g,f,[1.326,.084,.686],[u,2.045,d],oak);
    panel(g,f,[1.29,.071,.52],[u,1.339,d],dark);
    panel(g,f,[.121,.673,.108],[u,1.672,d],dark);
    for(const sign of [-1,1])for(const j of [-1,1]){
      const x=u+j*.371,z=d+sign*.67;
      panel(g,f,[.5,.073,.41],[x,1.741,z],red);
      panel(g,f,[.48,.336,.044],[x,1.992,z+.197*sign],red);
      for(const side of [-1,1]){
        member(g,metal,f(x+.237*side,1.319,z-sign*.225),f(x+.237*side,2.142,z+.225*sign),.032);
        member(g,metal,f(x+.237*side,1.319,z+sign*.23),f(x+.237*side,1.749,z-.142*sign),.032);
        panel(g,f,[.026,.038,.448],[x+.237*side,1.934,z],metal);
      }
    }
  }
  // The hedge conceals most of the deck edge, without crossing either
  // stair. A separate low planter beside the entry defines the sidewalk.
  for(const [u,w,d,b] of [[-.851,13.832,12.675,.042],[-14.45,2.742,1.041,.382],[9.966,8.483,12.65,.062]]){
    panel(g,f,[w,1.253-b,.628],[u,(b+1.253)/2,d],surface('light-stone'));
    panel(g,f,[w-.072,.645,.682],[u,1.461,d],green);
    for(let i=0;i<Math.floor(w/.478);i++){
      const geom=new THREE.IcosahedronGeometry(.357,1).scale(1,.687,.931);
      g.add(geom,i%7===1?surface('golden-boxwood'):green,f(u-w/2+.349+i*.478,1.672+.09*Math.cos(i*1.723),d));
    }
  }
  const shade=finish('panel diffuser',0xf7f2db,.147,.34,.942);
  for(const u of [-5.776,5.143]){
    const d=12.429;
    panel(g,f,[.154,3.362,.154],[u,2.877,d],dark);
    member(g,dark,f(u,4.474,d),f(u,5.043,d+.435),.07);
    member(g,shade,f(u,4.851,d+.424),f(u,5.421,d+.844),.652,.071);
    for(let i=0;i<13;i++)for(const s of [-1,0,1])
      panel(g,f,[.022,.035,.022],[u+s*.046,2.875+i*.106,d+.081],surface('warm-white'));
  }
}

function slope({g,surface}: CivicWorks) {
  const grass=surface('park-grass'),leaf=surface('boxwood');
  const edge=(rows:Vec3[])=>rows.map(([u,y,d])=>f(u,y,d));
  const ground=(a:Vec3[],b:Vec3[])=>{
    const right=a[0][0]<b[0][0];
    spanDeck(g,grass,edge(right?b:a),edge(right?a:b),1.46);
  };
  // Form a continuous bank from the split approach up to the terrace,
  // without filling the stepped approach or burying the pavement.
  ground([[-10.807,.943,12.469],[-13.55,.921,16.16],[-15.011,.872,19.15],[-14.09,.867,21.554]],
    [[16.73,1.204,12.341],[16.72,.961,16.116],[16.739,.787,19.136],[16.742,.847,21.188]]);
  ground([[-12.916,.955,3.437],[-11.76,.946,7.89],[-13,.927,11.41],[-15.62,.903,14.88],[-17.67,.891,19.05],[-16.358,.849,21.57]],
    [[-21.36,.199,3.565],[-21.36,.079,7.93],[-21.36,.033,11.45],[-21.36,.12,14.87],[-21.36,.151,19.08],[-21.36,.198,21.65]]);
  ground([[-11.042,.924,3.475],[-9.166,.945,7.82],[-10.839,.935,12.561]],
    [[-6.178,.936,3.755],[-6.29,1.218,7.813],[-6.49,1.212,12.389]]);
  panel(g,f,[3.981,.289,.315],[-9.03,.802,1.355],surface('honed-stone'));
  for(const [u,d,w,h] of [[-5.75,19.857,14.36,.39],[8.091,19.701,12.71,.37],[-6.022,13.344,5.612,.545],
    [4.29,13.447,14.59,.637],[-14.57,7.433,3.12,.52],[-7.83,6.361,1.355,.526]]){
    panel(g,f,[w,h,.6],[u,h*.5+(d>16?.823:1.028),d],leaf);
    for(let i=0;i<Math.floor(w/.502);i++){
      const x=u-w/2+.29+i*.502;
      g.add(new THREE.IcosahedronGeometry(.334).scale(1.1,.572,1.001),i%9===0?surface('golden-boxwood'):leaf,
        f(x,h+(d>16?.799:.92)+.05*Math.sin(7.527*i),d));
    }
  }
  for(const [u,d,r] of [[-8.21,16.261,1.367],[-3.657,17.223,1.169],[4.173,17.231,1.446],[7.405,16.237,1.039],
    [11.838,16.356,1.216],[12.914,17.247,.842],[-15.89,6.36,.973],[-16.146,8.837,.94]]){
    g.add(new THREE.IcosahedronGeometry(r,2).scale(1.247,.67,1),surface('boxwood'),f(u,.956,d));
  }
}

export function coffeePavilion(site: CivicWorks) {
  roof(site);
  cafe(site);
  roundSign(site,-14.74);
  terrace(site);
  slope(site);
}
