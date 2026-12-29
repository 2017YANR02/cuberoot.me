import * as THREE from 'three';
import { DriverMesh, across, cuff, shade, skin, stitch, up } from './driver-forms';
import { tractorWheel } from './t-controls-forms';
import { wheelCenter, wheelSection, wheelTilt } from './u9-cabin-wheel';

const tau = Math.PI*2, {lerp} = THREE.MathUtils;
const wrist = new THREE.Vector3(.022,-.019,.074);

// Local +X points through the back of the right hand, Y follows the rim,
// +Z faces the driver. Mirror only the geometry for the opposite hand.
function shape(material: THREE.Material, tractor: boolean, r: number, thumb: number) {
  const hand = new DriverMesh();
  const socket = hand.loft(skin,[
    [.022,-.019,.083,.017,.021,shade],[.022,-.019,.071,.025,.031],
    [.022,-.014,.059,.025,.035],[.021,-.011,.05,.025,.038],
    [.022,-.006,.042,.024,.041],[.025,-.004,.035,.022,.042],
    [r+.012,0,.029,.017,.043],[r+.015,.001,.02,.015,.042],
    [r+.014,.002,.011,.015,.041],[r+.012,.003,.004,.0125,.039],
    [r+.01,.004,-.004,.0105,.035],
  ],24,across,[0,0,-1],{opening:[2,6,12,18]});
  // The four fingers curl in front of the rim, clear of the spoke buttons.
  // Keep a broader proximal pad, a crease at each knuckle and a rounded tip.
  for (let j=0;j<4;j++) {
    const y = [.033,.0125,-.008,-.027][j], w = [.0106,.0108,.0101,.0091][j];
    const curl = [.0018,0,-.001,-.003][j];
    // The index finger crosses the shoulder of the raised U9 thumb stop.
    const stop = !tractor && j===0;
    const x = r-y*y/(tractor ? .422 : .32)+(stop ? .0018+(thumb-.018)*.14 : 0);
    const d = tractor ? r : r+(stop ? .0032 : .002);
    const end = [.77,.91,.79,.49][j];
    hand.loft(skin,[
      [x+.011,y,.019,w,w*1.26],[x+.013,y,.009,w*1.07,w*1.31],
      [x+.012,y,0,w*1.04,w*1.21],[x+.01,y,-.009,w,w*1.07],
      [x+.006,y,-d*.81,w*.96,w,0xb97859],[x+.002,y,-d,w,w*1.01],
      [x-.005,y,-d-.006,w,w*.94],[.004,y,-d-.009,w*.91,w*.91],
      [-.006,y+curl*.4,-d-.009,w*.9,w*.89,0xb97859],[-r*end,y+curl,-d-.008,w*.9,w*.86],
      [-r*end-.006,y+curl,-d-.006,w*.73,w*.75],[-r*end-.009,y+curl,-d-.004,w*.34,w*.35,shade],
    ],j===0 ? 12 : 10,up,undefined,{
      sculpt(i,angle,point,paint) {
        // The U9 spokes end at a fixed depth even where the rim thins.
        if (!tractor) point.z-=(.025-r)*THREE.MathUtils.smoothstep(i,6,9);
        // Occlusion between adjacent fingers and under the leather.
        const edge = Math.cos(angle);
        const pressure = Math.min(1,Math.max(0,(.008-point.z)*65));
        const adjacent = edge>0 ? j>0 : j<3;
        paint.multiplyScalar(1-(adjacent ? .32 : .06)*edge**4-.11*pressure);
      },
    });
  }
  // Align the thumb's upper edge to the midpoint of the web on the palm.
  // Its cuticle, nail plate and pale tip share the same skin surface.
  socket.push(...socket.splice(0,8));
  // Rest the thumb along the round rim, outside the passing Deere spokes.
  const base = new THREE.Vector3(.008,.02,.038);
  const rest = tractor ? new THREE.Quaternion().setFromEuler(new THREE.Euler(0,.32,-.82,'ZYX')) : undefined;
  hand.loft(skin,[
    [.008,.02,.041,.013,.011],[-.0005,.027,.023+thumb*.83,.013,.011],
    [-.007,.033,thumb+.012,.0143,.0127],[-.0125,.037,thumb+.009,.0125,.0114],
    [-.015,.038,thumb+.008,.012,.011,0xb67254],[-.0165,.039,thumb+.0076,.0115,.0106],
    [-.018,.04,thumb+.007,.0119,.011],[-.0205,.041,thumb+.006,.012,.011],
    [-.026,.043,thumb+.004,.0117,.0105],[-.030,.044,thumb+.002,.0107,.0096],
    [-.032,.0445,thumb+.001,.0097,.0085],[-.0345,.045,thumb-.001,.0076,.0066],
    [-.0365,.045,thumb-.002,.004,.0037],
  ],socket.length,up,undefined,{
    base:socket,
    sculpt(i,a,point,paint) {
      const top = -Math.sin(a);
      if (i>=6 && i<=10 && top>=(i===6 || i===10 ? .94 : .8)) {
        point.z+=.00035;
        paint.setHex(i===10 ? 0xefd5bd : i===6 ? 0xde9e84 : 0xe5ab96);
      }
      if (rest) point.sub(base).applyQuaternion(rest).add(base);
    },
  });
  return hand.mesh('Steering grip',material);
}

