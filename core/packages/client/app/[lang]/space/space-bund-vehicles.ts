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
    // Soft rolled jacket cuffs, tapered hands, thumbs and four curled fingers.
    k.oval(grip,k.skin,[s*.009,.027,.013],[.054,.032,.055]);
    for(let j=0;j<4;j++){
      const x=s*(.021*j-.025);
      const a=.034-Math.abs(j-1)*.003;
      k.pipe(grip,k.skin,[[x,.04,.004],[x,.03,-.022],[x,.004,-a],[x,-.014,-.024],[x,-.023,-.006]],.0101);
    }
    k.pipe(grip,k.skin,[[-s*.017,.024,.032],[-s*.04,.004,.035],[-s*.042,-.021,.017],[-s*.035,-.021,-.002]],.014);
    k.bar(bar,k.skin,[s*.278,.054,.072],[s*.278,.094,.172],.035,.041);
    k.bar(bar,k.jacket,[s*.269,.094,.17],[s*.216,.224,.565],.054,.093);
    k.oval(bar,k.jacket,[s*.216,.224,.565],[.095,.099,.1]);
    k.bar(bar,k.jacket,[s*.216,.224,.565],[s*.192,.293,.855],.094,.1);
    k.bar(bar,k.cuff,[s*.276,.076,.134],[s*.27,.093,.174],.047,.055);
    k.bar(bar,k.white,[s*.275,.085,.15],[s*.275,.088,.155],.052);
    if(s===-1){
      k.bar(bar,k.graphite,[-.256,.084,.11],[-.268,.134,.117],.024);
      k.bar(bar,k.metal,[-.268,.125,.117],[-.269,.133,.118],.026);
      k.bar(bar,k.dial,[-.269,.133,.118],[-.269,.135,.118],.022);
      k.bar(bar,k.led,[-.269,.136,.118],[-.257,.136,.111],.0015);
      k.bar(bar,k.led,[-.269,.136,.118],[-.274,.136,.11],.001);
      k.oval(bar,k.metal,[-.147,.051,-.001],[.036,.025,.036]);
      k.bar(bar,k.rubber,[-.147,.053,.025],[-.155,.059,.058],.006);
    }
    const leg=k.joint(root,s*.131,.448,-.109);
    k.bar(leg,k.graphite,[-.059,-.121,0],[.059,-.121,0],.018);
    k.box(leg,k.white,[0,-.052,-.032],[.112,.11,.263],.043);
    k.box(leg,k.rubber,[0,-.094,-.032],[.116,.028,.268],.012);
    k.bar(leg,k.trouser,[0,-.043,.025],[0,.335,-.098],.055,.081);
    k.oval(leg,k.trouser,[0,.34,-.099],[.081,.084,.085]);
    const thigh=k.bar(root,k.trouser,[0,-.5,0],[0,.5,0],.083,.109);
    return {s,leg,thigh};
  });
  // Stem-mounted trip computer and quick release.
  k.box(bar,k.rubber,[0,.038,-.042],[.077,.031,.114],.011).rotation.x=-.235;
  k.box(bar,k.dial,[0,.054,-.044],[.064,.006,.094],.003).rotation.x=-.235;
  k.pipe(bar,k.led,[[-.011,.051,-.015],[.006,.055,-.034],[.005,.058,-.047],[-.016,.066,-.074]],.002);
  k.oval(bar,amber,[.004,.061,-.043],[.005,.004,.005]);
  return (pedal:number,steer:number)=>{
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

// Front right passenger in a left-hand-drive saloon. The view outside the
// glass is the rendered city. Trim and pillars stay fixed when looking around.
export function cabin(k:TravelKit) {
  const car=k.root, leather=k.paint(0x473830,.72),ash=k.paint(0x885838,.44,.08);
  const seam=k.paint(0xb09372,.71),roof=k.paint(0xbfb5a2,.85);
  const light=k.paint(0x5ac5dc,.46,.1,.72);
  const shell=k.paint(0x314550,.21,.62);
  k.box(car,shell,[0,.717,-1.517],[1.796,.172,1.38],.084).rotation.x=-.079;
  k.box(car,k.graphite,[0,.657,-.834],[1.805,.52,.853],.112);
  k.box(car,k.rubber,[0,.872,-.749],[1.807,.133,.705],.06).rotation.x=.038;
  k.box(car,leather,[0,.784,-.454],[1.786,.132,.168],.047);
  k.box(car,k.rubber,[0,.221,.413],[1.88,.185,2.589],.066);
  k.box(car,k.graphite,[0,1.519,-.315],[.114,.074,.141],.022);
  k.box(car,roof,[0,1.58,.575],[1.708,.122,1.839],.053);
  k.box(car,k.rubber,[0,1.511,-.331],[1.681,.042,.073],.013);
  k.box(car,leather,[0,.49,.263],[.264,.345,1.428],.076);
  k.box(car,k.rubber,[0,.659,.103],[.247,.073,.784],.024);
  k.box(car,leather,[0,.693,.257],[.231,.056,.404],.026);
  k.box(car,k.graphite,[0,.69,-.122],[.119,.04,.133],.018);
  k.bar(car,k.metal,[0,.69,-.12],[0,.75,-.123],.039,.043,32);
  for (const s of [-1,1]) {
    const x=s*.879;
    k.bar(car,roof,[s*.84,1.529,-.305],[s*.905,.878,-1.117],.056,.075);
    k.bar(car,k.rubber,[s*.805,1.486,-.336],[s*.849,.866,-1.106],.025,.037);
    k.bar(car,roof,[s*.81,1.521,-.314],[s*.827,1.483,1.331],.046);
    k.box(car,k.rubber,[x,.597,.349],[.139,.578,2.838],.045);
    k.box(car,leather,[x,.65,.189],[.172,.357,1.446],.045);
    k.box(car,k.rubber,[x,.897,.111],[.157,.067,1.928],.03);
    k.box(car,ash,[x*.907,.805,.04],[.025,.057,1.178],.01);
    k.box(car,light,[x*.902,.763,.041],[.015,.005,1.184]);
    k.box(car,leather,[x*.939,.596,.195],[.193,.085,.824],.04);
    k.bar(car,k.metal,[x*.9,.758,-.117],[x*.87,.739,.027],.014);
    k.bar(car,k.graphite,[x,1.474,.512],[x,.875,.602],.065);
    k.box(car,leather,[s*.424,.453,.114],[.526,.197,.687],.089);
    k.box(car,leather,[s*.424,.898,.433],[.553,.786,.164],.075).rotation.x=.127;
    k.box(car,leather,[s*.424,1.31,.481],[.315,.242,.145],.066);
    k.box(car,roof,[s*.399,1.506,-.165],[.598,.052,.293],.019);
    k.bar(car,k.graphite,[x,.902,-.612],[s*1.056,1.011,-.636],.037);
    k.box(car,shell,[s*1.044,1.015,-.662],[.241,.144,.151],.069);
    k.box(car,k.rubber,[s*1.044,1.025,-.603],[.242,.136,.067],.032).rotation.y=-s*.269;
    k.box(car,k.metal,[s*1.044,1.027,-.582],[.222,.111,.048],.022).rotation.y=-s*.269;
    // Slim lateral vents and exposed stitching.
    for(const [x0,w] of [[s*.737,.176],[s*.13,.185]]){
      k.box(car,k.metal,[x0,.804,-.371],[w,.055,.036],.01);
      k.box(car,k.rubber,[x0,.804,-.363],[w-.013,.041,.032],.009);
      for(let j=0;j<4;j++)k.box(car,k.graphite,[x0,.791+j*.009,-.345],[w-.021,.003,.012]);
      k.box(car,k.metal,[x0,.804,-.335],[.032,.008,.012]);
    }
    k.box(car,ash,[s*.489,.79,-.37],[.464,.046,.026],.008);
    k.box(car,light,[s*.515,.752,-.372],[.528,.005,.017]);
    for(let i=0;i<80;i++)k.box(car,seam,[s*(.006+i*.0108),.89,-.412],[.006,.0015,.002]);
    k.box(car,k.rubber,[s*.43,.951,-.965],[.39,.014,.14],.007);
    for(let i=-7;i<=7;i++)k.box(car,k.graphite,[s*.43+i*.021,.958,-.965],[.004,.005,.114]);
  }
  // A seated driver and a continuous shoulder-to-wheel pose. The shoulder
  // belt passes in front of the jacket, behind the steering wheel.
  k.oval(car,k.cuff,[-.419,.849,.198],[.211,.294,.147]);
  k.oval(car,k.cloth,[-.419,1.012,.191],[.239,.11,.142]);
  k.oval(car,k.white,[-.419,1.078,.179],[.091,.049,.087]);
  k.pipe(car,k.rubber,[[-.853,1.227,.485],[-.627,1.108,.126],[-.472,.997,.051],[-.214,.686,.044]],.023);
  k.box(car,k.metal,[-.226,.682,.038],[.05,.069,.056],.012);
  for(const s of [-1,1]) {
    k.bar(car,k.trouser,[-.42+s*.115,.565,.168],[-.42+s*.13,.601,-.256],.106,.09);
    k.bar(car,k.cloth,[-.419+s*.177,1.028,.201],[-.428+s*.202,.848,.174],.087,.077);
  }
  // Physical instrument cluster, leather rim, brushed aluminium spokes.
  k.box(car,k.graphite,[-.405,.927,-.545],[.489,.181,.28],.063);
  k.box(car,k.dial,[-.405,.93,-.407],[.428,.13,.02],.009);
  for(const x of [-.534,-.286]){
    k.ring(car,k.metal,[x,.93,-.39],.051,.0031);
    for(let i=0;i<18;i++) {
      const a=-.62+4.36*i/17;
      k.box(car,k.led,[x+.045*Math.cos(a),.93+.045*Math.sin(a),-.389],[.006,.002,.002]).rotation.z=a;
    }
    k.bar(car,light,[x,.93,-.388],[x-.036,.945,-.388],.002);
  }
  k.box(car,k.graphite,[0,.948,-.406],[.32,.183,.038],.017);
  k.box(car,k.dial,[0,.948,-.383],[.303,.163,.012],.006);
  k.bar(car,k.graphite,[-.419,.788,-.477],[-.419,.889,-.21],.058);
  const wheel=k.joint(car,-.419,.914,-.19);
  wheel.rotation.x=-.337;
  const arms:[THREE.Group,THREE.Vector3,THREE.Vector3][]=[];
  k.ring(wheel,k.rubber,[0,0,0],.18,.019);
  k.ring(wheel,leather,[0,0,0],.18,.021);
  k.box(wheel,k.rubber,[0,0,0],[.197,.121,.075],.036);
  k.bar(wheel,k.metal,[0,0,.038],[0,0,.044],.024);
  for(const s of [-1,1]){
    k.bar(wheel,k.graphite,[0,-.021,.011],[s*.179,.014,0],.031);
    k.bar(wheel,k.metal,[s*.021,-.031,.011],[s*.119,-.134,0],.014);
    k.oval(wheel,k.skin,[s*.166,.062,.002],[.042,.055,.04]);
    for(let i=0;i<4;i++) k.oval(wheel,k.skin,[s*(.184-i*.005),.027+i*.021,.02],[.027,.012,.024]);
    k.oval(wheel,k.skin,[s*.134,.052,.025],[.019,.037,.017]);
    // Keep each cuff on its hand throughout a turn. The sleeves pivot at
    // the elbows and follow the rotating steering rim.
    const arm=k.joint(car,-.428+s*.202,.848,.174);
    k.bar(arm,k.cloth,[0,0,0],[0,.96,0],.081,.052);
    k.bar(arm,k.white,[0,.88,0],[0,.958,0],.055,.052);
    k.bar(arm,k.skin,[0,.948,0],[0,1,0],.038,.035);
    arms.push([arm,new THREE.Vector3(s*.166,.062,.018),new THREE.Vector3()]);
    k.bar(car,k.trouser,[.408+s*.127,.543,.125],[.408+s*.13,.638,-.279],.096,.08);
    k.oval(car,k.trouser,[.408+s*.13,.638,-.279],[.083,.08,.078]);
  }
  k.bar(car,k.graphite,[0,1.551,-.307],[0,1.393,-.472],.019);
  k.box(car,k.rubber,[0,1.386,-.454],[.244,.077,.036],.015).rotation.y=-.22;
  k.box(car,k.metal,[.004,1.386,-.44],[.226,.061,.018],.009).rotation.y=-.22;
  const up=new THREE.Vector3(0,1,0);
  return (_pedal:number,steer:number)=>{
    wheel.rotation.z=steer*1.92;
    for(const [arm,grip,d] of arms) {
      d.copy(grip).applyQuaternion(wheel.quaternion).add(wheel.position).sub(arm.position);
      arm.scale.y=d.length();
      arm.quaternion.setFromUnitVectors(up,d.normalize());
    }
  };
}
