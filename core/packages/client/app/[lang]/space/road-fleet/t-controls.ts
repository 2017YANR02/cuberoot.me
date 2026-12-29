import * as THREE from 'three';
import { block, place, strip } from '../cybercab/interior-forms';
import { hangingPedals, tractorAccelerator } from './driver-pedals';
import type { RoadKit } from './kit';
import { consoleArm } from './t-controls-arm';
import { pin, pivot, shell, tractorWheel, trim, type Trim } from './t-controls-forms';
import { instruments } from './t-controls-panel';
import { seats } from './t-controls-seat';

// 6R leather cab with CommandPRO and G5. Cab reference: John Deere JD1448,
// pp. 26–31. Hard points, seat travel and concealed linkages are estimates.
const {hub,rake,radius,grip}=tractorWheel;

function steering(k:RoadKit,t:Trim) {
  const axis=pivot(k.part('wheel'),hub,rake);
  const wheel=pivot(axis,[0,0,0]);
  k.motion(wheel,'driver',1,[0,0,1]);
  const n=k.ride?28:56;
  pin(wheel,t.umber,[0,0,-.081],[0,0,-.008],.031,n,.042);
  const rim=new THREE.TorusGeometry(radius,grip,k.ride?8:18,k.ride?52:120);
  const uv=rim.getAttribute('uv');
  for(let i=0;i<uv.count;i++) uv.setXY(i,t.hide.gripU(uv.getY(i)),uv.getX(i)*14);
  place(wheel,t.hide.material,rim,[0,0,0]);
  for(const angle of [-.89,.89,Math.PI]) {
    const spoke=pivot(wheel,[0,0,0],0,0,angle);
    shell(spoke,t.sand,[
      [.022,.044,.032,0,-.019],[.049,.031,.033,0,-.017],
      [.096,.023,.027,0,-.013],[.171,.022,.022,0,-.005],
      [.192,.027,.023,0,-.002],[.207,.042,.026],
    ],k.ride?8:24,.46);
    // The blade insert sits slightly proud of the spoke, widening into the grip.
    shell(spoke,t.umber,[
      [.045,.011,.003,0,-.001],[.063,.007,.003,0,-.0003],[.154,.005,.003,0,.0048],
      [.183,.009,.003,0,.008],[.195,.018,.003,0,.011],
    ],k.ride?4:8,.5);
    if(!k.ride) {
      strip(spoke,t.umber,[[-.012,.052,-.026],[-.01,.124,-.021],[-.01,.183,-.011]],.0012);
      pin(spoke,t.umber,[0,.067,-.03],[0,.067,-.034],.005,6);
    }
  }
  pin(wheel,t.sand,[0,0,-.033],[0,0,.004],.049,n,.044);
  pin(wheel,k.black,[0,0,.003],[0,0,.014],.042,n,.04);
  // Inset bright ring and an embossed horn on the central switch.
  place(wheel,k.alloy,new THREE.TorusGeometry(.032,.0013,k.ride?4:8,n),[0,0,.014]);
  strip(wheel,k.alloy,[[-.015,-.005,.015],[-.015,.005,.015],[-.006,.005,.015],
    [.005,.012,.015],[.005,-.012,.015],[-.006,-.005,.015],[-.015,-.005,.015]],.0014);
  for(const x of [.011,.017]) strip(wheel,k.alloy,[[x,-.006,.015],[x+.002,0,.015],[x,.006,.015]],.001);
  for(const a of [.89,Math.PI,-.89]) {
    const joint=pivot(wheel,[0,0,0],0,0,a);
    place(joint,t.umber,new THREE.TorusGeometry(grip,.00075,k.ride?3:5,k.ride?10:24),[0,radius,0]).rotation.y=Math.PI/2;
  }
}

