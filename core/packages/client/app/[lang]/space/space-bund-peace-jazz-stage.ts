import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { frame, room, sides, pi, type JazzKit } from './space-bund-peace-jazz-kit';
import labels from './space-shanghai-inscriptions.json';
import { stageName } from './space-bund-peace-jazz-sign';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// The players use the brick floor itself. Only the drum kit is raised, on a
// shallow carpeted ellipse. All instruments are at rest on physical stands.
export function bandstand(k: JazzKit) {
  const { m, type, box, light } = k;
  type(room, m.bronze, labels.bundPeaceJazzBand, 0, 2.768, .029, 2.903, .218, .023);
  type(room, m.bronze, labels.bundPeaceJazzSignature, 1.023, 2.55, .03, .563, .095);
  box(room, m.vermilion, 1.39, 2.561, .04, .107, .113, .028);
  box(room, m.gold, 1.39, 2.561, .054, .087, .091, .004);
  box(room, m.vermilion, 1.39, 2.561, .056, .073, .078, .004);
  stageName(k);
  for (const s of sides) {
    const f = frame(room,1.099*s,0,.603,-.105*s);
    box(f,m.ink,0,.277,0,.502,.546,.32);
    box(f,m.rug,0,.25,.162,.438,.389,.014);
    box(f,m.silver,0,.487,.17,.463,.058,.014);
    for (let i=-2;i<=2;i++) k.cyl(f,m.ink,.072*i,.487,.19,.014,.019,7,.014,pi/2);
    light([1.164*s,2.652,1.728],.58);
  }
  grand(k,frame(room,-2.443,0,1.349,pi/2-.052));
  bass(k,frame(room,.491,0,.948,-.216));
  drums(k,frame(room,2.54,.133,1.482,-.123));
  for (const i of [-1,0,1]) {
    const seat=frame(room,i*1.232,0,2.126,.107*i);
    playerSeat(k,seat);
    lectern(k,frame(room,1.365*i,0,3.074-.148*i*i,.154*i));
  }
  sax(k,frame(room,.638,0,2.605,-.397),true);
  sax(k,frame(room,-.688,0,2.571,.513),false);
  trombone(k,frame(room,-1.958,0,2.497,.398));
  trumpet(k,frame(room,-2.296,0,2.456,.346));
  clarinet(k,frame(room,1.867,0,2.818,-.172));
  for (const x of [-1.636,-.352,1.696]) microphone(k,frame(room,x,0,x===-.352 ? 1.493 : 2.292,-x*.15));
  percussion(k);
}

