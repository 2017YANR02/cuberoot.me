import * as THREE from 'three';
import { scan } from './instruments';
import { vesselSpecs } from './specs';
import { bridgeAccess } from './antonis-access';
import { ball, box, ring, rod } from './kit';
import { bar, rail, roof, sides, wing, type Fittings } from './antonis-fittings';

// Recessed black bezels, separate pointers and a short red sector. The
// centre pointers show the speed fraction. Outer pointers are illustrative.
function instruments(p:THREE.Group,f:Fittings,s:number) {
  const { grey,black,white,rim,edge } = f;
  const y = wing+1.03;
  box(p,black,[s*1.33,y,74.735],[1.69,.439,.38]);
  box(p,grey,[s*1.33,y+.203,74.79],[1.75,.061,.44]);
  for (const [i,a] of [.79,1.33,1.87].entries()) {
    const x = a*s;
    rod(p,grey,[x,y,74.915],[x,y,74.965],.174,16);
    rod(p,black,[x,y,74.96],[x,y,75],.153,16);
    rod(p,white,[x,y,75],[x,y,75.008],.129,16);
    const needle = (v:number,r:number,z:number) => [x-r*Math.cos(v),y+r*Math.sin(v),z] as const;
    for (let j=0;j<11;j++) {
      const angle = (j-1)*Math.PI/8;
      bar(p,j>=9?rim:black,needle(angle,j%2===0?.083:.096,75.012),needle(angle,.12,75.012),.009);
    }
    const angle = .88+i*.63+s*.32;
    if(i===1) {
      const pointer=new THREE.Group();
      p.add(pointer);
      pointer.position.set(x,y,75.019);
      bar(pointer,rim,[0,0,0],[-.091,0,0],.014);
      f.kit.instrument(pointer,(_heading,speed)=>{
        pointer.rotation.z=.39-3.92*THREE.MathUtils.clamp(Math.abs(speed)/vesselSpecs.antonis.ahead,0,1);
      });
    } else bar(p,rim,[x,y,75.019],needle(angle,.091,75.019),.014);
    rod(p,black,[x,y,75.01],[x,y,75.034],.023);
    box(p,edge,[x,y-.177,74.937],[.182,.028,.019]);
  }
  for (let i=0;i<5;i++) {
    const x = (.56+i*.357)*s;
    box(p,grey,[x,wing+.46,74.91],[.331,.61,.061]);
    box(p,black,[x,wing+.64,74.946],[.181,.046,.029]);
    box(p,white,[x,wing+.29,74.946],[.216,.067,.027]);
  }
}

function compass(p:THREE.Group,f:Fittings) {
  const { iron,white,rim,edge,black } = f;
  const y = wing+1.232, z = 75.67;
  rod(p,iron,[0,y-.054,z],[0,y-.004,z],.173,24);
  rod(p,white,[0,y-.004,z],[0,y,z],.15,24);
  ring(p,edge,[0,y,z],.158,.009,[Math.PI/2,0,0],24);
  for (let i=0;i<36;i++) {
    const a = i*Math.PI/18, len = i%9===0?.035:i%3===0?.026:.015;
    const r = .14-len*.5;
    box(p,i===0?rim:black,[r*Math.sin(a),y+.002,z-r*Math.cos(a)],[.005,.003,len],[0,-a,0]);
  }
  const pointer=new THREE.Group();
  pointer.position.set(0,y+.006,z);
  p.add(pointer);
  for(const s of sides) box(pointer,s<0?rim:black,[0,0,s*.051],[.019,.006,.1]);
  f.kit.instrument(pointer,heading=>{pointer.rotation.y=heading;});
  rod(p,edge,[0,y+.005,z],[0,y+.017,z],.018,8);
}

