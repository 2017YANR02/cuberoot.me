import { block, mould, place, strip } from '../cybercab/interior-forms';
import { tau, turn } from '../cybercab/drive-machining';
import { specs, type RoadKit, type XYZ } from './kit';
import { type Axle, type Node, lower, upper, tower, sides, outline, pin, rail, web } from './u9-frame-forms';
import { runningGear } from './u9-frame-suspension';
import { roof, screen } from './u9-shell-profile';

// U9 carbon cell, aluminium drive cradles and bolt-on longitudinal members:
// https://ehfcv.com/yangwang-u9-xtreme-hybrid-monocoque/
// https://www.evupdates.com/home/index/article_article/id/1832.html
// The sections and pickup points are visual estimates around the common
// battery, wheel and drive module envelopes, not factory CAD dimensions.
export function build(k: RoadKit): void {
  cell(k, k.part('tub'));
  const cradles = k.part('subframes');
  for (const axle of specs.u9x.axles) cradle(k, cradles, axle);
  runningGear(k);
}

function cell(k: RoadKit, g: Node) {
  // The CTB floor closes the pack. Keep the centre of the front and rear
  // faces open below it for the high voltage and liquid connections.
  const pan = outline([[-.70,-.946],[-.644,-1.021],[.644,-1.021],[.70,-.946],
    [.70,.946],[.644,1.021],[-.644,1.021],[-.70,.946]]);
  mould(g,k.carbon,pan,[0,.266,0],.005,.0014).rotation.x = Math.PI/2;
  if (!k.ride) floorInserts(k,g);
  for (const s of sides) {
    sill(k,g,s);
    const front = s<0;
    const top = front ? .675 : .704;
    const wall = outline([[-.694,.27],[.694,.27],[.717,.386],[.71,top-.082],
      [.651,top],[-.651,top],[-.71,top-.082],[-.717,.386]]);
    const slope = front ? .224 : .277;
    const face = mould(g,k.carbon,wall,[0,0,s*(1.019+Math.sin(slope)*.27)+.013],.026,.004);
    face.rotation.x = -s*slope;
    rail(g,k.carbon,[-.738,top-.013,s*.904],[.738,top-.013,s*.904],.093,.08);
    if (!k.ride) {
      for (const side of sides) {
        const root: XYZ = [side*.608,.291,s*1.033];
        rail(g,k.carbon,root,[side*.269,top-.018,s*.943],.044,.058,.76);
        rail(g,k.carbon,root,[side*.698,top-.062,s*.921],.046,.054);
        for (const h of [.337,.579]) {
          const z = s*(1.046-(h-.27)*Math.tan(slope));
          pin(g,k.black,[side*.617,h,z-s*.019],[side*.617,h,z+s*.004],.022);
          pin(g,k.alloy,[side*.617,h,z],[side*.617,h,z+s*.011],.012,6);
        }
      }
    }
  }
  // Follow the same roof stations as the cosmetic cap. Both headers sit
  // under its inner lining and leave the full driver sightline open.
  for (const front of [true,false]) {
    let prev: XYZ | undefined;
    for (let i=0; i<=10; i++) {
      const [x,y,z] = roof(.948*(i/5-1),front ? 0 : 1);
      const next: XYZ = [x,y-.051,z+(front ? .019 : -.019)];
      if (prev) rail(g,k.carbon,prev,next,.054,.035);
      prev=next;
    }
  }
}

