import * as THREE from 'three';
import { place } from '../cybercab/interior-forms';
import { specs, type RoadKit, type VehiclePose, type XYZ } from './kit';
import { doorHinge, ledge, trailing } from './u9-shell-profile';
import { wheelSteering } from './wheel-roll';
import { cabinKmh, speedDigits } from './cabin-speed';

// The track car has a landscape instrument pod and a separate, raked centre
// display. Keep the numerals independent of the scene exposure and fog. Only
// telemetry supplied by the simulation is shown, in standard units and symbols.
type Context = CanvasRenderingContext2D;
const white='#f4fbff', blue='#88c5ee', gold='#ffd599', green='#84ffdb', red='#ff584a';
const charge='#5ce0ff';
const idle={speed:0,gear:'P',rpm:0,power:0,flow:0,steer:0,lights:false,brake:false,doorStep:0};
type Data=typeof idle;

function label(c:Context,value:string,x:number,y:number,size:number,color=white,italic=false,width=384) {
  c.fillStyle=color;
  c.font=(italic?'italic 800 ':'600 ')+size+'px Arial, sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillText(value,x,y,width);
}

// Match the 330-unit silhouette to the vehicle in metres, including track
// and tyre section. Paths are shared by both halves and parsed only once.
const planScale=330/specs.u9x.length;
const planAxles=specs.u9x.axles.map(a=>({
  x:a.x*planScale, y:a.z*planScale, width:a.width*planScale, radius:a.radius*planScale,
}));
const doorSteps=32;
function displayPaths() {
  // Project the rising door shoulder onto the plan. Its displayed length
  // shortens as the butterfly hinge lifts it out of the horizontal plane.
  const {pivot,axis,travel}=doorHinge(1);
  const origin=new THREE.Vector3(...pivot), normal=new THREE.Vector3(...axis).normalize();
  const edge=new THREE.Vector3(...ledge(trailing(1),1)).sub(origin);
  const doors=Array.from({length:doorSteps+1},(_,step)=>{
    const tip=edge.clone().applyAxisAngle(normal,travel*step/doorSteps).add(origin);
    return new Path2D(`M${origin.x*planScale} ${origin.z*planScale} L${tip.x*planScale} ${tip.z*planScale}`);
  });
  return {
    doors,
    dividers:new Path2D('M244 80 L270 271 M716 80 L690 271'),
    beam:new Path2D('M146 265 C191 265 191 300 146 300 Z M135 267 l-32 6 M135 280 l-32 6 M135 293 l-32 6'),
    shell:new Path2D('M0 -165 Q45 -165 60 -146 L67 -95 L56 -22 L67 66 L64 140 Q56 165 0 165'),
    glass:new Path2D('M0 -100 Q39 -99 51 -66 L43 -18 L37 34 L46 90 L0 116 Z'),
    headlamp:new Path2D('M15 -148 L47 -137 L52 -118'),
    tail:new Path2D('M0 144 L50 134'),
  };
}
type Paths=ReturnType<typeof displayPaths>;
let paths:Paths|undefined;

type Panel='cluster'|'readings'|'motors';
const split=220;

function cluster(c:Context,p:Data,face:CanvasGradient,art:Paths,old?:Data) {
  if (!old) {
    c.fillStyle=face; c.fillRect(0,0,960,384);
    c.strokeStyle='#334b66'; c.lineWidth=3; c.stroke(art.dividers);
    label(c,'km/h',480,306,50,blue);
  }
  if (old?.gear!==p.gear) {
    c.fillStyle=face; c.fillRect(52,100,174,150);
    label(c,p.gear,138,184,132,p.gear==='R'?gold:green,true);
  }
  if (old?.speed!==p.speed) {
    c.fillStyle=face; c.fillRect(274,68,412,208);
    label(c,speedDigits(p.speed),474,180,216,white,true,370);
  }
  if (old?.power!==p.power || old.flow!==p.flow) {
    // Negative output is electrical recovery, independent of travel direction.
    // Each direction is relative to its own available power.
    const regen=p.flow<0, color=regen?charge:p.flow>0?green:white;
    const percent=p.flow && !p.power?'<1%':p.power+'%';
    c.fillStyle=face; c.fillRect(712,110,244,206);
    label(c,percent,830,186,78,color,true,208);
    label(c,regen?'CHG':'PWR',832,282,49,regen?charge:gold);
    const active=Math.round(Math.abs(p.power)*.24);
    if(!old || regen!==(old.flow<0) || active!==Math.round(Math.abs(old.power)*.24)) {
      for(let i=0;i<24;i++) {
        c.fillStyle=i>=active?'#273c50':regen?charge:i<18?green:i<22?gold:red;
        c.fillRect(242+(regen?23-i:i)*20,34,16,20);
      }
    }
  }
  if (old?.lights!==p.lights) {
    c.fillStyle=face; c.fillRect(88,254,102,62);
    if(p.lights) { c.strokeStyle=green; c.lineWidth=6; c.stroke(art.beam); }
  }
  if (old?.brake!==p.brake) {
    c.fillStyle=p.brake?red:face;
    c.fillRect(64,334,156,22); c.fillRect(740,334,156,22);
  }
}