// Late-1980s bridge arrangement: paper chart, stand-alone CRT radars,
// pedestal wheel, engine telegraph and peloruses on the open bridge wings.
function controls(f:Fittings) {
  const { kit,black,iron,grey,white,rope,rim,edge } = f;
  const p = kit.part('antonis-helm','interior','驾驶台与海图桌','Helm and chart table',[2,8,-15]);
  const phosphor = kit.lamp(0x6dc797,.83);
  const screen = kit.paint(0x124a47,.27,.1);
  const seat = kit.paint(0x4b3d37);
  const y = wing;
  box(p,grey,[0,y+.41,74.55],[6.9,.78,.69]);
  box(p,black,[0,y+.82,74.59],[7.04,.15,.8],[.13,0,0]);
  for (const s of sides) {
    instruments(p,f,s);
    const x = 2.63*s;
    box(p,iron,[x,y+1.05,74.55],[.92,.67,.68],[.18,0,0]);
    box(p,black,[x,y+1.13,74.93],[.77,.61,.17],[.18,0,0]);
    rod(p,screen,[x,y+1.13,74.96],[x,y+1.13,75.085],.237,16);
    for (const r of [.09,.18]) ring(p,phosphor,[x,y+1.13,75.09],r,.004,[0,0,0],15);
    const sweep=new THREE.Group();
    p.add(sweep);
    sweep.position.set(x,y+1.13,75.1);
    bar(sweep,phosphor,[0,0,0],[0,.213,0],.009);
    scan(kit,sweep);
    for (let i=0;i<4;i++) {
      rod(p,iron,[x+.16*i-.24,y+.82,75.06],[x+.16*i-.24,y+.82,75.16],.042,6);
      box(p,i===3?rim:phosphor,[s*(.11+.07*i),y+.902,74.86],[.04,.021,.05]);
    }
    for (const v of [-1,1]) {
      box(p,phosphor,[x+v*.11,y+1.13,75.094],[.036,.007,.005]);
      box(p,phosphor,[x,y+1.13+v*.11,75.094],[.007,.036,.005]);
    }
    const chair = 2.35*s;
    rod(p,iron,[chair,y+.02,76.47],[chair,y+.84,76.47],.089);
    rod(p,grey,[chair,y+.02,76.47],[chair,y+.085,76.47],.34);
    box(p,seat,[chair,y+.88,76.47],[.64,.15,.61]);
    box(p,seat,[chair,y+1.22,76.74],[.62,.66,.14],[.08,0,0]);
    for (const a of sides) {
      bar(p,iron,[chair+a*.32,y+.88,76.4],[chair+a*.32,y+1.1,76.4],.052);
      box(p,seat,[chair+a*.32,y+1.11,76.4],[.086,.075,.46]);
    }
  }
  box(p,black,[0,y+.052,75.67],[.83,.093,.76]);
  box(p,grey,[0,y+.56,75.67],[.52,1.1,.47]);
  box(p,black,[0,y+1.129,75.67],[.55,.068,.49],[.11,0,0]);
  box(p,iron,[0,y+1.183,75.67],[.44,.049,.32],[.11,0,0]);
  compass(p,f);
  box(p,black,[0,y+.53,75.922],[.412,.28,.041]);
  for (let i=0;i<4;i++) box(p,grey,[0,y+.43+i*.057,75.945],[.33,.018,.015]);
  rod(p,iron,[0,y+.94,75.89],[0,y+.94,76.16],.085);
  const wheel = new THREE.Group();
  wheel.position.set(0,y+.94,76.11);
  p.add(wheel);
  kit.motion(wheel,'rudder',-6,[0,0,1]);
  ring(wheel,black,[0,0,0],.29,.023);
  box(wheel,white,[0,.29,0],[.047,.052,.056]);
  for (let i=0;i<6;i++) {
    const a = Math.PI*i/3;
    bar(wheel,edge,[0,0,0],[.29*Math.cos(a),.29*Math.sin(a),0],.026);
  }
  rod(p,grey,[1.02,y,75.52],[1.02,y+.094,75.52],.231,12);
  rod(p,iron,[1.02,y,75.52],[1.02,y+.93,75.52],.094);
  rod(p,edge,[.9,y+.97,75.52],[1.14,y+.97,75.52],.2,12);
  for (const s of sides) {
    rod(p,white,[1.02+s*.12,y+.97,75.52],[1.02+s*.126,y+.97,75.52],.166,14);
    for (let j=-3;j<=3;j++) {
      const a = j*.39;
      bar(p,j===0?rim:black,[1.02+s*.13,y+.97+.106*Math.cos(a),75.52+.106*Math.sin(a)],
        [1.02+s*.13,y+.97+.159*Math.cos(a),75.52+.159*Math.sin(a)],.014);
    }
    // Red handle shows the order. The reply follows the simulated drive.
    const handle=new THREE.Group();
    p.add(handle);
    handle.position.set(1.02+s*.13,y+.97,75.52);
    bar(handle,iron,[0,0,0],[0,.344,0],.038);
    ball(handle,s>0?rim:black,[0,.344,0],[.073,.065,.065],7);
    kit.instrument(handle,(_heading,speed,_time,power)=>{
      const reply=THREE.MathUtils.clamp(speed/vesselSpecs.antonis.ahead,-1,1);
      handle.rotation.x=-.39*Math.round(3*(s>0 ? power : reply));
    });
  }

  // Two small repeaters in the brow. Keep the centre sightline over the bow.
  for (const s of sides) {
    const x = 4.41*s;
    box(p,iron,[x,y+2.475,73.57],[1.23,.345,.79]);
    box(p,black,[x,y+2.475,73.978],[1.16,.256,.026]);
    for (let i=0;i<9;i++) {
      box(p,phosphor,[x+.113*(i-4),y+2.476,74.001],[.019,i%2?.071:.124,.018]);
    }
    box(p,rim,[x,y+2.4,74.001],[.065,.071,.018]);
  }
  // Exposed overhead lining, cable trays and narrow working lights.
  for (const z of [73.87,75.18,76.49,77.8,79.11]) {
    box(p,grey,[0,roof-.261,z],[10.49,.075,.064]);
  }
  for (const s of sides) {
    box(p,grey,[2.95*s,roof-.278,76.66],[.19,.086,6.82]);
    box(p,white,[1.56*s,roof-.305,74.36],[1.95,.144,.48]);
    box(p,f.warm,[1.56*s,roof-.381,74.36],[1.76,.022,.28]);
    for (const a of sides) box(p,grey,[1.56*s+.81*a,roof-.395,74.36],[.049,.017,.42]);
  }
  // Chart drawers, folded sheet, parallel rule and red-shaded task light.
  box(p,rope,[-2.75,y+.47,79.24],[3.4,.9,1.22]);
  box(p,seat,[-2.75,y+.94,79.24],[3.55,.085,1.31]);
  for (let i=0;i<4;i++) {
    box(p,seat,[-2.75,y+.17+i*.2,78.614],[3.23,.016,.035]);
    for (const x of [-3.64,-1.86]) box(p,iron,[x,y+.25+i*.2,78.58],[.24,.04,.085]);
  }
  box(p,white,[-2.86,y+1,79.13],[1.48,.022,.94]);
  box(p,grey,[-2.58,y+1.018,79.08],[.66,.011,.64],[0,.2,0]);
  for (const z of [78.96,79.04]) box(p,edge,[-3,y+1.04,z],[.69,.02,.04],[0,-.35,0]);
  bar(p,iron,[-4,y+1,79.54],[-3.9,y+1.62,79.14],.042);
  box(p,rim,[-3.75,y+1.62,79.14],[.43,.11,.14]);
  box(p,f.warm,[-3.75,y+1.555,79.14],[.34,.024,.11]);
  box(p,grey,[3.89,y+1.03,79.55],[1.53,1.98,.77]);
  for (let j=0;j<3;j++) {
    box(p,black,[3.89,y+.84+.37*j,79.14],[1.32,.31,.07]);
    box(p,phosphor,[3.65,y+.84+.37*j,79.095],[.49,.116,.04]);
    for (const x of [4.08,4.31]) rod(p,grey,[x,y+.84+.37*j,79.11],[x,y+.84+.37*j,79],.058);
  }
}