function grand(k: JazzKit, f: Face) {
  const { m, add, box, beam, cyl, line } = k;
  // Full 88-key action. The rim and hinged lid use the same asymmetrical
  // plan, including the long bass spine and the bent treble side.
  const point = (x:number,z:number) => new THREE.Vector2(x,-z);
  const outline = new THREE.Shape([
    point(-.748,.546), point(.749,.546), point(.749,.138),
  ]);
  outline.bezierCurveTo(.723,.354,.14,.154,.05,.749);
  outline.bezierCurveTo(-.012,1.129,-.722,1.12,-.748,.748);
  outline.lineTo(-.748,-.546);
  const plate = (depth: number) => new THREE.ExtrudeGeometry(outline,
    {depth, bevelEnabled:false, curveSegments:8}).rotateX(-pi/2);
  add(f,m.piano,plate(.246),0,.592,0);
  const rim = outline.getPoints(12).map((p):Vec3=>[p.x,.876,-p.y]);
  line(f,m.piano,rim,.024,42,5);
  for (const h of [.605,.835]) line(f,m.bronze,rim.map(([x,,z])=>[x,h,z]),.005,42,4);
  add(f,m.gold,plate(.028).scale(.962,1,.947),0,.837,-.006);
  add(f,m.piano,plate(.037).translate(.748,0,0).rotateZ(.561).translate(-.748,0,0),0,.886,0);
  for (const z of [-.515,.181]) box(f,m.bronze,-.74,.874,z,.038,.058,.113);
  beam(f,m.piano,[.493,.842,.398],[.314,1.561,.398],.031);
  for (let i=0;i<19;i++) {
    const x=-.649+i*.069;
    beam(f,m.silver,[x,.877,.421],[x-.027,.877,x<.018 ? -.763 : -.133],.003);
  }
  for (const x of [-.543,-.136,.387]) beam(f,m.bronze,[x,.895,.371],[x-.116,.895,x<0 ? -.806 : -.18],.033);
  box(f,m.piano,0,.616,.68,1.493,.114,.392);
  box(f,m.piano,0,.817,.56,1.422,.157,.099);
  box(f,m.bronze,0,.767,.61,1.331,.014,.018);
  for (const s of sides) box(f,m.piano,s*.693,.744,.688,.107,.157,.371);
  const pitch=1.268/52;
  for (let i=0;i<52;i++) {
    const x=(i-25.5)*pitch;
    box(f,m.ivory,x,.696,.726,pitch-.0017,.049,.224);
    if (i<51 && ![1,4].includes(i%7))
      box(f,m.piano,x+.5*pitch,.737,.691,.013,.036,.137);
  }
  box(f,m.piano,0,.962,.466,.731,.256,.024,-.247);
  box(f,m.piano,0,.843,.506,.739,.024,.086);
  for (const [x,z] of [[-.651,.607],[.647,.607],[-.46,-.703]]) {
    box(f,m.piano,x,.347,z,.107,.513,.099);
    cyl(f,m.gold,x,.085,z,.059,.068,8);
    cyl(f,m.bronze,x,.041,z,.042,.071,8,.042,pi/2);
  }
  for (const x of [-.092,.092]) box(f,m.piano,x,.344,.568,.033,.534,.049);
  box(f,m.piano,0,.113,.588,.253,.057,.104);
  for (const x of [-.066,0,.066]) box(f,m.gold,x,.102,.686,.029,.024,.106);
  add(f,m.piano,new RoundedBoxGeometry(.621,.073,.339,1,.019),0,.464,1.276);
  box(f,m.walnut,0,.413,1.276,.568,.049,.302);
  for (const s of sides) for (const t of sides)
    box(f,m.piano,.236*s,.206,1.276+t*.118,.042,.411,.041);
}

function bass(k: JazzKit, f: Face) {
  const { m, add, box, cyl, ball, profile, line, beam } = k;
  const body = new THREE.Shape();
  body.moveTo(0,.169);
  body.bezierCurveTo(.356,.163,.413,.497,.219,.675);
  body.bezierCurveTo(.116,.704,.142,.867,.228,.892);
  body.bezierCurveTo(.283,1.133,.106,1.134,.048,1.231);
  body.lineTo(-.048,1.231);
  body.bezierCurveTo(-.106,1.134,-.283,1.133,-.228,.892);
  body.bezierCurveTo(-.142,.867,-.116,.704,-.219,.675);
  body.bezierCurveTo(-.413,.497,-.356,.163,0,.169);
  const ribs = new THREE.ExtrudeGeometry(body,{ depth:.165, bevelEnabled:false, curveSegments:9 });
  add(f,m.walnut,ribs,0,0,-.081);
  for (const s of sides) {
    const plate = new THREE.ExtrudeGeometry(body,
      { depth:.016, bevelEnabled:true, bevelSegments:1, bevelThickness:.004, bevelSize:.009, curveSegments:8 });
    add(f,m.chestnut,plate,0,0,s*.092-.007);
    for (const y of [.46, .699]) {
      const x=s*(.17-.175*(y-.46));
      ball(f,m.ink,x,y,.107,.012,.012,.007,6);
    }
    line(f,m.piano,[[.169*s,.46,.112],[.138*s,.47,.112],[.14*s,.573,.112],
      [.115*s,.677,.112],[.128*s,.705,.112]],.008,11);
    beam(f,m.ink,[.036*s,.151,-.046],[.229*s,.012,-.193],.024);
    beam(f,m.ink,[.036*s,.151,-.046],[.181*s,.012,.187],.024);
  }
  cyl(f,m.silver,0,.097,0,.009,.161,6);
  cyl(f,m.ink,0,.014,0,.023,.028,6);
  profile(f,m.piano,[[-.02,.183],[.02,.183],[.061,.461],[-.061,.461]],.113,.028);
  box(f,m.honey,0,.554,.143,.146,.021,.079);
  for (const x of [-.049,.049]) box(f,m.honey,x,.538,.124,.027,.064,.052);
  profile(f,m.chestnut,[[-.057,1.131],[.057,1.131],[.029,1.772],[-.029,1.772]],-.04,.111);
  profile(f,m.piano,[[-.061,.794],[.061,.794],[.031,1.637],[-.031,1.637]],.071,.042);
  for (let i=0;i<4;i++) {
    const x=(i-1.5)*.023;
    beam(f,m.silver,[x,.443,.143],[x,.554,.187],.0023);
    beam(f,m.silver,[x,.554,.187],[x*.635,1.677,.116],.0023);
    const s=i%2 ? -1 : 1, y = 1.657+i*.045;
    box(f,m.bronze,s*.052,y,.019,.064,.009,.01);
    ball(f,m.gold,.087*s,y,.019,.013,.024,.019,6);
  }
  box(f,m.walnut,0,1.725,.09,.063,.176,.053);
  ball(f,m.walnut,0,1.844,.045,.064,.061,.077,10);
  for (const s of sides) ball(f,m.chestnut,.057*s,1.846,.045,.015,.036,.037,7);
}