function floorInserts(k: RoadKit, g: Node) {
  // The cross-car inserts line up with the two seat sliders. Their heads
  // are flush with the structural floor, below the removable floor trim.
  for (const z of [-.133,.373]) {
    rail(g,k.carbon,[-.703,.273,z],[.703,.273,z],.092,.004);
    rail(g,k.black,[-.692,.275,z-.032],[.692,.275,z-.032],.009,.001);
  }
  for (const s of sides) {
    const cx=s*Math.abs(specs.u9x.eye[0]);
    for (const d of sides) {
      const x=cx+d*.137;
      rail(g,k.black,[x,.272,-.106],[x,.272,.345],.029,.003);
      for (const z of [-.133,.373]) {
        pin(g,k.alloy,[x,.274,z],[x,.2757,z],.02,16);
        pin(g,k.black,[x,.2757,z],[x,.2759,z],.009,6);
      }
    }
    for (let i=-2; i<=2; i++) {
      const x=cx+i*.072;
      rail(g,k.carbon,[x,.273,-.839],[x,.273,-.253-.044*i*i],.023,.004,.68);
      rail(g,k.carbon,[x,.273,.477+.024*i*i],[x,.273,.83],.021,.004,1.2);
    }
    rail(g,k.black,[s*.644,.272,-.864],[s*.644,.272,.86],.023,.003);
    for (let i=-4;i<=4;i++) {
      const z=i*.188;
      pin(g,k.alloy,[s*.644,.273,z],[s*.644,.275,z],.008,6);
    }
  }
  const spine = outline([[-.053,-.913],[.053,-.913],[.081,-.38],[.09,.687],[.154,.848],
    [.154,.936],[-.154,.936],[-.154,.848],[-.09,.687],[-.081,-.38]]);
  mould(g,k.black,spine,[0,.2714,0],.004,.0011).rotation.x=Math.PI/2;
}

function sill(k: RoadKit, g: Node, s: number) {
  // Hollow side rail with a formed step at the battery flange.
  const profile = outline([[.70,.13],[.737,.123],[.795,.134],[.818,.171],[.818,.218],
    [.799,.234],[.752,.254],[.716,.27],[.699,.271]], [
    [[.714,.153],[.716,.242],[.736,.242],[.777,.223],[.8,.205],[.8,.177],[.781,.155]],
  ]);
  mould(g,k.carbon,profile,[0,0,s*.986],1.972,.002).rotation.y = s<0 ? Math.PI : 0;
  const a: XYZ = [s*.733,.712,-.761], b: XYZ = [s*.724,.817,.874];
  let p=a, q=b, r: XYZ | undefined;
  const n = k.ride ? 3 : 8;
  for (let i=0; i<=n; i++) {
    const t=i/n;
    const [x,y,z]=roof(.948,t);
    const top: XYZ=[s*x,y-.051,z];
    if (r) rail(g,k.carbon,r,top,.044,.036);
    r=top;
    if (!i) continue;
    const [ax,ay,az]=screen(true,1,t), [bx,by,bz]=screen(false,1,t);
    const nextA: XYZ=[s*(ax-.03),ay-.048,az+.006];
    const nextB: XYZ=[s*(bx-.038),by-.048,bz-.008];
    rail(g,k.carbon,p,nextA,.039,.036);
    rail(g,k.carbon,q,nextB,.064-.017*t,.06-.018*t);
    p=nextA;
    q=nextB;
  }
  const cheek = outline([[-1.012,.192],[-.667,.211],[-.809,.24],[-.82,.374],
    [-.763,.685],[-.744,.712],[-.805,.716],[-.932,.642],[-1.013,.354]]);
  const haunch = outline([[.58,.233],[.726,.365],[.851,.79],[.882,.826],
    [.942,.768],[1.013,.423],[1.012,.203],[.65,.184]]);
  web(g,k.carbon,s*.748,0,cheek,.09,.005);
  web(g,k.carbon,s*.748,0,haunch,.102,.005);
  rail(g,k.carbon,a,[s*.652,.669,-.894],.071,.086);
  rail(g,k.carbon,b,[s*.666,.683,.901],.088,.118);
  if (k.ride) return;
  const pad=outline([[-.972,.326],[-.94,.501],[-.874,.645],[-.838,.671],
    [-.812,.431],[-.769,.337],[-.799,.313],[-.918,.309]],[
    [[-.912,.374],[-.851,.548],[-.839,.425],[-.831,.372]],
  ]);
  web(g,k.black,s*.794,0,pad,.005,.001);
  const anchor=outline([[.764,.364],[.887,.358],[.943,.42],[.916,.615],[.874,.749],
    [.845,.674],[.81,.504]],[[[.834,.43],[.875,.57],[.902,.443],[.874,.412]]]);
  web(g,k.black,s*.80,0,anchor,.005,.001);
  // Bonded inner reinforcements and the accessible fasteners on the sill.
  strip(g,k.rubber,[[s*.761,.702,-.763],[s*.769,.49,-.807],[s*.769,.289,-.812],
    [s*.769,.25,-.739],[s*.769,.249,-.3],[s*.769,.249,.46],[s*.769,.251,.583],
    [s*.779,.399,.737],[s*.775,.793,.865]],.005);
  rail(g,k.black,[s*.819,.196,-.918],[s*.819,.196,.944],.004,.038);
  rail(g,k.alloy,[s*.701,.146,-.924],[s*.701,.146,.924],.013,.008);
  for (let i=-4; i<=4; i++) {
    const z=.202*i;
    pin(g,k.black,[s*.813,.196,z],[s*.821,.196,z],.015);
    pin(g,k.alloy,[s*.821,.196,z],[s*.824,.196,z],.008,6);
    pin(g,k.black,[s*.733,.254,z],[s*.733,.267,z],.011);
    pin(g,k.alloy,[s*.733,.267,z],[s*.733,.269,z],.006,6);
  }
  for (const [z,y] of [[.866,.739],[.827,.589],[-.81,.628],[-.842,.491]]) {
    pin(g,k.black,[s*.786,y,z],[s*.802,y,z],.019);
    pin(g,k.alloy,[s*.80,y,z],[s*.806,y,z],.011,6);
  }
}