function column(k:RoadKit,t:Trim) {
  const dash=k.part('dash'),n=k.ride?12:32;
  shell(dash,t.sand,[
    [1.24,.193,.221,0,-.017],[1.298,.19,.204,0,-.023],
    [1.484,.172,.202,0,-.026],[1.568,.218,.211,0,-.019],
    [1.626,.379,.201,0,-.025],[1.753,.37,.211,0,-.023],
    [1.828,.299,.19,0,-.028],[1.857,.207,.14,0,-.032],
  ],n,.34);
  const lock=pivot(dash,[0,1.654,.078],-.032);
  block(lock,t.umber,[0,0,0],[.089,.093,.019],k.ride?0:.009);
  block(lock,k.rubber,[0,0,.009],[.078,.079,.012],k.ride?0:.005);
  block(lock,t.sand,[0,-.017,.021],[.069,.037,.022],k.ride?0:.008).rotation.x=.31;
  if(!k.ride) {
    for(let i=0;i<4;i++) block(lock,t.umber,[0,-.022+.005*i,.032],[.052,.0015,.002]).rotation.x=.31;
    strip(dash,t.umber,[[-.163,1.751,.067],[-.118,1.754,.076],[0,1.756,.083],[.118,1.754,.076],[.163,1.751,.067]],.002);
  }
  for(const s of [-1,1]) {
    const vent=pivot(dash,[s*.126,1.687,.073],.057,s*.085);
    block(vent,t.umber,[0,0,0],[.089,.054,.018],k.ride?0:.006);
    block(vent,k.black,[0,0,.01],[.077,.041,.008],k.ride?0:.003);
    for(let i=0;i<(k.ride?3:6);i++) {
      block(vent,t.sand,[0,-.015+i*(k.ride?.015:.006),.016],[.074,.003,.009]).rotation.x=-.3;
    }
    if(!k.ride) block(vent,t.stone,[s*.014,0,.021],[.013,.006,.009],.002);
  }
  const axis=pivot(dash,hub,rake);
  pin(axis,k.black,[0,0,-.204],[0,0,-.07],.047,n,.037);
  const jacket=pivot(axis,[0,0,0],Math.PI/2);
  shell(jacket,t.sand,[
    [-.212,.141,.129],[-.181,.235,.164],[-.155,.244,.174],
    [-.131,.226,.162],[-.113,.184,.14],[-.103,.143,.116],
  ],n,.48);
  pin(axis,t.umber,[0,0,-.105],[0,0,-.095],.062,n,.053);
  for(const s of [-1,1]) {
    const switchPod=pivot(axis,[s*.10,-.006,-.143],.01,-s*.16,s*.17);
    pin(switchPod,k.black,[0,0,0],[s*.104,0,0],.011,n,.014);
    pin(switchPod,k.rubber,[s*.066,0,0],[s*.116,0,0],.017,n);
    pin(switchPod,t.seam,[s*.076,0,0],[s*.0776,0,0],.0174,n);
    // Wiper sweep and dip beam, printed on the selector barrels.
    const mark=pivot(switchPod,[s*.094,0,.0175]);
    if(s<0) {
      strip(mark,t.seam,[[0,-.006,0],[.008,-.004,0],[.008,.004,0],[0,.006,0],[0,-.006,0]],.0009);
      for(const y of [-.004,0,.004]) block(mark,t.seam,[-.006,y,0],[.007,.0015,.001]).rotation.z=.24;
    } else {
      strip(mark,t.seam,[[-.004,-.005,0],[-.01,.004,0],[0,.007,0],[.01,.004,0],
        [.004,-.005,0],[-.004,-.005,0]],.0009);
      block(mark,t.seam,[.002,-.001,0],[.0016,.012,.001]).rotation.z=-.45;
    }
    if(!k.ride) {
      for(let j=1;j<5;j++) {
        const x=s*(.076+j*.007);
        pin(switchPod,k.black,[x,0,0],[x+.0016*s,0,0],.0174,n);
      }
    }
  }
  // Left-hand reverser travels in the column frame, independently of wheel rotation.
  const shuttle=pivot(axis,[-.075,.035,-.141]);
  pin(shuttle,k.alloy,[0,0,0],[-.073,.046,.032],.005,n);
  block(shuttle,t.orange,[-.078,.046,.032],[.035,.032,.024],.008).rotation.z=.36;
  k.animate(shuttle,p=>{shuttle.rotation.x=p.gear==='P'?0:p.gear==='R'?.33:-.33;});
  block(axis,k.black,[-.074,-.033,-.102],[.034,.021,.014],k.ride?0:.003);
  pin(axis,k.black,[.073,-.034,-.115],[.073,-.034,-.091],.016,n);
  const dial=pivot(axis,[.073,-.034,-.09]);
  block(dial,t.seam,[0,0,0],[.021,.003,.002]);
  k.animate(dial,p=>{dial.rotation.z=p.lights?1.46:.56;});
  for(const a of [.56,1.46]) {
    block(axis,k.black,[.073+.020*Math.cos(a),-.034+.020*Math.sin(a),-.096],[.004,.002,.008]).rotation.z=a;
  }
  const hazard=pivot(axis,[-.074,-.033,-.092],.21);
  block(hazard,k.rubber,[0,0,0],[.023,.014,.01],k.ride?0:.003);
  strip(hazard,t.seam,[[-.006,-.003,.0056],[0,.004,.0056],[.006,-.003,.0056],
    [-.006,-.003,.0056]],.00085);
  if(!k.ride) {
    pin(axis,t.red,[.103,-.017,-.136],[.133,-.022,-.119],.008,12);
    block(axis,t.red,[.135,-.023,-.118],[.013,.024,.026],.005).rotation.y=.53;
    for(let i=0;i<6;i++) {
      block(dash,t.umber,[0,1.318+i*.026,.079],[.122,.008,.012],.003);
    }
    strip(dash,k.rubber,[[-.091,1.274,.02],[-.116,1.357,.015],[-.107,1.501,.013],[-.121,1.623,.018]],.008);
  }
}