function tripod(k: JazzKit, f: Face, height: number, span: number) {
  const { m, cyl, beam } = k;
  cyl(f,m.silver,0,(height+.087)*.5,0,.012,height-.087,7,.009);
  cyl(f,m.ink,0,.124,0,.02,.059,7);
  for (let i=0;i<3;i++) {
    const a=frame(f,0,0,0,2*pi*i/3);
    beam(a,m.ink,[0,.142,0],[span,.009,0],.017);
  }
}

function drums(k: JazzKit, f: Face) {
  const { m, add, cyl, beam, box, turn, type } = k;
  add(f,m.piano,new THREE.CylinderGeometry(1.102,1.094,.119,36).scale(1,1,.937),0,-.074,.143);
  add(f,m.rug,new THREE.CylinderGeometry(1.099,1.099,.018,36).scale(1,1,.937),0,-.009,.143);
  const drum=(x:number,y:number,z:number,r:number,h:number,tilt:number,kick=false)=>{
    const c=Math.cos(tilt),s=Math.sin(tilt);
    const at=(u:number,v:number,rise:number):Vec3=>[x+u,y+c*rise-s*v,z+s*rise+c*v];
    // Both ends of the shell terminate inside the hoops and drumheads.
    add(f,m.piano,new THREE.CylinderGeometry(r,r,h,24,1,true).rotateX(tilt),x,y,z);
    for (const side of sides) {
      const edge=at(0,0,side*h/2), membrane=at(0,0,side*(h/2+.018));
      cyl(f,m.silver,...edge,r+.011,.032,24,r+.011,tilt);
      cyl(f,kick ? m.ink : m.ivory,...membrane,r-.008,.008,24,r-.008,tilt);
    }
    const count=kick ? 10 : 6;
    for (let i=0;i<count;i++) {
      const angle=(i+.5)*2*pi/count;
      const u=(r+.007)*Math.sin(angle),v=(r+.007)*Math.cos(angle);
      beam(f,m.silver,at(u,v,-.5*h),at(u,v,.5*h),.011);
      cyl(f,m.silver,...at(u,v,0),.018,.068,6,.018,tilt);
    }
  };
  drum(0,.334,.536,.311,.469,pi/2,true);
  type(f,m.ivory,'YAMAHA',0,.494,.802,.234,.041);
  cyl(f,m.piano,.144,.197,.796,.053,.012,16,.053,pi/2);
  for (const s of sides) {
    beam(f,m.silver,[.279*s,.256,.669],[.377*s,.014,.763],.023);
    beam(f,m.silver,[0,.611,.451],[.208*s,.794,.422],.022);
    drum(s*.192,.841,.441,.168,.224,-.339);
    const pole=frame(f,s*.736,0,.332);
    const y=s<0 ? 1.286 : 1.184;
    tripod(k,pole,y+.023,.281);
    const cymbal=(h:number,r:number,tilt:number) => {
      turn(pole,m.gold,0,h,0,[[.011,.032],[.041,.027],[.083,.006],[r,-.027],[r,-.033],[.075,-.001],[.028,.021]],21,tilt);
      cyl(pole,m.ink,0,h+.039,0,.014,.041,7);
    };
    cymbal(y,s<0 ? .268 : .239,.2*s);
    if (s>0) {
      turn(pole,m.bronze,0,y-.036,0,[[.013,-.024],[.057,0],[.222,-.016]],16,.2);
      box(pole,m.ink,0,.017,-.104,.076,.022,.214);
    }
  }
  drum(.424,.506,-.125,.201,.389,0);
  drum(-.377,.603,-.102,.179,.146,-.186);
  for (const [x,z] of [[.425,-.127],[-.374,-.106]]) {
    tripod(k,frame(f,x,0,z),.416,.22);
    cyl(f,m.silver,x,.464,z,.017,.124,7);
  }
  tripod(k,frame(f,0,0,-.502),.47,.216);
  cyl(f,m.piano,0,.476,-.502,.179,.078,14);
  beam(f,m.honey,[-.492,.718,-.228],[-.294,.686,.052],.013);
  beam(f,m.honey,[-.31,.724,-.224],[-.427,.708,.042],.013);
  box(f,m.silver,0,.015,.158,.087,.026,.279);
  beam(f,m.ink,[0,.023,.177],[0,.202,.23],.013);
  cyl(f,m.ivory,0,.23,.226,.028,.069,8,.028,pi/2);
}