export function grip(material: THREE.Material, tractor: boolean) {
  if (tractor) return shape(material,true,tractorWheel.grip,tractorWheel.grip);
  // The rim swells at the thumb stops. Open the fingers and thumb separately
  // instead of scaling the wrist and entire hand with the tube diameter.
  const hand = shape(material,false,.016,.018);
  const fingers = shape(material,false,.025,.018);
  const thumb = shape(material,false,.016,.031);
  const {geometry} = hand;
  geometry.morphAttributes.position=[fingers.geometry.attributes.position,thumb.geometry.attributes.position];
  geometry.morphAttributes.normal=[fingers.geometry.attributes.normal,thumb.geometry.attributes.normal];
  hand.updateMorphTargets();
  return hand;
}

// Sample the same noncircular section as the wheel. Invert its polar angle
// once, leaving a small binary search and interpolation in the steering loop.
function profile() {
  const count=192, halfSpan=6, samples = [];
  const rim = Array.from({length:count},(_,i)=>wheelSection(i/count));
  const chord = new THREE.Vector3();
  for (let j=0;j<=count;j++) {
    const {pos,radius} = rim[j%count];
    // The grip spans roughly 60 mm from index to little finger. Orient
    // the palm across that span as the flat bottom slides under it.
    const t = chord.subVectors(rim[(j+halfSpan)%count].pos,rim[(j+count-halfSpan)%count].pos);
    samples.push({angle:j===count ? tau : THREE.MathUtils.euclideanModulo(Math.atan2(-pos.x,pos.y),tau),
      radius:Math.hypot(pos.x,pos.y), height:pos.z, thickness:radius,
      tilt:Math.atan2(-t.x*pos.x-t.y*pos.y,t.y*pos.x-t.x*pos.y)});
  }
  return samples;
}

let rim: ReturnType<typeof profile> | undefined;

function sectionIndex(samples: ReturnType<typeof profile>, a: number) {
  let lo=0, hi=samples.length-1;
  while (hi-lo>1) {
    const mid = (lo+hi)>>1;
    if (samples[mid].angle>a) hi=mid;
    else lo=mid;
  }
  return lo;
}

// Integral of a linear speed ramp. Two offset ramps give the returning
// hand a smooth release and catch while the other hand drives the rim.
const rampWidth=.04;
function ramp(t:number) {
  return t<=0 ? 0 : t<rampWidth ? t*t/(2*rampWidth) : t-rampWidth/2;
}

