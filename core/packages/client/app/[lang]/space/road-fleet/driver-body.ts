import * as THREE from 'three';
import { jackets, type Outfit } from '../space-bund-outfit';
import { DriverMesh, across, cuff, forward, shade, skin, stitch, up } from './driver-forms';
import { footPose } from './driver-pedals';
import type { XYZ } from './kit';

const hair = 0x292224, trousers = 0x323c49, sole = 0x20242c;

// Head coordinates are relative to the eye. Only the chase camera sees it.
export function driverHead(material: THREE.Material, glasses: boolean) {
  const h = new DriverMesh();
  h.loft(skin,[
    [0,-.204,.079,.061,.052,shade],[0,-.126,.087,.053,.056],
    [0,-.063,.083,.053,.058],[0,-.032,.084,.056,.065],
  ],14,across,up);
  h.loft(skin,[
    [0,-.107,.038,.026,.036,shade],[0,-.103,.044,.038,.046],
    [0,-.087,.054,.058,.059],[0,-.057,.068,.071,.073],
    [0,-.026,.079,.079,.081],[0,.002,.08,.079,.081],
    [0,.026,.082,.079,.084],[0,.066,.084,.067,.067],[0,.091,.087,.037,.034],
  ],20,across,up);
  h.loft(skin,[
    [0,-.044,.001,.011,.007,shade],[0,-.037,-.008,.014,.012],
    [0,-.03,-.01,.01,.012],[0,.007,.004,.007,.006],
  ],10,across,up);
  h.loft(0x85483e,[[-.021,-.063,0,.001],[0,-.064,-.006,.0027],[.021,-.063,0,.001]],6,up);

  // Short swept fringe, sideburns and a stepped hairline behind the ears.
  h.loft(hair,[
    [0,-.065,.139,.048,.025],[0,-.027,.123,.077,.056],
    [0,.021,.101,.083,.085],[-.006,.052,.083,.088,.094],
    [-.004,.074,.08,.081,.085],[.009,.099,.081,.055,.058],[.018,.109,.081,.021,.035],
  ],20,across,up);
  for (const s of [-1,1]) {
    h.oval(hair,[s*.074,.013,.065],[.011,.041,.025]);
    h.oval(skin,[s*.078,-.025,.085],[.013,.028,.017]);
    h.oval(shade,[s*.088,-.025,.082],[.004,.017,.01],8,5);
    h.oval(0xe1c8b4,[s*.032,0,.005],[.014,.0049,.0046],10,5);
    h.oval(hair,[s*.032,0,.0007],[.0048,.0046,.0023],8,5);
    h.loft(hair,[[s*.014,.012,-.002,.002],[s*.036,.016,.002,.004],
      [s*.054,.012,.018,.002]],6,up);
    if (glasses) {
      const rim = Array.from({length:17},(_,i):[...XYZ,number]=>{
        const a = Math.PI*i/8;
        return [s*(.033+.025*Math.cos(a)),.016*Math.sin(a),-.009+.006*Math.cos(a),.0016];
      });
      h.loft(cuff,rim,5,forward);
      h.loft(cuff,[[s*.057,.003,-.003,.002],[s*.077,.003,.033,.002],[s*.084,.002,.093,.002]],6,up);
    }
  }
  if (glasses) h.loft(cuff,[[-.009,.003,-.015,.0016],[.009,.003,-.015,.0016]],6,up);
  return h.mesh('Driver head',material);
}

function boot(m: DriverMesh, x: number, y: number, z: number, pitch: number) {
  // Rotate the entire shoe around the contact point under the heel, including
  // its section axes. Changing the slope alone stretched the sole and laces.
  const s=Math.sin(pitch), c=Math.cos(pitch), axis:XYZ=[0,s,-c];
  const at = (distance: number, height: number, offset=0): XYZ =>
    [x+offset,y+s*(distance+.019)+c*(height-.008),z-c*(distance+.019)+s*(height-.008)];
  m.loft(sole,[
    [...at(-.019,.024),.028,.016],[...at(.005,.016),.04,.015],
    [...at(.112,.016),.044,.014],[...at(.185,.016),.05,.015],
    [...at(.229,.025),.039,.013],[...at(.242,.034),.018,.008],
  ],12,across,axis);
  m.loft(cuff,[
    [...at(-.017,.054),.029,.028],[...at(.01,.057),.045,.042],
    [...at(.061,.066),.049,.05],[...at(.105,.06),.047,.045],
    [...at(.161,.047),.05,.031],[...at(.217,.044),.046,.024],
    [...at(.236,.041),.029,.012],
  ],14,across,axis);
  for (let i=0;i<4;i++) {
    const d = .084+i*.015;
    const height = .114-i*.006;
    m.loft(0x75808a,[
      [...at(d,height-.008,-.025),.002],
      [...at(d,height),.002],[...at(d,height-.008,.025),.002],
    ],5,up);
  }
}