function playerSeat(k: JazzKit, f: Face) {
  const { add, box, m, line, profile } = k;
  box(f,m.walnut,0,.387,0,.488,.087,.446);
  add(f,m.honey,new RoundedBoxGeometry(.487,.079,.451,1,.032),0,.45,0);
  const back: Point[]=[[-.228,.477],[.228,.477],[.224,.911],[.195,.959],[.108,.971],[0,1.001],
    [-.108,.971],[-.195,.959],[-.224,.911]];
  profile(f,m.walnut,back,-.25,.061);
  profile(f,m.honey,back.map(([x,y])=>[x*.94,y*.931+.032]),-.193,.034);
  for (const s of sides) {
    for (const t of sides)
      line(f,m.walnut,[[.19*s,.4,.181*t],[.208*s,.32,.19*t],[.174*s,.116,.145*t],
        [.19*s,.021,.182*t],[.203*s,.017,.198*t]],.023,7,6);
    for (let i=0;i<=8;i++)
      add(f,m.gold,new THREE.SphereGeometry(1,4,3,0,pi).scale(.006,.006,.008),s*.205,.509+i*.049,-.159);
  }
}

function lectern(k: JazzKit, f: Face) {
  const { m, box, type, profile, add } = k;
  const side = frame(f,.2955,0,0,pi/2);
  profile(side,m.walnut,[[-.184,.004],[.184,.004],[.184,.843],[-.184,.739]],0,.591);
  box(f,m.oak,0,.429,.185,.58,.832,.021);
  box(f,m.satin,0,.799,-.016,.611,.031,.468,-.277);
  box(f,m.bronze,0,.755,-.224,.612,.039,.026);
  const crest=frame(f,0,.554,.196);
  add(crest,m.gold,new THREE.RingGeometry(.089,.099,28).scale(1.097,1,1));
  for (const i of [-1,0,1]) box(crest,m.gold,.021*i,.019,.002,.014,i ? .092 : .134,.007);
  profile(crest,m.gold,[[-.028,.078],[.028,.078],[0,.122]],0,.006);
  profile(crest,m.gold,[[-.075,-.031],[.075,-.031],[.046,-.089],[-.046,-.089]],0,.005);
  type(crest,m.walnut,'PH',0,-.056,.009,.048,.029);
}