function readings(c:Context,p:Data,face:CanvasGradient,old?:Data) {
  // Both units line up on the right. Keep the full five-digit reading and
  // horizontal motor speed scale above the driver's cuff.
  if(!old) {
    c.fillStyle=face; c.fillRect(0,0,384,split);
    label(c,'km/h',322,56,38,blue);
    label(c,'r/min',322,144,38,blue);
    c.fillStyle='#405975'; c.fillRect(20,96,344,4);
  }
  if(old?.gear!==p.gear) {
    c.fillStyle=face; c.fillRect(10,12,70,78);
    label(c,p.gear,42,52,58,p.gear==='R'?gold:green,true);
  }
  if(old?.speed!==p.speed) {
    c.fillStyle=face; c.fillRect(84,6,184,88);
    label(c,speedDigits(p.speed),166,52,88,white,true,154);
  }
  if(old?.rpm!==p.rpm) {
    c.fillStyle=face; c.fillRect(8,104,260,78);
    label(c,String(p.rpm),150,144,74,white,true,210);
    const revs=Math.round(p.rpm/1500);
    if(!old || revs!==Math.round(old.rpm/1500)) {
      for(let i=0;i<20;i++) {
        c.fillStyle=i>=revs?'#273c50':i<16?blue:i<19?gold:red;
        c.fillRect(14+i*18,194,14,14);
      }
    }
  }
}

function motors(c:Context,p:Data,face:CanvasGradient,art:Paths) {
  c.fillStyle=face; c.fillRect(0,split,384,600-split);
  // Plan view of the four motors. Front wheels turn with the road wheels.
  c.save(); c.translate(238,406); c.scale(.98,.98);
  for (const side of [-1,1] as const) {
    c.save(); c.scale(side,1);
    c.fillStyle='#313d60'; c.strokeStyle='#abb9dd'; c.lineWidth=3;
    c.fill(art.shell); c.stroke(art.shell);
    c.fillStyle='#101b2c';
    c.fill(art.glass);
    c.strokeStyle=p.lights?white:blue; c.lineWidth=5;
    c.stroke(art.headlamp);
    c.strokeStyle=p.brake?red:'#ae525d';
    c.stroke(art.tail);
    for (const {x,y,width,radius} of planAxles) {
      c.fillStyle=blue; c.fillRect(0,y-2,x,4);
      c.fillStyle=p.flow<0?charge:p.flow>0?green:gold;
      c.fillRect(9,y-13,22,26);
      c.save(); c.translate(x,y);
      // Undo the mirrored half's change of handedness after computing yaw.
      if(y<0) c.rotate(-side*wheelSteering('u9x',p.steer,side));
      c.fillStyle=white; c.fillRect(-width/2,-radius,width,2*radius); c.restore();
    }
    c.strokeStyle=gold; c.lineWidth=4; c.stroke(art.doors[p.doorStep]);
    c.restore();
  }
  c.restore();
}

