import * as THREE from 'three';
import type { TravelKit } from './space-bund-traveller';

// Metres in the vehicle's frame, facing down -Z. The rider looks over a
// swept touring bar. The front fork and the hands turn about one headset.
export function bicycle(k:TravelKit) {
  const root=k.root, fork=k.joint(root,0,0,-.604);
  const bar=k.joint(fork,0,1.138,-.064);
  const amber=k.paint(0xf08933,.43,.19,.34);
  k.bar(root,k.enamel,[0,.306,-.052],[0,.824,-.592],.031,.042);
  k.bar(root,k.enamel,[0,.799,.081],[0,.85,-.571],.032,.024);
  k.bar(root,k.graphite,[0,.286,-.052],[0,.833,.101],.029);
  k.bar(fork,k.enamel,[0,.727,-.031],[0,.957,.018],.044);
  k.bar(fork,k.graphite,[0,.963,.021],[0,1.135,.038],.023);
  k.bar(bar,k.graphite,[0,0,.106],[0,0,0],.032,.027);
  k.bar(bar,k.metal,[0,.031,.102],[0,.034,.102],.021);
  k.bar(bar,k.rubber,[0,.034,.102],[0,.036,.102],.008,.008,6);
  k.pipe(bar,k.graphite,[[-.343,.026,.084],[-.2,.022,.025],[-.112,0,0],[.112,0,0],[.2,.022,.025],[.343,.026,.084]],.016);
  // The frame remains on its stand when the rider gets off.
  const riders:THREE.Object3D[]=[];
  const stand=k.joint(root,-.04,.28,.14);
  k.bar(stand,k.graphite,[0,0,0],[-.205,-.268,.114],.011);
  k.box(stand,k.rubber,[-.205,-.268,.114],[.043,.022,.052],.008);
  k.bar(root,k.metal,[0,.814,.101],[0,.878,.117],.017);
  k.oval(root,k.rubber,[0,.884,.137],[.105,.034,.127]);
  k.oval(root,k.rubber,[0,.89,.028],[.045,.026,.126]);
  k.bar(root,k.graphite,[0,.346,.937],[0,.65,.099],.013);
  for (const side of [-1,1]) k.bar(root,k.enamel,[0,.306,-.052],[side*.054,.35,.937],.015);
  k.ring(root,k.graphite,[.06,.327,-.106],.102,.011).rotation.y=Math.PI/2;
  k.ring(root,k.metal,[.06,.35,.937],.039,.009).rotation.y=Math.PI/2;
  for (const edge of [-1,1]) k.bar(root,k.graphite,[.06,.327+edge*.102,-.106],[.06,.35+edge*.039,.937],.004);
  const wheels:THREE.Group[]=[];
  for(const z of [-.086,.937]) {
    const parent=z<0 ? fork:root;
    const wheel=k.joint(parent,0,.35,z);
    wheels.push(wheel);
    for(const [r,t,m] of [[.33,.02,k.rubber],[.31,.009,k.metal],[.297,.008,k.graphite]] as const)
      k.ring(wheel,m,[0,0,0],r,t).rotation.y=Math.PI/2;
    for(let j=0;j<28;j++){
      const t=j*Math.PI/14;
      k.bar(wheel,k.metal,[j%2?.024:-.024,0,0],[0,.3*Math.sin(t),.3*Math.cos(t)],.0012,.0012,5);
    }
    k.bar(wheel,k.graphite,[-.052,0,0],[.052,0,0],.022);
    for(const s of [-1,1])k.bar(parent,k.enamel,[s*.048,.35,z],[s*.023,z<0?.771:.721,z<0?0:.098],.012,.022);
  }
  const legs=[-1,1].map(s=>{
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
    riders.push(hand,sleeve);
    // Soft rolled jacket cuffs, tapered hands, thumbs and four curled fingers.
    k.oval(hand,k.skin,[s*.009,.027,.013],[.054,.032,.055]);
    for(let j=0;j<4;j++){
      const x=s*(.021*j-.025);
      const a=.034-Math.abs(j-1)*.003;
      k.pipe(hand,k.skin,[[x,.04,.004],[x,.03,-.022],[x,.004,-a],[x,-.014,-.024],[x,-.023,-.006]],.0101);
    }
    k.pipe(hand,k.skin,[[-s*.017,.024,.032],[-s*.04,.004,.035],[-s*.042,-.021,.017],[-s*.035,-.021,-.002]],.014);
    k.bar(sleeve,k.skin,[s*.278,.054,.072],[s*.278,.094,.172],.035,.041);
    k.bar(sleeve,k.jacket,[s*.269,.094,.17],[s*.216,.224,.565],.054,.093);
    k.oval(sleeve,k.jacket,[s*.216,.224,.565],[.095,.099,.1]);
    k.bar(sleeve,k.jacket,[s*.216,.224,.565],[s*.192,.293,.855],.094,.1);
    k.bar(sleeve,k.cuff,[s*.276,.076,.134],[s*.27,.093,.174],.047,.055);
    k.bar(sleeve,k.white,[s*.275,.085,.15],[s*.275,.088,.155],.052);
    if(s===-1){
      k.bar(sleeve,k.graphite,[-.256,.084,.11],[-.268,.134,.117],.024);
      k.bar(sleeve,k.metal,[-.268,.125,.117],[-.269,.133,.118],.026);
      k.bar(sleeve,k.dial,[-.269,.133,.118],[-.269,.135,.118],.022);
      k.bar(sleeve,k.led,[-.269,.136,.118],[-.257,.136,.111],.0015);
      k.bar(sleeve,k.led,[-.269,.136,.118],[-.274,.136,.11],.001);
      k.oval(sleeve,k.metal,[-.147,.051,-.001],[.036,.025,.036]);
      k.bar(sleeve,k.rubber,[-.147,.053,.025],[-.155,.059,.058],.006);
    }
    const leg=k.joint(root,s*.131,.448,-.109);
    k.bar(leg,k.graphite,[-.059,-.121,0],[.059,-.121,0],.018);
    k.box(leg,k.white,[0,-.052,-.032],[.112,.11,.263],.043);
    k.box(leg,k.rubber,[0,-.094,-.032],[.116,.028,.268],.012);
    k.bar(leg,k.trouser,[0,-.043,.025],[0,.335,-.098],.055,.081);
    k.oval(leg,k.trouser,[0,.34,-.099],[.081,.084,.085]);
    const upper=k.joint(root);
    riders.push(leg,upper);
    const thigh=k.bar(upper,k.trouser,[0,-.5,0],[0,.5,0],.083,.109);
    return {s,leg,thigh};
  });
  // Stem-mounted trip computer and quick release.
  k.box(bar,k.rubber,[0,.038,-.042],[.077,.031,.114],.011).rotation.x=-.235;
  k.box(bar,k.dial,[0,.054,-.044],[.064,.006,.094],.003).rotation.x=-.235;
  k.pipe(bar,k.led,[[-.011,.051,-.015],[.006,.055,-.034],[.005,.058,-.047],[-.016,.066,-.074]],.002);
  k.oval(bar,amber,[.004,.061,-.043],[.005,.004,.005]);
  return (pedal:number,steer:number,parked=false)=>{
    for (const part of riders) part.visible=!parked;
    stand.visible=parked;
    fork.rotation.y=steer*.65;
    for(const wheel of wheels)wheel.rotation.x=-pedal/(1.53*.35);
    for(const {s,leg,thigh} of legs) {
      leg.position.y=.448+s*.167*Math.cos(pedal);
      leg.position.z=-.102-s*.167*Math.sin(pedal);
      const y=.912-leg.position.y-.34, z=.203-leg.position.z;
      thigh.position.set(s*.131,.912-y*.5,.104-z*.5);
      thigh.rotation.x=Math.atan2(z,y);
      thigh.scale.y=Math.hypot(y,z);
    }
  };
}