function percussion(k: JazzKit) {
  const { m, box, cyl, beam } = k;
  const f = frame(room,1.345,0,1.181,-.17);
  tripod(k,f,.91,.242);
  box(f,m.silver,0,.885,0,.283,.02,.024);
  for (const s of sides) {
    const x=.119*s, r=.093+s*.009;
    cyl(f,m.honey,x,.927,0,r*.804,.156,14,r);
    cyl(f,m.bronze,x,.871,0,r*.885,.016,14);
    cyl(f,m.silver,x,1.002,0,r+.004,.013,14);
    cyl(f,m.ivory,x,1.014,0,r,.011,14);
    for (const a of [-.73,.824])
      beam(f,m.silver,[x+a*r,.868,r*.56],[x+a*r,1.008,r*.714],.008);
  }
  // A folded desk at the back of the band, with its perforated metal face.
  const desk=frame(room,-.789,0,1.344,.639);
  tripod(k,desk,.983,.166);
  box(desk,m.ink,0,1.048,.011,.404,.253,.012,.321);
  box(desk,m.ink,0,.939,-.063,.403,.023,.087);
  for (let i=-3;i<=3;i++) for (let j=-1;j<=1;j++)
    k.add(desk,m.rug,new THREE.CircleGeometry(.008,5).rotateX(.321),i*.049,1.051+j*.052,.02+j*.017);
}

function microphone(k: JazzKit, f: Face) {
  const { m, cyl, add, turn } = k;
  tripod(k,f,1.263,.189);
  turn(f,m.gold,0,1.241,0,[[.023,0],[.048,.032],[.055,.071],[.055,.152],[.042,.18],[.001,.19]],12);
  // Keep the split grilles flush to the turned capsule even from the wing.
  const arc=pi/3-.114;
  for (let i=0;i<6;i++) for (const s of sides) {
    const grill=new THREE.CylinderGeometry(.056,.056,.008,2,1,true,s>0 ? .114 : -pi/3,arc);
    add(f,m.ink,grill,0,1.317+i*.014,0);
  }
  cyl(f,m.bronze,0,1.233,0,.017,.053,8,.027);
  cyl(f,m.bronze,0,.887,0,.018,.064,7);
}

function sax(k: JazzKit, f: Face, tenor: boolean) {
  const { m, line, turn, cyl, beam, ball } = k;
  const y=tenor ? .979 : .837;
  tripod(k,f,.432,.145);
  beam(f,m.ink,[0,.416,0],[.017,.553,.092],.017);
  line(f,m.ink,[[.011,.408,.01],[-.069,.259,.106],[-.042,.232,.155],[.029,.228,.141],[.061,.274,.118]],.008,7);
  line(f,m.gold,[[-.079,.414,.188],[-.075,.314,.178],[-.019,.249,.167],[.066,.287,.133]],.006,8);
  cyl(f,m.gold,.068,y,.046,.037,.036,10);
  cyl(f,m.bronze,.068,y+.022,.046,.022,.017,9);
  line(f,m.gold,[[-.054,.481,.191],[-.041,.308,.155],[.018,.258,.131],[.063,.296,.102],
    [.079,.433,.071],[.068,y,.046]],.035,17,8);
  line(f,m.gold,[[.068,y-.017,.047],[.087,y+.067,.053],[.043,y+.147,.035],
    [-.018,y+.14,-.008],[-.054,y+.104,-.036]],.016,11,7);
  beam(f,m.piano,[-.043,y+.114,-.027],[-.102,y+.071,-.078],.024,.031);
  ball(f,m.bronze,-.054,y+.103,-.036,.019,.018,.018,7);
  turn(f,m.gold,-.051,.454,.191,
    [[.034,0],[.041,.063],[.054,.106],[.081,.137],[.088,.142],[.081,.147],[.077,.144],[.051,.105],[.036,.04]],16,.598);
  cyl(f,m.bronze,-.051,.482,.212,.035,.009,12,.035,.598);
  beam(f,m.gold,[.029,.327,.106],[.03,y-.016,.061],.008);
  beam(f,m.silver,[.084,.328,.146],[.096,y-.061,.083],.006);
  line(f,m.gold,[[-.053,.465,.152],[-.004,.478,.169],[.044,.481,.151],[.069,.499,.123]],.01,6);
  for (const i of [0,1,2]) {
    const h=.543+i*.077;
    cyl(f,m.bronze,.074,h,.121-i*.008,.024,.011,7,.024,pi/2);
  }
  for (let i=0;i<10;i++) {
    const t=i/10;
    const x=.056+.029*(i%2),z=.137-.051*t;
    ball(f,i===3 || i===7 ? m.ivory : m.gold,x,.352+(y-.39)*t,z,.022-.009*t,.016,.008,6);
    beam(f,m.gold,[.023,.347+(y-.39)*t,z-.016],[x,.352+(y-.39)*t,z],.005);
  }
}