function cornerPost(k:RoadKit,t:Trim) {
  const dash=k.part('dash');
  const readout=pivot(dash,[.662,2.333,.058],.075,-.66);
  block(readout,t.stone,[0,0,-.032],[.131,.354,.058],.009);
  block(readout,k.black,[0,0,-.005],[.119,.335,.01],.004);
  for(const s of [-1,1]) {
    const y=2.333+s*.113;
    pin(dash,t.umber,[.692,y,.017+s*.008],[.762,y,-.022+s*.013],.018,k.ride?8:20);
    if(!k.ride) {
      pin(readout,k.black,[-.066,s*.117,-.027],[-.068,s*.117,-.027],.0065,6);
      block(readout,t.umber,[0,s*.168,-.031],[.077,.016,.05],.006);
    }
  }
  if(!k.ride) {
    strip(dash,k.rubber,[[.702,2.19,.017],[.748,2.127,-.025],[.763,2.042,-.037]],.007);
  }
  for(let i=0;i<5;i++) block(readout,t.sand,[-.03+i*.015,-.157,0],[.011,.006,.003],k.ride?0:.001);
  return readout;
}

function pedals(k:RoadKit,t:Trim) {
  const root=k.part('pedals'),n=k.ride?8:20;
  const rack=hangingPedals, [,y,z]=rack.pivot;
  pin(root,k.black,[-.268,y,z],[.273,y,z],.014,n);
  const brake=pivot(root,rack.pivot);
  k.animate(brake,()=>{brake.rotation.x=k.pedals.brake*rack.travel;});
  const clutch=pivot(root,rack.pivot);
  for(const x of [rack.clutch,rack.left,rack.right]) {
    const arm=x<0?clutch:brake;
    pin(arm,t.umber,[x-.022,0,0],[x+.022,0,0],.022,n);
    strip(arm,k.black,[[x,0,0],[x,-.103,.028],[x,-.173,.092],[x,rack.y,rack.z-.005]],.013);
    const shoe=pivot(arm,[x,rack.y,rack.z],rack.tilt);
    const w=x<0?.09:.068;
    block(shoe,k.rubber,[0,0,0],[w,.086,2*rack.face],k.ride?0:.008);
    if(!k.ride) {
      block(shoe,k.black,[0,0,-.012],[w*.92,.078,.01]);
      for(let j=0;j<6;j++) for(const s of [-1,1]) {
        block(shoe,k.rubber,[s*w*.221,-.03+j*.012,.012],[w*.417,.004,.005]).rotation.z=-s*.22;
      }
      pin(arm,k.alloy,[x+.02,0,0],[x+.029,0,0],.012,6);
    }
  }
  block(brake,k.alloy,[.194,-.135,.059],[.102,.014,.016],k.ride?0:.003);
  const gas=tractorAccelerator, [gx,gy,gz]=gas.at;
  const pedal=pivot(root,gas.at,gas.tilt);
  k.animate(pedal,()=>{pedal.rotation.x=gas.tilt+gas.travel*k.pedals.accelerator;});
  pin(root,k.black,[gx-.044,gy,gz],[gx+.044,gy,gz],.016,n);
  block(pedal,k.black,[0,.092,0],[.067,.186,.019],k.ride?0:.008);
  block(pedal,t.orange,[0,.098,gas.face-.0055],[.063,.167,.011],k.ride?0:.004);
  if(!k.ride) {
    for(let i=0;i<6;i++) block(pedal,t.orange,[-.025+i*.01,.099,.016],[.005,.152,.005],.002);
    pin(root,k.black,[.339,1.261,.134],[.339,1.323,.166],.011,n,.007);
  }
}

export function build(k:RoadKit):void {
  const t=trim();
  steering(k,t);
  column(k,t);
  pedals(k,t);
  seats(k,t);
  instruments(k,cornerPost(k,t),consoleArm(k,t));
}