function cradle(k: RoadKit, g: Node, axle: Axle) {
  const e=Math.sign(axle.z);
  const z=axle.z;
  if (!k.ride) {
    rail(g,k.black,[-.27,.145,e*1.062],[.27,.145,e*1.062],.041,.018);
    for (const s of sides) {
      pin(g,k.alloy,[s*.248,.132,e*1.062],[s*.248,.139,e*1.062],.01,6);
    }
  }
  for (const d of sides) {
    const at=z+d*.149;
    rail(g,k.alloy,[-.48,.165,at],[.48,.165,at],.067,.067);
    if (!k.ride) {
      rail(g,k.black,[-.446,.13,at],[.446,.13,at],.035,.006);
      for (const side of sides) {
        const x=side*.332;
        pin(g,k.rubber,[x,.191,at],[x,.23,at],.041,14,.035);
        pin(g,k.alloy,[x,.205,at],[x,.211,at],.042,14);
        pin(g,k.black,[x,.122,at],[x,.137,at],.014,6);
      }
    }
  }
  for (const s of sides) {
    const root: XYZ = [s*.478,.171,e*1.075];
    const beam: XYZ = [s*.478,.171,e*1.895];
    rail(g,k.alloy,root,beam,.079,.079);
    // Wrap the pack's mounting lip, keeping its underside unobstructed.
    rail(g,k.alloy,[s*.737,.204,e*1.043],root,.062,.091);
    rail(g,k.alloy,[s*.737,.204,e*.982],[s*.737,.204,e*1.043],.071,.089);
    rail(g,k.alloy,[s*.689,.602,e*.945],[s*.477,.557,z-e*.174],.074,.077,.74);
    towerCasting(k,g,s,z);
    // Bolted longitudinal extensions terminate at a swept bumper beam.
    const box: XYZ = [s*.47,.325,e*1.919];
    rail(g,k.alloy,beam,box,.076,.081);
    const stop = e*(e<0 ? 2.196 : 2.156);
    rail(g,k.alloy,[s*.459,.455,z+e*.208],box,.075,.091,.94);
    rail(g,k.alloy,box,[s*.47,.325,stop],.083,.097);
    rail(g,k.alloy,[0,.33,stop+e*.025],[s*.47,.325,stop],.058,.094);
    rail(g,k.alloy,[s*.47,.325,stop],[s*.713,.324,stop-e*.119],.058,.094,.76);
    if (k.ride) continue;
    rail(g,k.black,[s*.267,.149,e*1.062],root,.042,.038);
    rail(g,k.alloy,[s*.451,.265,z-e*.213],[s*.63,.376,e*1.006],.056,.052,1.2);
    rail(g,k.alloy,[s*.679,.565,e*.95],[s*.682,.322,e*1.004],.058,.049);
    for (const h of [.305,.345]) {
      rail(g,k.black,[0,h,stop+e*.055],[s*.47,h-.005,stop+e*.03],.004,.01);
      rail(g,k.black,[s*.47,h-.005,stop+e*.03],[s*.704,h-.006,stop-e*.087],.005,.01);
    }
    for (const t of [1.942,2.011,2.077,2.145]) {
      block(g,k.black,[s*.47,.325,e*t],[.088,.102,.009],.003);
    }
    const plate = e*1.916;
    block(g,k.alloy,[s*.47,.325,plate],[.137,.145,.016],.004);
    for (const dx of sides) for (const dy of sides) {
      const x=s*.47+dx*.052, y=.325+dy*.055;
      pin(g,k.black,[x,y,plate-.014],[x,y,plate+.014],.009,6);
    }
  }
}

