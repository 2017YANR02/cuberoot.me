import * as THREE from 'three';
import type { TravelKit } from './space-bund-traveller';

// The fork's local datum is behind its front axle. Keep the body, road
// probes and chase target centred on the same two tyre contacts.
const wheelbase=1.07, radius=.35, front=.604+.086, rear=wheelbase-front;
export const bicycleSize={width:.72,length:wheelbase+2*radius,wheelbase,radius,eyeZ:front-wheelbase/2};

// The shoulders and pelvis stay with the saddle. Only the hands follow the fork.
function cyclist(k:TravelKit,frame:THREE.Group) {
  const body=k.joint(frame);
  body.visible=false;
  k.oval(body,k.trouser,[0,1.012,.124],[.164,.102,.136]);
  k.bar(body,k.jacket,[0,1.034,.113],[0,1.382,-.071],.15,.17);
  k.bar(body,k.cuff,[0,1.027,.117],[0,1.06,.1],.155,.154);
  k.oval(body,k.jacket,[0,1.385,-.077],[.222,.105,.145]);
  k.bar(body,k.cuff,[0,1.421,-.092],[0,1.462,-.109],.105,.089);
  k.bar(body,k.skin,[0,1.448,-.106],[0,1.543,-.142],.062,.054);
  // Reflective yoke and the top edge of the rear jersey pockets.
  k.pipe(body,k.white,[[-.17,1.381,.016],[-.141,1.37,.036],[-.1,1.362,.088],[0,1.347,.134],
    [.1,1.362,.088],[.141,1.37,.036],[.17,1.381,.016]],.008);
  k.pipe(body,k.cuff,[[-.111,1.194,.151],[-.074,1.177,.19],[0,1.17,.215],[.074,1.177,.19],[.111,1.194,.151]],.007);
  const head=k.joint(body,0,1.604,-.156);
  k.oval(head,k.skin,[0,0,0],[.088,.121,.103]);
  k.oval(head,k.skin,[0,-.022,-.098],[.016,.023,.016]);
  k.oval(head,k.graphite,[0,.008,.049],[.092,.089,.073]);
  const glasses=k.glasses=k.joint(head);
  k.bar(glasses,k.graphite,[-.021,0,-.108],[.021,0,-.108],.004);
  k.oval(head,k.rubber,[0,.065,.008],[.113,.096,.14]);
  k.oval(head,k.white,[0,.078,.008],[.115,.096,.147]);
  k.oval(head,k.graphite,[0,.041,-.107],[.091,.009,.058]);
  k.box(head,k.graphite,[0,.045,.143],[.077,.032,.014],.006);
  k.box(head,k.white,[0,.046,.152],[.053,.009,.005]);
  for (const s of [-1,1]) {
    k.oval(head,k.skin,[s*.086,-.016,.004],[.015,.028,.019]);
    k.oval(head,k.graphite,[s*.034,-.001,-.095],[.009,.006,.005]);
    k.ring(glasses,k.graphite,[s*.035,0,-.105],.024,.003);
    k.bar(glasses,k.graphite,[s*.059,0,-.105],[s*.089,0,.014],.003);
    k.pipe(head,k.rubber,[[s*.098,.043,-.057],[s*.078,-.058,-.03],[s*.045,-.105,-.02],[0,-.119,-.023]],.006);
    k.bar(head,k.rubber,[s*.096,.036,.065],[s*.078,-.058,-.03],.006);
    k.oval(head,k.graphite,[s*.033,.162,.005],[.013,.013,.081]).rotation.z=-s*.26;
    k.oval(head,k.graphite,[s*.079,.14,.012],[.012,.013,.074]).rotation.z=-s*.7;
  }
  return body;
}