function legPose(tractor: boolean, side: number, brake: boolean, material: THREE.Material, pressed=false) {
  const leg = new DriverMesh();
  const {x,y,z,pitch}=footPose(tractor,side,brake,pressed);
  const ankle = z-.064*Math.cos(pitch)+.065*Math.sin(pitch);
  // The right foot reaches out to the throttle below the CommandARM tray.
  // Keep the knee inboard while the shin swings towards the pedal.
  const knee = tractor ? Math.min(.185,side*.143+x*.19) : side*.104+x*.12;
  const height = tractor ? 1.818 : .527, front = tractor ? .358 : -.254;
  const hip = tractor ? .848 : .209, seat = tractor ? 1.697 : .408;
  const mix = THREE.MathUtils.lerp;
  leg.loft(trousers,[
    [side*.078,seat+.076,hip+.079,.053,.055],
    [side*.078,seat+.078,hip,.086,.081],
    [side*.081,seat+.092,mix(hip,front,.25),.082,.081],
    [knee*.82,seat+(tractor ? .11 : .117),mix(hip,front,.56),.07,.076],
    [knee*.93,height,mix(hip,front,.78),.066,.064],
    [knee,height+.007,front+.032,.062,.06],
    [knee,height,front,.062,.06],
    [mix(knee,x,.1),height-.034,front-.019,.06,.055],
    [mix(knee,x,.32),mix(height,y+.093,.32),mix(front,ankle,.32),.058,.055],
    [mix(knee,x,.71),mix(height,y+.093,.71),mix(front,ankle,.71),.048,.048],
    [mix(knee,x,.86),mix(height,y+.093,.86),mix(front,ankle,.86),.05,.044],
    [x,y+.095,ankle,.044,.046],
    [x,y+.079,ankle,.046,.044,sole],
  ],16);
  boot(leg,x,y,z,pitch);
  return leg.mesh(side<0 ? 'Resting leg' : 'Pedal leg',material);
}

export function driverLeg(tractor: boolean, side: number, brake: boolean, material: THREE.Material) {
  const leg=legPose(tractor,side,brake,material,brake);
  if (side>0 && !brake) {
    const targets=[legPose(tractor,side,true,material,true),legPose(tractor,side,false,material,true),
      legPose(tractor,side,true,material)];
    for (const key of ['position','normal'] as const) {
      leg.geometry.morphAttributes[key]=targets.map(t=>t.geometry.getAttribute(key));
    }
    leg.updateMorphTargets();
  }
  return leg;
}

export function driverBody(material: THREE.Material, outfit: Outfit, tractor: boolean) {
  const body = new DriverMesh(), jacket = jackets[outfit.jacket].color;
  const seat = tractor ? 1.697 : .408, hip = tractor ? .84 : .206;
  const y = tractor ? 2.25 : .855, z = tractor ? .86 : .242;
  body.loft(trousers,[
    [0,seat+.012,hip,.096,.063],[0,seat+.062,hip,.157,.096],
    [0,seat+.104,hip,.164,.094],[0,seat+.156,hip,.148,.09],
  ],18,across,up);
  body.loft(jacket,[
    [0,seat+.126,hip,.147,.101,cuff],[0,seat+.143,hip,.153,.103,cuff],
    [0,seat+.149,hip,.155,.102],[0,seat+.167,hip,.164,.108],
    [0,seat+.187,hip,.16,.105],[0,y-.163,z-.017,.156,.108],
    [0,y-.097,z-.011,.176,.119],[0,y-.04,z-.007,.191,.116],
    [0,y,z,.203,.097],[0,y+.029,z,.177,.085],
    [0,y+.052,z+.008,.098,.069],[0,y+.064,z+.008,.079,.067,cuff],
    [0,y+.081,z+.012,.076,.066,cuff],
  ],24,across,up);
  body.loft(stitch,[
    [0,seat+.149,hip-.103,.002],[0,seat+.167,hip-.109,.002],
    [0,seat+.187,hip-.106,.002],[0,y-.163,z-.126,.002],[0,y-.097,z-.131,.002],
    [0,y-.04,z-.124,.002],[0,y,z-.098,.002],[0,y+.029,z-.086,.002],
    [0,y+.052,z-.062,.002],
  ],6);
  if (!tractor) {
    // The webbing travels from the left B-pillar, across the jacket to the
    // cabin's fixed buckle, and then over the hips.
    body.loft(sole,[
      [-.27,.925,.462,.022,.003],[-.189,.896,.257,.022,.003],
      [-.152,.89,.202,.022,.003],
      [-.107,.87,.159,.022,.003],[-.064,.842,.132,.022,.003],
      [.005,.758,.107,.022,.003],[.105,.63,.114,.022,.003],
      [.163,.557,.121,.022,.003],[.229,.498,.2,.022,.003],
    ],8,[.76,.65,0]);
    body.loft(sole,[
      [-.231,.488,.199,.02,.004],[-.155,.533,.095,.02,.004],
      [0,.548,.074,.02,.004],[.166,.529,.097,.02,.004],[.229,.498,.2,.02,.004],
    ],8,up);
  }
  return body.mesh('Driver jacket',material);
}