function towerCasting(k: RoadKit, g: Node, s: number, z: number) {
  // The casting bridges the gearbox. There is no plate closing the half
  // shaft passage. The lower feet straddle the drive housing fore and aft.
  const x=s*upper.x;
  for (const d of sides) {
    const root: XYZ = [s*lower.x,lower.y,z+d*lower.span];
    const elbow: XYZ = [s*.456,.48,z+d*.198];
    const joint: XYZ = [x,upper.y,z+d*upper.span];
    const steering = z<0 && d<0;
    if (steering) {
      // The outboard rack joint sweeps through this recess at full lock.
      const foot: XYZ = [s*.46,.273,z-.205], neck: XYZ = [s*.445,.309,z-.154];
      const crown: XYZ = [s*.445,.399,z-.154];
      rail(g,k.alloy,root,foot,.046,.054);
      rail(g,k.alloy,foot,neck,.04,.036,.92);
      rail(g,k.alloy,neck,crown,.037,.027);
      rail(g,k.alloy,crown,elbow,.038,.038,1.26);
    } else {
      rail(g,k.alloy,root,elbow,.046,.054,1.07);
    }
    rail(g,k.alloy,elbow,joint,.04,.042);
    rail(g,k.alloy,joint,[s*tower.x,tower.y-.017,z+d*.063],.034,.036);
    if (k.ride) continue;
    if (!steering) rail(g,k.alloy,[s*.486,.224,root[2]],[s*.476,.462,elbow[2]],.009,.056,.77);
    for (const p of [root,joint]) {
      const [px,py,pz] = p;
      const r = p===root ? .032 : .022;
      block(g,k.alloy,[px,py,pz+d*(r+.002)],[r*2,r*2,.011],.003);
      pin(g,k.black,[px,py,pz+d*(r+.007)],[px,py,pz+d*(r+.017)],.011,6);
    }
  }
  if (!k.ride) {
    const window = outline([[-.184,.522],[-.178,.579],[-.06,.663],[.06,.663],
      [.178,.579],[.184,.522],[.142,.529],[-.142,.529]], [
      [[-.09,.546],[-.075,.57],[-.025,.618],[.025,.618],[.075,.57],[.09,.546]],
      [[-.148,.552],[-.14,.574],[-.074,.615],[-.111,.554]],
      [[.148,.552],[.14,.574],[.074,.615],[.111,.554]],
    ]);
    web(g,k.alloy,s*.492,z,window,.016);
    const seat = place(g,k.alloy,turn([[-.025,.032],[-.025,.055],[-.016,.067],[0,.064],
      [0,.032],[-.025,.032]],26),[s*tower.x,tower.y,z]);
    seat.rotation.z=Math.PI/2;
    for (let i=0; i<4; i++) {
      const a=tau*(i+.5)/4, px=s*tower.x+.052*Math.cos(a), pz=z+.052*Math.sin(a);
      pin(g,k.black,[px,tower.y,pz],[px,tower.y+.008,pz],.008,6);
    }
  } else {
    pin(g,k.alloy,[s*tower.x,tower.y-.022,z],[s*tower.x,tower.y,z],.063,10);
  }
}