// Metres in the vehicle's frame, facing down -Z. The rider looks over a
// swept touring bar. The front fork and the hands turn about one headset.
export function bicycle(k:TravelKit) {
  const root=k.joint(k.root,0,0,bicycleSize.eyeZ), fork=k.joint(root,0,0,-.604);
  const bar=k.joint(fork,0,1.138,-.064);
  const amber=k.paint(0xf08933,.43,.19,.34);
  k.bar(root,k.enamel,[0,.327,-.106],[0,.824,-.592],.031,.042);
  k.bar(root,k.enamel,[0,.799,.081],[0,.85,-.571],.032,.024);
  k.bar(root,k.graphite,[0,.327,-.106],[0,.833,.101],.029);
  k.bar(fork,k.enamel,[0,.727,-.031],[0,.957,.018],.044);
  k.bar(fork,k.graphite,[0,.963,.021],[0,1.135,.038],.023);
  k.bar(bar,k.graphite,[0,0,.106],[0,0,0],.032,.027);
  k.bar(bar,k.metal,[0,.031,.102],[0,.034,.102],.021);
  k.bar(bar,k.rubber,[0,.034,.102],[0,.036,.102],.008,.008,6);
  k.pipe(bar,k.graphite,[[-.343,.026,.084],[-.2,.022,.025],[-.112,0,0],[.112,0,0],[.2,.022,.025],[.343,.026,.084]],.016);
  // The frame remains on its stand when the rider gets off.
  const torso=cyclist(k,root), limbs=k.joint(root);
  const stand=k.joint(root,-.04,.335,.14);
  k.bar(stand,k.graphite,[0,0,0],[-.205,-.324,.114],.011);
  k.box(stand,k.rubber,[-.205,-.324,.114],[.043,.022,.052],.008);
  k.bar(root,k.metal,[0,.816,.094],[0,.871,.116],.018);
  k.bar(root,k.graphite,[0,.822,.097],[0,.84,.104],.032);
  k.box(root,k.graphite,[0,.865,.114],[.063,.027,.051],.007);
  for (const s of [-1,1]) {
    k.pipe(root,k.metal,[[s*.018,.898,.006],[s*.023,.864,.086],[s*.023,.864,.135],[s*.047,.891,.208]],.005);
    k.bar(root,k.enamel,[s*.032,.327,-.106],[s*.054,.35,rear],.015);
  }
  k.oval(root,k.rubber,[0,.899,.151],[.101,.029,.121]);
  k.oval(root,k.rubber,[0,.899,.025],[.041,.024,.124]);
  k.oval(root,k.graphite,[0,.915,.155],[.096,.019,.113]);
  k.bar(root,k.graphite,[-.077,.327,-.106],[.077,.327,-.106],.024);
  const crank=k.joint(root,0,.327,-.106);
  k.ring(root,k.graphite,[.06,.327,-.106],.102,.011).rotation.y=Math.PI/2;
  k.ring(root,k.metal,[.06,.35,rear],.039,.009).rotation.y=Math.PI/2;
  for (const edge of [-1,1]) k.bar(root,k.graphite,[.06,.327+edge*.102,-.106],[.06,.35+edge*.039,rear],.004);
  k.box(root,k.graphite,[0,.805,.135],[.064,.049,.046],.012);
  k.box(root,k.paint(0xb52a12,.38,.12,.8),[0,.805,.161],[.053,.031,.012],.005);
  const wheels:THREE.Group[]=[];
  for(const z of [-.086,rear]) {
    const parent=z<0 ? fork:root;
    const wheel=k.joint(parent,0,bicycleSize.radius,z);
    wheels.push(wheel);
    for(const [r,t,m] of [[.33,.02,k.rubber],[.31,.009,k.metal],[.297,.008,k.graphite]] as const)
      k.ring(wheel,m,[0,0,0],r,t).rotation.y=Math.PI/2;
    for(let j=0;j<28;j++){
      const t=j*Math.PI/14;
      k.bar(wheel,k.metal,[j%2?.024:-.024,0,0],[0,.3*Math.sin(t),.3*Math.cos(t)],.0012,.0012,5);
    }
    k.bar(wheel,k.graphite,[-.052,0,0],[.052,0,0],.022);
    for(const s of [-1,1])k.bar(parent,k.enamel,[s*.048,.35,z],z<0?[s*.046,.762,-.006]:[s*.039,.792,.084],.012,.022);
  }
  // Bake replaces individual meshes. Pose their persistent parent joints and
  // keep each segment at its resting length, including at full steering lock.
  const up=new THREE.Vector3(0,1,0), axis=new THREE.Vector3(), bend=new THREE.Vector3();
  function reach(upper:THREE.Group, lower:THREE.Group, end:THREE.Vector3,
    a:number, b:number, x:number, y:number, z:number) {
    axis.copy(end).sub(upper.position);
    const d=axis.length(), along=(a*a-b*b+d*d)/(2*d);
    axis.normalize();
    bend.set(x,y,z);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    lower.position.copy(upper.position).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    upper.quaternion.setFromUnitVectors(up,axis.copy(lower.position).sub(upper.position).normalize());
    lower.quaternion.setFromUnitVectors(up,axis.copy(end).sub(lower.position).normalize());
  }
  const upperArm=.312, forearm=.316, femur=.408, tibia=.397, radius=.167;
  const sides=[-1,1].map(s=>{
    k.pipe(bar,k.rubber,[[s*.208,.012,-.032],[s*.228,-.065,-.133],[s*.084,-.166,-.18],[-s*.053,-.189,-.109],[-s*.034,-.374,.03]],.0039);
    k.bar(bar,k.metal,[s*.036,0,0],[s*.052,0,0],.02);
    k.box(bar,k.graphite,[s*.021,.019,0],[.028,.026,.051],.008);
    for(const z of [-.015,.015])k.bar(bar,k.metal,[s*.022,.03,z],[s*.022,.035,z],.0046,.0046,6);
    const grip=k.joint(bar,s*.269,.024,.056);
    grip.rotation.y=-s*.385;
    k.bar(grip,k.rubber,[-.084,0,0],[.084,0,0],.023);
    for(let i=-8;i<9;i++)k.bar(grip,k.graphite,[i*.009,0,0],[i*.009+.002,0,0],.024);
    k.bar(grip,k.metal,[s*.079,0,0],[s*.089,0,0],.025);
    k.bar(grip,k.graphite,[-s*.079,0,0],[-s*.092,0,0],.028);
    k.box(grip,k.graphite,[-s*.075,0,-.026],[.033,.035,.072],.01);
    k.pipe(grip,k.metal,[[-s*.081,0,-.044],[-s*.052,-.017,-.069],[s*.043,-.021,-.084],[s*.081,-.024,-.074]],.006);
    const hand=k.joint(grip), sleeve=k.joint(bar);
    // Soft rolled jacket cuffs, tapered hands, thumbs and four curled fingers.
    k.oval(hand,k.skin,[s*.009,.027,.013],[.054,.032,.055]);
    for(let j=0;j<4;j++){
      const x=s*(.021*j-.025);
      const a=.034-Math.abs(j-1)*.003;
      k.pipe(hand,k.skin,[[x,.04,.004],[x,.03,-.022],[x,.004,-a],[x,-.014,-.024],[x,-.023,-.006]],.0101);
    }
    k.pipe(hand,k.skin,[[-s*.017,.024,.032],[-s*.04,.004,.035],[-s*.042,-.021,.017],[-s*.035,-.021,-.002]],.014);
    k.bar(sleeve,k.skin,[s*.278,.054,.072],[s*.278,.087,.155],.035,.041);
    const arm=k.joint(limbs,s*.183,1.402,-.084), elbow=k.joint(limbs);
    k.bar(arm,k.jacket,[0,0,0],[0,upperArm,0],.087,.069);
    k.oval(arm,k.jacket,[0,0,0],[.086,.087,.087]);
    k.oval(elbow,k.jacket,[0,0,0],[.07,.07,.07]);
    k.bar(elbow,k.jacket,[0,0,0],[0,forearm,0],.068,.052);
    k.bar(sleeve,k.cuff,[s*.276,.076,.134],[s*.27,.093,.174],.047,.055);
    k.bar(sleeve,k.white,[s*.275,.085,.15],[s*.275,.088,.155],.052);
    if(s===-1){
      k.bar(sleeve,k.graphite,[-.256,.084,.11],[-.268,.134,.117],.024);
      k.bar(sleeve,k.metal,[-.268,.125,.117],[-.269,.133,.118],.026);
      k.bar(sleeve,k.dial,[-.269,.133,.118],[-.269,.135,.118],.022);
      k.bar(sleeve,k.led,[-.269,.136,.118],[-.257,.136,.111],.0015);
      k.bar(sleeve,k.led,[-.269,.136,.118],[-.274,.136,.11],.001);
      k.oval(bar,k.metal,[-.147,.051,-.001],[.036,.025,.036]);
      k.bar(bar,k.rubber,[-.147,.053,.025],[-.155,.059,.058],.006);
    }
    // The pedal and crank stay on the bike. Place the ball of the foot over
    // the spindle so the toe clears the rear edge of the turning front tyre.
    const pedal=k.joint(root,s*.15,0,0);
    k.bar(crank,k.metal,[s*.079,0,0],[s*.079,s*radius,0],.01,.009);
    k.bar(pedal,k.graphite,[-s*.076,0,0],[s*.051,0,0],.012);
    k.box(pedal,k.rubber,[0,0,0],[.098,.026,.082],.006);
    const shoe=k.joint(limbs), thigh=k.joint(limbs,s*.138,1.012,.124), knee=k.joint(limbs);
    k.box(shoe,k.white,[0,.069,.059],[.112,.11,.263],.043);
    k.box(shoe,k.rubber,[0,.027,.059],[.116,.028,.268],.012);
    k.bar(thigh,k.trouser,[0,0,0],[0,femur,0],.094,.076);
    k.oval(knee,k.trouser,[0,0,0],[.077,.077,.077]);
    k.bar(knee,k.trouser,[0,0,0],[0,tibia,0],.075,.05);
    const wrist=new THREE.Vector3(), ankle=new THREE.Vector3();
    return {s,hand,sleeve,arm,elbow,wrist,pedal,shoe,thigh,knee,ankle};
  });
  // Stem-mounted trip computer and quick release.
  k.box(bar,k.rubber,[0,.038,-.042],[.077,.031,.114],.011).rotation.x=-.235;
  k.box(bar,k.dial,[0,.054,-.044],[.064,.006,.094],.003).rotation.x=-.235;
  k.pipe(bar,k.led,[[-.011,.051,-.015],[.006,.055,-.034],[.005,.058,-.047],[-.016,.066,-.074]],.002);
  k.oval(bar,amber,[.004,.061,-.043],[.005,.004,.005]);
  return (pedal:number,steer:number,parked=false,exterior=false)=>{
    torso.visible=exterior && !parked;
    limbs.visible=!parked;
    stand.visible=parked;
    fork.rotation.y=steer;
    for(const wheel of wheels)wheel.rotation.x=-pedal/(1.53*bicycleSize.radius);
    crank.rotation.x=-pedal;
    const rise=radius*Math.cos(pedal), advance=radius*Math.sin(pedal);
    for(const {s,hand,sleeve,arm,elbow,wrist,pedal:platform,shoe,thigh,knee,ankle} of sides) {
      platform.position.y=crank.position.y+s*rise;
      platform.position.z=crank.position.z-s*advance;
      hand.visible=sleeve.visible=!parked;
      if (parked) continue;
      wrist.set(s*.278,.094,.172).add(bar.position).applyQuaternion(fork.quaternion).add(fork.position);
      // Protract the outside shoulder at full lock instead of detaching
      // the wrist from its cuff or stretching the forearm.
      arm.position.z=-.084;
      arm.position.z-=1.15*Math.max(0,arm.position.distanceTo(wrist)-upperArm-forearm);
      reach(arm,elbow,wrist,upperArm,forearm,s*.65,-1,0);
      shoe.position.copy(platform.position);
      ankle.set(0,.09,.105).add(shoe.position);
      reach(thigh,knee,ankle,femur,tibia,0,0,-1);
    }
  };
}