function bridgeWing(p:THREE.Group,s:number,f:Fittings) {
  const { kit,white,grey,black,rim } = f;
  box(p,white,[s*10.68,wing+.51,73.53],[10.68,1.04,.18]);
  box(p,white,[s*15.94,wing+.51,75.56],[.18,1.04,4.17]);
  box(p,rim,[s*8.53,wing+1.08,73.53],[6.36,.14,.26]);
  const light = kit.lamp(s>0?0x1cf786:0xff2720,2.55);
  box(p,light,[s*15.87,wing+.89,73.36],[.29,.28,.23]);
  if (!kit.detail) return;
  box(p,black,[s*15.56,wing+.89,73.255],[.093,.46,.48]);
  box(p,black,[s*15.8,wing+1.08,73.255],[.57,.075,.48]);
  box(p,white,[s*12.4,wing-.12,78.08],[2.54,.23,.91]);
  box(p,f.deckPaint,[s*12.4,wing,78.08],[2.53,.035,.91]);
  rail(p,white,[s*15.94,wing,77.6],[s*13.58,wing,77.6]);
  rail(p,white,[s*13.58,wing,77.6],[s*13.58,wing,78.5]);
  rail(p,white,[s*11.18,wing,77.6],[s*11.18,wing,85.2]);
  for (const z of [74.2,76.73]) {
    rod(p,grey,[s*14.48,wing,z],[s*14.48,wing+1.06,z],.117);
    rod(p,black,[s*14.48,wing+1.06,z],[s*14.48,wing+1.2,z],.237);
    box(p,white,[s*14.48,wing+1.23,z],[.47,.058,.068],[0,.31,0]);
  }
  box(p,grey,[s*12.19,wing+.56,74.34],[1.08,1.12,.53]);
  box(p,black,[s*12.19,wing+1.13,74.34],[1.1,.083,.55],[.17,0,0]);
  for (const a of sides) bar(p,rim,[s*12.19+a*.2,wing+1.14,74.27],[s*12.19+a*.2,wing+1.37,74.39],.055);
}

