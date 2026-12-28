import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { lobby, type Mat, type Wellness } from './space-shanghai-regent-wellness-kit';

// The guest photographs show a compact cardio room with a rower, a
// multi-station cable unit, light dumbbells and a separate stretching area.
function wheel(k: Wellness,m: Mat,x: number,y: number,z: number,r: number,w: number,n=12) {
  k.add(m,new THREE.CylinderGeometry(r,r,w,n).rotateZ(pi/2),x,y,z);
}
function consolePanel(k: Wellness,x: number,y: number,z: number,width: number) {
  const { m,board,box }=k;
  const h=width*.604;
  box(m.smoke,x,y,z,width,h,.058,.024,-.291);
  board(m.piano,x,y+.011,z+.032,width-.048,h-.046,.011,-.291);
  board(m.aqua,x-width*.197,y+h*.121,z+.039-h*.036,width*.431,.020,.012,-.291);
  for(let j=0;j<8;j++){
    const size=.014+.012*((j*7)%6);
    const t=y-h*.281+.5*size;
    board(j===7?m.garnet:m.silver,x+width*(j-3.5)*.094,t,z+.042-(t-y)*.3,.012,size,.007,-.291);
  }
}

function runningDeck(k: Wellness) {
  const {m,board,box,disc,tube,rod} = k;
  box(m.smoke,0,.128,.023,.871,.164,1.997,.047);
  board(m.piano,0,.214,.162,.536,.024,1.641);
  for(const side of both) {
    const x=side*.363;
    box(m.silver,x,.217,.162,.139,.057,1.679,.022);
    for(let i=0;i<3;i++)board(m.smoke,x+.027*(i-1),.248,.148,.009,.007,1.559);
    for(const z of [-.76,.85])disc(m.smoke,x,.033,z,.048,.066,.048,.944,8);
    rod(m.silver,[x,.212,-.548],[x,1.116,-.728],.084,.073,false);
    tube(m.smoke,[[x,1.105,-.72],[x,1.07,-.523],[x*.982,1.014,-.221],[x*.956,.994,-.122]],.036,9);
    wheel(k,m.smoke,x,.199,.944,.059,.141);
    wheel(k,m.silver,x+side*.072,.198,.944,.024,.009);
  }
  box(m.smoke,0,.258,-.805,.781,.169,.374,.039,.172);
  box(m.smoke,0,1.092,-.674,.809,.164,.259,.051,-.158);
  for(const sign of both)disc(m.piano,sign*.321,1.178,-.662,.061,.032);
  consolePanel(k,0,1.386,-.737,.535);
  board(m.garnet,0,1.109,-.518,.086,.067,.048);
  rod(m.silver,[-.254,1.086,-.448],[.254,1.086,-.448],.038);
  for(const s of both)rod(m.smoke,[s*.256,1.092,-.678],[s*.256,1.086,-.449],.041);
}

function rowingMachine(k: Wellness) {
  const {m,board,box,rod,tube,add} = k;
  board(m.silver,0,.241,.212,.119,.096,1.82);
  board(m.smoke,0,.297,.194,.127,.021,1.769);
  for(const p of [-.744,1.023]) {
    box(m.smoke,0,.058,p,.618,.096,.082,.036);
    rod(m.silver,[0,.089,p],[0,.241,p-.033],.072,.072,false);
  }
  for(const side of both) {
    const u=.118*side;
    wheel(k,m.smoke,.139*side,.344,-.823,.282,.038,20);
    wheel(k,m.silver,.159*side,.344,-.823,.251,.011,20);
    wheel(k,m.smoke,.17*side,.344,-.823,.078,.033);
    for(let j=0;j<14;j++) {
      const a=2*pi*j/14;
      rod(m.smoke,[.166*side,.344+.076*Math.cos(a),-.823+.076*Math.sin(a)],
        [.166*side,.344+.242*Math.cos(a+.183),-.823+.242*Math.sin(a+.183)],.016,.022,false);
    }
    box(m.smoke,u,.279,-.253,.111,.052,.351,.022,.776);
    box(m.silver,u,.313,-.241,.124,.079,.039,.012,.776);
    tube(m.smoke,[[u,.259,-.218],[u,.509,-.425],[u,.783,-.713]],.025,7);
  }
  wheel(k,m.piano,0,.344,-.823,.266,.243,20);
  rod(m.silver,[0,.412,-.682],[0,.536,-.445],.024);
  wheel(k,m.smoke,0,.539,-.442,.024,.516);
  consolePanel(k,0,.829,-.709,.219);
  box(m.piano,0,.394,.514,.319,.103,.238,.046,-.143);
  board(m.silver,0,.323,.514,.199,.038,.151);
  add(m.silk,new THREE.CylinderGeometry(.046,.046,.191,9).rotateZ(pi/2),0,.479,.515);
}