// The centre display is tiled edge to edge. A change of rotor speed never
// re-uploads the larger motor diagram, and steering never touches either dial.
function screen(k:RoadKit,parent:THREE.Group,kind:Panel,pos:XYZ,w:number,h:number) {
  const canvas=document.createElement('canvas'), wide=kind==='cluster';
  const scale=k.ride?.5:1;
  canvas.width=(wide?960:384)*scale;
  canvas.height=(wide?384:kind==='readings'?split:600-split)*scale;
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  ctx.scale(scale,scale);
  if(kind==='motors') ctx.translate(0,-split);
  const art=paths??=displayPaths();
  const face=ctx.createLinearGradient(0,0,0,wide?384:600);
  face.addColorStop(0,wide?'#152333':'#060811');
  face.addColorStop(wide?.54:.52,wide?'#050b17':'#192e44');
  face.addColorStop(1,wide?'#0e1c2d':'#050712');
  const paint=(p:Data,old?:Data)=>{
    if(wide) cluster(ctx,p,face,art,old);
    else if(kind==='readings') readings(ctx,p,face,old);
    else motors(ctx,p,face,art);
  };
  paint(idle);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  if(k.ride) { map.generateMipmaps=false; map.minFilter=THREE.LinearFilter; }
  const material=new THREE.MeshBasicMaterial({map,toneMapped:false,fog:false});
  const panel=place(parent,material,new THREE.PlaneGeometry(w,h),pos);
  const data={...idle}, next={...idle};
  k.animate(panel,(p:VehiclePose)=>{
    if(k.ride && p.exterior && !p.parked) return;
    if(data.lights!==p.lights) material.color.setScalar(p.lights?.75:1);
    next.lights=p.lights;
    next.brake=p.brake;
    next.gear=p.gear;
    next.speed=cabinKmh(p.speed);
    next.rpm=Math.round(Math.abs(p.rpm));
    // Preserve the direction of power below one displayed percent.
    next.flow=Math.sign(p.power);
    next.power=next.flow*Math.round(Math.abs(p.power)*100);
    next.steer=Math.round(p.steer*100)/100;
    next.doorStep=Math.round(p.open*doorSteps);
    const status=data.lights!==next.lights || data.brake!==next.brake;
    const digits=data.speed!==next.speed || data.gear!==next.gear;
    const changed=wide ? status || digits || data.power!==next.power || data.flow!==next.flow
      : kind==='readings' ? digits || data.rpm!==next.rpm
      : status || data.steer!==next.steer || data.doorStep!==next.doorStep ||
        data.flow!==next.flow;
    if(changed) { paint(next,data); map.needsUpdate=true; }
    Object.assign(data,next);
  });
}

export function displays(k:RoadKit,pod:THREE.Group,stack:THREE.Group) {
  if(typeof document==='undefined') return;
  screen(k,pod,'cluster',[0,0,.001],.25,.094);
  const top=.219*split/600, bottom=.219-top;
  screen(k,stack,'readings',[0,.079+bottom/2,.001],.14,top);
  screen(k,stack,'motors',[0,.079-top/2,.001],.14,bottom);
}

// White switch legends, cut from one small atlas. No font, locale or remote
// asset is needed for the rocker and HVAC symbols.
const marks={
  lamp:'M30 16 Q57 32 30 48 L24 48 L24 16 Z M16 20 L4 23 M16 31 L4 34 M16 42 L4 45',
  plus:'M16 32 H48 M32 16 V48',
  minus:'M16 32 H48',
  voice:'M24 16 A8 8 0 0 1 40 16 V30 A8 8 0 0 1 24 30 Z M16 27 A16 17 0 0 0 48 27 M32 45 V54 M24 54 H40',
  phone:'M12 11 L22 8 L29 21 L22 29 Q27 38 36 41 L43 34 L56 42 L52 53 Q24 58 12 21 Z',
  speaker:'M10 26 H20 L32 16 V48 L20 38 H10 Z M41 23 Q49 32 41 41 M49 16 Q63 32 49 48',
  previous:'M15 16 V48 M46 16 L22 32 L46 48 Z',
  next:'M49 16 V48 M18 16 L42 32 L18 48 Z',
  pause:'M24 16 V48 M40 16 V48',
  wind:'M8 20 Q32 7 56 20 L48 46 Q32 40 16 46 Z M24 54 V26 M32 54 V26 M40 54 V26',
};
export function legends() {
  const ids=Object.keys(marks) as (keyof typeof marks)[];
  const sheet=typeof document==='undefined'?null:document.createElement('canvas');
  if(sheet) {sheet.width=256; sheet.height=192;}
  const c=sheet?.getContext('2d');
  if(!sheet || !c) return undefined;
  c.lineWidth=4; c.lineJoin='round'; c.lineCap='round'; c.strokeStyle=white;
  ids.forEach((id,i)=>{
    c.setTransform(1,0,0,1,i%4*64,Math.floor(i/4)*64);
    c.stroke(new Path2D(marks[id]));
  });
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;
  const ink=new THREE.MeshBasicMaterial({map,alphaTest:.19,toneMapped:false,fog:false});
  return (parent:THREE.Group,id:keyof typeof marks,pos:XYZ,size:number)=>{
    const i=ids.indexOf(id),plane=new THREE.PlaneGeometry(size,size);
    const uv=plane.getAttribute('uv');
    for(let j=0;j<uv.count;j++) {
      uv.setXY(j,(i%4+uv.getX(j))/4,(2-Math.floor(i/4)+uv.getY(j))/3);
    }
    place(parent,ink,plane,pos);
  };
}