export function buildWheelhouse(f:Fittings) {
  const { kit,white,deckPaint,black,rim } = f;
  const p = kit.part('antonis-bridge','navigation','驾驶室与驾驶台两翼','Wheelhouse and bridge wings',[0,12,-5]);
  box(p,white,[0,wing-.14,75.55],[32,.26,4.22]);
  box(p,white,[0,wing-.14,81.45],[22.45,.26,7.58]);
  box(p,deckPaint,[0,wing,75.55],[31.81,.035,4.08]);
  box(p,deckPaint,[0,wing,81.38],[22.29,.035,7.58]);
  // Keep an unobstructed centre pane over the foredeck in the ride camera.
  const sill = .68, head = 2.58, centre = wing+(sill+head)/2, height = head-sill+.036;
  const rake = -Math.atan(.21/(head-sill));
  box(p,white,[0,wing+sill/2,73.3],[10.75,sill,.17]);
  box(p,white,[0,roof-.145,73.1],[10.75,.29,.18]);
  box(p,white,[0,roof-.115,76.59],[11,.23,7.51]);
  box(p,rim,[0,roof+.11,72.9],[11.04,.28,.21]);
  box(p,kit.windshield,[0,centre,73.19],[10.59,height,.052],[rake,0,0]);
  for (const s of sides) {
    bridgeWing(p,s,f);
    box(p,white,[s*5.32,wing+sill/2,76.67],[.16,sill,6.79]);
    box(p,white,[s*5.32,roof-.145,76.6],[.16,.29,6.95]);
    box(p,kit.windshield,[s*5.32,centre,76.65],[.045,height,6.94]);
  }
  box(p,white,[0,wing+1.375,80.1],[10.78,2.75,.15]);
  if (!kit.detail) return;
  for (let i=0;i<=9;i++) {
    const x = (i-4.5)*1.17;
    box(p,white,[x,centre,73.19],[.086,height,.136],[rake,0,0]);
    if (i>1 && i<7) {
      // Park each wiper beside its mullion, away from the sightline.
      bar(p,black,[x+.04,wing+.64,73.2],[x+.084,wing+1.55,73.15],.026);
      bar(p,black,[x+.084,wing+.93,73.209],[x+.084,wing+2.23,73.07],.029);
    }
  }
  for (const s of sides) {
    for (let j=0;j<6;j++) box(p,white,[s*5.32,centre,73.29+j*1.34],[.13,height,.093]);
    box(p,white,[s*5.42,wing+1.12,77.94],[.091,2.24,1.16]);
    box(p,black,[s*5.48,wing+1.51,77.94],[.045,.75,.75]);
    box(p,black,[s*5.5,wing+.94,78.27],[.091,.066,.21]);
    box(p,white,[s*2.5,roof-.336,76.5],[2.4,.083,.22]);
  }
  rail(p,white,[-11.16,wing,85.2],[11.16,wing,85.2]);
  bridgeAccess(p,f);
  controls(f);
}