// Spare wind instruments rest bell down on folding stands between sets.
function bellStand(k: JazzKit, f: Face, span: number) {
  const { m, beam, turn } = k;
  turn(f,m.ink,0,.028,0,[[.009,0],[.019,.021],[.019,.045],[.007,.068]],7);
  for (let i=0;i<3;i++) {
    const arm=frame(f,0,0,0,2*pi*i/3);
    beam(arm,m.ink,[0,.046,0],[span,.007,0],.014);
  }
}

function trumpet(k: JazzKit, f: Face) {
  const { m, turn, line, cyl, beam } = k;
  bellStand(k,f,.104);
  turn(f,m.gold,0,.073,0,[[.064,0],[.065,.004],[.048,.011],[.021,.043],[.011,.093],[.008,.194]],12);
  line(f,m.gold,[[0,.257,0],[0,.407,0],[.009,.456,0],[.044,.473,0],[.087,.451,0],
    [.094,.399,0],[.094,.272,0]],.008,11,5);
  line(f,m.gold,[[.094,.269,0],[.093,.197,0],[.124,.172,0],[.156,.206,0],
    [.157,.318,0],[.157,.469,0]],.007,9,5);
  for(let i=0;i<3;i++) {
    const y=.289+i*.032;
    const cap=frame(f,.194,y,0,-pi/2);
    cyl(cap,m.gold,0,0,-.109,.011,.17,7,.011,pi/2);
    beam(f,m.silver,[.17,y,0],[.194,y,0],.006);
    cyl(cap,m.silver,0,0,0,.011,.006,7,.011,pi/2);
    const x=.048+.048*i,bottom=i===0 ? .197 : .224+i*.012;
    line(f,m.gold,[[x-.016,y,.007],[x-.016,y-.018,.026],[x-.016,bottom,.026],
      [x,bottom-.016,.026],[x+.016,bottom,.026],[x+.016,y-.018,.026],[x+.016,y,.007]],.005,8);
  }
  turn(f,m.silver,.157,.452,0,[[.006,0],[.006,.061],[.013,.078],[.013,.084],[.008,.085]],8);
}

function clarinet(k: JazzKit, f: Face) {
  const { m, turn, add, beam } = k;
  bellStand(k,f,.092);
  turn(f,m.piano,0,.073,0,[[.045,0],[.047,.006],[.027,.034],[.019,.082],[.016,.336],
    [.014,.497],[.017,.553],[.011,.568],[.006,.616]],9);
  for(const [h,r] of [[.074,.047],[.153,.021],[.362,.018],[.574,.016],[.624,.018]])
    turn(f,m.silver,0,h,0,[[r,0],[r,.008]],8);
  for(const s of sides) {
    beam(f,m.silver,[.017*s,.163,0],[.013*s,.579,0],.0035);
    for(let i=0;i<5;i++) {
      const y=.182+.076*i+.019*s;
      beam(f,m.silver,[.017*s,y,0],[.005*s,y,.017],.004);
      add(f,m.silver,new THREE.CircleGeometry(.006,6),.005*s,y,.018);
    }
  }
}

function trombone(k: JazzKit, f: Face) {
  const { m, turn, line, beam, cyl } = k;
  bellStand(k,f,.146);
  turn(f,m.gold,0,.068,0,[[.108,0],[.108,.006],[.079,.018],[.039,.07],[.021,.147],[.012,.293],[.011,.592]],18);
  cyl(f,m.bronze,0,.072,0,.095,.005,17);
  line(f,m.gold,[[0,.632,0],[0,.756,0],[.011,.826,0],[.061,.846,0],[.113,.824,0],
    [.123,.771,0],[.123,.462,0]],.014,15,7);
  line(f,m.silver,[[.124,.604,.01],[.124,.186,.014],[.135,.108,.014],[.177,.092,.014],
    [.223,.118,.014],[.224,.661,.014]],.009,13,6);
  for (const y of [.571,.663]) beam(f,m.gold,[0,y,0],[.228,y,.013],.013);
  cyl(f,m.silver,.222,.688,.014,.006,.054,8,.016);
}