function cable(k: Wellness) {
  const {m,board,box,rod,tube} = k;
  for(const side of both) {
    const u=side*.637;
    box(m.smoke,u,.044,.092,.113,.088,1.082,.033);
    box(m.smoke,u,1.111,-.321,.129,2.16,.168,.027);
    board(m.silver,u,1.151,.234,.046,2.107,.052);
    rod(m.smoke,[u,2.135,-.363],[u,2.12,.285],.081,.127,false);
    rod(m.silver,[u,.143,.101],[u,2.032,.101],.026);
    for(let i=0;i<12;i++) {
      board(m.shale,u,.129+.043*i,-.109,.195,.039,.183);
      board(m.silver,u,.129+.043*i,-.013,.026,.017,.013);
    }
    board(m.garnet,u,.344,.045,.051,.035,.115);
    for(const y of [.855,2.069]) {
      wheel(k,m.smoke,u,y,.176,.085,.102);
      wheel(k,m.silver,u+.055*side,y,.176,.037,.024);
    }
    rod(m.piano,[u,.582,-.109],[u,2.053,.113],.013);
    rod(m.piano,[u,.867,.267],[u,2.091,.257],.013);
    tube(m.smoke,[[u,.81,.274],[u-.101,.638,.284],[u,.528,.293],
      [u+.101,.638,.284],[u,.81,.274]],.014,12);
    wheel(k,m.smoke,u,.625,.286,.027,.21);
    rod(m.smoke,[u,2.19,-.309],[u*.286,2.199,-.306],.072,.072,false);
    rod(m.silver,[u,2.149,.244],[u*.503,2.229,.284],.043);
  }
  board(m.smoke,0,2.194,-.306,.493,.056,.086);
  board(m.smoke,0,.097,-.311,1.299,.111,.086);
  box(m.piano,0,1.132,-.348,.592,2.066,.101,.031);
  board(m.shale,0,1.489,-.284,.509,.669,.047);
  for(let j=0;j<4;j++) {
    board(m.silver,0,1.742-.153*j,-.256,.413,.02,.012);
    board(m.silver,-.043,1.683-.153*j,-.256,.325,.013,.012);
  }
}

function dumbbells(k: Wellness) {
  const {m,board,rod} = k;
  for(const s of both) {
    board(m.smoke,s*1.001,.051,0,.084,.093,.621);
    rod(m.smoke,[s*1.001,.086,-.128],[s*1.001,.81,.165],.058,.079,false);
  }
  for(let tier=0;tier<2;tier++){
    const y=.36+.376*tier,z=-.123+.204*tier;
    for(const side of both)board(m.silver,0,y,z+side*.133,2.088,.036,.092);
    for(let j=0;j<10;j++) {
      const x=(j-4.5)*.191,r=.061+.005*(Math.floor(j/2)+(tier?0:2));
      const dy=y+r+.017;
      k.add(m.silver,new THREE.CylinderGeometry(.014,.014,.277,7).rotateX(pi/2),x,dy,z);
      for(const sign of both) {
        k.add(m.piano,new THREE.CylinderGeometry(r,r,.086,8).rotateX(pi/2),x,dy,z+sign*.121);
        k.add(m.silver,new THREE.CylinderGeometry(.027,.027,.007,9).rotateX(pi/2),x,dy,z+sign*.166);
      }
    }
  }
}