function handAngle(turn: number, side: number) {
  // Mirror the stroke so both hands hold the rim together for .30 rad.
  // This covers a full 24 Hz frame at 7.2 rad/s, including on reversal.
  const cycle=1.44, overlap=.30, start=overlap/2;
  const phase=THREE.MathUtils.euclideanModulo(side*turn-start,cycle);
  const release=cycle/2-overlap-rampWidth;
  const slide=cycle*(ramp(phase)-ramp(phase-release))/release;
  return side*(.14+start+phase-slide);
}

export function steerGrip(tractor: boolean, hand: THREE.Mesh, side: number) {
  const [x,y,z] = tractor ? tractorWheel.hub : wheelCenter;
  const rake = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),tractor ? tractorWheel.rake : wheelTilt);
  const roll = new THREE.Vector3(0,0,1);
  const hub = new THREE.Vector3(x,y,z), target = new THREE.Vector3();
  const sections = tractor ? undefined : (rim ??= profile());
  hand.scale.x=side;
  return (turn: number) => {
    // Steering speed is bounded at the rack. A second per-hand time
    // filter would let both hands slip when the driver changes direction.
    const angle=handAngle(turn,side);
    let radius = tractorWheel.radius, tilt = 0, height = 0;
    if (sections) {
      const a = THREE.MathUtils.euclideanModulo(angle-turn-side*Math.PI/2,tau);
      const lo=sectionIndex(sections,a);
      const p=sections[lo], q=sections[lo+1], f=(a-p.angle)/(q.angle-p.angle);
      radius=lerp(p.radius,q.radius,f);
      height=lerp(p.height,q.height,f);
      tilt=lerp(p.tilt,q.tilt,f);
      const b = THREE.MathUtils.euclideanModulo(a+side*.037/radius,tau);
      const i = sectionIndex(sections,b), l=sections[i], r=sections[i+1];
      const clearance = lerp(l.thickness+l.height,r.thickness+r.height,(b-l.angle)/(r.angle-l.angle))-height;
      const weights=hand.morphTargetInfluences!;
      weights[0]=(lerp(p.thickness,q.thickness,f)-.016)/.009;
      weights[1]=THREE.MathUtils.clamp((clearance-.014)/.013,0,1);
    }
    hand.position.set(side*radius*Math.cos(angle),side*radius*Math.sin(angle),height).applyQuaternion(rake).add(hub);
    hand.quaternion.setFromAxisAngle(roll,angle+tilt).premultiply(rake);
    // On the round tractor rim roll both wrists inwards about the grip.
    // This clears the knees and the reverser-side edge of the control stick.
    if (tractor) hand.rotateY(-side*.65);
    return target.copy(wrist).multiply(hand.scale).applyQuaternion(hand.quaternion).add(hand.position);
  };
}

function watch(m: DriverMesh, length: number) {
  // Local Y is a fraction of the forearm length, while X and Z are metres.
  const y = .099, band = 0x262c35, steel = 0x969999, dial = 0x101e2a;
  m.loft(band,[
    [0,y-.012/length,0,.039,.037],[0,y-.01/length,0,.0397,.038],
    [0,y+.01/length,0,.0397,.038],[0,y+.012/length,0,.039,.037],
  ],16);
  m.loft(steel,[
    [0,y,.033,.019,.019/length,band],[0,y,.037,.021,.021/length],
    [0,y,.040,.021,.021/length,0x5f6871],[0,y,.042,.0207,.0207/length,stitch],
    [0,y,.0424,.0196,.0196/length],[0,y,.0422,.0186,.0186/length,dial],
  ],24,across,[0,0,1]);
  for (let i=0;i<12;i++) {
    const a = i*Math.PI/6, x=Math.cos(a), v=Math.sin(a)/length;
    const start = i%3 ? .015 : .013;
    m.loft(stitch,[[x*start,y+v*start,.0426,.00055],[x*.017,y+v*.017,.0426,.00055]],4,[0,0,1]);
  }
  m.loft(stitch,[[-.008,y-.005/length,.0429,.001],[0,y,.0429,.0013],
    [.012,y-.007/length,.0429,.00075]],6,[0,0,1]);
  m.loft(0xd2724c,[[-.004,y-.004/length,.0434,.00043],
    [.01,y+.011/length,.0434,.00043]],4,[0,0,1]);
  m.loft(steel,[[0,y,.043,.0018,.0018/length],[0,y,.044,.0014,.0014/length]],8);
  m.loft(steel,[[-.02,y,.038,.003/length,.003],[-.023,y,.038,.0028/length,.0028]],8,up);
}