function coolingStation(k: Wellness) {
  const { m,board,box,disc,ball,rod }=k;
  board(m.walnut,0,.472,0,1.271,.94,.529);
  board(m.smoke,0,.488,.256,1.169,.786,.051);
  board(m.shell,0,.963,0,1.329,.072,.574);
  for(const sign of both) {
    board(m.silver,sign*.564,.488,.344,.028,.815,.177);
    board(m.silver,0,.488+sign*.387,.341,1.148,.026,.158);
  }
  for(let j=0;j<2;j++) {
    const h=.127+.349*j;
    board(m.glow,0,h,.344,1.111,.023,.149);
    for(let i=0;i<6;i++) {
      const u=-.474+.107*i;
      disc(m.wet,u,h+.112,.346,.037,.201,.037,.879,9);
      disc(m.silver,u,h+.208,.346,.033,.027,.033,.58,8);
      disc(m.aqua,u,h+.235,.346,.021,.028,.021,1,8);
      board(m.silk,u,h+.107,.382,.044,.082,.009);
    }
    for(let i=0;i<3;i++)box(m.silk,.318,h+.052+i*.085,.361,.314,.081,.134,.028);
  }
  k.pane(0,.477,.427,1.093,.737);
  board(m.bronze,.107,.504,.446,.032,.732,.03);
  rod(m.bronze,[.153,.297,.489],[.153,.756,.489],.024);
  for(const h of [.327,.726])board(m.bronze,.153,h,.464,.021,.019,.064);
  disc(m.shell,.339,1.032,.012,.154,.069,.154,1.262,14);
  for(let i=0;i<7;i++) {
    const a=2*pi*i/6,r=i===6?0:.113;
    ball(i%2?m.garnet:m.leaf,.339+r*Math.sin(a),i===6?1.173:1.103,.012+r*Math.cos(a),.055,.05,.054,7);
  }
  for(let j=0;j<3;j++)k.add(m.silk,new THREE.CylinderGeometry(.061,.061,.269,12).rotateX(pi/2),
    -.416+j*.146,1.06,-.014);
}

export function training(k: Wellness) {
  const {m,board,box,place,disc} = k;
  // Individual floor zones keep an open path from the wood door to the
  // weight rack, two running decks, rowing flywheel and frosted yoga screen.
  board(m.shale,-8.144,lobby+.007,-10.684,6.528,.014,3.478);
  board(m.shale,-6.642,lobby+.007,-7.669,3.521,.014,2.528);
  for(let j=0;j<5;j++) {
    const x=-10.741+j*1.298;
    board(m.walnut,x,1.819,-12.446,1.293,3.256,.067);
    board(m.mirror,x,1.806,-12.399,1.242,2.951,.043);
    board(m.gold,x-.624,1.783,-12.366,.022,3.023,.039);
    board(m.glow,x,3.358,-12.341,1.275,.029,.092);
  }
  for(const x of [-6.177,-7.309])place(x,lobby+.015,-11.135,0,()=>runningDeck(k));
  place(-8.537,lobby+.015,-11.079,0,()=>rowingMachine(k));
  place(-5.372,lobby+.015,-8.968,pi/2,()=>cable(k));
  place(-8.053,lobby+.015,-7.728,-pi/2,()=>dumbbells(k));
  place(-5.193,lobby+.015,-7.247,pi/2,()=>coolingStation(k));
  for(const sign of both) {
    const x=-10.173+.489*sign;
    box(sign===1?m.aqua:m.wet,x,lobby+.026,-10.573,.668,.021,1.866,.009);
    k.add(m.aqua,new THREE.CylinderGeometry(.077,.077,.639,12).rotateZ(pi/2),
      x,lobby+.096,-11.467);
    box(m.maple,x-.079,lobby+.099,-9.387,.239,.155,.113,.017);
  }
  for(let j=0;j<3;j++)disc(m.wet,-10.922+.248*j,lobby+.514,-12.035,.102,.992,.102,1,12);
  k.ball(m.aqua,-9.361,lobby+.368,-11.951,.347,.347,.347,16);
}