export function sleeves(material: THREE.Material, jacket: number, showWatch: boolean, length: number) {
  const upper = new DriverMesh(), lower = new DriverMesh();
  // Normalised distances along the two bones, from shoulder and wrist
  // respectively. Denser sections at the bend form compressed fabric folds.
  const fold = new THREE.Color(jacket).multiplyScalar(.66).getHex();
  const seam = new THREE.Color(jacket).multiplyScalar(1.39).getHex();
  const side = showWatch ? -1 : 1;
  upper.loft(jacket,[
    [0,-.19,0,.019],[0,-.14,0,.051],[0,-.055,0,.071],
    [0,.053,0,.08],[0,.16,0,.078],[0,.38,0,.068],
    [0,.58,0,.061],[0,.65,0,.064],[0,.73,0,.057,.054,fold],
    [0,.79,0,.06],[0,.87,0,.054,.052,fold],[0,.96,0,.056],
    [0,1.05,0,.052],[0,1.125,0,.042],[0,1.17,0,.017],
  ],12,across,up,{
    sculpt(i,a,point) {
      if (i>5 && i<12) point.y+=.052*Math.sin(a*side+i*.47);
    },
  });
  // Pinch the cloth at the cuff, with a slanting seam tracking a single
  // edge of the sleeve through the compressed folds at the elbow.
  const piping: [number,number,number,number][] = [];
  lower.loft(jacket,[
    [0,-.029,0,.027,.028,cuff],[0,-.028,0,.0345,.034,cuff],
    [0,-.019,0,.0365,.035,cuff],[0,-.004,0,.036,.034,cuff],
    [0,.004,0,.0368,.035,stitch],[0,.011,0,.036,.0345,cuff],
    [0,.021,0,.0367,.035,cuff],[0,.031,0,.0372,.0354,0x39414c],
    [0,.041,0,.037,.0353,cuff],[0,.161,0,.0387,.0368,cuff],
    [0,.176,0,.038,.036,cuff],[0,.184,0,.041,.039,fold],
    [0,.2,0,.044,.042],[0,.222,0,.0445,.042],[0,.239,0,.042,.04,fold],
    [0,.278,0,.045,.043],[0,.343,0,.047,.045],[0,.415,0,.046,.044,fold],
    [0,.481,0,.051,.048],[0,.598,0,.054,.051],[0,.692,0,.057,.054],
    [0,.764,0,.054,.05,fold],[0,.813,0,.058,.054],[0,.874,0,.054,.052,fold],
    [0,.934,0,.057,.054],[0,1.035,0,.054,.052],[0,1.112,0,.046,.044],[0,1.165,0,.026],
  ],16,across,up,{
    sculpt(i,a,point,paint) {
      if (point.y<.18 || point.y>1.05) return;
      const gathered = Math.min(1,(point.y-.18)*5);
      const bias = a*side+i*.35;
      point.y+=gathered*(.049*Math.sin(bias)+.016*Math.cos(a*2));
      point.z+=gathered*.0026*Math.cos(3*a+bias);
      if (Math.abs(Math.cos(a)-side*Math.SQRT1_2)<.001 && Math.sin(a)<0) {
        piping.push([point.x,point.y,point.z,.00087]);
        paint.multiplyScalar(.8);
      }
    },
  });
  lower.loft(seam,piping,3,across,up);
  if (showWatch) watch(lower,length);
  return {upper:upper.mesh('Upper sleeve',material),lower:lower.mesh('Cuff and forearm',material)};
}
